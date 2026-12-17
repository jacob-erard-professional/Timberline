import { app, BrowserWindow, Menu, Notification, Tray, clipboard, dialog, ipcMain, nativeImage, net, protocol, safeStorage, session, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ServerClient } from './client.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const rendererDir = path.join(here, '../renderer');
const iconPath = path.join(here, '../../build/icon.png');
const FONTS = {
  inter: 'opsz', nunito: 'wght', 'jetbrains-mono': 'wght', lora: 'wght', 'space-grotesk': 'wght', fredoka: 'wght', orbitron: 'wght',
  'pixelify-sans': 'wght', caveat: 'wght', cinzel: 'wght', 'playfair-display': 'wght',
};
const fontPath = name => path.join(path.dirname(createRequire(import.meta.url).resolve(`@fontsource-variable/${name}/package.json`)),
  `files/${name}-latin-${FONTS[name]}-normal.woff2`);

if (process.env.TIMBERLINE_PROFILE) app.setPath('userData', process.env.TIMBERLINE_PROFILE);
const credentialsPath = () => path.join(app.getPath('userData'), 'server.json');
const backgroundsDir = () => path.join(app.getPath('userData'), 'backgrounds');
const BACKGROUND_FILE = /^([0-9a-f-]{36})\.jpg$/;

let win = null;
let tray = null;
let client = null;
let quitting = false;
const notifications = new Set();

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
  { scheme: 'bb', privileges: { standard: true, secure: true, stream: true } },
]);

// ---------- credentials ----------

async function loadCredentials() {
  try {
    const saved = JSON.parse(fs.readFileSync(credentialsPath(), 'utf8'));
    const { result } = await safeStorage.decryptStringAsync(Buffer.from(saved.password, 'base64'));
    return { url: saved.url, password: result };
  } catch {
    return null;
  }
}

async function saveCredentials({ url, password }) {
  // On Linux without KWallet or another keyring there's nowhere safe to keep the password, so don't.
  if (!await safeStorage.isAsyncEncryptionAvailable().catch(() => false)) return false;
  const encrypted = await safeStorage.encryptStringAsync(password);
  // Chromium marks data locked with its built-in, publicly known Linux key as "v10".
  if (process.platform === 'linux' && encrypted.subarray(0, 3).toString() === 'v10') return false;
  fs.writeFileSync(credentialsPath(), JSON.stringify({ url, password: encrypted.toString('base64') }), { mode: 0o600 });
  return true;
}

// ---------- custom protocols ----------

const imageCache = new Map();
const IMAGE_CACHE_LIMIT = 120 * 1024 * 1024;
let imageCacheSize = 0;

function cacheImage(key, entry) {
  if (entry.bytes.byteLength > 12 * 1024 * 1024 || imageCache.has(key)) return;
  imageCache.set(key, entry);
  imageCacheSize += entry.bytes.byteLength;
  for (const [oldest, value] of imageCache) {
    if (imageCacheSize <= IMAGE_CACHE_LIMIT) break;
    imageCache.delete(oldest);
    imageCacheSize -= value.bytes.byteLength;
  }
}

function clearImageCache() {
  imageCache.clear();
  imageCacheSize = 0;
}

/** bb://attachment/<guid>?w=800 and bb://icon/<chat guid>. Keeps the server password out of the page. */
async function serveMedia(request) {
  if (!client) return new Response(null, { status: 503 });
  const url = new URL(request.url);
  const cached = imageCache.get(request.url);
  if (cached) return new Response(cached.bytes, { headers: { 'Content-Type': cached.type } });

  const guid = decodeURIComponent(url.pathname.slice(1));
  const upstream = url.host === 'icon'
    ? await client.icon(guid)
    : await client.attachment(guid, { width: url.searchParams.get('w') });
  let type = (upstream.headers.get('content-type') ?? '').split(';')[0];
  if (!upstream.ok || !/^(image|video|audio)\//.test(type)) {
    await upstream.body?.cancel();
    return new Response(null, { status: upstream.ok ? 415 : upstream.status });
  }
  if (type.startsWith('image/')) {
    const bytes = await upstream.arrayBuffer();
    cacheImage(request.url, { bytes, type });
    return new Response(bytes, { headers: { 'Content-Type': type } });
  }
  // Chromium refuses the QuickTime label but plays the same streams when they're called MP4.
  if (type === 'video/quicktime') type = 'video/mp4';
  return new Response(upstream.body, { headers: { 'Content-Type': type } });
}

function serveApp(request) {
  const { pathname } = new URL(request.url);
  const font = /^\/([a-z-]+)\.woff2$/.exec(pathname)?.[1];
  if (font && Object.hasOwn(FONTS, font)) return net.fetch(pathToFileURL(fontPath(font)).href);
  if (pathname.startsWith('/backgrounds/')) {
    const name = pathname.slice('/backgrounds/'.length);
    if (!BACKGROUND_FILE.test(name)) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(path.join(backgroundsDir(), name)).href);
  }
  const file = path.join(rendererDir, decodeURIComponent(pathname));
  if (!file.startsWith(rendererDir + path.sep)) return new Response(null, { status: 403 });
  return net.fetch(pathToFileURL(file).href);
}

// ---------- server session ----------

const send = (name, payload) => { if (win && !win.isDestroyed()) win.webContents.send('event', name, payload); };

async function openSession(credentials) {
  const next = new ServerClient(credentials);
  const info = await next.info();
  client?.close();
  clearImageCache();
  client = next;
  client.on('status', status => send('status', status));
  client.on('event', send);
  client.connect();
  return info;
}

const requireClient = () => { if (!client) throw new Error('Not connected to a server.'); return client; };

const handlers = {
  async resume() {
    const credentials = await loadCredentials();
    if (!credentials) return { info: null };
    try {
      return { info: await openSession(credentials) };
    } catch (error) {
      return { info: null, url: credentials.url, error: error.message };
    }
  },
  async login({ url, password }) {
    // An empty password means "use the saved one", so a brief outage doesn't force retyping it.
    const saved = password ? null : await loadCredentials();
    const credentials = { url, password: password || (saved?.url === url ? saved.password : '') };
    if (!credentials.password) throw new Error('Enter your server password.');
    const info = await openSession(credentials);
    // Not awaited: the system keyring may stop to ask for its own password, and that shouldn't hold up signing in.
    saveCredentials(credentials).catch(() => false).then(ok => { if (!ok) send('not-remembered'); });
    return info;
  },
  logout() {
    client?.close();
    client = null;
    clearImageCache();
    fs.rmSync(credentialsPath(), { force: true });
  },
  info: () => requireClient().info(),
  chats: () => requireClient().chats(),
  chat: guid => requireClient().chat(guid),
  contacts: () => requireClient().contacts(),
  messages: (guid, before) => requireClient().messages(guid, before),
  sendText: message => requireClient().sendText(message),
  sendAttachment: message => requireClient().sendAttachment(message),
  createChat: chat => requireClient().createChat(chat),
  react: reaction => requireClient().react(reaction),
  edit: change => requireClient().edit(change),
  unsend: guid => requireClient().unsend(guid),
  markRead: guid => requireClient().markRead(guid),
  typing: (guid, active) => requireClient().typing(guid, active),
  async saveAttachment({ guid, name }) {
    const safeName = path.basename(String(name || 'attachment')).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath('downloads'), safeName),
    });
    if (canceled) return false;
    const response = await requireClient().attachment(guid, { original: true });
    if (!response.ok) throw new Error("The server couldn't find that attachment.");
    await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(filePath));
    return true;
  },
  /** Your own background photos, oldest first. */
  backgrounds() {
    fs.mkdirSync(backgroundsDir(), { recursive: true });
    return fs.readdirSync(backgroundsDir()).filter(name => BACKGROUND_FILE.test(name))
      .map(name => ({ id: name.slice(0, -4), added: fs.statSync(path.join(backgroundsDir(), name)).mtimeMs }))
      .sort((a, b) => a.added - b.added).map(photo => photo.id);
  },
  addBackground(data) {
    const bytes = Buffer.from(data);
    if (bytes.length > 30 * 1024 * 1024 || bytes.readUInt16BE(0) !== 0xffd8) throw new Error("That picture can't be used as a background.");
    const id = randomUUID();
    fs.mkdirSync(backgroundsDir(), { recursive: true });
    fs.writeFileSync(path.join(backgroundsDir(), `${id}.jpg`), bytes);
    return id;
  },
  removeBackground(id) {
    if (!BACKGROUND_FILE.test(`${id}.jpg`)) throw new Error('Unknown background.');
    fs.rmSync(path.join(backgroundsDir(), `${id}.jpg`), { force: true });
  },
  async openExternal(url) {
    if (['http:', 'https:'].includes(new URL(url).protocol)) await shell.openExternal(url);
  },
  copy: text => clipboard.writeText(String(text)),
  notify({ title, body, chatGuid }) {
    const notification = new Notification({ title, body, icon: iconPath });
    notifications.add(notification); // held so it isn't collected before it's clicked
    notification.on('click', () => { showWindow(); send('open-chat', chatGuid); });
    notification.on('close', () => notifications.delete(notification));
    notification.show();
    if (process.platform !== 'darwin') win?.flashFrame(true);
  },
  window(action) {
    if (action === 'close') win.close();
    if (action === 'minimize') win.minimize();
    if (action === 'zoom') win.isMaximized() ? win.unmaximize() : win.maximize();
  },
};

ipcMain.handle('api', async (event, name, args) => {
  if (!event.senderFrame?.url.startsWith('app://timberline/') || !Object.hasOwn(handlers, name)) return { error: 'Not allowed.' };
  try {
    return { value: await handlers[name](...args) };
  } catch (error) {
    return { error: error.message };
  }
});

// ---------- window ----------

function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createWindow() {
  const mac = process.platform === 'darwin';
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 720, minHeight: 480,
    backgroundColor: '#070b14', icon: iconPath,
    ...(mac ? { titleBarStyle: 'hidden', trafficLightPosition: { x: 22, y: 22 } } : { frame: false }),
    webPreferences: { preload: path.join(here, 'preload.cjs'), sandbox: true, contextIsolation: true, spellcheck: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('context-menu', (_event, params) => {
    if (!params.isEditable) return;
    const suggestions = params.dictionarySuggestions.map(word => ({ label: word, click: () => win.webContents.replaceMisspelling(word) }));
    Menu.buildFromTemplate([
      ...suggestions, ...(suggestions.length ? [{ type: 'separator' }] : []),
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
    ]).popup();
  });
  win.on('focus', () => win.flashFrame(false));
  // Closing only hides the window, so messages keep notifying. Quit from the tray icon.
  win.on('close', event => {
    if (quitting) return;
    event.preventDefault();
    win.hide();
  });
  win.loadURL('app://timberline/index.html');
}

function start() {
  protocol.handle('app', serveApp);
  protocol.handle('bb', request => serveMedia(request).catch(() => new Response(null, { status: 502 })));
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
    tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 32, height: 32 }));
    tray.setToolTip('Timberline');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open Timberline', click: showWindow }, { type: 'separator' }, { label: 'Quit', click: () => app.quit() },
    ]));
    tray.on('click', showWindow);
  }
  createWindow();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId('app.timberline.desktop');
  app.on('second-instance', showWindow);
  app.on('activate', showWindow);
  app.on('before-quit', () => { quitting = true; client?.close(); });
  app.whenReady().then(start);
}
