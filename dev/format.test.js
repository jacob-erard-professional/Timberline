import test from 'node:test';
import assert from 'node:assert/strict';
import * as f from '../src/renderer/format.js';

const msg = (guid, at, extra = {}) => ({ guid, dateCreated: at, text: guid, isFromMe: false, handle: { address: '+14155550101' }, attachments: [], itemType: 0, ...extra });

test('contacts match across phone number formats', () => {
  const contacts = f.indexContacts([{ displayName: 'Maya L', phoneNumbers: [{ address: '(415) 555-0101' }], emails: [{ address: 'Maya@Example.com' }] }]);
  assert.equal(contacts.get(f.addressKey('+14155550101')).name, 'Maya L');
  assert.equal(contacts.get(f.addressKey('maya@example.com')).name, 'Maya L');
  assert.equal(f.chatTitle({ participants: [{ address: '+14155559999' }] }, contacts), '+1 (415) 555-9999');
});

test('a person has one reaction at a time, and removing it clears it', () => {
  const react = (type, at, target = 'p:0/A') => msg(`r${at}`, at, { associatedMessageGuid: target, associatedMessageType: type });
  assert.deepEqual(f.collectReactions([react('love', 1), react('laugh', 2)]).get('A').map(r => r.type), ['laugh']);
  assert.equal(f.collectReactions([react('love', 1, 'bp:A'), react('-love', 2)]).has('A'), false);
  const emoji = msg('e', 3, { associatedMessageGuid: 'p:0/A', associatedMessageType: '2006', text: 'Reacted 🎉 to “hi”' });
  assert.equal(f.collectReactions([emoji]).get('A')[0].emoji, '🎉');
});

test('rows group runs of messages and put the tail on the last one', () => {
  const rows = f.buildRows([msg('a', 1000), msg('b', 2000), msg('c', 3000, { isFromMe: true })]);
  assert.deepEqual(rows.map(r => r.kind), ['time', 'message', 'message', 'message']);
  assert.deepEqual(rows.slice(1).map(r => r.tail), [false, true, true]);
});

test('read and delivered each show once, on the right message', () => {
  const mine = (guid, at, extra) => msg(guid, at, { isFromMe: true, dateDelivered: at, ...extra });
  const rows = f.buildRows([mine('a', 1, { dateRead: 5 }), mine('b', 2, { dateRead: 5 }), mine('c', 3)]);
  assert.deepEqual(rows.slice(1).map(r => r.status), ['', 'read', 'delivered']);
});

test('server copies replace the right optimistic bubble', () => {
  const pending = [msg('t1', 1, { text: 'hi', isFromMe: true, pending: true }), msg('t2', 2, { text: '', isFromMe: true, pending: true, attachments: [{ transferName: 'x.png' }] })];
  assert.equal(f.matchPending(pending, msg('S', 3, { text: 'hi', isFromMe: true })).guid, 't1');
  assert.equal(f.matchPending(pending, msg('S', 3, { text: '\uFFFC', isFromMe: true, attachments: [{ transferName: 'x.png' }] })).guid, 't2');
  assert.equal(f.matchPending(pending, msg('S', 3, { text: 'hi' })), undefined);
  assert.equal(f.matchPending(pending, msg('S', 3, { text: 'other', isFromMe: true })), undefined);
});

test('links leave out trailing punctuation, and only short emoji go jumbo', () => {
  assert.deepEqual(f.splitLinks('see https://a.co/x. ok'), [{ text: 'see ' }, { text: 'https://a.co/x', url: 'https://a.co/x' }, { text: '. ok' }]);
  assert.equal(f.splitLinks('www.a.co')[0].url, 'https://www.a.co');
  assert.equal(f.splitLinks('https://en.wikipedia.org/wiki/Snow_(band)')[0].url, 'https://en.wikipedia.org/wiki/Snow_(band)');
  assert.ok(f.isJumbo('❄️🌲') && f.isJumbo('👨‍👩‍👧'));
  assert.ok(!f.isJumbo('123') && !f.isJumbo('🌲🌲🌲🌲') && !f.isJumbo('hi 🌲'));
});
