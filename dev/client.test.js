import test from 'node:test';
import assert from 'node:assert/strict';
import { ServerClient, normalizeUrl } from '../src/main/client.js';
import { startMock } from './mock-server.js';

test('addresses get cleaned up', () => {
  assert.equal(normalizeUrl(' 192.168.1.20:1234 '), 'http://192.168.1.20:1234');
  assert.equal(normalizeUrl('https://x.trycloudflare.com/'), 'https://x.trycloudflare.com');
  assert.throws(() => normalizeUrl('ftp://x'));
});

test('requests, odd passwords, and live events work against a server', async t => {
  const password = 'p%ss & wörd/1';
  const mock = await startMock({ port: 0, password, replies: false });
  const client = new ServerClient({ url: `localhost:${mock.port}`.replace('localhost', '127.0.0.1'), password });
  t.after(() => { client.close(); return mock.close(); });
  assert.equal((await client.info()).private_api, true);
  const connected = new Promise(resolve => client.once('status', resolve));
  client.connect();
  assert.equal(await connected, 'connected');

  const [chat] = await client.chats();
  const event = new Promise(resolve => client.once('event', (name, payload) => resolve([name, payload])));
  const sent = await client.sendText({ chatGuid: chat.guid, tempGuid: 'temp-1', message: 'hello', privateApi: false });
  const [name, payload] = await event;
  assert.equal(name, 'new-message');
  assert.equal(payload.guid, sent.guid);
  assert.equal(sent.tempGuid, 'temp-1');
  const file = await client.sendAttachment({ chatGuid: chat.guid, tempGuid: 'temp-2', name: 'a.txt', type: 'text/plain', bytes: new TextEncoder().encode('snow'), privateApi: false });
  assert.equal(await (await client.attachment(file.attachments[0].guid)).text(), 'snow');
});

test('errors are readable and never leak the password', async t => {
  const mock = await startMock({ port: 0 });
  t.after(() => mock.close());
  await assert.rejects(new ServerClient({ url: `127.0.0.1:${mock.port}`, password: 'nope' }).info(), /Wrong server password/);
  await assert.rejects(new ServerClient({ url: '127.0.0.1:9', password: 'sekrit' }).info(), error => /Can't reach/.test(error.message) && !/sekrit/.test(error.message));
});
