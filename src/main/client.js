import { EventEmitter } from 'node:events';
import { io } from 'socket.io-client';

const FORWARDED_EVENTS = [
  'new-message', 'updated-message', 'message-send-error', 'typing-indicator', 'chat-read-status-changed',
  'group-name-change', 'participant-added', 'participant-removed', 'participant-left',
  'group-icon-changed', 'group-icon-removed',
];
const CHAT_PAGE = 1000;

export function normalizeUrl(input) {
  let value = String(input ?? '').trim();
  if (!value) throw new Error('Enter your server address.');
  if (!/^[a-z]+:\/\//i.test(value)) value = `http://${value}`;
  let url;
  try { url = new URL(value); } catch { throw new Error("That server address doesn't look right."); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('The server address must start with http:// or https://');
  return url.origin;
}

/** Talks to a BlueBubbles server. Errors never include the request URL, because it carries the password. */
export class ServerClient extends EventEmitter {
  constructor({ url, password }) {
    super();
    this.origin = normalizeUrl(url);
    this.password = password;
    this.socket = null;
  }

  async fetch(path, { method = 'GET', query = {}, body, form, timeout = 60_000 } = {}) {
    const url = new URL(`/api/v1/${path}`, this.origin);
    for (const [key, value] of Object.entries(query)) if (value != null) url.searchParams.set(key, value);
    url.searchParams.set('password', this.password);
    const headers = { 'ngrok-skip-browser-warning': 'true' };
    if (body) headers['Content-Type'] = 'application/json';
    try {
      return await fetch(url, {
        method, headers, body: form ?? (body ? JSON.stringify(body) : undefined), signal: AbortSignal.timeout(timeout),
      });
    } catch (error) {
      if (error.name === 'TimeoutError') throw new Error('The server took too long to respond.');
      throw new Error(`Can't reach the server (${error.cause?.code ?? 'network error'}).`);
    }
  }

  async json(path, options) {
    const response = await this.fetch(path, options);
    const result = await response.json().catch(() => null);
    if (response.status === 401) throw new Error('Wrong server password.');
    if (response.status === 429) throw new Error('Too many password attempts. Wait a bit, then try again.');
    if (!response.ok) throw new Error(result?.error?.message ?? result?.message ?? `Server error (${response.status}).`);
    if (!result) throw new Error("That address responded, but it isn't a BlueBubbles server.");
    return result;
  }

  async data(path, options) { return (await this.json(path, options)).data; }

  info() { return this.data('server/info', { timeout: 15_000 }); }

  /** The server sorts each page on its own, so every page is needed before the order means anything. */
  async chats() {
    const all = [];
    for (;;) {
      const page = await this.json('chat/query', {
        method: 'POST', timeout: 180_000,
        body: { with: ['lastMessage'], sort: 'lastmessage', offset: all.length, limit: CHAT_PAGE },
      });
      all.push(...page.data);
      if (page.data.length < CHAT_PAGE) return all;
    }
  }

  chat(guid) { return this.data(`chat/${encodeURIComponent(guid)}`, { query: { with: 'participants,lastmessage' } }); }
  contacts() { return this.data('contact', { query: { extraProperties: 'contactThumbnailImage' }, timeout: 180_000 }); }

  messages(guid, before, limit = 50) {
    return this.data(`chat/${encodeURIComponent(guid)}/message`, {
      query: { with: 'attachment,message.attributed-body', sort: 'DESC', limit, before },
    });
  }

  sendText({ chatGuid, tempGuid, message, replyTo, privateApi }) {
    const body = { chatGuid, tempGuid, message, method: privateApi ? 'private-api' : 'apple-script' };
    if (replyTo) Object.assign(body, { selectedMessageGuid: replyTo, partIndex: 0 });
    return this.data('message/text', { method: 'POST', body, timeout: 150_000 });
  }

  sendAttachment({ chatGuid, tempGuid, name, type, bytes, privateApi }) {
    const form = new FormData();
    form.set('chatGuid', chatGuid);
    form.set('tempGuid', tempGuid);
    form.set('name', name);
    form.set('method', privateApi ? 'private-api' : 'apple-script');
    form.set('attachment', new Blob([bytes], { type: type || 'application/octet-stream' }), name);
    return this.data('message/attachment', { method: 'POST', form, timeout: 1_260_000 });
  }

  createChat({ addresses, message, tempGuid, privateApi }) {
    return this.data('chat/new', {
      method: 'POST', timeout: 150_000,
      body: { addresses, message, tempGuid, service: 'iMessage', method: privateApi ? 'private-api' : 'apple-script' },
    });
  }

  react({ chatGuid, messageGuid, reaction }) {
    return this.data('message/react', {
      method: 'POST', body: { chatGuid, selectedMessageGuid: messageGuid, reaction, partIndex: 0 },
    });
  }

  edit({ messageGuid, text }) {
    return this.data(`message/${encodeURIComponent(messageGuid)}/edit`, {
      method: 'POST', body: { editedMessage: text, backwardsCompatibilityMessage: `Edited to “${text}”`, partIndex: 0 },
    });
  }

  unsend(messageGuid) {
    return this.data(`message/${encodeURIComponent(messageGuid)}/unsend`, { method: 'POST', body: { partIndex: 0 } });
  }

  markRead(guid) { return this.data(`chat/${encodeURIComponent(guid)}/read`, { method: 'POST', body: {} }); }

  typing(guid, active) {
    return this.data(`chat/${encodeURIComponent(guid)}/typing`, active ? { method: 'POST', body: {} } : { method: 'DELETE' });
  }

  attachment(guid, { width, original } = {}) {
    return this.fetch(`attachment/${encodeURIComponent(guid)}/download`, { query: { width, original }, timeout: 1_800_000 });
  }

  icon(chatGuid) { return this.fetch(`chat/${encodeURIComponent(chatGuid)}/icon`); }

  connect() {
    // The server URI-decodes the handshake password one extra time.
    this.socket = io(this.origin, {
      query: { password: encodeURI(this.password) },
      extraHeaders: { 'ngrok-skip-browser-warning': 'true' },
      transports: ['websocket', 'polling'],
    });
    this.socket.on('connect', () => this.emit('status', 'connected'));
    this.socket.on('disconnect', reason => {
      this.emit('status', 'disconnected');
      // Socket.IO doesn't retry when the server hangs up first, which BlueBubbles does whenever it restarts.
      if (reason === 'io server disconnect') setTimeout(() => this.socket?.connect(), 1500);
    });
    this.socket.on('connect_error', () => this.emit('status', 'disconnected'));
    for (const name of FORWARDED_EVENTS) this.socket.on(name, payload => this.emit('event', name, payload));
  }

  close() {
    this.removeAllListeners();
    this.socket?.close();
    this.socket = null;
  }
}
