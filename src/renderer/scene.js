// The backdrop: the night photo, with its own brightest stars twinkling and light snow falling in front.

const PHOTO = 'backdrop.jpg';
const SKY = 0.46; // the part of the photo, from the top, that is open sky
const FOCUS = { x: 0.12, y: 0.4 }; // what to keep when the window crops the photo: the tall pines and the Milky Way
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

/** Returns setSidebar(shown): keeps the photo framed in the space beside the sidebar. */
export async function startScene(still, live) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const photo = new Image();
  photo.src = PHOTO;
  await photo.decode();
  const stars = findStars(photo);
  let flakes = [], box = null, sidebar = false, width = 0, height = 0, frame = 0, last = 0;

  function paint() {
    width = innerWidth;
    height = innerHeight;
    const ratio = devicePixelRatio || 1;
    still.width = width * ratio;
    still.height = height * ratio;
    live.width = width;
    live.height = height;
    const left = sidebar ? document.querySelector('.sidebar')?.getBoundingClientRect().right ?? 0 : 0;
    const scale = Math.max((width - left) / photo.naturalWidth, height / photo.naturalHeight);
    const w = photo.naturalWidth * scale, h = photo.naturalHeight * scale;
    box = { left, w, h, x: left + (width - left - w) * FOCUS.x, y: (height - h) * FOCUS.y };

    const ctx = still.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.imageSmoothingQuality = 'high';
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, width - left, height);
    ctx.clip();
    ctx.drawImage(photo, box.x, box.y, w, h);
    ctx.restore();
    if (left) { // behind the sidebar's glass, continue the scene as a reflection so no edge shows
      ctx.beginPath();
      ctx.rect(0, 0, left, height);
      ctx.clip();
      ctx.translate(left * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(photo, box.x, box.y, w, h);
    }
    const count = Math.round(Math.min(170, Math.max(50, width * height / 11000)));
    flakes = Array.from({ length: count }, () => {
      const near = Math.random() ** 2.5;
      return { x: random(0, width), y: random(0, height), near, r: 0.5 + near * 1.7, fall: 12 + near * 34, sway: random(4, 14), phase: random(0, 7) };
    });
    draw(0);
  }

  function draw(elapsed) {
    const ctx = live.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    const now = performance.now() / 1000;
    for (const star of stars) {
      const x = box.x + star.x * box.w, y = box.y + star.y * box.h;
      const pulse = Math.sin(now * star.speed + star.phase);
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

  // Snow only falls while you're looking at it, so the app costs nothing in the background.
  function update() {
    cancelAnimationFrame(frame);
    if (!document.hidden && document.hasFocus() && !reduced.matches) frame = requestAnimationFrame(loop);
  }

  paint();
  update();
  addEventListener('resize', paint);
  for (const name of ['focus', 'blur']) addEventListener(name, update);
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  return shown => { sidebar = shown; paint(); };
}
