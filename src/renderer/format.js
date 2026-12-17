// Pure message and contact logic. No DOM, so it can be tested in Node.

export const REACTIONS = ['love', 'like', 'dislike', 'laugh', 'emphasize', 'question'];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const isGroup = chat => chat.style === 43 || (chat.participants?.length ?? 0) > 1;

export function addressKey(address = '') {
  if (address.includes('@')) return address.trim().toLowerCase();
  const digits = address.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits || address;
}

export function prettyAddress(address = '') {
  const match = /^\+?1?(\d{3})(\d{3})(\d{4})$/.exec(address);
  return match ? `+1 (${match[1]}) ${match[2]}-${match[3]}` : address;
}

export function indexContacts(contacts) {
  const index = new Map();
  for (const contact of contacts ?? []) {
    const name = contact.displayName || [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    if (!name) continue;
    const entry = { name, first: contact.firstName || name, avatar: contact.avatar || '', addresses: [] };
    for (const item of [...(contact.phoneNumbers ?? []), ...(contact.emails ?? [])]) {
      const address = typeof item === 'string' ? item : item?.address;
      if (!address) continue;
      entry.addresses.push(address);
      const existing = index.get(addressKey(address));
      if (!existing || (!existing.avatar && entry.avatar)) index.set(addressKey(address), entry);
    }
  }
  return index;
}

export function initials(name = '') {
  const words = name.split(/\s+/).filter(word => /^\p{L}/u.test(word));
  return (words.length > 1 ? words[0][0] + words.at(-1)[0] : words[0]?.[0] ?? '').toUpperCase();
}

export function chatTitle(chat, contacts) {
  if (chat.displayName) return chat.displayName;
  const people = chat.participants ?? [];
  const name = person => contacts.get(addressKey(person.address));
  if (people.length > 1) {
    const names = people.map(person => name(person)?.first ?? prettyAddress(person.address));
    return names.length > 4 ? `${names.slice(0, 3).join(', ')} & ${names.length - 3} others` : names.join(', ').replace(/, ([^,]*)$/, ' & $1');
  }
  const address = people[0]?.address ?? chat.chatIdentifier ?? '';
  return contacts.get(addressKey(address))?.name ?? prettyAddress(address);
}

export const cleanText = message => (message.text ?? '').replace(/[\uFFFC\uFFFD]/g, '').trim();
export const visibleAttachments = message => (message.attachments ?? [])
  .filter(a => !a.hideAttachment && !/\.pluginPayloadAttachment$/i.test(a.transferName ?? ''));

export const isReaction = message => !!message.associatedMessageGuid && /^-?[a-z]+$|^[23]00\d$/.test(message.associatedMessageType ?? '')
  && message.associatedMessageType !== 'sticker';
export const isUnsent = message => !!message.dateRetracted
  || (!!message.dateEdited && !cleanText(message) && !visibleAttachments(message).length);

/** "p:0/GUID" and "bp:GUID" both point at GUID. */
export const reactionTarget = message => message.associatedMessageGuid.replace(/^.*[/:]/, '');

const senderKey = message => (message.isFromMe ? 'me' : addressKey(message.handle?.address));

/** Map of message guid -> [{ sender, isFromMe, type, emoji }], keeping each person's latest reaction. */
export function collectReactions(messages) {
  const byTarget = new Map();
  for (const message of messages) {
    if (!isReaction(message)) continue;
    const target = reactionTarget(message);
    const people = byTarget.get(target) ?? new Map();
    byTarget.set(target, people);
    const raw = message.associatedMessageType;
    people.delete(senderKey(message));
    if (raw.startsWith('-') || raw.startsWith('300')) continue;
    const emoji = raw === '2006' ? /^Reacted (\S+) to/.exec(message.text ?? '')?.[1] : null;
    if (raw.startsWith('200') && !emoji) continue;
    people.set(senderKey(message), { sender: senderKey(message), isFromMe: message.isFromMe, type: emoji ? 'emoji' : raw, emoji });
  }
  return new Map([...byTarget].map(([guid, people]) => [guid, [...people.values()]]).filter(([, list]) => list.length));
}

export const byDate = (a, b) => a.dateCreated - b.dateCreated || (a.originalROWID ?? Infinity) - (b.originalROWID ?? Infinity) || 0;

/** Turns sorted messages into the rows of a transcript: times, bubbles, and event lines. */
export function buildRows(messages) {
  const reactions = collectReactions(messages);
  const shown = messages.filter(m => !isReaction(m));
  const rows = [];
  let previous = null;
  for (const message of shown) {
    const event = [1, 2, 3].includes(message.itemType) || isUnsent(message);
    if (!event && !cleanText(message) && !visibleAttachments(message).length && !message.subject && !message.balloonBundleId) continue;
    if (!previous || message.dateCreated - previous.dateCreated > HOUR) rows.push({ kind: 'time', date: message.dateCreated, key: `t-${message.guid}` });
    const last = rows.at(-1);
    if (event) {
      rows.push({ kind: 'event', message, key: message.guid });
    } else {
      const joined = last.kind === 'message' && senderKey(last.message) === senderKey(message);
      if (joined) last.tail = false;
      rows.push({ kind: 'message', message, key: message.guid, first: !joined, tail: true, reactions: reactions.get(message.guid) ?? [], status: '' });
    }
    previous = message;
  }

  const mine = rows.filter(row => row.kind === 'message' && row.message.isFromMe && !row.message.pending && !row.message.error);
  const read = mine.findLast(row => row.message.dateRead);
  if (read) read.status = 'read';
  const newest = mine.at(-1);
  if (newest && newest !== read && (newest.message.dateDelivered || newest.message.isDelivered)) newest.status = 'delivered';
  return rows;
}

export const isGreen = (message, chat) => {
  const service = message?.handle?.service || chat.guid.split(';')[0];
  return /^(sms|rcs)/i.test(service);
};

const emojiOnly = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\s)+$/u;
export function isJumbo(text) {
  if (!text || !emojiOnly.test(text) || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(text)) return false;
  return [...new Intl.Segmenter().segment(text.replace(/\s/g, ''))].length <= 3;
}

export function splitLinks(text) {
  const parts = [];
  let index = 0;
  for (const match of text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"]+/gi)) {
    const label = match[0].replace(/[.,!?;:'”’]+$|(?<!\([^)]*)\)+[.,!?]*$/g, '');
    if (match.index > index) parts.push({ text: text.slice(index, match.index) });
    parts.push({ text: label, url: /^https?:/i.test(label) ? label : `https://${label}` });
    index = match.index + label.length;
  }
  if (index < text.length) parts.push({ text: text.slice(index) });
  return parts;
}

const startOfDay = date => new Date(date).setHours(0, 0, 0, 0);
const daysAgo = (date, now) => Math.round((startOfDay(now) - startOfDay(date)) / DAY);
const format = (date, options) => new Intl.DateTimeFormat('en-US', options).format(date);
export const clock = date => format(date, { hour: 'numeric', minute: '2-digit' });

export function listTime(date, now = Date.now()) {
  if (!date) return '';
  const days = daysAgo(date, now);
  if (days <= 0) return clock(date);
  if (days === 1) return 'Yesterday';
  if (days < 7) return format(date, { weekday: 'long' });
  return format(date, { month: 'numeric', day: 'numeric', year: '2-digit' });
}

export function separatorTime(date, now = Date.now()) {
  const days = daysAgo(date, now);
  const sameYear = new Date(date).getFullYear() === new Date(now).getFullYear();
  const day = days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? format(date, { weekday: 'long' })
    : format(date, { weekday: 'short', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
  return { day, time: clock(date) };
}

export function previewText(message) {
  if (!message) return '';
  if (isUnsent(message)) return message.isFromMe ? 'You unsent a message' : 'Unsent a message';
  const text = cleanText(message);
  if (text) return text;
  const files = visibleAttachments(message);
  if (files.length) {
    const kind = files[0].mimeType?.split('/')[0];
    const noun = { image: 'Photo', video: 'Video', audio: 'Audio Message' }[kind] ?? 'Attachment';
    return files.length > 1 ? `${files.length} ${noun}s` : noun;
  }
  if (message.itemType === 2) return message.groupTitle ? `Named the conversation “${message.groupTitle}”` : 'Removed the group name';
  if (message.itemType) return 'Group updated';
  return message.balloonBundleId ? 'iMessage app' : '';
}

/** The optimistic bubble a message from the server replaces, if there is one. */
export function matchPending(messages, incoming) {
  if (incoming.tempGuid) return messages.find(m => m.guid === incoming.tempGuid);
  if (!incoming.isFromMe) return undefined;
  const names = visibleAttachments(incoming).map(a => a.transferName);
  return messages.find(m => m.pending && (m.attachments?.length
    ? names.includes(m.attachments[0].transferName)
    : !names.length && cleanText(m) === cleanText(incoming)));
}
