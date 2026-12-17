// What the app looks like: its theme, and each conversation's background, message style and falling effect.
// No DOM, so it can be tested in Node.
import { addressKey, isGroup } from './format.js';
import { ART, dice, dot } from './art.js';
import { PALETTES } from './palettes.js';

export { GROUPS } from './palettes.js';
const { clouds, floorGrid } = ART;

function candySky(ctx, w, h) {
  clouds(ctx, w, h, '#ffffffb0', [[0.16, 0.24, 0.06], [0.83, 0.16, 0.07], [0.55, 0.5, 0.045]]);
  clouds(ctx, w, h, '#ffffff', [[0.08, 1, 0.1], [0.4, 1.06, 0.12], [0.72, 1.03, 0.1], [1, 1, 0.11]]);
  const roll = dice(7);
  for (let i = 0; i < 46; i++) {
    const x = roll(0, w), y = roll(0, h * 0.8), r = roll(0.002, 0.006) * w;
    ctx.fillStyle = '#ffffffd8';
    ctx.beginPath();
    for (let p = 0; p < 8; p++) { const a = p * Math.PI / 4, d = p % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    ctx.fill();
  }
}

function retroSun(ctx, w, h) {
  const horizon = h * 0.64, x = w / 2, r = h * 0.3, roll = dice(5);
  for (let i = 0; i < 120; i++) dot(ctx, roll(0, w), roll(0, horizon * 0.8), roll(0.0004, 0.0013) * w, '#ffffffb0');
  const sun = ctx.createLinearGradient(0, horizon - r * 1.6, 0, horizon);
  sun.addColorStop(0, '#ffd36e');
  sun.addColorStop(0.55, '#ff6fa3');
  sun.addColorStop(1, '#d43fc0');
  ctx.save();
  ctx.beginPath();
  for (let i = 0, y = horizon; y > horizon - r * 1.7; i++) { const band = r * Math.max(0.05, 0.13 - i * 0.004), gap = Math.max(0, r * (0.07 - i * 0.011)); ctx.rect(0, y - band - gap, w, band); y -= band + gap; }
  ctx.clip();
  dot(ctx, x, horizon - r * 0.62, r, sun);
  ctx.restore();
  floorGrid(ctx, w, h, 0.64, '#3b0f63', '#12052b', '#ff5fd08c');
}

function stringLights(ctx, w, h) {
  const roll = dice(19);
  for (let i = 0; i < 26; i++) dot(ctx, roll(0, w), roll(h * 0.3, h), roll(0.008, 0.03) * w, `#ffb45f${i % 2 ? '12' : '1e'}`);
  ART.lights(ctx, w, h, '#1a0d07', ['#ffc070']);
}

function seabed(ctx, w, h) {
  for (const [x, spread] of [[0.2, 0.06], [0.38, 0.1], [0.6, 0.05], [0.78, 0.09]]) {
    const ray = ctx.createLinearGradient(0, 0, 0, h * 0.85);
    ray.addColorStop(0, '#c8fbff38');
    ray.addColorStop(1, '#c8fbff00');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x * w, 0);
    ctx.lineTo((x + 0.03) * w, 0);
    ctx.lineTo((x + spread * 1.6) * w, h * 0.85);
    ctx.lineTo((x - spread) * w, h * 0.85);
    ctx.fill();
  }
  const roll = dice(23);
  for (let i = 0; i < 34; i++) { // seaweed
    const x = roll(0, w), tall = roll(0.08, 0.3) * h, lean = roll(-0.02, 0.02) * w;
    ctx.strokeStyle = i % 3 ? '#052f3d' : '#0a4a50';
    ctx.lineWidth = roll(0.003, 0.007) * w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.bezierCurveTo(x + lean * 2, h - tall * 0.35, x - lean * 2, h - tall * 0.7, x + lean, h - tall);
    ctx.stroke();
  }
}

/**
 * `photo` ships with the app. The rest are painted from a vertical gradient, soft glows ([x, y, radius, color]) and
 * optional details. `light` backgrounds get dark text on top.
 */
export const BACKGROUNDS = [
  { id: 'night', name: 'Snowy Night', group: 'Nature', photo: 'backdrop.jpg', focus: { x: 0.12, y: 0.4 }, twinkle: 0.46 },
  { id: 'aurora', name: 'Aurora', group: 'Nature', sky: ['#040b1c', '#0a2233', '#07131f'], glows: [[0.25, 0.3, 0.5, '#1fae8a99'], [0.55, 0.2, 0.45, '#2fd39a66'], [0.85, 0.35, 0.5, '#6b46d680']] },
  { id: 'alpenglow', name: 'Alpenglow', group: 'Nature', sky: ['#1b1a3d', '#5a2f5c', '#22162c'], glows: [[0.5, 0.62, 0.6, '#f2845c99'], [0.15, 0.5, 0.4, '#d9577a66'], [0.9, 0.2, 0.5, '#3b3f9a80']] },
  { id: 'glacier', name: 'Glacier', group: 'Nature', sky: ['#0b2a40', '#14506b', '#071a29'], glows: [[0.7, 0.25, 0.5, '#7fd8ea66'], [0.2, 0.7, 0.5, '#1f7fa880']] },
  { id: 'embers', name: 'Embers', group: 'Dark', sky: ['#120a0a', '#2a110c', '#170805'], glows: [[0.5, 1, 0.6, '#f0642aa0'], [0.2, 0.9, 0.35, '#ffb04766'], [0.85, 0.85, 0.35, '#a82a1c80']] },
  { id: 'pines', name: 'Deep Pines', group: 'Nature', sky: ['#0a1a16', '#123026', '#060f0c'], glows: [[0.3, 0.2, 0.5, '#3f8f6a66'], [0.8, 0.75, 0.5, '#1c5a4680']] },
  { id: 'midnight', name: 'Midnight', group: 'Dark', sky: ['#0b0e16', '#0d1220', '#07090f'], glows: [] },
  { id: 'bubblegum', name: 'Bubblegum Sky', group: 'Cute', light: true, sky: ['#ffc4de', '#ffdcec', '#e9dcff'], glows: [[0.8, 0.2, 0.5, '#d9c9ff90'], [0.15, 0.75, 0.5, '#ffe9b870']], detail: candySky },
  { id: 'mainframe', name: 'Mainframe', group: 'Retro', sky: ['#010502', '#03100a', '#010402'], glows: [[0.7, 0.3, 0.5, '#0b5a2c70']], detail: ART.circuit },
  { id: 'sunset', name: 'Retro Sunset', group: 'Retro', sky: ['#1a0838', '#5c1a78', '#d4468f'], glows: [], detail: retroSun },
  { id: 'cabin', name: 'String Lights', group: 'Cozy', sky: ['#20110b', '#3a2116', '#1d0f09'], glows: [[0.5, 0.1, 0.7, '#a85f2650']], detail: stringLights },
  { id: 'reef', name: 'Deep Sea', group: 'Nature', sky: ['#127c9c', '#07476a', '#032338'], glows: [[0.45, 0, 0.5, '#6fe6f070']], detail: seabed },
  { id: 'daylight', name: 'Daylight', group: 'Nature', light: true, sky: ['#b9d8f7', '#dcebfa', '#f4f8fc'], glows: [[0.85, 0.1, 0.4, '#fff6dca0']], detail: (ctx, w, h) => clouds(ctx, w, h, '#ffffffc8', [[0.2, 0.2, 0.06], [0.7, 0.34, 0.08], [0.4, 0.72, 0.07]]) },
  ...PALETTES,
];

export const STYLES = [
  { id: 'imessage', name: 'iMessage' },
  { id: 'frost', name: 'Frost' },
  { id: 'aurora', name: 'Northern Lights' },
  { id: 'campfire', name: 'Campfire' },
  { id: 'postcard', name: 'Postcard' },
  { id: 'neon', name: 'Neon' },
  { id: 'radio', name: 'Trail Radio' },
  { id: 'candy', name: 'Candy' },
  { id: 'light', name: 'iMessage Light' },
  { id: 'match', name: 'Match Theme' },
];

export const EFFECTS = [
  { id: 'none', name: 'Nothing' }, { id: 'snow', name: 'Snow' }, { id: 'hearts', name: 'Hearts' }, { id: 'code', name: 'Code' },
  { id: 'fireflies', name: 'Fireflies' }, { id: 'bubbles', name: 'Bubbles' }, { id: 'petals', name: 'Petals' }, { id: 'leaves', name: 'Leaves' },
  { id: 'rain', name: 'Rain' }, { id: 'embers', name: 'Embers' }, { id: 'sparkles', name: 'Sparkles' }, { id: 'confetti', name: 'Confetti' },
];

/** A theme restyles the whole app, and brings a matching background, message style and falling effect. */
export const THEMES = [
  { id: 'timberline', name: 'Timberline', group: 'Nature', background: 'night', style: 'imessage', effect: 'snow' },
  { id: 'cute', name: 'Cute', group: 'Cute', background: 'bubblegum', style: 'candy', effect: 'hearts' },
  { id: 'hacker', name: 'Hacker', group: 'Retro', background: 'mainframe', style: 'radio', effect: 'code' },
  { id: 'vaporwave', name: 'Vaporwave', group: 'Retro', background: 'sunset', style: 'neon', effect: 'none' },
  { id: 'cozy', name: 'Cozy Cabin', group: 'Cozy', background: 'cabin', style: 'campfire', effect: 'fireflies' },
  { id: 'sea', name: 'Deep Sea', group: 'Nature', background: 'reef', style: 'frost', effect: 'bubbles' },
  { id: 'daylight', name: 'Daylight', group: 'Nature', background: 'daylight', style: 'light', effect: 'none' },
  ...PALETTES.map(({ id, name, group, effect, tones }) => ({ id, name, group, background: id, style: 'match', effect, tones })),
];
export const PHOTO_DIM = 30; // your own photos start a little darkened so text stays readable

const CUSTOM = /^photo:([0-9a-f-]{36})$/;
export const customId = background => CUSTOM.exec(background ?? '')?.[1] ?? null;
export const photoUrl = id => `backgrounds/${id}.jpg`;

/** A person keeps one look across their iMessage and SMS conversations. Groups have their own. */
export const lookKey = chat => (isGroup(chat) ? chat.guid : `person:${addressKey(chat.participants?.[0]?.address ?? chat.chatIdentifier ?? chat.guid)}`);

const has = (list, id) => list.some(item => item.id === id);

/** A person's look wins over everyone's, which wins over the theme's. Anything that no longer exists falls back to the theme. */
export function resolveLook(photos, everyone, person) {
  const { id: theme, background, style, effect } = THEMES.find(t => t.id === everyone?.theme) ?? THEMES[0];
  const look = { background, style, effect, dim: 0, ...everyone, ...person, theme };
  const custom = customId(look.background);
  if (custom ? !photos.includes(custom) : !has(BACKGROUNDS, look.background)) Object.assign(look, { background, dim: 0 });
  if (!has(STYLES, look.style)) look.style = style;
  if (!has(EFFECTS, look.effect)) look.effect = effect;
  return look;
}

/** The theme's own colors for its floating effect. Another effect picked on top keeps that effect's usual colors. */
export const effectTones = look => { const theme = THEMES.find(t => t.id === look.theme); return theme.effect === look.effect ? theme.tones : undefined; };

/** Whether text straight on the background should be dark. */
export const isLight = look => look.dim < 40 && !!BACKGROUNDS.find(b => b.id === look.background)?.light;

/** Whether small text straight on the background needs a backing. Your own photos could show anything, so they always do. */
export const isBusy = look => look.dim < 60 && (!!customId(look.background) || !!BACKGROUNDS.find(b => b.id === look.background)?.busy);

/** Forgets a deleted photo everywhere it was used. */
export function withoutPhoto(looks, id) {
  const strip = look => { const { background, dim, ...rest } = look; return background === `photo:${id}` ? rest : look; };
  const people = Object.entries(looks.people).map(([key, look]) => [key, strip(look)]).filter(([, look]) => Object.keys(look).length);
  return { everyone: strip(looks.everyone), people: Object.fromEntries(people) };
}

export function paintBackground(ctx, { sky, glows, detail, art = [], dim }, width, height) {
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
  detail?.(ctx, width, height);
  for (const [piece, ...options] of art) ART[piece](ctx, width, height, ...options);
  if (dim) { ctx.fillStyle = `rgba(0, 0, 0, ${dim})`; ctx.fillRect(0, 0, width, height); }
}
