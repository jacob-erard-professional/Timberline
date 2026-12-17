// The backdrop: a photo or painted sky, with optional snow. The night photo's own brightest stars also twinkle.
import { BACKGROUNDS, customId, paintBackground, photoUrl } from './looks.js';

const SKY = 0.46; // the part of the night photo, from the top, that is open sky
const random = (low, high) => low + Math.random() * (high - low);

/** Finds isolated bright points in the photo's sky, as fractions of the photo's size. */
function findStars(photo) {
  const width = photo.naturalWidth, height = Math.round(photo.naturalHeight * SKY);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(photo, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const light = (x, y) => { const i = (y * width + x) * 4; return data[i] + data[i + 1] + data[i + 2]; };
  const stars = [];
  for (let y = 6; y < height - 6; y++) {
    for (let x = 6; x < width - 6; x++) {
      const value = light(x, y);
      if (value < 560) continue;
      const around = (light(x - 5, y) + light(x + 5, y) + light(x, y - 5) + light(x, y + 5)) / 4;
      if (value - around < 260 || stars.some(s => Math.hypot(s.px - x, s.py - y) < 12)) continue;
      const i = (y * width + x) * 4;
      stars.push({ px: x, py: y, value, x: x / width, y: y / photo.naturalHeight, color: `${data[i]},${data[i + 1]},${data[i + 2]}`, speed: random(0.5, 2), phase: random(0, 7) });
    }
  }
  return stars.sort((a, b) => b.value - a.value).slice(0, 110);
}

const centered = { x: 0.5, y: 0.5 };

/** Loads a background as { image, width, height, focus, stars }. */
async function loadBackground(id) {
  const custom = customId(id);
  const background = custom ? { photo: photoUrl(custom), focus: centered } : BACKGROUNDS.find(b => b.id === id);
  if (!background.photo) {
    const image = new OffscreenCanvas(1600, 1000);
    const ctx = image.getContext('2d');
    paintBackground(ctx, background, 1600, 1000);
    const pixels = ctx.getImageData(0, 0, 1600, 1000); // fine grain hides the bands in dark gradients
    for (let i = 0; i < pixels.data.length; i += 4) { const grain = random(-3, 3); for (let c = 0; c < 3; c++) pixels.data[i + c] += grain; }
    ctx.putImageData(pixels, 0, 0);
    return { image, width: 1600, height: 1000, focus: centered, stars: [] };
  }
  const image = new Image();
  image.src = background.photo;
  await image.decode();
  // Focus is what to keep when the window crops the photo.
  return { image, width: image.naturalWidth, height: image.naturalHeight, focus: background.focus, stars: id === 'night' ? findStars(image) : [] };
}

/** setSidebar(shown) keeps the picture framed beside the sidebar. show({ background, dim, snow }) changes the scene. */
export function startScene(still, live) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const loaded = new Map();
  let current = null, look = { dim: 0, snow: false }, wanted = '';
  let flakes = [], box = null, sidebar = false, width = 0, height = 0, frame = 0, last = 0;

  function paint() {
    if (!current) return;
    const { image, focus } = current;
    width = innerWidth;
    height = innerHeight;
    const ratio = devicePixelRatio || 1;
    still.width = width * ratio;
    still.height = height * ratio;
    live.width = width;
    live.height = height;
    const left = sidebar ? document.querySelector('.sidebar')?.getBoundingClientRect().right ?? 0 : 0;
    const scale = Math.max((width - left) / current.width, height / current.height);
    const w = current.width * scale, h = current.height * scale;
    box = { left, w, h, x: left + (width - left - w) * focus.x, y: (height - h) * focus.y };

    const ctx = still.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.imageSmoothingQuality = 'high';
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, width - left, height);
    ctx.clip();
    ctx.drawImage(image, box.x, box.y, w, h);
    ctx.restore();
    if (left) { // behind the sidebar's glass, continue the scene as a reflection so no edge shows
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, left, height);
      ctx.clip();
      ctx.translate(left * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, box.x, box.y, w, h);
      ctx.restore();
    }
    if (look.dim) {
      ctx.fillStyle = `rgba(4, 7, 14, ${look.dim / 100})`;
      ctx.fillRect(0, 0, width, height);
    }
    const count = !look.snow ? 0 : Math.round(Math.min(170, Math.max(50, width * height / 11000)));
    flakes = Array.from({ length: count }, () => {
      const near = Math.random() ** 2.5;
      return { x: random(0, width), y: random(0, height), near, r: 0.5 + near * 1.7, fall: 12 + near * 34, sway: random(4, 14), phase: random(0, 7) };
    });
    draw(0);
  }

  function draw(elapsed) {
    if (!current) return;
    const ctx = live.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    const now = performance.now() / 1000;
    for (const star of current.stars) {
      const x = box.x + star.x * box.w, y = box.y + star.y * box.h;
      const pulse = Math.sin(now * star.speed + star.phase) * (1 - look.dim / 100);
      if (pulse <= 0 || x < box.left || x > width) continue;
      const r = 2.5 + pulse * 4;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, `rgba(${star.color},${pulse * 0.95})`);
      glow.addColorStop(0.3, `rgba(${star.color},${pulse * 0.3})`);
      glow.addColorStop(1, `rgba(${star.color},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.fillStyle = '#dfe7f5';
    for (const f of flakes) {
      f.y += f.fall * elapsed;
      f.x += (Math.sin(now * 0.7 + f.phase) * f.sway + 4) * elapsed;
      if (f.y > height + 4) { f.y = -4; f.x = random(0, width); }
      if (f.x > width + 4) f.x = -4;
      ctx.globalAlpha = 0.16 + f.near * 0.4;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(time) {
    frame = requestAnimationFrame(loop);
    if (time - last < 32) return; // 30 fps is plenty for snow
    draw(Math.min((time - last) / 1000, 0.1));
    last = time;
  }

  // Things only move while you're looking at them, so the app costs nothing in the background.
  function update() {
    cancelAnimationFrame(frame);
    if (current && (look.snow || current.stars.length) && !document.hidden && document.hasFocus() && !reduced.matches) frame = requestAnimationFrame(loop);
  }

  /** Leaves a copy of the old picture on top and fades it away. */
  function crossfade() {
    if (!still.width || reduced.matches) return;
    const ghost = still.cloneNode();
    ghost.removeAttribute('id');
    ghost.getContext('2d').drawImage(still, 0, 0);
    still.after(ghost);
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease-out' }).onfinish = () => ghost.remove();
  }

  async function show(next) {
    const { background } = next;
    wanted = background;
    if (!loaded.has(background)) loaded.set(background, loadBackground(background));
    let scene;
    try { scene = await loaded.get(background); } catch { loaded.delete(background); if (background !== 'night') await show({ ...next, background: 'night' }); return; }
    if (wanted !== background) return; // another conversation was opened while this loaded
    if (scene === current && next.dim === look.dim && next.snow === look.snow) return;
    if (current && scene !== current) crossfade();
    current = scene;
    look = next;
    paint();
    update();
  }

  addEventListener('resize', paint);
  for (const name of ['focus', 'blur']) addEventListener(name, update);
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  return { show, setSidebar(shown) { sidebar = shown; paint(); } };
}
