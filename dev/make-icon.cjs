// Draws build/icon.png. Run with `npm run icon`.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const tree = (x, y, s) => [0, 1, 2].map(i => `<path d="M${x} ${y - s + i * s * 0.24}l${s * (0.17 + i * 0.07)} ${s * 0.42}h-${s * (0.34 + i * 0.14)}z"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0a1536"/><stop offset=".65" stop-color="#2c5596"/><stop offset="1" stop-color="#7fa6dc"/></linearGradient>
<clipPath id="b"><path d="M256 66c116 0 206 76 206 172S372 410 256 410c-27 0-53-4-77-12-24 20-57 34-96 38 18-18 30-41 33-66-41-32-66-80-66-132C50 142 140 66 256 66z"/></clipPath></defs>
<g clip-path="url(#b)"><rect width="512" height="512" fill="url(#s)"/>
<circle cx="356" cy="150" r="27" fill="#f6f8ff"/>${[[130, 150], [190, 112], [250, 140], [300, 100], [420, 215], [100, 215]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#fff"/>`).join('')}
<path d="M20 400 150 240l50 52 86-126 110 150 34-34 80 118z" fill="#43629a"/><path d="m286 166-47 69 28-9 20 24 21-22 34 14zM150 240l-39 48 24-6 16 15 14-19 12 4z" fill="#f2f7ff"/>
<path d="M0 372q130-44 256-12t256-18v180H0z" fill="#dce9fb"/><g fill="#12284d">${tree(128, 376, 92)}${tree(194, 388, 70)}${tree(392, 378, 100)}${tree(330, 386, 62)}</g></g></svg>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false });
  await win.loadURL('about:blank');
  const url = await win.webContents.executeJavaScript(`new Promise(done => { const i = new Image(); i.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(i, 0, 0); done(c.toDataURL()); };
    i.src = ${JSON.stringify(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`)}; })`);
  fs.writeFileSync(path.join(__dirname, '../build/icon.png'), Buffer.from(url.split(',')[1], 'base64'));
  app.quit();
});
