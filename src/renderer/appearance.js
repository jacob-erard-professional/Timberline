// The Settings panel. It sits over the conversation list, so the open conversation previews every change live.
import { h, icon } from './dom.js';
import { BACKGROUNDS, EFFECTS, GROUPS, STYLES, THEMES, PHOTO_DIM, customId, paintBackground, photoUrl } from './looks.js';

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
  const canvas = h('canvas', { width: 320, height: 200 });
  canvas.background = background;
  unpainted.observe(canvas);
  return canvas;
}
/** Paints each thumbnail the first time it is seen, so opening Settings doesn't paint over a hundred at once. */
const unpainted = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    unpainted.unobserve(target);
    paintBackground(target.getContext('2d'), target.background, target.width, target.height);
  }
});

const PHOTOS = 'Your Photos';

/**
 * Shows `tiles` a folder at a time. `items` are the { id, name, group } behind the tiles; anything else, such as your photos,
 * goes in a Your Photos folder. `cover(id)` draws a picture for a folder's cover. Opens on the folder holding `start`. Typing in `search` looks through every folder.
 */
function folderView(tiles, items, start, search, cover) {
  const label = tiles.getAttribute('aria-label');
  const groupOf = id => items.find(item => item.id === id)?.group ?? PHOTOS;
  let open = start ? groupOf(start) : null;
  const folders = h('div', { class: 'tiles folders', role: 'group', 'aria-label': `${label} folders` });
  const title = h('span', {});
  const back = h('button', { class: 'back', onclick: () => { open = null; update(); } }, icon('back'), 'Folders');
  const bar = h('div', { class: 'folder-bar', role: 'group', 'aria-label': `${label} folder` }, back, title);
  const empty = h('p', { class: 'panel-note', hidden: true }, 'Nothing matches.');
  const entries = () => [...tiles.children].map(el => ({ el, id: el.querySelector('.tile')?.dataset.id ?? el.dataset.id }));

  function buildFolders() {
    const groups = [...(entries().some(e => groupOf(e.id) === PHOTOS) ? [PHOTOS] : []), ...GROUPS];
    folders.replaceChildren(...groups.map(group => {
      const inside = entries().filter(e => groupOf(e.id) === group && e.id !== 'add');
      const covers = inside.slice(0, 4).map(e => h('span', { class: 'cover' }, cover(e.id)));
      return h('button', { class: 'tile folder', title: group, onclick: () => { open = group; update(); } },
        h('span', { class: 'tile-picture' }, covers.length ? covers : icon('plus')),
        h('span', { class: 'tile-name' }, `${group} · ${inside.length}`));
    }));
  }

  function update() {
    const words = search?.value.trim().toLowerCase() ?? '';
    let shown = 0;
    for (const { el, id } of entries()) {
      const item = items.find(i => i.id === id);
      const visible = words ? !!item && `${item.name} ${item.group}`.toLowerCase().includes(words) : groupOf(id) === open;
      el.hidden = !visible;
      shown += visible;
    }
    folders.hidden = !!words || !!open;
    tiles.hidden = bar.hidden = !folders.hidden;
    bar.hidden ||= !!words;
    title.textContent = open ?? '';
    empty.hidden = folders.hidden ? shown > 0 : true;
  }
  search?.addEventListener('input', update);
  return { parts: [folders, bar, tiles, empty], update, rebuild() { buildFolders(); update(); }, open(group) { open = group; if (search) search.value = ''; update(); } };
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
  const themeSearch = h('input', { type: 'search', placeholder: `Search ${THEMES.length} themes`, 'aria-label': 'Search themes', spellcheck: false });
  const backgroundSearch = h('input', { type: 'search', placeholder: `Search ${BACKGROUNDS.length} backgrounds`, 'aria-label': 'Search backgrounds', spellcheck: false });
  const backgroundOf = id => BACKGROUNDS.find(b => b.id === id);
  const themeFolders = folderView(themes, THEMES, read('everyone').theme, themeSearch, id => thumbnail(backgroundOf(THEMES.find(t => t.id === id).background)));
  const backgroundFolders = folderView(backgrounds, BACKGROUNDS, read(scope).background, backgroundSearch,
    id => (backgroundOf(id) ? thumbnail(backgroundOf(id)) : h('img', { src: photoUrl(customId(id)), alt: '' })));
  const themeSection = h('div', {}, h('h3', {}, 'App theme'), h('label', { class: 'search' }, icon('search'), themeSearch), themeFolders.parts);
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
        backgroundFolders.open(PHOTOS);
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
      h('button', { class: 'tile add', 'data-id': 'add', onclick: () => picker.click() }, h('span', { class: 'tile-picture' }, icon('plus')), h('span', { class: 'tile-name' }, 'Add Photo')),
      ...BACKGROUNDS.map(b => tile(b.id, b.name, thumbnail(b), () => write(scope, { background: b.id, dim: 0 }))));
    backgroundFolders.rebuild();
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
  themeFolders.rebuild();
  sync();

  return h('aside', { class: 'sidebar panel', 'aria-label': 'Settings' },
    h('div', { class: 'sidebar-top' }, top, h('button', { class: 'done', onclick: onClose }, 'Done')),
    h('h2', {}, 'Settings'), scopes, note,
    h('div', { class: 'scroll' }, themeSection,
      h('h3', {}, 'Background'), h('label', { class: 'search' }, icon('search'), backgroundSearch), backgroundFolders.parts, picker,
      h('label', { class: 'setting' }, 'Darken', dim),
      h('label', { class: 'setting' }, 'Floating effect', effect),
      h('h3', {}, 'Messages'), styles, resetButton,
      h('button', { class: 'disconnect', onclick: onDisconnect }, 'Disconnect from server')));
}
