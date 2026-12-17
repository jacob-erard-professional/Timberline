// The Settings panel. It sits over the conversation list, so the open conversation previews every change live.
import { h, icon } from './dom.js';
import { BACKGROUNDS, EFFECTS, STYLES, THEMES, PHOTO_DIM, customId, paintBackground, photoUrl } from './looks.js';

const MAX_SIDE = 2560;

/** Shrinks and re-encodes a picture, which also straightens it and drops metadata such as where it was taken. */
async function preparePhoto(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`Couldn't open “${file.name}”. Try a JPEG, PNG or WebP picture.`); });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer();
}

function thumbnail(background) {
  if (background.photo) return h('img', { src: background.photo, alt: '' });
  const canvas = h('canvas', { width: 160, height: 100 });
  paintBackground(canvas.getContext('2d'), background, 160, 100);
  return canvas;
}

const sample = (mine, text) => h('div', { class: `row first ${mine ? 'mine' : 'theirs'}`, 'data-from': mine ? 'You' : 'Them' },
  h('div', { class: 'stack' }, h('div', { class: 'part' }, h('div', { class: 'bubble tail' }, text))));

/**
 * `person` is the open conversation's name, or null. `read(scope)` gives the look being edited, `write(scope, change)` saves
 * part of it, and `reset(scope)` clears it. Scopes are 'person' and 'everyone'.
 */
export function appearancePanel({ top, person, scope, photos, read, write, reset, isCustomized, onScope, addPhoto, removePhoto, onError, onClose, onDisconnect }) {
  const backgrounds = h('div', { class: 'tiles', role: 'group', 'aria-label': 'Background' });
  const styles = h('div', { class: 'tiles', role: 'group', 'aria-label': 'Message style' });
  const dim = h('input', { type: 'range', min: 0, max: 80, step: 5, 'aria-label': 'Darken background', oninput: () => { write(scope, { dim: Number(dim.value) }); syncReset(); } });
  const effect = h('select', { 'aria-label': 'Floating effect', onchange: () => { write(scope, { effect: effect.value }); syncReset(); } }, EFFECTS.map(e => h('option', { value: e.id }, e.name)));
  const themes = h('div', { class: 'tiles', role: 'group', 'aria-label': 'App theme' });
  const themeSection = h('div', {}, h('h3', {}, 'App theme'), themes);
  const resetButton = h('button', { class: 'reset', onclick: () => { reset(scope); sync(); } });
  const note = h('p', { class: 'panel-note' });
  const picker = h('input', {
    type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Choose a photo',
    onchange: async () => {
      const [file] = picker.files;
      picker.value = '';
      if (!file) return;
      try {
        const id = await addPhoto(await preparePhoto(file));
        write(scope, { background: `photo:${id}`, dim: PHOTO_DIM });
        buildBackgrounds();
        sync();
      } catch (error) { onError(error.message); }
    },
  });

  const tile = (id, name, picture, choose) => h('button', { class: 'tile', 'data-id': id, title: name, onclick: () => { choose(); sync(); } }, h('span', { class: 'tile-picture' }, picture), h('span', { class: 'tile-name' }, name));

  function buildBackgrounds() {
    backgrounds.replaceChildren(
      ...photos().map((id, i) => h('div', { class: 'tile-wrap' },
        tile(`photo:${id}`, `Your photo ${i + 1}`, h('img', { src: photoUrl(id), alt: '' }), () => write(scope, { background: `photo:${id}`, dim: PHOTO_DIM })),
        h('button', { class: 'remove', 'aria-label': `Delete your photo ${i + 1}`, title: 'Delete', onclick: async () => { try { await removePhoto(id); } catch (error) { onError(error.message); } buildBackgrounds(); sync(); } }, icon('close')))),
      ...BACKGROUNDS.map(b => tile(b.id, b.name, thumbnail(b), () => write(scope, { background: b.id, dim: 0 }))),
      h('button', { class: 'tile add', onclick: () => picker.click() }, h('span', { class: 'tile-picture' }, icon('plus')), h('span', { class: 'tile-name' }, 'Add Photo')));
  }

  function syncReset() {
    resetButton.hidden = !isCustomized(scope);
    resetButton.textContent = scope === 'person' ? 'Use the whole-app look' : `Reset to the ${THEMES.find(t => t.id === read(scope).theme).name} look`;
  }

  function sync() {
    const look = read(scope);
    for (const [group, value] of [[themes, look.theme], [backgrounds, look.background], [styles, look.style]]) {
      for (const button of group.querySelectorAll('.tile[data-id]')) button.setAttribute('aria-pressed', button.dataset.id === value);
    }
    dim.value = look.dim;
    effect.value = look.effect;
    themeSection.hidden = scope === 'person'; // a theme covers the whole app, so it can't belong to one person
    for (const button of scopes.children) button.setAttribute('aria-pressed', button.dataset.scope === scope);
    note.textContent = scope === 'person' ? `Only changes your conversation with ${person}.` : 'Changes the whole app. People with their own look keep it.';
    syncReset();
  }

  const choice = (value, label) => h('button', { 'data-scope': value, title: label, onclick: () => { scope = value; onScope(value); sync(); } }, label);
  const scopes = h('div', { class: 'scopes', role: 'group', 'aria-label': 'Who this look is for' }, choice('everyone', 'Whole app'), person && choice('person', `Just ${person}`));
  themes.append(...THEMES.map(t => tile(t.id, t.name, h('span', { class: 'mini', 'data-theme': t.id },
    thumbnail(BACKGROUNDS.find(b => b.id === t.background)), h('span', { class: 'mini-side' }, 'Aa', h('i'), h('i'), h('i')),
    h('span', { class: 'sample', 'data-style': t.style }, h('span', { class: 'messages' }, sample(false, 'Hey'), sample(true, 'Hi')))), () => write(scope, { theme: t.id }))));
  styles.append(...STYLES.map(s => tile(s.id, s.name, h('span', { class: 'sample', 'data-style': s.id }, h('span', { class: 'messages' }, sample(false, 'You up?'), sample(true, 'Always'))), () => write(scope, { style: s.id }))));
  buildBackgrounds();
  sync();

  return h('aside', { class: 'sidebar panel', 'aria-label': 'Settings' },
    h('div', { class: 'sidebar-top' }, top, h('button', { class: 'done', onclick: onClose }, 'Done')),
    h('h2', {}, 'Settings'), scopes, note,
    h('div', { class: 'scroll' }, themeSection,
      h('h3', {}, 'Background'), backgrounds, picker,
      h('label', { class: 'setting' }, 'Darken', dim),
      h('label', { class: 'setting' }, 'Floating effect', effect),
      h('h3', {}, 'Messages'), styles, resetButton,
      h('button', { class: 'disconnect', onclick: onDisconnect }, 'Disconnect from server')));
}
