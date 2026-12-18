import { h, icon, reconcile } from './dom.js';
import * as f from './format.js';
import { startScene } from './scene.js';
import { effectTones, isBusy, isLight, lookKey, resolveLook, withoutPhoto } from './looks.js';
import { PALETTES, paletteCss } from './palettes.js';
import { appearancePanel } from './appearance.js';

const api = window.api;
const root = document.getElementById('root');
const MAX_FILE = 100 * 1024 * 1024;

const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const palettes = new CSSStyleSheet();
palettes.replaceSync(paletteCss(PALETTES));
document.adoptedStyleSheets = [palettes];

const S = {
  info: null, contacts: new Map(), chats: new Map(),
  threads: new Map(), // chat guid -> { byGuid, done, loading }
  active: null, composing: null, search: '', online: true, loading: true,
  typing: new Map(), drafts: new Map(), reply: null, editing: null, files: [],
  pins: stored('pins', []), seen: stored('seen', {}), firstRun: stored('firstRun', null) ?? Date.now(),
  looks: stored('looks', { everyone: {}, people: {} }), photos: [], customizing: null, // null, 'person' or 'everyone'
};
store('firstRun', S.firstRun);
let ui = {};
let scene;

const canPrivate = () => !!(S.info?.private_api && S.info?.helper_connected);
const person = address => S.contacts.get(f.addressKey(address));
const nameOf = address => person(address)?.name ?? f.prettyAddress(address);
const firstNameOf = address => person(address)?.first ?? f.prettyAddress(address);
const title = chat => f.chatTitle(chat, S.contacts);
const thread = guid => {
  if (!S.threads.has(guid)) S.threads.set(guid, { byGuid: new Map(), done: false, loading: false, loaded: false });
  return S.threads.get(guid);
};
const sorted = guid => [...thread(guid).byGuid.values()].sort(f.byDate);

function isUnread(chat) {
  const last = chat.lastMessage;
  if (!last || last.isFromMe || last.dateRead) return false;
  // Macs leave old messages without a read date, so ignore anything well before this app was installed.
  return last.dateCreated > Math.max(S.seen[chat.guid] ?? 0, S.firstRun - 2 * 86_400_000);
}

let toastTimer;
function toast(message) {
  document.querySelector('.toast')?.remove();
  document.body.append(h('div', { class: 'toast glass', role: 'alert' }, message));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => document.querySelector('.toast')?.remove(), 5000);
}
const attempt = promise => promise.catch(error => toast(error.message));

// ---------- looks ----------

const personLook = () => { const chat = S.chats.get(S.active); return chat && S.looks.people[lookKey(chat)]; };
const lookFor = scope => resolveLook(S.photos, S.looks.everyone, scope === 'person' ? personLook() : null);

function applyLook() {
  const look = lookFor(S.customizing ?? 'person');
  document.body.dataset.theme = look.theme;
  document.body.dataset.backdrop = isLight(look) ? 'light' : 'dark';
  document.body.toggleAttribute('data-busy', isBusy(look));
  if (ui.pane) ui.pane.dataset.style = look.style;
  scene.show({ ...look, tones: effectTones(look) });
  keepPinned(); // message styles differ in height
}

function saveLook(scope, change) {
  const people = { ...S.looks.people };
  let { everyone } = S.looks;
  if (scope === 'everyone') {
    // A new theme, or a reset, starts from that theme's own background, style and effect.
    if (!change || change.theme) everyone = { theme: change?.theme ?? everyone.theme };
    else everyone = { ...everyone, ...change };
  }
  else {
    const key = lookKey(S.chats.get(S.active));
    if (change) people[key] = { ...people[key], ...change };
    else delete people[key];
  }
  S.looks = { everyone, people };
  store('looks', S.looks);
  applyLook();
}

function customize(scope) {
  closeCustomize();
  const chat = S.chats.get(S.active);
  S.customizing = chat ? scope : 'everyone';
  ui.panel = appearancePanel({
    top: trafficLights(), person: chat ? title(chat) : null, scope: S.customizing, photos: () => S.photos,
    read: lookFor, write: saveLook, reset: which => saveLook(which, null),
    isCustomized: which => Object.keys((which === 'person' ? personLook() : S.looks.everyone) ?? {}).some(key => key !== 'theme'),
    onScope: which => { S.customizing = which; applyLook(); },
    addPhoto: async bytes => { const id = await api.addBackground(bytes); S.photos = [...S.photos, id]; return id; },
    removePhoto: async id => {
      await api.removeBackground(id);
      S.photos = S.photos.filter(photo => photo !== id);
      S.looks = withoutPhoto(S.looks, id);
      store('looks', S.looks);
      applyLook();
    },
    onError: toast, onClose: closeCustomize, onDisconnect: signOut,
  });
  ui.shell.classList.add('customizing');
  ui.shell.append(ui.panel);
  applyLook();
  ui.panel.querySelector('.done').focus();
}

function closeCustomize() {
  if (!S.customizing) return;
  S.customizing = null;
  ui.panel?.remove();
  ui.shell?.classList.remove('customizing');
  applyLook();
}

// ---------- avatars ----------

function personAvatar(address) {
  const contact = person(address);
  if (contact?.avatar) return h('span', { class: 'avatar' }, h('img', { src: `data:image/jpeg;base64,${contact.avatar}`, alt: '' }));
  const letters = f.initials(contact?.name);
  return h('span', { class: `avatar ${letters ? '' : 'nobody'}` }, letters);
}

function chatAvatar(chat) {
  const people = chat.participants ?? [];
  if (!f.isGroup(chat)) return personAvatar(people[0]?.address ?? chat.chatIdentifier);
  const cluster = h('span', { class: `avatar cluster n${Math.min(people.length, 4)}` }, people.slice(0, 4).map(p => personAvatar(p.address)));
  const photo = h('img', { class: 'group-photo', alt: '', src: `bb://icon/${encodeURIComponent(chat.guid)}`, onerror: () => photo.remove(), onload: () => cluster.classList.add('has-photo') });
  cluster.append(photo);
  return cluster;
}

// ---------- sidebar ----------

function trafficLights() {
  if (api.platform === 'darwin') return h('div', { class: 'lights native' });
  const light = (action, label) => h('button', { class: `light ${action}`, 'aria-label': label, title: label, onclick: () => api.window(action) });
  return h('div', { class: 'lights' }, light('close', 'Close'), light('minimize', 'Minimize'), light('zoom', 'Zoom'));
}

let shown = []; // conversations in the order the sidebar shows them

/** Opens the conversation `step` places above (-1) or below (1) the open one in the sidebar. */
function stepChat(step) {
  if (!shown.length) return;
  const at = shown.indexOf(S.active);
  const next = shown[at < 0 ? (step > 0 ? 0 : shown.length - 1) : Math.min(Math.max(at + step, 0), shown.length - 1)];
  if (next === S.active) return;
  openChat(next);
  document.querySelector('.sidebar .selected')?.scrollIntoView({ block: 'nearest' });
}

function renderSidebar() {
  const query = S.search.trim().toLowerCase();
  const digits = query.replace(/\D/g, '');
  let chats = [...S.chats.values()].filter(chat => chat.lastMessage)
    .sort((a, b) => b.lastMessage.dateCreated - a.lastMessage.dateCreated);
  if (query) {
    chats = chats.filter(chat => title(chat).toLowerCase().includes(query)
      || f.previewText(chat.lastMessage).toLowerCase().includes(query)
      || chat.participants?.some(p => nameOf(p.address).toLowerCase().includes(query) || (digits.length > 2 && p.address.replace(/\D/g, '').includes(digits))));
  }
  const pinned = query ? [] : S.pins.map(guid => S.chats.get(guid)).filter(chat => chat?.lastMessage);
  const rest = query ? chats : chats.filter(chat => !S.pins.includes(chat.guid));
  const contactsSig = S.contacts.size;
  shown = [...pinned, ...rest].map(chat => chat.guid);

  ui.pins.hidden = !pinned.length;
  reconcile(ui.pins, pinned.map(chat => ({
    key: chat.guid,
    sig: JSON.stringify([title(chat), contactsSig, chat.guid === S.active, isUnread(chat), S.typing.has(chat.guid), chat.participants?.length, chat.iconVersion]),
    build: () => h('button', {
      class: `pin ${chat.guid === S.active ? 'selected' : ''}`, onclick: () => openChat(chat.guid), oncontextmenu: event => chatMenu(event, chat),
    }, h('span', { class: 'pin-avatar' }, chatAvatar(chat), S.typing.has(chat.guid) && typingDots()),
    h('span', { class: 'pin-name' }, isUnread(chat) && h('i', { class: 'dot', title: 'Unread' }), f.isGroup(chat) ? title(chat) : firstNameOf(chat.participants?.[0]?.address ?? chat.chatIdentifier))),
  })));

  reconcile(ui.list, rest.map(chat => {
    const preview = f.previewText(chat.lastMessage);
    const time = f.listTime(chat.lastMessage.dateCreated);
    const unread = isUnread(chat);
    return {
      key: chat.guid,
      sig: JSON.stringify([title(chat), preview, time, unread, chat.guid === S.active, contactsSig, chat.participants?.length, S.typing.has(chat.guid), chat.iconVersion]),
      build: () => h('button', {
        class: `chat ${chat.guid === S.active ? 'selected' : ''}`, onclick: () => openChat(chat.guid), oncontextmenu: event => chatMenu(event, chat),
      }, h('i', { class: unread ? 'dot' : 'dot off', title: unread ? 'Unread' : '' }), chatAvatar(chat),
      h('span', { class: 'chat-text' },
        h('span', { class: 'chat-top' }, h('b', {}, title(chat)), h('time', {}, time)),
        S.typing.has(chat.guid) ? typingDots() : h('span', { class: 'chat-preview' }, preview))),
    };
  }));
  ui.listNote.textContent = S.loading ? 'Loading your conversations…' : query && !chats.length ? `No results for “${S.search.trim()}”` : !S.chats.size ? 'No conversations yet' : '';
  ui.listNote.hidden = !ui.listNote.textContent;
}

function chatMenu(event, chat) {
  event.preventDefault();
  const isPinned = S.pins.includes(chat.guid);
  popMenu(event.clientX, event.clientY, [{
    label: isPinned ? 'Unpin' : 'Pin',
    run: () => {
      S.pins = isPinned ? S.pins.filter(guid => guid !== chat.guid) : [...S.pins, chat.guid].slice(-9);
      store('pins', S.pins);
      renderSidebar();
    },
  }, { label: 'Change Look…', run: () => { if (S.active !== chat.guid) openChat(chat.guid); customize('person'); } }]);
}

function closeMenu() { document.querySelector('.menu-layer')?.remove(); }
function popMenu(x, y, items, header) {
  closeMenu();
  const menu = h('div', { class: 'menu glass', role: 'menu' }, header, items.map(item => h('button', {
    role: 'menuitem', class: item.danger ? 'danger' : '', onclick: () => { closeMenu(); item.run(); },
  }, item.label)));
  const layer = h('div', { class: 'menu-layer', onmousedown: e => e.target === layer && closeMenu(), oncontextmenu: e => { e.preventDefault(); closeMenu(); } }, menu);
  document.body.append(layer);
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8))}px`;
  menu.querySelector('button')?.focus({ preventScroll: true });
}

// ---------- transcript ----------

const typingDots = () => h('span', { class: 'typing', 'aria-label': 'Typing' }, h('i'), h('i'), h('i'));

const TAPBACK_LABEL = { love: 'Love', like: 'Like', dislike: 'Dislike', laugh: 'Laugh', emphasize: 'Emphasize', question: 'Question' };
const TAPBACK_GLYPH = { like: '👍', dislike: '👎', laugh: 'HA\nHA', emphasize: '!!', question: '?' };
const tapbackGlyph = (type, emoji) => h('span', { class: `glyph ${type}` }, emoji ?? (type === 'love' ? icon('heart') : TAPBACK_GLYPH[type]));

function reactionBadges(row) {
  if (!row.reactions.length) return null;
  const kinds = [...new Map(row.reactions.map(r => [r.emoji ?? r.type, r])).values()].slice(-3);
  const who = row.reactions.map(r => (r.isFromMe ? 'You' : nameOf(r.sender))).join(', ');
  return h('span', { class: 'badges', title: who }, kinds.map(r => h('span', { class: `badge ${r.isFromMe ? 'mine' : ''}` }, tapbackGlyph(r.type, r.emoji))));
}

function attachmentView(attachment) {
  const kind = attachment.mimeType?.split('/')[0];
  const local = attachment.localUrl;
  const base = `bb://attachment/${encodeURIComponent(attachment.guid)}`;
  const src = local ?? base;
  const save = () => attempt(api.saveAttachment({ guid: attachment.guid, name: attachment.transferName }));
  const fileCard = () => h('button', { class: 'file', onclick: local ? null : save, title: 'Save' }, icon('file'),
    h('span', {}, h('b', {}, attachment.transferName ?? 'Attachment'), h('small', {}, fileSize(attachment.totalBytes))));
  const size = el => {
    if (attachment.width > 0 && attachment.height > 0) {
      const scale = Math.min(1, 300 / attachment.width, 380 / attachment.height);
      el.width = Math.round(attachment.width * scale);
      el.height = Math.round(attachment.height * scale);
    }
    return el;
  };
  if (kind === 'image') {
    const thumb = !local && attachment.width > 900 && attachment.mimeType !== 'image/gif' ? `${base}?w=800` : src;
    const img = size(h('img', { class: 'media', src: thumb, alt: attachment.transferName ?? 'Photo', onclick: () => lightbox(src, attachment), onload: keepPinned }));
    img.addEventListener('error', () => img.replaceWith(fileCard()));
    return img;
  }
  if (kind === 'video') {
    const video = size(h('video', { class: 'media', src, controls: true, preload: 'metadata', onloadedmetadata: keepPinned }));
    video.addEventListener('error', () => video.replaceWith(fileCard()));
    return video;
  }
  if (kind === 'audio') return h('audio', { src, controls: true, preload: 'metadata' });
  return fileCard();
}

function fileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1000) return `${bytes} bytes`;
  const unit = bytes > 1e6 ? [1e6, 'MB'] : [1e3, 'KB'];
  return `${(bytes / unit[0]).toFixed(bytes > 1e6 ? 1 : 0)} ${unit[1]}`;
}

function lightbox(src, attachment) {
  const close = () => { layer.remove(); removeEventListener('keydown', onKey, true); };
  const onKey = event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } };
  const layer = h('div', { class: 'lightbox', onclick: close }, h('img', { src, alt: attachment.transferName ?? 'Photo' }),
    !attachment.localUrl && h('button', { class: 'round glass', title: 'Save', 'aria-label': 'Save', onclick: e => { e.stopPropagation(); attempt(api.saveAttachment({ guid: attachment.guid, name: attachment.transferName })); } }, icon('save')));
  document.body.append(layer);
  addEventListener('keydown', onKey, true);
}

const linked = text => f.splitLinks(text).map(part => (part.url
  ? h('a', { href: part.url, onclick: e => { e.preventDefault(); attempt(api.openExternal(part.url)); } }, part.text) : part.text));

function eventText(message) {
  const actor = message.isFromMe ? 'You' : nameOf(message.handle?.address);
  if (f.isUnsent(message)) return `${actor} unsent a message`;
  if (message.itemType === 2) return message.groupTitle ? `${actor} named the conversation “${message.groupTitle}”` : `${actor} removed the name from the conversation`;
  if (message.itemType === 1) return message.groupActionType === 1 ? `${actor} removed someone from the conversation` : `${actor} added someone to the conversation`;
  return message.groupActionType === 1 ? `${actor} changed the group photo` : message.groupActionType === 2 ? `${actor} removed the group photo` : `${actor} left the conversation`;
}

function messageRow(row, chat, replyTo) {
  const { message } = row;
  const mine = message.isFromMe;
  const text = f.cleanText(message);
  const files = f.visibleAttachments(message);
  const jumbo = !files.length && f.isJumbo(text);
  const green = f.isGreen(message, chat);
  const group = f.isGroup(chat) && !mine;
  const openMenu = event => { event.preventDefault(); messageMenu(event, message, chat, row); };
  const body = h('div', { class: 'stack' });
  if (group && row.first) body.append(h('span', { class: 'sender' }, nameOf(message.handle?.address)));
  if (message.threadOriginatorGuid) {
    body.append(h('button', { class: 'quoted', onclick: () => jumpTo(message.threadOriginatorGuid) },
      replyTo ? f.previewText(replyTo) : 'Replied to an earlier message'));
  }
  files.forEach((attachment, i) => body.append(h('div', { class: 'part', oncontextmenu: openMenu }, attachmentView(attachment), !text && i === files.length - 1 && reactionBadges(row))));
  const label = text || (!files.length && message.balloonBundleId ? 'iMessage app message. Open it on your Mac.' : '');
  if (label || message.subject) {
    body.append(h('div', { class: 'part', oncontextmenu: openMenu, ondblclick: openMenu },
      h('div', { class: jumbo ? 'jumbo' : `bubble ${row.tail ? 'tail' : ''}` }, message.subject && h('b', { class: 'subject' }, message.subject), linked(label)), reactionBadges(row)));
  }
  if (message.dateEdited && !message.dateRetracted) body.append(h('span', { class: 'status' }, 'Edited'));
  if (message.failed || message.error) {
    body.append(h('span', { class: 'status failed' }, 'Not Delivered'));
  } else if (row.status === 'read') {
    const { day, time } = f.separatorTime(message.dateRead);
    body.append(h('span', { class: 'status' }, h('b', {}, 'Read '), day === 'Today' ? time : day));
  } else if (row.status === 'delivered') {
    body.append(h('span', { class: 'status' }, h('b', {}, 'Delivered')));
  }
  return h('div', { class: `row ${mine ? 'mine' : 'theirs'} ${green ? 'green' : ''} ${row.first ? 'first' : ''} ${message.pending ? 'pending' : ''} ${row.reactions.length ? 'reacted' : ''}`, 'data-from': mine ? 'You' : firstNameOf(message.handle?.address) },
    group && h('span', { class: 'gutter' }, row.tail && personAvatar(message.handle?.address)), body,
    !!(message.failed || message.error) && h('button', { class: 'retry', title: 'Not delivered', 'aria-label': 'Not delivered', onclick: event => failureMenu(event, chat, message) }, '!'));
}

let pinnedToEnd = true;
const keepPinned = () => { if (pinnedToEnd && ui.transcript) ui.transcript.scrollTop = ui.transcript.scrollHeight; };

function renderTranscript({ toEnd = false } = {}) {
  const chat = S.chats.get(S.active);
  if (!chat) return;
  const state = thread(chat.guid);
  const box = ui.transcript;
  const fromEnd = box.scrollHeight - box.scrollTop;
  const stick = toEnd || pinnedToEnd;
  const rows = f.buildRows(sorted(chat.guid));
  const items = rows.map(row => {
    if (row.kind === 'time') {
      const { day, time } = f.separatorTime(row.date);
      return { key: row.key, sig: day + time, build: () => h('div', { class: 'separator' }, h('b', {}, day), ` ${time}`) };
    }
    if (row.kind === 'event') {
      const text = eventText(row.message);
      return { key: row.key, sig: text, build: () => h('div', { class: 'separator' }, text) };
    }
    const m = row.message;
    const replyTo = m.threadOriginatorGuid && state.byGuid.get(m.threadOriginatorGuid);
    return {
      key: row.key,
      sig: JSON.stringify([m.text, m.attachments?.map(a => a.guid), row.first, row.tail, row.status, row.reactions, m.pending, m.failed, m.error, m.dateEdited, m.dateRead, !!replyTo, S.contacts.size]),
      build: () => messageRow(row, chat, replyTo),
    };
  });
  const note = state.loading ? 'Loading…' : state.error ?? (!rows.length && state.loaded ? 'No messages here yet' : '');
  if (note) items.unshift({ key: 'note', sig: note, build: () => h('div', { class: 'separator' }, note) });
  if (S.typing.has(chat.guid)) items.push({ key: 'typing', sig: '', build: () => h('div', { class: 'row theirs first', 'data-from': f.isGroup(chat) ? '' : firstNameOf(chat.participants?.[0]?.address ?? chat.chatIdentifier) }, h('div', { class: 'bubble tail' }, typingDots())) });
  reconcile(ui.messages, items);
  box.scrollTop = stick ? box.scrollHeight : box.scrollHeight - fromEnd;
  if (stick) pinnedToEnd = true;
}

function jumpTo(guid) {
  const el = ui.messages.querySelector(`[data-key="${CSS.escape(guid)}"]`);
  if (!el) return toast('Scroll up to load the original message.');
  pinnedToEnd = false;
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1400);
}

function messageMenu(event, message, chat, row) {
  const text = f.cleanText(message);
  const items = [];
  const sent = !message.pending && !message.failed;
  let bar = null;
  if (canPrivate() && sent) {
    const mine = row.reactions.find(r => r.isFromMe)?.type;
    bar = h('div', { class: 'tapbacks' }, f.REACTIONS.map(type => h('button', {
      class: mine === type ? 'on' : '', title: TAPBACK_LABEL[type], 'aria-label': TAPBACK_LABEL[type],
      onclick: () => {
        closeMenu();
        attempt(api.react({ chatGuid: chat.guid, messageGuid: message.guid, reaction: mine === type ? `-${type}` : type }).then(result => receive(chat.guid, result)));
      },
    }, tapbackGlyph(type))));
    items.push({ label: 'Reply', run: () => { S.reply = message; S.editing = null; renderComposer(); ui.input.focus(); } });
    const age = Date.now() - message.dateCreated;
    if (message.isFromMe && text && age < 15 * 60_000) items.push({ label: 'Edit', run: () => startEdit(message) });
    if (message.isFromMe && age < 2 * 60_000) items.push({ label: 'Undo Send', run: () => attempt(api.unsend(message.guid).then(result => receive(chat.guid, result))) });
  }
  if (text) items.push({ label: 'Copy', run: () => attempt(api.copy(text)) });
  for (const attachment of f.visibleAttachments(message)) {
    if (!attachment.localUrl) items.push({ label: `Save “${attachment.transferName}”`, run: () => attempt(api.saveAttachment({ guid: attachment.guid, name: attachment.transferName })) });
  }
  if (items.length) popMenu(event.clientX, event.clientY, items, bar);
}

function startEdit(message) {
  S.editing = message;
  S.reply = null;
  ui.input.value = f.cleanText(message);
  renderComposer();
  ui.input.focus();
}

// ---------- loading and live updates ----------

async function loadChats() {
  const chats = await api.chats();
  const known = S.chats;
  S.chats = new Map(chats.map(chat => [chat.guid, { ...chat, iconVersion: known.get(chat.guid)?.iconVersion }]));
  S.loading = false;
  renderSidebar();
}

async function loadMessages(guid, { older = false } = {}) {
  const state = thread(guid);
  if (state.loading || (older && state.done)) return;
  state.loading = true;
  state.error = undefined;
  if (guid === S.active) renderTranscript();
  try {
    const oldest = older ? sorted(guid)[0]?.dateCreated : undefined;
    const before = state.byGuid.size;
    const page = await api.messages(guid, oldest);
    for (const message of page) state.byGuid.set(message.guid, message);
    if (older || !before) state.done = page.length < 50 || state.byGuid.size === before;
    state.loaded = true;
  } catch (error) {
    state.error = `Couldn't load messages. ${error.message}`;
  }
  state.loading = false;
  if (guid === S.active) renderTranscript();
}

function openChat(guid) {
  if (S.active && ui.input) S.drafts.set(S.active, ui.input.value);
  stopTyping();
  if (S.editing) S.drafts.delete(S.active);
  closeCustomize();
  Object.assign(S, { active: guid, composing: null, reply: null, editing: null, files: [] });
  pinnedToEnd = true;
  renderSidebar();
  renderPane();
  ui.input.value = S.drafts.get(guid) ?? '';
  renderComposer();
  if (!thread(guid).loaded) loadMessages(guid);
  markSeen(guid);
  ui.input.focus();
}

function markSeen(guid) {
  const chat = S.chats.get(guid);
  if (!chat?.lastMessage || !isUnread(chat)) return;
  S.seen[guid] = chat.lastMessage.dateCreated;
  store('seen', S.seen);
  renderSidebar();
  if (canPrivate()) api.markRead(guid).catch(() => {}); // the local dot is already cleared; the Mac just stays unread
}

/** Puts a message from the server into its conversation, replacing the optimistic copy if it's ours. */
function receive(guid, message) {
  const chat = S.chats.get(guid);
  if (!chat || !message) return;
  const state = thread(guid);
  const pending = f.matchPending([...state.byGuid.values()], message);
  if (pending && pending.guid !== message.guid) {
    state.byGuid.delete(pending.guid);
    for (const a of pending.attachments ?? []) if (a.localUrl) URL.revokeObjectURL(a.localUrl);
  }
  state.byGuid.set(message.guid, { ...state.byGuid.get(message.guid), ...message });
  if (!chat.lastMessage || message.dateCreated >= chat.lastMessage.dateCreated || chat.lastMessage.guid === message.guid || chat.lastMessage.guid === pending?.guid) {
    chat.lastMessage = state.byGuid.get(message.guid);
  }
  renderSidebar();
  if (guid === S.active) renderTranscript();
}

const loadingChats = new Map();
async function ensureChat(guid) {
  if (S.chats.has(guid)) return;
  if (!loadingChats.has(guid)) loadingChats.set(guid, api.chat(guid).then(chat => S.chats.set(guid, chat)).finally(() => loadingChats.delete(guid)));
  await loadingChats.get(guid);
}

async function onMessage(message, isNew) {
  const guid = message.chats?.[0]?.guid;
  if (!guid) return;
  await ensureChat(guid);
  const known = thread(guid).byGuid.has(message.guid);
  if (!message.isFromMe) S.typing.delete(guid);
  receive(guid, message);
  const watching = guid === S.active && document.hasFocus();
  if (watching) markSeen(guid);
  if (isNew && !known && !message.isFromMe && !watching && !message.itemType && Date.now() - message.dateCreated < 10 * 60_000) {
    const chat = S.chats.get(guid);
    const sender = nameOf(message.handle?.address);
    api.notify({ title: f.isGroup(chat) ? `${sender} in ${title(chat)}` : title(chat), body: f.previewText(message), chatGuid: guid });
  }
}

async function refreshChat(guid) {
  const version = (S.chats.get(guid)?.iconVersion ?? 0) + 1;
  S.chats.set(guid, { ...await api.chat(guid), iconVersion: version });
  renderSidebar();
  if (guid === S.active) renderHeader();
}

/** The Private API can come and go while we're connected, for example when Messages restarts on the Mac. */
async function refreshInfo() {
  const before = S.info;
  if (!before || !S.online) return;
  const info = await api.info().catch(() => null); // the status events already report an unreachable server
  if (info && S.info === before) S.info = info;
}

let wasOffline = false;
async function onStatus(status) {
  S.online = status === 'connected';
  if (ui.banner) ui.banner.hidden = S.online;
  if (!S.online) { wasOffline = true; return; }
  refreshInfo();
  if (!wasOffline) return;
  wasOffline = false;
  // Anything could have happened while we were away, so refetch rather than trusting what's cached.
  for (const guid of S.threads.keys()) if (guid !== S.active) S.threads.delete(guid);
  S.typing.clear();
  await attempt(loadChats());
  if (S.active) await loadMessages(S.active);
  if (S.active && document.hasFocus()) markSeen(S.active);
}

api.on((name, payload) => {
  if (name === 'status') return onStatus(payload);
  if (name === 'not-remembered') return toast("Your password wasn't saved, because this computer has no keyring like KWallet turned on.");
  if (name === 'open-chat') return S.chats.has(payload) && openChat(payload);
  if (!S.info) return undefined;
  if (name === 'new-message') return attempt(onMessage(payload, true));
  if (name === 'updated-message' || name === 'message-send-error') return attempt(onMessage(payload, false));
  if (name === 'typing-indicator') {
    clearTimeout(S.typing.get(payload.guid));
    if (payload.display) S.typing.set(payload.guid, setTimeout(() => { S.typing.delete(payload.guid); renderSidebar(); renderTranscript(); }, 60_000));
    else S.typing.delete(payload.guid);
    renderSidebar();
    return payload.guid === S.active && renderTranscript();
  }
  if (name === 'chat-read-status-changed') {
    const chat = S.chats.get(payload.chatGuid);
    if (chat?.lastMessage && payload.read) { S.seen[chat.guid] = chat.lastMessage.dateCreated; store('seen', S.seen); renderSidebar(); }
    return undefined;
  }
  const guid = payload?.chats?.[0]?.guid; // group renamed, people added or removed, photo changed
  if (guid) attempt(onMessage(payload, false).then(() => refreshChat(guid)));
  return undefined;
});

// ---------- sending ----------

function addPending(chat, fields) {
  const last = sorted(chat.guid).at(-1)?.dateCreated ?? 0;
  const message = { guid: `temp-${crypto.randomUUID()}`, isFromMe: true, pending: true, dateCreated: Math.max(Date.now(), last + 1), attachments: [], text: '', handle: chat.lastMessage?.handle, ...fields };
  pinnedToEnd = true;
  receive(chat.guid, message);
  return message;
}

async function deliver(chat, pending, request) {
  try {
    receive(chat.guid, { ...await request, tempGuid: pending.guid });
  } catch (error) {
    const current = thread(chat.guid).byGuid.get(pending.guid);
    if (!current) return; // it already arrived over the live connection
    Object.assign(current, { pending: false, failed: true, reason: error.message });
    if (chat.guid === S.active) renderTranscript();
  }
}

function sendText(chat, text, replyTo) {
  const pending = addPending(chat, { text, threadOriginatorGuid: replyTo });
  return deliver(chat, pending, api.sendText({ chatGuid: chat.guid, tempGuid: pending.guid, message: text, replyTo, privateApi: canPrivate() }));
}

async function sendFile(chat, file) {
  const attachment = { guid: crypto.randomUUID(), transferName: file.name, mimeType: file.type, totalBytes: file.size, localUrl: URL.createObjectURL(file) };
  const pending = addPending(chat, { attachments: [attachment], file });
  const bytes = await file.arrayBuffer();
  return deliver(chat, pending, api.sendAttachment({ chatGuid: chat.guid, tempGuid: pending.guid, name: file.name, type: file.type, bytes, privateApi: canPrivate() }));
}

function failureMenu(event, chat, message) {
  const reason = message.reason ?? 'Your Mac reported that this message failed. Check Messages there.';
  popMenu(event.clientX - 200, event.clientY - 90, message.failed ? [{ label: 'Try Again', run: () => retry(chat, message) }] : [], h('p', { class: 'reason' }, reason));
}

function retry(chat, message) {
  thread(chat.guid).byGuid.delete(message.guid);
  return message.file ? sendFile(chat, message.file) : sendText(chat, message.text, message.threadOriginatorGuid);
}

async function submit() {
  const text = ui.input.value.trim();
  if (S.composing) return startConversation(text);
  const chat = S.chats.get(S.active);
  if (!chat || (!text && !S.files.length)) return undefined;
  const { files, reply, editing } = S;
  Object.assign(S, { files: [], reply: null, editing: null });
  ui.input.value = '';
  S.drafts.delete(chat.guid);
  stopTyping();
  renderComposer();
  if (editing) {
    if (text !== f.cleanText(editing)) await attempt(api.edit({ messageGuid: editing.guid, text }).then(result => receive(chat.guid, result)));
    return undefined;
  }
  for (const file of files) await sendFile(chat, file); // one at a time keeps them in order
  if (text) await sendText(chat, text, reply?.guid);
  return undefined;
}

let typingTimer, typingIn = null;
function noteTyping() {
  if (!canPrivate() || !S.active || S.composing || S.editing) return;
  if (!ui.input.value) return stopTyping();
  if (typingIn !== S.active) { typingIn = S.active; api.typing(typingIn, true).catch(() => {}); }
  clearTimeout(typingTimer);
  typingTimer = setTimeout(stopTyping, 6000);
}
function stopTyping() {
  clearTimeout(typingTimer);
  if (typingIn) api.typing(typingIn, false).catch(() => {});
  typingIn = null;
}

function addFiles(list) {
  if (S.composing) return toast('Send a text first to start the conversation, then add files.');
  for (const file of list) {
    if (file.size > MAX_FILE) toast(`“${file.name}” is over 100 MB, which is too big to send.`);
    else if (file.size) S.files.push(file);
  }
  renderComposer();
  return ui.input.focus();
}

// ---------- new conversations ----------

const validAddress = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^\+?[\d\s().-]{5,}$/.test(value);

function compose() {
  if (S.active && ui.input) S.drafts.set(S.active, ui.input.value);
  stopTyping();
  closeCustomize();
  Object.assign(S, { active: null, composing: { people: [] }, reply: null, editing: null, files: [] });
  renderSidebar();
  renderPane();
  renderComposer();
  ui.to.focus();
}

function renderRecipients() {
  ui.chips.replaceChildren(...S.composing.people.map(address => h('button', {
    class: 'chip', title: 'Remove', onclick: () => { S.composing.people = S.composing.people.filter(a => a !== address); renderRecipients(); ui.to.focus(); },
  }, nameOf(address))));
  const query = ui.to.value.trim().toLowerCase();
  const matches = !query ? [] : [...new Set(S.contacts.values())].filter(c => c.name.toLowerCase().includes(query) || c.addresses.some(a => a.toLowerCase().includes(query))).slice(0, 6);
  const options = matches.flatMap(contact => contact.addresses.map(address => h('button', { onclick: () => addRecipient(address) }, personAvatar(address), h('span', {}, h('b', {}, contact.name), h('small', {}, f.prettyAddress(address))))));
  ui.suggestions.replaceChildren(...options);
  ui.suggestions.hidden = !options.length;
}

function addRecipient(value) {
  const address = value.includes('@') ? value.trim() : value.replace(/[^\d+]/g, '');
  if (!S.composing.people.some(a => f.addressKey(a) === f.addressKey(address))) S.composing.people.push(address);
  ui.to.value = '';
  renderRecipients();
  ui.to.focus();
}

function commitTyped() {
  const value = ui.to.value.trim();
  if (!value) return true;
  if (validAddress(value)) { addRecipient(value); return true; }
  const first = ui.suggestions.querySelector('button');
  if (first) { first.click(); return true; }
  toast('Enter a phone number, an email address, or a contact name.');
  return false;
}

async function startConversation(text) {
  if (!commitTyped()) return;
  const { people } = S.composing;
  if (!people.length) { toast('Add someone to send this to.'); return; }
  if (!text) return;
  const keys = people.map(f.addressKey).sort().join();
  const existing = [...S.chats.values()].filter(chat => chat.participants?.map(p => f.addressKey(p.address)).sort().join() === keys)
    .sort((a, b) => (b.lastMessage?.dateCreated ?? 0) - (a.lastMessage?.dateCreated ?? 0))[0];
  if (existing) {
    openChat(existing.guid);
    sendText(existing, text);
    return;
  }
  if (people.length > 1 && !canPrivate()) { toast('Starting a new group needs the Private API turned on in BlueBubbles.'); return; }
  ui.input.disabled = true;
  try {
    const { messages, ...chat } = await api.createChat({ addresses: people, message: text, tempGuid: `temp-${crypto.randomUUID()}`, privateApi: canPrivate() });
    if (!S.chats.has(chat.guid)) S.chats.set(chat.guid, { ...chat, lastMessage: messages?.[0] });
    ui.input.value = '';
    openChat(chat.guid);
  } catch (error) {
    ui.input.disabled = false;
    toast(error.message);
  }
}

// ---------- conversation pane ----------

function renderHeader() {
  const chat = S.chats.get(S.active);
  ui.header.replaceChildren(h('button', { class: 'who', title: 'Details', onclick: event => showDetails(event.currentTarget, chat) },
    chatAvatar(chat), h('span', { class: 'who-name glass' }, h('span', {}, title(chat)), icon('chevron'))));
}

function showDetails(anchor, chat) {
  const box = anchor.getBoundingClientRect();
  const people = (chat.participants?.length ? chat.participants : [{ address: chat.chatIdentifier }]).map(p => h('div', { class: 'detail' }, personAvatar(p.address),
    h('span', {}, h('b', {}, nameOf(p.address)), h('small', {}, f.prettyAddress(p.address)))));
  popMenu(box.left + box.width / 2 - 140, box.bottom + 6, [{ label: 'Change Look…', run: () => customize('person') }], h('div', { class: 'details' }, people));
}

function renderPane() {
  applyLook();
  if (!S.active && !S.composing) {
    ui = { ...ui, input: null };
    ui.pane.replaceChildren(h('div', { class: 'drag' }), h('div', { class: 'empty' }, 'No Conversation Selected'));
    return;
  }
  ui.header = h('header', { class: S.composing ? 'compose-to' : 'header' });
  ui.messages = h('div', { class: 'messages' });
  ui.transcript = h('div', {
    class: 'transcript',
    onscroll: () => {
      const box = ui.transcript;
      pinnedToEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      if (box.scrollTop < 400 && S.active && thread(S.active).loaded && !thread(S.active).error) loadMessages(S.active, { older: true });
    },
  }, ui.messages);
  ui.input = h('textarea', {
    rows: 1, 'aria-label': 'Message',
    oninput: () => { renderComposer(); noteTyping(); },
    onkeydown: event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); submit(); }
      if (event.key === 'Escape' && (S.reply || S.editing)) { if (S.editing) ui.input.value = ''; S.reply = S.editing = null; renderComposer(); }
    },
    onpaste: event => { if (event.clipboardData.files.length) { event.preventDefault(); addFiles(event.clipboardData.files); } },
  });
  const picker = h('input', { type: 'file', multiple: true, hidden: true, onchange: () => { addFiles(picker.files); picker.value = ''; } });
  ui.context = h('div', { class: 'context' });
  ui.attachments = h('div', { class: 'chosen' });
  ui.send = h('button', { class: 'send', 'aria-label': 'Send', title: 'Send', onclick: submit }, icon('send'));
  ui.footer = h('footer', { class: 'composer' }, picker,
    h('button', { class: 'round glass', 'aria-label': 'Add a file', title: 'Add a file', onclick: () => picker.click() }, icon('plus')),
    h('div', { class: 'field glass' }, ui.context, ui.attachments, h('div', { class: 'field-row' }, ui.input,
      h('button', { class: 'emoji', 'aria-label': 'Emoji', title: 'Emoji', onclick: emojiMenu }, icon('smile')), ui.send)));
  ui.pane.replaceChildren(ui.transcript, ui.header, ui.footer);

  if (S.composing) {
    ui.chips = h('span', { class: 'chips' });
    ui.suggestions = h('div', { class: 'suggestions glass', hidden: true });
    ui.to = h('input', {
      type: 'text', 'aria-label': 'To', spellcheck: false, oninput: renderRecipients,
      onkeydown: event => {
        if (['Enter', ',', 'Tab'].includes(event.key) && ui.to.value.trim()) { event.preventDefault(); commitTyped(); }
        else if (event.key === 'Enter') ui.input.focus();
        if (event.key === 'Backspace' && !ui.to.value) { S.composing.people.pop(); renderRecipients(); }
      },
    });
    ui.header.append(h('div', { class: 'to glass' }, h('label', {}, 'To:'), ui.chips, ui.to), ui.suggestions);
  } else {
    renderHeader();
    renderTranscript({ toEnd: true });
  }
}

function renderComposer() {
  if (!ui.input) return;
  const chat = S.chats.get(S.active);
  ui.input.placeholder = chat && f.isGreen(chat.lastMessage, chat) ? 'Text Message' : 'iMessage';
  ui.input.style.height = 'auto';
  ui.input.style.height = `${Math.min(ui.input.scrollHeight, 160)}px`;
  ui.send.hidden = !ui.input.value.trim() && !S.files.length;
  ui.send.classList.toggle('green', !!chat && f.isGreen(chat.lastMessage, chat));
  const about = S.editing ? 'Editing message' : S.reply ? `Replying to “${f.previewText(S.reply).slice(0, 80)}”` : '';
  ui.context.replaceChildren(...(about ? [h('span', {}, about), h('button', {
    'aria-label': 'Cancel', title: 'Cancel', onclick: () => { if (S.editing) ui.input.value = ''; S.editing = S.reply = null; renderComposer(); },
  }, icon('close'))] : []));
  ui.attachments.replaceChildren(...S.files.map(file => {
    const remove = h('button', { class: 'remove', 'aria-label': `Remove ${file.name}`, title: 'Remove', onclick: () => { S.files = S.files.filter(x => x !== file); renderComposer(); } }, icon('close'));
    if (!file.type.startsWith('image/')) return h('div', { class: 'chosen-file' }, icon('file'), h('span', {}, file.name), remove);
    const url = URL.createObjectURL(file);
    return h('div', { class: 'chosen-image' }, h('img', { src: url, alt: file.name, onload: () => URL.revokeObjectURL(url) }), remove);
  }));
  ui.transcript.style.paddingBottom = `${ui.footer.offsetHeight + 8}px`;
  keepPinned();
}

const EMOJI = '😀 😂 🤣 😊 😍 🥰 😘 😎 🤩 🥳 😏 🙃 😅 😭 😢 😤 😡 🤯 😱 😴 🤔 🫡 🫠 💀 👍 👎 👏 🙌 🙏 💪 🤝 ✌️ 🫶 ❤️ 🧡 💙 💜 🖤 💔 🔥 ✨ 💯 🎉 👀 🎂 🍕 🍻 ☕ 🏔️ 🌲 ❄️ ⛄ 🌙 ⭐ 🎿 🏂'.split(' ');
function emojiMenu(event) {
  const box = event.currentTarget.getBoundingClientRect();
  popMenu(box.right - 300, box.top - 250, [], h('div', { class: 'emoji-grid' }, EMOJI.map(emoji => h('button', {
    onclick: () => { closeMenu(); ui.input.setRangeText(emoji, ui.input.selectionStart, ui.input.selectionEnd, 'end'); renderComposer(); ui.input.focus(); },
  }, emoji))));
}

// ---------- shell and sign-in ----------

function renderShell() {
  ui = {};
  ui.pins = h('div', { class: 'pins', hidden: true });
  ui.list = h('div', { class: 'list' });
  ui.listNote = h('p', { class: 'list-note' });
  ui.search = h('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search conversations', spellcheck: false, oninput: () => { S.search = ui.search.value; renderSidebar(); } });
  ui.banner = h('div', { class: 'banner', hidden: S.online }, 'Reconnecting to your Mac…');
  ui.pane = h('main', { class: 'pane' });
  ui.shell = h('div', { class: 'shell' },
    h('aside', { class: 'sidebar' },
      h('div', { class: 'sidebar-top' }, trafficLights(), h('div', { class: 'sidebar-buttons' },
        h('button', { class: 'round', 'aria-label': 'Settings', title: 'Settings', onclick: () => customize('everyone') }, icon('settings')),
        h('button', { class: 'round', 'aria-label': 'New message', title: 'New message', onclick: compose }, icon('compose')))),
      h('label', { class: 'search' }, icon('search'), ui.search),
      ui.banner, h('div', { class: 'scroll' }, ui.pins, ui.list, ui.listNote)),
    ui.pane);
  root.replaceChildren(ui.shell);
  scene.setSidebar(true);
  renderSidebar();
  renderPane();
}

async function signOut() {
  if (!confirm('Disconnect from your BlueBubbles server? Your messages stay on your Mac.')) return;
  await api.logout();
  closeCustomize();
  Object.assign(S, { info: null, active: null, composing: null, chats: new Map(), contacts: new Map(), search: '' });
  S.threads.clear();
  S.typing.clear();
  renderLogin();
}

async function enter(info) {
  Object.assign(S, { info, loading: true, online: true });
  wasOffline = false;
  renderShell();
  api.contacts().then(contacts => {
    S.contacts = f.indexContacts(contacts);
    renderSidebar();
    if (S.active) { renderHeader(); renderTranscript(); }
  }).catch(error => toast(`Couldn't load contacts. ${error.message}`));
  try {
    await loadChats();
    const first = [...S.chats.values()].filter(c => c.lastMessage).sort((a, b) => b.lastMessage.dateCreated - a.lastMessage.dateCreated)[0];
    if (first && !S.active && !S.composing) openChat(first.guid);
  } catch (error) {
    S.loading = false;
    renderSidebar();
    toast(`Couldn't load conversations. ${error.message}`);
  }
}

function renderLogin({ url = '', error = '' } = {}) {
  ui = {};
  const address = h('input', { type: 'text', value: url, placeholder: '192.168.1.20:1234', required: true, spellcheck: false, autofocus: true });
  const password = h('input', { type: 'password', placeholder: url ? 'Leave blank to use the saved one' : '', required: !url });
  const problem = h('p', { class: 'problem', role: 'alert' }, error);
  const button = h('button', { class: 'primary', type: 'submit' }, 'Connect');
  root.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'login-bar' }, trafficLights()),
    h('form', {
      class: 'card glass',
      onsubmit: async event => {
        event.preventDefault();
        button.disabled = true;
        button.textContent = 'Connecting…';
        problem.textContent = '';
        try {
          enter(await api.login({ url: address.value.trim(), password: password.value }));
        } catch (e) {
          problem.textContent = e.message;
          button.disabled = false;
          button.textContent = 'Connect';
        }
      },
    }, h('h1', {}, 'Timberline'), h('p', {}, 'Connect to the BlueBubbles server on your Mac.'),
    h('label', {}, 'Server address', address), h('label', {}, 'Server password', password), problem, button)));
  scene.setSidebar(false);
  applyLook();
  address.focus();
}

addEventListener('keydown', event => {
  if (event.key === 'Escape') { if (document.querySelector('.menu-layer')) closeMenu(); else closeCustomize(); }
  if (!(event.ctrlKey || event.metaKey) || !S.info) return;
  if (event.key === ',') { event.preventDefault(); customize('everyone'); }
  // event.code, so the keys work the same on any keyboard layout and with Caps Lock on
  if (event.code === 'KeyN' || event.code === 'KeyT') { event.preventDefault(); compose(); }
  if (event.code === 'KeyF' || event.code === 'KeyL') { event.preventDefault(); ui.search.select(); }
  if (event.code === 'BracketLeft') { event.preventDefault(); stepChat(-1); }
  if (event.code === 'BracketRight') { event.preventDefault(); stepChat(1); }
});
addEventListener('focus', () => { refreshInfo(); if (S.active) markSeen(S.active); });
setInterval(refreshInfo, 30_000);
addEventListener('dragover', event => event.preventDefault());
addEventListener('drop', event => { event.preventDefault(); if (ui.input && event.dataTransfer.files.length) addFiles(event.dataTransfer.files); });
addEventListener('resize', () => renderComposer());
setInterval(() => { if (S.info) renderSidebar(); }, 60_000); // keeps "Yesterday" honest

scene = startScene(document.getElementById('still'), document.getElementById('live'));
S.photos = await api.backgrounds().catch(() => []);
const resumed = await api.resume();
if (resumed.info) enter(resumed.info);
else renderLogin(resumed);
