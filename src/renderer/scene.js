// The backdrop: a photo or painted sky, with something optionally drifting in front. The night photo's own brightest stars also twinkle.
import { drawShape } from './art.js';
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
    if (background.flat) return { image, width: 1600, height: 1000, focus: centered, stars: [] };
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

const GLYPHS = [...'01<>/{}[]=+*#$%&;:アイウエオカキクケコサシスセソ'];

const pick = (tones, f) => tones[Math.floor(f.tone * tones.length)];
const tumble = shape => (ctx, f, now, tones) => {
  ctx.globalAlpha = 0.45 + f.near * 0.45;
  ctx.scale(1, 0.55 + 0.45 * Math.sin(now * 1.3 + f.phase));
  drawShape(ctx, shape, 0, 0, f.r, now * (f.tone - 0.5) * 1.6 + f.phase, pick(tones, f));
};
const glowing = (ctx, r, [core, edge]) => {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  glow.addColorStop(0, core);
  glow.addColorStop(0.2, `${edge}a0`);
  glow.addColorStop(1, `${edge}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(-r, -r, r * 2, r * 2);
};

/** What can drift past. `up` rises, `size` is the radius range, and `draw` paints one at 0,0 with
 * `f.near` from 0 (far) to 1 (near). `tones` are the usual colors, which a theme can replace. */
const DRIFT = {
  snow: { count: 1, size: [0.5, 2.2], speed: [12, 46], draw(ctx, f) {
    ctx.globalAlpha = 0.16 + f.near * 0.4;
    ctx.fillStyle = '#dfe7f5';
    ctx.beginPath();
    ctx.arc(0, 0, f.r, 0, 7);
    ctx.fill();
  } },
  hearts: { count: 0.3, size: [4, 11], speed: [10, 30], tones: ['#ffffff', '#ff86b6'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = 0.4 + f.near * 0.4;
    drawShape(ctx, 'heart', 0, 0, f.r, Math.sin(now + f.phase) * 0.35, pick(tones, f));
  } },
  code: { count: 0.3, size: [10, 15], speed: [40, 120], tail: 14, tones: ['#2bff7a', '#d6ffe2'], draw(ctx, f, now, tones) {
    ctx.font = `${f.r}px 'JetBrains Mono', monospace`;
    for (let i = 0; i < 14; i++) {
      ctx.globalAlpha = (0.2 + f.near * 0.35) * (1 - i / 14);
      ctx.fillStyle = i ? tones[0] : tones[1];
      ctx.fillText(GLYPHS[Math.floor(f.tone * 997 + i * 7 + now * (i ? 0.6 : 8)) % GLYPHS.length], 0, -i * f.r * 1.15);
    }
  } },
  fireflies: { count: 0.28, size: [1.2, 2.6], speed: [3, 10], up: true, tones: ['#ffe9a8', '#ffb850'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = Math.max(0, Math.sin(now * (0.5 + f.tone) + f.phase)) * 0.9;
    glowing(ctx, f.r * 5, tones);
  } },
  bubbles: { count: 0.4, size: [2, 9], speed: [14, 44], up: true, tones: ['#d8fbff'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = 0.25 + f.near * 0.35;
    ctx.strokeStyle = tones[0];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, f.r, 0, 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, f.r * 0.65, 3.6, 4.6);
    ctx.stroke();
  } },
  petals: { count: 0.4, size: [3.5, 8], speed: [14, 38], tones: ['#ffb3cb', '#ffffff'], draw: tumble('petal') },
  leaves: { count: 0.28, size: [5, 12], speed: [16, 42], tones: ['#e8842c', '#c9441c', '#f2bd4b'], draw: tumble('leaf') },
  rain: { count: 1, size: [5, 16], speed: [420, 900], straight: true, tones: ['#c3d2ff'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = 0.14 + f.near * 0.26;
    ctx.fillStyle = pick(tones, f);
    ctx.fillRect(0, -f.r * 1.5, 1 + f.near * 0.6, f.r * 2.5);
  } },
  embers: { count: 0.5, size: [0.8, 2.2], speed: [18, 60], up: true, tones: ['#ffd08a', '#ff5a1f'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = 0.45 + Math.sin(now * 5 * (0.5 + f.tone) + f.phase) * 0.35;
    glowing(ctx, f.r * 4, tones);
  } },
  sparkles: { count: 0.4, size: [2.5, 7], speed: [2, 8], tones: ['#ffffff'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = Math.max(0, Math.sin(now * (0.7 + f.tone) + f.phase)) * 0.9;
    drawShape(ctx, 'spark', 0, 0, f.r, 0, pick(tones, f));
  } },
  confetti: { count: 0.5, size: [2.5, 5], speed: [26, 70], tones: ['#ffd36e', '#ff7fd8', '#6ff2e8'], draw(ctx, f, now, tones) {
    ctx.globalAlpha = 0.5 + f.near * 0.4;
    ctx.rotate(now * (f.tone - 0.5) * 3 + f.phase);
    ctx.scale(1, Math.sin(now * 2.4 + f.phase));
    ctx.fillStyle = pick(tones, f);
    ctx.fillRect(-f.r, -f.r * 0.5, f.r * 2, f.r);
  } },
};

/** setSidebar(shown) keeps the picture framed beside the sidebar. show({ background, dim, effect, tones }) changes the scene. */
export function startScene(still, live) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const loaded = new Map();
  let current = null, look = { dim: 0, effect: 'none' }, wanted = '';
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
    const drift = DRIFT[look.effect];
    const count = !drift ? 0 : Math.round(Math.min(170, Math.max(50, width * height / 11000)) * drift.count);
    const between = ([low, high], t) => low + (high - low) * t;
    flakes = Array.from({ length: count }, () => {
      const near = Math.random() ** 2.5;
      return { x: random(0, width), y: random(0, height), near, r: between(drift.size, near), fall: between(drift.speed, near) * (drift.up ? -1 : 1), sway: drift.tail || drift.straight ? 0 : random(4, 14), phase: random(0, 7), tone: Math.random() };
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
    const drift = DRIFT[look.effect];
    for (const f of flakes) {
      const past = 14 + (drift.tail ?? 0) * f.r * 1.2; // far enough off screen that nothing pops out of view
      f.y += f.fall * elapsed;
      if (f.sway) f.x += (Math.sin(now * 0.7 + f.phase) * f.sway + 4) * elapsed;
      if (f.y > height + past) { f.y = -14; f.x = random(0, width); }
      if (f.y < -past) { f.y = height + 14; f.x = random(0, width); }
      if (f.x > width + 14) f.x = -14;
      ctx.save();
      ctx.translate(f.x, f.y);
      drift.draw(ctx, f, now, look.tones ?? drift.tones);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function loop(time) {
    frame = requestAnimationFrame(loop);
    if (time - last < 32) return; // 30 fps is plenty for drifting
    draw(Math.min((time - last) / 1000, 0.1));
    last = time;
  }

  // Things only move while you're looking at them, so the app costs nothing in the background.
  function update() {
    cancelAnimationFrame(frame);
    if (current && (flakes.length || current.stars.length) && !document.hidden && document.hasFocus() && !reduced.matches) frame = requestAnimationFrame(loop);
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
    const picture = loaded.get(background) ?? loadBackground(background);
    loaded.delete(background);
    loaded.set(background, picture); // the most recent few stay ready, since each one takes several megabytes
    if (loaded.size > 8) loaded.delete(loaded.keys().next().value);
    let scene;
    try { scene = await picture; } catch { loaded.delete(background); if (background !== 'night') await show({ ...next, background: 'night' }); return; }
    if (wanted !== background) return; // another conversation was opened while this loaded
    if (scene === current && next.dim === look.dim && next.effect === look.effect && next.tones === look.tones) return;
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
