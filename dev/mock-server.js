// A stand-in BlueBubbles server with made-up people, for trying the app without touching real messages.
// Run `npm run mock`, then connect to localhost:4321 with the password "demo".
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { Server } from 'socket.io';

const photo = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#f7a072"/><stop offset=".6" stop-color="#f9d4a8"/><stop offset="1" stop-color="#a7c5e8"/></linearGradient></defs><rect width="640" height="440" fill="url(#s)"/><path d="M0 330 130 170l80 90 120-180 130 190 70-70 110 130v110H0z" fill="#5a6f99"/><path d="m330 80-52 78 30-8 22 22 20-20 34 10z" fill="#fff"/><path d="M0 350q160-60 320-10t320-20v120H0z" fill="#eef3fb"/></svg>`;

export async function startMock({ port = 4321, password = 'demo', privateApi = true, replies = true } = {}) {
  const now = Date.now();
  const minute = 60_000;
  const people = [['Maya', 'Lindqvist', '+14155550101'], ['Theo', 'Barnes', '+14155550102'], ['Priya', 'Raman', '+14155550103'], ['Sam', 'Okafor', 'sam@example.com'], ['Mom', '', '+14155550105']];
  const contacts = people.map(([firstName, lastName, address], id) => ({ id, firstName, lastName, displayName: `${firstName} ${lastName}`.trim(), phoneNumbers: address.includes('@') ? [] : [{ address }], emails: address.includes('@') ? [{ address }] : [], avatar: '' }));
  let row = 0;
  const chats = new Map();
  const files = new Map();
  const log = [];
  const handle = (address, service = 'iMessage') => ({ address, service });

  function addChat(guid, addresses, displayName = '') {
    const chat = { guid, style: addresses.length > 1 ? 43 : 45, chatIdentifier: guid.split(';')[2], displayName, participants: addresses.map(a => handle(a)), messages: [] };
    chats.set(guid, chat);
    return chat;
  }
  function add(chat, from, text, ago, extra = {}) {
    const message = { originalROWID: ++row, guid: randomUUID().toUpperCase(), text, isFromMe: !from, handle: handle(from ?? chat.participants[0].address, chat.guid.startsWith('SMS') ? 'SMS' : 'iMessage'), attachments: [], dateCreated: now - ago * minute, dateRead: from ? now - ago * minute : null, dateDelivered: from ? null : now - ago * minute, dateEdited: null, dateRetracted: null, error: 0, itemType: 0, groupActionType: 0, groupTitle: null, associatedMessageGuid: null, associatedMessageType: null, threadOriginatorGuid: null, balloonBundleId: null, subject: null, ...extra };
    chat.messages.push(message);
    return message;
  }
  const picture = () => { const guid = randomUUID(); files.set(guid, { type: 'image/svg+xml', bytes: Buffer.from(photo) }); return { guid, mimeType: 'image/svg+xml', transferName: 'ridge.svg', totalBytes: photo.length, width: 640, height: 440, hideAttachment: false }; };

  const [maya, theo, priya, sam, mom] = people.map(p => p[2]);
  const main = addChat(`any;-;${maya}`, [maya]);
  for (let i = 70; i > 0; i--) add(main, i % 3 ? maya : null, `Earlier message ${71 - i}`, 3000 + i * 4);
  add(main, maya, 'ok the cabin is officially booked 🏔️', 190);
  add(main, null, 'no way!! for the whole weekend?', 188);
  add(main, maya, 'fri to mon. there’s a wood stove and everything', 186);
  const shot = add(main, maya, '', 42, { attachments: [picture()] });
  add(main, maya, 'this is the view from the deck', 42);
  add(main, null, null, 41, { associatedMessageGuid: `p:0/${shot.guid}`, associatedMessageType: 'love', text: 'Loved an image' });
  const ask = add(main, null, 'ok I’m bringing the good hot chocolate. trail info: https://example.com/trails/north-ridge', 40);
  add(main, maya, 'Laughed at “ok I’m bringing the good hot chocolate”', 39, { associatedMessageGuid: `p:0/${ask.guid}`, associatedMessageType: 'laugh' });
  add(main, maya, 'deal. I’ll handle breakfast', 38, { threadOriginatorGuid: ask.guid });
  add(main, null, 'see you friday', 5, { dateRead: now - 4 * minute });
  add(main, null, '❄️🌲', 4);

  const group = addChat('any;+;chat8812', [maya, theo, priya], 'Ski Crew');
  add(group, theo, 'who has the extra goggles', 95);
  add(group, null, 'me, they’re in the car', 93);
  add(group, null, null, 92, { itemType: 2, groupTitle: 'Ski Crew', text: null });
  add(group, priya, 'can someone grab wax', 24);
  add(group, theo, 'on it', 23, { dateRead: null });
  const theoChat = addChat(`any;-;${theo}`, [theo]);
  add(theoChat, null, 'did you see the forecast', 1500);
  add(theoChat, theo, 'ten inches overnight', 1490);
  const unsaved = addChat('SMS;-;+14155550188', ['+14155550188']);
  add(unsaved, '+14155550188', 'Your table for 4 is confirmed for Saturday at 7:30 PM.', 1700);
  add(unsaved, null, 'Thanks!', 1699);
  add(addChat(`any;-;${sam}`, [sam]), sam, 'sent the notes over', 4400);
  add(addChat(`any;-;${mom}`, [mom]), mom, 'Drive safe and text me when you get there ❤️', 260);

  const summary = ({ messages, ...chat }) => ({ ...chat, lastMessage: [...messages].sort((a, b) => b.dateCreated - a.dateCreated)[0] ?? null });
  const withChat = (message, chat) => ({ ...message, chats: [{ guid: chat.guid, style: chat.style, displayName: chat.displayName }] });
  const findMessage = guid => { for (const chat of chats.values()) { const message = chat.messages.find(m => m.guid === guid); if (message) return { chat, message }; } return {}; };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const reply = (status, data, extra) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(status < 400 ? { status, message: 'Success', data, ...extra } : { status, message: 'Error', error: { type: 'Error', message: data } })); };
    if (url.searchParams.get('password') !== password) return reply(401, 'Unauthorized');
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    const type = req.headers['content-type'] ?? '';
    const body = type.includes('json') && raw.length ? JSON.parse(raw) : {};
    const parts = url.pathname.replace('/api/v1/', '').split('/').map(decodeURIComponent);
    const route = `${req.method} ${parts[0]}/${parts.slice(1).length > 1 ? `:/${parts.at(-1)}` : parts[1] ?? ''}`;
    log.push({ route, parts, body });

    if (route === 'GET server/info') return reply(200, { server_version: 'mock', private_api: privateApi, helper_connected: privateApi });
    if (route === 'GET contact/') return reply(200, contacts);
    if (route === 'POST chat/query') return reply(200, [...chats.values()].map(summary).slice(body.offset, body.offset + body.limit));
    if (route === 'POST chat/new') {
      const chat = addChat(`any;-;${body.addresses[0]}`, body.addresses);
      const message = add(chat, null, body.message, 0, { dateCreated: Date.now() });
      return reply(200, { ...summary(chat), messages: [message] });
    }
    if (route === 'POST message/text') {
      const chat = chats.get(body.chatGuid);
      if (body.message === 'fail please') return reply(500, 'Failed to send message!');
      const message = add(chat, null, body.message, 0, { dateCreated: Date.now(), dateDelivered: Date.now(), threadOriginatorGuid: body.selectedMessageGuid ?? null });
      io.emit('new-message', withChat(message, chat)); // the real server also races the HTTP response
      if (replies) setTimeout(() => io.emit('typing-indicator', { display: true, guid: chat.guid }), 900);
      if (replies) setTimeout(() => {
        io.emit('typing-indicator', { display: false, guid: chat.guid });
        io.emit('new-message', withChat(add(chat, chat.participants[0].address, 'sounds good to me', 0, { dateCreated: Date.now(), dateRead: null }), chat));
      }, 3200);
      return setTimeout(() => reply(200, { ...message, tempGuid: body.tempGuid }), 60);
    }
    if (route === 'POST message/attachment') {
      const form = await new Response(raw, { headers: { 'Content-Type': type } }).formData();
      const file = form.get('attachment');
      const guid = randomUUID();
      files.set(guid, { type: file.type, bytes: Buffer.from(await file.arrayBuffer()) });
      const chat = chats.get(form.get('chatGuid'));
      const message = add(chat, null, null, 0, { dateCreated: Date.now(), attachments: [{ guid, transferName: form.get('name'), mimeType: file.type, totalBytes: file.size, width: 0, height: 0 }] });
      io.emit('new-message', withChat(message, chat));
      return reply(200, message);
    }
    if (route === 'POST message/react') {
      const { chat } = findMessage(body.selectedMessageGuid);
      const message = add(chat, null, 'Reacted', 0, { dateCreated: Date.now(), associatedMessageGuid: `p:0/${body.selectedMessageGuid}`, associatedMessageType: body.reaction });
      io.emit('new-message', withChat(message, chat));
      return reply(200, message);
    }
    if (route === 'POST message/:/edit' || route === 'POST message/:/unsend') {
      const { chat, message } = findMessage(parts[1]);
      Object.assign(message, parts[2] === 'edit' ? { text: body.editedMessage, dateEdited: Date.now() } : { text: null, dateEdited: Date.now() });
      io.emit('updated-message', withChat(message, chat));
      return reply(200, message);
    }
    if (route === 'GET attachment/:/download') {
      const file = files.get(parts[1]);
      if (!file) return reply(404, 'Attachment does not exist!');
      res.writeHead(200, { 'Content-Type': file.type });
      return res.end(file.bytes);
    }
    if (route === 'GET chat/:/message') {
      const before = Number(url.searchParams.get('before')) || Infinity;
      const list = chats.get(parts[1]).messages.filter(m => m.dateCreated <= before).sort((a, b) => b.dateCreated - a.dateCreated);
      return reply(200, list.slice(0, Number(url.searchParams.get('limit'))));
    }
    if (route === 'POST chat/:/read' || route.endsWith('chat/:/typing')) return reply(200, null);
    if (parts[0] === 'chat' && parts.length === 2 && chats.has(parts[1])) return reply(200, summary(chats.get(parts[1])));
    return reply(404, 'Not Found');
  });
  const io = new Server(server, { allowRequest: (req, done) => done(null, decodeURI(new URL(req.url, 'http://localhost').searchParams.get('password') ?? '') === password) });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return {
    port: server.address().port, log, chats, io,
    incoming(chatGuid, text) {
      const chat = chats.get(chatGuid);
      const message = add(chat, chat.participants[0].address, text, 0, { dateCreated: Date.now(), dateRead: null });
      io.emit('new-message', withChat(message, chat));
    },
    setPrivateApi(on) { privateApi = on; },
    silently: (chatGuid, text) => add(chats.get(chatGuid), maya, text, 0, { dateCreated: Date.now(), dateRead: null }),
    close: () => new Promise(resolve => io.close(resolve)),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { port } = await startMock();
  console.log(`Mock server on localhost:${port}, password "demo"`);
}
