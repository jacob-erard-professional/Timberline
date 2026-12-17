import assert from 'node:assert/strict';
import test from 'node:test';
import { ART, SHAPES } from '../src/renderer/art.js';
import { BACKGROUNDS, EFFECTS, GROUPS, STYLES, THEMES, isLight, lookKey, resolveLook, withoutPhoto } from '../src/renderer/looks.js';
import { PALETTES, contrast, paletteTokens } from '../src/renderer/palettes.js';

const ORIGINAL = { theme: 'timberline', background: 'night', style: 'imessage', effect: 'snow', dim: 0 };
const id = '0b6e2f0e-1111-4222-8333-123456789abc';

test('a person keeps one look across iMessage and SMS, and groups have their own', () => {
  const chat = (guid, ...addresses) => ({ guid, style: addresses.length > 1 ? 43 : 45, participants: addresses.map(address => ({ address })) });
  assert.equal(lookKey(chat('iMessage;-;+14155550188', '+14155550188')), lookKey(chat('SMS;-;4155550188', '(415) 555-0188')));
  assert.equal(lookKey(chat('iMessage;+;chat1', '+14155550188', '+14155550199')), 'iMessage;+;chat1');
});

test("a person's look overrides only what it changes", () => {
  assert.deepEqual(resolveLook([], { background: 'aurora', style: 'frost' }, { style: 'neon' }), { ...ORIGINAL, background: 'aurora', style: 'neon' });
  assert.deepEqual(resolveLook([], {}, null), ORIGINAL);
});

test('looks fall back when their photo or style no longer exists', () => {
  assert.equal(resolveLook([id], { background: `photo:${id}`, dim: 30 }).background, `photo:${id}`);
  assert.deepEqual(resolveLook([], { background: `photo:${id}`, dim: 30, style: 'gone' }), ORIGINAL);
  const looks = { everyone: { background: 'aurora' }, people: { a: { background: `photo:${id}`, dim: 30 }, b: { background: `photo:${id}`, dim: 30, style: 'neon' } } };
  assert.deepEqual(withoutPhoto(looks, id), { everyone: { background: 'aurora' }, people: { b: { style: 'neon' } } });
});

test('every theme brings parts that exist, and everything else layers on top', () => {
  for (const theme of THEMES) {
    assert.ok(BACKGROUNDS.some(b => b.id === theme.background) && STYLES.some(s => s.id === theme.style) && EFFECTS.some(e => e.id === theme.effect), theme.id);
  }
  assert.deepEqual(resolveLook([], { theme: 'cute' }, { style: 'neon' }), { theme: 'cute', background: 'bubblegum', style: 'neon', effect: 'hearts', dim: 0 });
  assert.equal(resolveLook([], { theme: 'cute' }, { theme: 'hacker' }).theme, 'cute', 'a person cannot change the app theme');
  assert.equal(isLight(resolveLook([], { theme: 'cute' })), true);
  assert.equal(isLight(resolveLook([], { theme: 'cute', dim: 60 })), false);
});

test('the extra themes are complete, unique and readable', () => {
  assert.equal(PALETTES.length, 51);
  for (const list of [THEMES, BACKGROUNDS]) {
    assert.equal(new Set(list.map(item => item.id)).size, list.length, 'ids must be unique');
    for (const item of list) assert.ok(GROUPS.includes(item.group), item.id);
  }
  for (const palette of PALETTES) {
    assert.ok(!!palette.photo !== !!palette.art, `${palette.id} needs a photo or art`);
    for (const [piece, shape] of palette.art ?? []) {
      assert.ok(ART[piece], `${palette.id}: ${piece}`);
      if (['scatter', 'row', 'shape'].includes(piece)) assert.ok(SHAPES[shape], `${palette.id}: ${shape}`);
    }
    const { panel, glass, tokens } = paletteTokens(palette);
    for (const [name, value] of Object.entries(tokens)) assert.ok(value && !/undefined|NaN/.test(value), `${palette.id} ${name}: ${value}`);
    const check = (ink, surfaces, least) => { for (const surface of surfaces) assert.ok(contrast(tokens[ink], surface) >= least, `${palette.id} ${ink} on ${surface}: ${contrast(tokens[ink], surface).toFixed(2)}`); };
    check('--ink', [panel, glass], 7);
    check('--muted', [panel, glass], 4.5);
    check('--link-ink', [panel, glass], 4.5);
    check('--select-ink', [palette.accent], 4.5);
    if (!palette.glow) { check('--mine-ink', palette.mine, 4.5); check('--theirs-ink', [palette.theirs], 4.5); }
  }
});
