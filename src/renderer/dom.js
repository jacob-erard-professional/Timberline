/** Small element builder. Strings always become text nodes, so message content can never turn into markup. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key in el && !key.startsWith('aria')) el[key] = value;
    else el.setAttribute(key, value);
  }
  el.append(...children.flat().filter(child => child != null && child !== false && child !== ''));
  return el;
}

const PATHS = {
  heart: 'M12 20.500C5 15.500 3 12 3 8.600 3 5.900 5 4 7.400 4 9.300 4 11 5 12 6.800 13 5 14.700 4 16.600 4 19 4 21 5.900 21 8.600c0 3.400-2 6.900-9 11.900z',
  compose: 'M11 4.5H6.5A2.5 2.5 0 0 0 4 7v10.500a2.500 2.500 0 0 0 2.500 2.500H17a2.500 2.500 0 0 0 2.500-2.500V13M18.200 3.800a1.600 1.600 0 0 1 2.200 2.200L12.500 14l-3 .8.8-3z',
  search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300 20 20',
  settings: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0z',
  plus: 'M12 5v14M5 12h14',
  send: 'M12 19V5.500M6 11.200l6-6 6 6',
  smile: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM8.300 14a4.200 4.200 0 0 0 7.400 0M9.200 9.300v.9M14.800 9.300v.9',
  close: 'M6.500 6.500l11 11M17.500 6.500l-11 11',
  chevron: 'M9.500 6l6 6-6 6',
  back: 'M14.500 6l-6 6 6 6',
  file: 'M7 3.500h6.500L18 8v12.500H7zM13.500 3.500V8H18',
  save: 'M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14',
  pin: 'M9 4h6l-.7 6 2.700 3H7l2.700-3zM12 13v7',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

/** Updates a list in place, rebuilding only items whose signature changed. Keeps images from flickering. */
export function reconcile(container, items) {
  const existing = new Map([...container.children].map(el => [el.dataset.key, el]));
  let cursor = container.firstElementChild;
  for (const { key, sig, build } of items) {
    let el = existing.get(key);
    existing.delete(key);
    if (!el || el.signature !== sig) {
      const fresh = build();
      fresh.dataset.key = key;
      fresh.signature = sig;
      if (el) { if (cursor === el) cursor = el.nextElementSibling; el.replaceWith(fresh); if (cursor === fresh.nextElementSibling) cursor = fresh; }
      el = fresh;
    }
    if (el === cursor) cursor = cursor.nextElementSibling;
    else container.insertBefore(el, cursor);
  }
  for (const el of existing.values()) el.remove();
}
