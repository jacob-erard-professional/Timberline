// What a conversation looks like: its background and message style. No DOM, so it can be tested in Node.
import { addressKey, isGroup } from './format.js';

/** `photo` ships with the app. The rest are painted from a vertical gradient and soft glows: [x, y, radius, color]. */
export const BACKGROUNDS = [
  { id: 'night', name: 'Snowy Night', photo: 'backdrop.jpg', focus: { x: 0.12, y: 0.4 } },
  { id: 'aurora', name: 'Aurora', sky: ['#040b1c', '#0a2233', '#07131f'], glows: [[0.25, 0.3, 0.5, '#1fae8a99'], [0.55, 0.2, 0.45, '#2fd39a66'], [0.85, 0.35, 0.5, '#6b46d680']] },
  { id: 'alpenglow', name: 'Alpenglow', sky: ['#1b1a3d', '#5a2f5c', '#22162c'], glows: [[0.5, 0.62, 0.6, '#f2845c99'], [0.15, 0.5, 0.4, '#d9577a66'], [0.9, 0.2, 0.5, '#3b3f9a80']] },
  { id: 'glacier', name: 'Glacier', sky: ['#0b2a40', '#14506b', '#071a29'], glows: [[0.7, 0.25, 0.5, '#7fd8ea66'], [0.2, 0.7, 0.5, '#1f7fa880']] },
  { id: 'embers', name: 'Embers', sky: ['#120a0a', '#2a110c', '#170805'], glows: [[0.5, 1, 0.6, '#f0642aa0'], [0.2, 0.9, 0.35, '#ffb04766'], [0.85, 0.85, 0.35, '#a82a1c80']] },
  { id: 'pines', name: 'Deep Pines', sky: ['#0a1a16', '#123026', '#060f0c'], glows: [[0.3, 0.2, 0.5, '#3f8f6a66'], [0.8, 0.75, 0.5, '#1c5a4680']] },
  { id: 'midnight', name: 'Midnight', sky: ['#0b0e16', '#0d1220', '#07090f'], glows: [] },
];

export const STYLES = [
  { id: 'imessage', name: 'iMessage' },
  { id: 'frost', name: 'Frost' },
  { id: 'aurora', name: 'Northern Lights' },
  { id: 'campfire', name: 'Campfire' },
  { id: 'postcard', name: 'Postcard' },
  { id: 'neon', name: 'Neon' },
  { id: 'radio', name: 'Trail Radio' },
];

export const ORIGINAL = { background: 'night', dim: 0, snow: true, style: 'imessage' };
export const PHOTO_DIM = 30; // your own photos start a little darkened so text stays readable

const CUSTOM = /^photo:([0-9a-f-]{36})$/;
export const customId = background => CUSTOM.exec(background ?? '')?.[1] ?? null;
export const photoUrl = id => `backgrounds/${id}.jpg`;

/** A person keeps one look across their iMessage and SMS conversations. Groups have their own. */
export const lookKey = chat => (isGroup(chat) ? chat.guid : `person:${addressKey(chat.participants?.[0]?.address ?? chat.chatIdentifier ?? chat.guid)}`);

/** Later layers win. Anything that no longer exists falls back to the original. */
export function resolveLook(photos, ...layers) {
  const look = Object.assign({}, ORIGINAL, ...layers);
  const custom = customId(look.background);
  if (custom ? !photos.includes(custom) : !BACKGROUNDS.some(b => b.id === look.background)) Object.assign(look, { background: ORIGINAL.background, dim: ORIGINAL.dim });
  if (!STYLES.some(s => s.id === look.style)) look.style = ORIGINAL.style;
  return look;
}

/** Forgets a deleted photo everywhere it was used. */
export function withoutPhoto(looks, id) {
  const strip = look => { const { background, dim, ...rest } = look; return background === `photo:${id}` ? rest : look; };
  const people = Object.entries(looks.people).map(([key, look]) => [key, strip(look)]).filter(([, look]) => Object.keys(look).length);
  return { everyone: strip(looks.everyone), people: Object.fromEntries(people) };
}

export function paintBackground(ctx, { sky, glows }, width, height) {
  const base = ctx.createLinearGradient(0, 0, 0, height);
  sky.forEach((color, i) => base.addColorStop(i / (sky.length - 1), color));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  for (const [x, y, radius, color] of glows) {
    const r = radius * width;
    const glow = ctx.createRadialGradient(x * width, y * height, 0, x * width, y * height, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, `${color.slice(0, 7)}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }
}
