// The pieces painted backgrounds are made of. Each takes (ctx, width, height, ...options), with positions as fractions of the
// picture and sizes as fractions of its width, so the same art works for a thumbnail and a full window. No DOM.

/** The same numbers every time, so a painted background never changes between visits. */
export function dice(seed) {
  let state = seed;
  return (low, high) => { state = (state * 16807) % 2147483647; return low + (state / 2147483647) * (high - low); };
}

export function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}

const poly = (ctx, points) => { ctx.beginPath(); for (const [x, y] of points) ctx.lineTo(x, y); ctx.fill(); };
const spokes = (ctx, count, inner, outer = 1) => poly(ctx, Array.from({ length: count * 2 }, (_, i) => {
  const a = i * Math.PI / count - Math.PI / 2, d = i % 2 ? inner : outer;
  return [Math.cos(a) * d, Math.sin(a) * d];
}));
const oval = (ctx, x, y, rx, ry, turn = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fill(); };
const around = (count, draw) => { for (let i = 0; i < count; i++) draw(i * 2 * Math.PI / count); };

/** Small drawings, about 1 unit in every direction from 0,0. `color` is already the fill. */
export const SHAPES = {
  heart(ctx) { ctx.beginPath(); ctx.moveTo(0, 1); ctx.bezierCurveTo(-1.7, -0.2, -0.8, -1.3, 0, -0.45); ctx.bezierCurveTo(0.8, -1.3, 1.7, -0.2, 0, 1); ctx.fill(); },
  spark(ctx) { spokes(ctx, 4, 0.3); },
  star(ctx) { spokes(ctx, 5, 0.45); },
  flower(ctx) { around(5, a => oval(ctx, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.48, 0.34, a)); ctx.fillStyle = '#ffd866'; oval(ctx, 0, 0, 0.25, 0.25); },
  sunflower(ctx) { around(14, a => oval(ctx, Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.34, 0.13, a)); ctx.fillStyle = '#5b3313'; oval(ctx, 0, 0, 0.42, 0.42); },
  petal(ctx) { ctx.beginPath(); ctx.moveTo(0, 1); ctx.bezierCurveTo(-1.1, 0.1, -0.6, -1, 0, -0.65); ctx.bezierCurveTo(0.6, -1, 1.1, 0.1, 0, 1); ctx.fill(); },
  leaf(ctx) { ctx.beginPath(); ctx.moveTo(0, -1); ctx.quadraticCurveTo(0.95, -0.1, 0, 0.8); ctx.quadraticCurveTo(-0.95, -0.1, 0, -1); ctx.fill(); ctx.fillRect(-0.05, 0.7, 0.1, 0.4); },
  paw(ctx) { oval(ctx, 0, 0.35, 0.55, 0.45); for (const [x, y] of [[-0.68, -0.15], [-0.26, -0.55], [0.26, -0.55], [0.68, -0.15]]) oval(ctx, x, y, 0.2, 0.27); },
  flake(ctx) { around(6, a => { ctx.save(); ctx.rotate(a); ctx.fillRect(-0.05, 0, 0.1, 1); for (const s of [-1, 1]) { ctx.save(); ctx.translate(0, 0.55); ctx.rotate(s * 0.8); ctx.fillRect(-0.045, 0, 0.09, 0.4); ctx.restore(); } ctx.restore(); }); },
  bat(ctx) { poly(ctx, [[0, 0.35], [-0.25, 0.1], [-0.5, 0.3], [-0.7, 0.05], [-1.1, 0.15], [-0.75, -0.4], [-0.25, -0.2], [-0.15, -0.5], [0, -0.35], [0.15, -0.5], [0.25, -0.2], [0.75, -0.4], [1.1, 0.15], [0.7, 0.05], [0.5, 0.3], [0.25, 0.1]]); },
  pumpkin(ctx) {
    for (const x of [-0.5, 0.5, -0.2, 0.2]) oval(ctx, x, 0.1, 0.45, 0.65);
    ctx.fillStyle = '#3f5a1e'; ctx.fillRect(-0.09, -0.85, 0.18, 0.35);
    ctx.fillStyle = '#ffd45e'; poly(ctx, [[-0.5, 0], [-0.3, -0.3], [-0.12, 0]]); poly(ctx, [[0.5, 0], [0.3, -0.3], [0.12, 0]]);
    poly(ctx, [[-0.55, 0.25], [-0.25, 0.35], [0, 0.28], [0.25, 0.35], [0.55, 0.25], [0.28, 0.58], [0, 0.48], [-0.28, 0.58]]);
  },
  strawberry(ctx) {
    ctx.beginPath(); ctx.moveTo(0, 1); ctx.bezierCurveTo(-1, 0.4, -1.1, -0.6, 0, -0.55); ctx.bezierCurveTo(1.1, -0.6, 1, 0.4, 0, 1); ctx.fill();
    ctx.fillStyle = '#fff3c4'; for (const [x, y] of [[-0.4, -0.15], [0, -0.1], [0.4, -0.15], [-0.2, 0.25], [0.2, 0.25], [0, 0.6]]) oval(ctx, x, y, 0.05, 0.08);
    ctx.fillStyle = '#5aa850'; ctx.save(); ctx.translate(0, -0.6); ctx.scale(0.55, 0.35); spokes(ctx, 6, 0.4); ctx.restore();
  },
  bee(ctx) {
    ctx.fillStyle = '#ffffffc0'; oval(ctx, -0.15, -0.5, 0.25, 0.42, -0.4); oval(ctx, 0.25, -0.5, 0.25, 0.42, 0.4);
    ctx.fillStyle = '#ffc928'; oval(ctx, 0, 0.1, 0.8, 0.5); ctx.fillStyle = '#3a2708'; for (const x of [-0.3, 0.02, 0.34]) ctx.fillRect(x, -0.36, 0.15, 0.92); oval(ctx, -0.72, 0.05, 0.22, 0.26);
  },
  boba(ctx, color) {
    ctx.fillStyle = '#8a5a44'; ctx.fillRect(0.1, -1.2, 0.14, 0.8); ctx.fillStyle = color; poly(ctx, [[-0.6, -0.6], [0.6, -0.6], [0.42, 1], [-0.42, 1]]);
    ctx.fillStyle = '#ffffffd0'; ctx.fillRect(-0.7, -0.72, 1.4, 0.16); ctx.fillStyle = '#3c2219'; for (const [x, y] of [[-0.25, 0.8], [0.02, 0.82], [0.28, 0.8], [-0.14, 0.58], [0.16, 0.58]]) oval(ctx, x, y, 0.11, 0.11);
  },
  mushroom(ctx) { ctx.save(); ctx.fillStyle = '#f3e6d2'; ctx.fillRect(-0.22, 0, 0.44, 0.9); ctx.restore(); ctx.beginPath(); ctx.arc(0, 0.1, 0.9, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ffffffd0'; for (const [x, y, r] of [[-0.45, -0.2, 0.14], [0.1, -0.5, 0.17], [0.5, -0.12, 0.12]]) oval(ctx, x, y, r, r); },
  note(ctx) { oval(ctx, -0.35, 0.65, 0.34, 0.25, -0.3); ctx.fillRect(-0.1, -0.9, 0.12, 1.55); poly(ctx, [[0.02, -0.9], [0.65, -0.5], [0.6, -0.1], [0.02, -0.5]]); },
  cup(ctx) { ctx.beginPath(); ctx.moveTo(-0.7, -0.2); ctx.lineTo(0.5, -0.2); ctx.quadraticCurveTo(0.5, 0.8, -0.1, 0.8); ctx.quadraticCurveTo(-0.7, 0.8, -0.7, -0.2); ctx.fill(); ctx.lineWidth = 0.13; ctx.beginPath(); ctx.arc(0.5, 0.15, 0.26, -1.5, 1.7); ctx.stroke(); for (const x of [-0.35, 0.05]) { ctx.beginPath(); ctx.moveTo(x, -0.4); ctx.bezierCurveTo(x + 0.25, -0.6, x - 0.25, -0.8, x, -1); ctx.stroke(); } },
  ghost(ctx) { ctx.beginPath(); ctx.arc(0, -0.2, 0.65, Math.PI, 0); for (const [x, y] of [[0.65, 0.9], [0.4, 0.65], [0.2, 0.9], [0, 0.65], [-0.2, 0.9], [-0.4, 0.65], [-0.65, 0.9]]) ctx.lineTo(x, y); ctx.fill(); ctx.fillStyle = '#1a1026'; oval(ctx, -0.22, -0.2, 0.09, 0.14); oval(ctx, 0.22, -0.2, 0.09, 0.14); },
  invader(ctx) { ['0010000100', '0001001000', '0011111100', '0110110110', '1111111111', '1011111101', '1010000101', '0001101100'].forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') ctx.fillRect(x * 0.2 - 1, y * 0.2 - 0.8, 0.205, 0.205); })); },
  saucer(ctx) { ctx.save(); ctx.fillStyle = '#c9fff0a0'; ctx.beginPath(); ctx.arc(0, -0.1, 0.45, Math.PI, 0); ctx.fill(); ctx.restore(); oval(ctx, 0, 0, 1, 0.28); ctx.fillStyle = '#ffffffc0'; for (const x of [-0.6, -0.2, 0.2, 0.6]) oval(ctx, x, 0.05, 0.07, 0.07); },
  tree(ctx) { poly(ctx, [[0, -1], [0.4, -0.35], [0.2, -0.35], [0.6, 0.25], [0.3, 0.25], [0.75, 0.85], [-0.75, 0.85], [-0.3, 0.25], [-0.6, 0.25], [-0.2, -0.35], [-0.4, -0.35]]); ctx.fillRect(-0.09, 0.8, 0.18, 0.25); },
  palm(ctx) {
    ctx.lineWidth = 0.09; ctx.beginPath(); ctx.moveTo(-0.2, 1); ctx.quadraticCurveTo(-0.15, 0.1, 0.1, -0.5); ctx.stroke();
    for (const [x, y] of [[-0.85, -0.35], [-0.7, -0.85], [-0.1, -1.1], [0.6, -0.95], [0.95, -0.45], [0.7, 0]]) { ctx.beginPath(); ctx.moveTo(0.1, -0.5); ctx.quadraticCurveTo((x + 0.1) / 2, y - 0.4, x, y); ctx.quadraticCurveTo((x + 0.1) / 2, y - 0.1, 0.1, -0.5); ctx.fill(); }
  },
  cactus(ctx) { ctx.lineCap = 'round'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -0.8); ctx.stroke(); ctx.lineWidth = 0.2; for (const [s, y] of [[-1, 0.2], [1, -0.05]]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s * 0.5, y); ctx.lineTo(s * 0.5, y - 0.5); ctx.stroke(); } },
  house(ctx) {
    poly(ctx, [[-0.8, 1], [-0.8, 0], [-0.95, 0], [-0.5, -0.5], [-0.3, -0.25], [-0.3, -0.7], [-0.4, -0.7], [0, -1.3], [0.4, -0.7], [0.3, -0.7], [0.3, -0.1], [0.55, -0.35], [0.95, 0.15], [0.8, 0.15], [0.8, 1]]);
    ctx.fillStyle = '#ffc648'; for (const [x, y] of [[-0.6, 0.2], [-0.08, -0.55], [0.45, 0.35], [-0.08, 0.1]]) ctx.fillRect(x, y, 0.17, 0.26);
  },
  castle(ctx) { poly(ctx, [[-1, 1], [-1, -0.5], [-0.8, -1], [-0.6, -0.5], [-0.6, 0], [-0.3, 0], [-0.3, -0.8], [0, -1.5], [0.3, -0.8], [0.3, 0], [0.6, 0], [0.6, -0.5], [0.8, -1], [1, -0.5], [1, 1]]); },
};

export function drawShape(ctx, name, x, y, r, turn, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(r, r);
  ctx.fillStyle = ctx.strokeStyle = color;
  SHAPES[name](ctx, color);
  ctx.restore();
}

function floorGrid(ctx, w, h, horizon, top, bottom, line) {
  const y0 = horizon * h, floor = ctx.createLinearGradient(0, y0, 0, h);
  floor.addColorStop(0, top);
  floor.addColorStop(1, bottom);
  ctx.fillStyle = floor;
  ctx.fillRect(0, y0, w, h - y0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, w, h - y0);
  ctx.clip();
  ctx.strokeStyle = line;
  ctx.lineWidth = w / 900;
  ctx.beginPath();
  for (let i = -30; i <= 30; i++) { ctx.moveTo(w / 2 + i * w * 0.025, y0); ctx.lineTo(w / 2 + i * w * 0.16, h); }
  for (let i = 0; i < 12; i++) { const y = y0 + (h - y0) * (i / 12) ** 2; ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  ctx.restore();
}

/** Everything a background's `art` list can name. */
export const ART = {
  clouds(ctx, w, h, color, spots) {
    for (const [x, y, size] of spots) for (const [dx, dy, r] of [[-1.1, 0.15, 0.5], [-0.5, -0.2, 0.7], [0.25, -0.35, 0.85], [0.9, 0, 0.62], [1.45, 0.2, 0.42], [0.2, 0.25, 0.7]]) dot(ctx, x * w + dx * size * w, y * h + dy * size * w, r * size * w, color);
  },
  stars(ctx, w, h, count, color, bottom = 1, seed = 5) {
    const roll = dice(seed);
    for (let i = 0; i < count; i++) dot(ctx, roll(0, w), roll(0, h * bottom), roll(0.0004, 0.0014) * w, color);
  },
  /** A sun, moon or planet with a soft halo. */
  orb(ctx, w, h, x, y, r, color, halo) {
    if (halo) {
      const glow = ctx.createRadialGradient(x * w, y * h, r * w * 0.9, x * w, y * h, r * w * 3);
      glow.addColorStop(0, `${halo}70`);
      glow.addColorStop(1, `${halo}00`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }
    dot(ctx, x * w, y * h, r * w, color);
  },
  crescent(ctx, w, h, x, y, r, color) {
    const cx = x * w, cy = y * h, R = r * w;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, R, -1.1, 2.3, true);
    ctx.bezierCurveTo(cx - R * 0.55, cy + R * 0.3, cx - R * 0.3, cy - R * 0.6, cx + Math.cos(-1.1) * R, cy + Math.sin(-1.1) * R);
    ctx.fill();
  },
  planet(ctx, w, h, x, y, r, light, dark, ring) {
    const cx = x * w, cy = y * h, R = r * w;
    const half = (from, to) => { if (!ring) return; ctx.strokeStyle = ring; for (const [size, wide] of [[1.75, 0.2], [2.1, 0.09]]) { ctx.lineWidth = R * wide; ctx.beginPath(); ctx.ellipse(cx, cy, R * size, R * size * 0.28, -0.35, from, to); ctx.stroke(); } };
    half(Math.PI, Math.PI * 2);
    const shade = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.45, R * 0.1, cx, cy, R * 1.05);
    shade.addColorStop(0, light);
    shade.addColorStop(1, dark);
    dot(ctx, cx, cy, R, shade);
    half(0, Math.PI);
  },
  /** A row of hills. `rough` from 0 (dunes) to 1 (peaks). */
  ridge(ctx, w, h, top, tall, color, seed, rough = 0) {
    const roll = dice(seed), a = roll(0, 7), b = roll(0, 7), c = roll(0, 7);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 120; i++) {
      const t = i / 120, smooth = Math.sin(t * 5 + a) * 0.5 + Math.sin(t * 11 + b) * 0.25;
      const peaks = Math.abs((t * 4.3 + a) % 1 - 0.5) * 1.6 + Math.abs((t * 11.7 + b) % 1 - 0.5) * 0.7 + Math.abs((t * 31 + c) % 1 - 0.5) * 0.25 - 0.6;
      ctx.lineTo(t * w, (top + tall * (smooth * (1 - rough) + peaks * rough)) * h);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  },
  waves(ctx, w, h, top, tall, color, count, shift = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 160; i++) ctx.lineTo(i / 160 * w, (top + Math.sin(i / 160 * Math.PI * 2 * count + shift) * tall) * h);
    ctx.lineTo(w, h);
    ctx.fill();
  },
  /** One shape repeated along the ground, standing up. */
  row(ctx, w, h, shape, count, ground, small, big, color, seed) {
    const roll = dice(seed);
    for (let i = 0; i < count; i++) { const r = roll(small, big) * w; drawShape(ctx, shape, (i + roll(0.1, 0.9)) / count * w, ground * h - r * 0.95, r, 0, color); }
  },
  /** One shape, placed by hand. */
  shape(ctx, w, h, shape, x, y, r, color, turn = 0) { drawShape(ctx, shape, x * w, y * h, r * w, turn, color); },
  /** Shapes sprinkled evenly, tilted a little. */
  scatter(ctx, w, h, shape, count, small, big, colors, seed, top = 0, bottom = 1) {
    const roll = dice(seed), across = Math.ceil(Math.sqrt(count * 1.6)), down = Math.ceil(count / across);
    for (let i = 0; i < count; i++) {
      const x = (i % across + roll(0.1, 0.9)) / across, y = top + (Math.floor(i / across) + roll(0.1, 0.9)) / down * (bottom - top);
      drawShape(ctx, shape, x * w, y * h, roll(small, big) * w, roll(-0.5, 0.5), colors[i % colors.length]);
    }
  },
  skyline(ctx, w, h, ground, tall, color, windows, seed) {
    const roll = dice(seed);
    for (let x = -0.01; x < 1;) {
      const wide = roll(0.035, 0.085), high = roll(0.25, 1) * tall;
      ctx.fillStyle = color;
      ctx.fillRect(x * w, (ground - high) * h, wide * w + 1, h);
      for (let wx = x + 0.008; wx < x + wide - 0.009; wx += 0.012) for (let wy = ground - high + 0.02; wy < 1; wy += 0.03) if (roll(0, 1) > 0.62) { ctx.fillStyle = windows[Math.floor(roll(0, windows.length - 0.01))]; ctx.fillRect(wx * w, wy * h, w * 0.005, h * 0.013); }
      x += wide + roll(0, 0.006);
    }
  },
  grid(ctx, w, h, across, color, bold) {
    const step = w / across;
    for (const [every, stroke] of [[1, color], [5, bold]]) {
      if (!stroke) continue;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w / 1400;
      ctx.beginPath();
      for (let x = 0; x <= w; x += step * every) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 0; y <= h; y += step * every) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    }
  },
  lines(ctx, w, h, down, color) { ctx.fillStyle = color; for (let i = 1; i < down; i++) ctx.fillRect(0, i / down * h, w, w / 1200); },
  floorGrid,
  rays(ctx, w, h, x, y, count, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) { const a = i * 2 * Math.PI / count, b = a + Math.PI / count; poly(ctx, [[x * w, y * h], [x * w + Math.cos(a) * w * 1.5, y * h + Math.sin(a) * w * 1.5], [x * w + Math.cos(b) * w * 1.5, y * h + Math.sin(b) * w * 1.5]]); }
  },
  halftone(ctx, w, h, across, color, from = 0, to = 1) {
    const step = w / across;
    for (let row = 0; row * step * 0.87 < h; row++) { const y = row * step * 0.87, t = (y / h - from) / (to - from); if (t > 0 && t <= 1) for (let x = row % 2 * step / 2; x <= w; x += step) dot(ctx, x, y, step * 0.5 * t, color); }
  },
  checker(ctx, w, h, top, across, a, b) {
    const step = w / across;
    for (let y = top * h, row = 0; y < h; y += step, row++) for (let i = 0; i < across; i++) { ctx.fillStyle = (i + row) % 2 ? a : b; ctx.fillRect(i * step, y, step + 1, step + 1); }
  },
  blocks(ctx, w, h, top, colors, seed) {
    const step = w / 40, roll = dice(seed);
    for (let i = 0, level = 0; i < 40; i++) {
      if (roll(0, 1) > 0.55) level = Math.max(-2, Math.min(3, level + (roll(0, 1) > 0.5 ? 1 : -1)));
      const y = Math.round(top * h / step) * step - level * step;
      for (let row = 0; y + row * step < h; row++) { ctx.fillStyle = colors[row === 0 ? 0 : row < 3 ? 1 : 2]; ctx.fillRect(i * step, y + row * step, step + 0.5, step + 0.5); if (roll(0, 1) > 0.7) { ctx.fillStyle = '#00000022'; ctx.fillRect(i * step, y + row * step, step, step); } }
    }
  },
  circuit(ctx, w, h, rgb = '#2bff7a') {
    const step = w / 40, roll = dice(11);
    ART.grid(ctx, w, h, 40, `${rgb}12`);
    for (let i = 0; i < 34; i++) {
      let x = Math.round(roll(0, 40)) * step, y = Math.round(roll(0, 25)) * step;
      ctx.strokeStyle = `${rgb}3a`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let leg = 0; leg < 3; leg++) { const along = Math.round(roll(-5, 5)) * step; if (leg % 2) y += along; else x += along; ctx.lineTo(x, y); }
      ctx.stroke();
      dot(ctx, x, y, step * 0.11, `${rgb}88`);
    }
  },
  bokeh(ctx, w, h, count, colors, seed = 19) {
    const roll = dice(seed);
    for (let i = 0; i < count; i++) dot(ctx, roll(0, w), roll(0, h), roll(0.008, 0.035) * w, colors[i % colors.length]);
  },
  /** Strings of bulbs across the top. */
  lights(ctx, w, h, wire, colors) {
    ctx.strokeStyle = wire;
    ctx.lineWidth = w / 700;
    for (const [top, sag, count] of [[0.06, 0.13, 13], [0.17, 0.16, 11]]) {
      const at = t => [t * w, (top + sag * 4 * t * (1 - t)) * h];
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.02) ctx.lineTo(...at(t));
      ctx.stroke();
      for (let i = 0; i < count; i++) {
        const [x, y] = at((i + 0.5) / count), color = colors[i % colors.length], glow = ctx.createRadialGradient(x, y + w * 0.006, 0, x, y, w * 0.035);
        glow.addColorStop(0, `${color}d0`);
        glow.addColorStop(0.2, `${color}5a`);
        glow.addColorStop(1, `${color}00`);
        ctx.fillStyle = glow;
        ctx.fillRect(x - w * 0.04, y - w * 0.04, w * 0.08, w * 0.08);
        dot(ctx, x, y + w * 0.006, w * 0.0042, '#fff0cf');
      }
    }
  },
  bolt(ctx, w, h, x, color, seed) {
    const roll = dice(seed);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = w / 60;
    ctx.lineWidth = w / 500;
    const fork = (cx, cy, end, drift) => { ctx.beginPath(); ctx.moveTo(cx * w, cy * h); while (cy < end) { cy += roll(0.02, 0.06); cx += roll(-0.02, 0.02) + drift; ctx.lineTo(cx * w, cy * h); if (!drift && roll(0, 1) > 0.75) { const from = [cx, cy]; ctx.stroke(); fork(...from, cy + 0.15, 0.012); ctx.beginPath(); ctx.moveTo(from[0] * w, from[1] * h); } } ctx.stroke(); };
    fork(x, 0, 0.62, 0);
    ctx.restore();
  },
  shelves(ctx, w, h, wood, books, seed) {
    const roll = dice(seed), tall = h / 5;
    for (let row = 0; row < 5; row++) {
      for (let x = 0; x < w;) { const wide = roll(0.008, 0.02) * w, high = roll(0.55, 0.85) * tall; if (roll(0, 1) > 0.08) { ctx.fillStyle = books[Math.floor(roll(0, books.length - 0.01))]; ctx.fillRect(x, (row + 0.92) * tall - high, wide - w / 900, high); ctx.fillStyle = '#e8c58a40'; ctx.fillRect(x, (row + 0.92) * tall - high * 0.8, wide - w / 900, h / 260); } x += wide; }
      ctx.fillStyle = wood;
      ctx.fillRect(0, (row + 0.92) * tall, w, tall * 0.08);
    }
  },
  craters(ctx, w, h, top, count, color, seed) {
    const roll = dice(seed);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) { const y = roll(top, 1), r = roll(0.008, 0.03) * w * (0.5 + (y - top) * 3); oval(ctx, roll(0, w), y * h, r, r * 0.3); }
  },
  honeycomb(ctx, w, h, across, color) {
    const r = w / across / 1.732;
    ctx.strokeStyle = color;
    ctx.lineWidth = w / 600;
    for (let row = 0; row * r * 1.5 < h + r; row++) for (let i = 0; i <= across; i++) { const cx = (i + row % 2 / 2) * r * 1.732, cy = row * r * 1.5; ctx.beginPath(); around(6, a => ctx.lineTo(cx + Math.sin(a) * r, cy + Math.cos(a) * r)); ctx.closePath(); ctx.stroke(); }
  },
  scales(ctx, w, h, across, colors) {
    const step = w / across;
    for (let row = 0, y = -step; y < h + step; y += step * 0.5, row++) for (let i = 0; i <= across; i++) { ctx.lineWidth = w / 900; ctx.strokeStyle = colors[(i + row) % colors.length]; ctx.beginPath(); ctx.arc((i + row % 2 / 2) * step, y, step * 0.5, 0, Math.PI); ctx.stroke(); }
  },
  pixelClouds(ctx, w, h, color, seed) {
    const step = w / 80, roll = dice(seed);
    ctx.fillStyle = color;
    for (let i = 0; i < 7; i++) { const x = Math.round(roll(0, 74)) * step, y = Math.round(roll(3, 26)) * step; for (const [dx, dy, n] of [[2, 0, 4], [1, 1, 7], [0, 2, 10]]) ctx.fillRect(x + dx * step, y + dy * step, n * step, step + 0.5); }
  },
  /** A technical drawing of a house, with measurements. */
  plan(ctx, w, h, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w / 900;
    const line = points => { ctx.beginPath(); for (const [x, y] of points) ctx.lineTo(x * w, y * h); ctx.stroke(); };
    line([[0.34, 0.8], [0.34, 0.46], [0.5, 0.2], [0.66, 0.46], [0.66, 0.8], [0.34, 0.8]]);
    line([[0.3, 0.52], [0.5, 0.2], [0.7, 0.52]]);
    line([[0.46, 0.8], [0.46, 0.6], [0.54, 0.6], [0.54, 0.8]]);
    for (const x of [0.375, 0.575]) line([[x, 0.54], [x + 0.05, 0.54], [x + 0.05, 0.64], [x, 0.64], [x, 0.54]]);
    line([[0.34, 0.87], [0.66, 0.87]]);
    line([[0.74, 0.2], [0.74, 0.8]]);
    for (const [x, y] of [[0.34, 0.87], [0.66, 0.87]]) line([[x, y - 0.015], [x, y + 0.015]]);
    for (const y of [0.2, 0.8]) line([[0.735, y], [0.745, y]]);
    for (const [x, y, r] of [[0.5, 0.4, 0.025], [0.88, 0.25, 0.06], [0.88, 0.25, 0.035], [0.12, 0.72, 0.05]]) { ctx.beginPath(); ctx.arc(x * w, y * h, r * w, 0, 7); ctx.stroke(); }
    line([[0.8, 0.25], [0.96, 0.25]]);
    line([[0.88, 0.12], [0.88, 0.38]]);
  },
  windows95(ctx, w, h) {
    const box = (x, y, wide, high, fill) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(x * w, y * h, wide * w, high * h); ctx.fillStyle = '#404040'; ctx.fillRect(x * w + w / 700, y * h + w / 700, wide * w - w / 700, high * h - w / 700); ctx.fillStyle = fill; ctx.fillRect(x * w + w / 700, y * h + w / 700, wide * w - w / 350, high * h - w / 350); };
    for (const [x, y, wide, high] of [[0.52, 0.1, 0.34, 0.36], [0.6, 0.3, 0.34, 0.4]]) {
      box(x, y, wide, high, '#c0c0c0');
      ctx.fillStyle = '#000080';
      ctx.fillRect((x + 0.004) * w, (y + 0.007) * h, (wide - 0.008) * w, h * 0.03);
      for (const i of [1, 2, 3]) box(x + wide - 0.005 - i * 0.016, y + 0.011, 0.014, 0.022, '#c0c0c0');
      box(x + 0.006, y + 0.045, wide - 0.012, high - 0.055, '#ffffff');
    }
    for (const [y, color] of [[0.1, '#f6d55c'], [0.24, '#e0e0e0'], [0.38, '#8fc1e8']]) { box(0.05, y, 0.035, 0.05, color); ctx.fillStyle = '#ffffffc0'; ctx.fillRect(0.045 * w, (y + 0.065) * h, 0.045 * w, h * 0.008); }
  },
  /** A front page that is only lines, so it never competes with real words. */
  columns(ctx, w, h, color) {
    const roll = dice(21);
    ctx.fillStyle = color;
    ctx.fillRect(w * 0.04, h * 0.05, w * 0.92, h * 0.004);
    ctx.fillRect(w * 0.2, h * 0.075, w * 0.6, h * 0.06);
    ctx.fillRect(w * 0.04, h * 0.16, w * 0.92, h * 0.004);
    for (let c = 0; c < 5; c++) {
      const x = 0.04 + c * 0.187, picture = c === 1 || c === 3 ? roll(0.2, 0.5) : 2;
      ctx.fillRect(x * w, h * 0.19, w * 0.15, h * 0.022);
      for (let y = 0.235; y < 0.97; y += 0.016) { if (y > picture && y < picture + 0.2) continue; ctx.fillRect(x * w, y * h, w * 0.17 * (roll(0, 1) > 0.85 ? 0.6 : 1), h * 0.005); }
      if (picture < 1) ctx.fillRect(x * w, (picture + 0.01) * h, w * 0.17, h * 0.18);
    }
  },
  discoBall(ctx, w, h, x, y, r) {
    const cx = x * w, cy = y * h, R = r * w, roll = dice(3);
    ctx.fillStyle = '#ffffff60';
    ctx.fillRect(cx - w / 1600, 0, w / 800, cy - R);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 7);
    ctx.clip();
    for (let row = -8; row < 8; row++) {
      const lat = row / 8 * Math.PI / 2, next = (row + 1) / 8 * Math.PI / 2, across = Math.cos((lat + next) / 2) * R;
      for (let i = -8; i < 8; i++) { const a = Math.sin(i / 8 * Math.PI / 2) * across, b = Math.sin((i + 1) / 8 * Math.PI / 2) * across; ctx.fillStyle = ['#ffffff', '#d7c9f2', '#a993d9', '#7d67b5', '#ffc2ea', '#b5fff5'][Math.floor(roll(0, 5.99))]; ctx.fillRect(cx + a, cy + Math.sin(lat) * R, b - a - w / 1600, (Math.sin(next) - Math.sin(lat)) * R - w / 1600); }
    }
    ctx.restore();
  },
  chalk(ctx, w, h, color) {
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = w / 500;
    ctx.lineCap = 'round';
    const line = points => { ctx.beginPath(); for (const [x, y] of points) ctx.lineTo(x * w, y * h); ctx.stroke(); };
    line([[0.08, 0.12], [0.08, 0.4], [0.27, 0.4]]);
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.02) ctx.lineTo((0.09 + t * 0.16) * w, (0.26 - Math.sin(t * 9) * 0.1) * h);
    ctx.stroke();
    line([[0.72, 0.36], [0.92, 0.36], [0.72, 0.12], [0.72, 0.36]]);
    line([[0.72, 0.33], [0.74, 0.33], [0.74, 0.36]]);
    ctx.font = `${h * 0.06}px 'Caveat', cursive`;
    ctx.fillText('a² + b² = c²', w * 0.73, h * 0.46);
    ctx.fillText('E = mc²', w * 0.44, h * 0.17);
    ctx.fillText('x = ?', w * 0.12, h * 0.8);
    for (const [x, y, r] of [[0.86, 0.75, 0.05], [0.86, 0.75, 0.03]]) { ctx.beginPath(); ctx.ellipse(x * w, y * h, r * w, r * w * 0.45, 0.6, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x * w, y * h, r * w, r * w * 0.45, -0.6, 0, 7); ctx.stroke(); }
    drawShape(ctx, 'star', w * 0.4, h * 0.72, w * 0.018, 0.2, color);
    drawShape(ctx, 'heart', w * 0.56, h * 0.82, w * 0.014, -0.2, color);
  },
  firework(ctx, w, h, x, y, r, color, seed) {
    const roll = dice(seed);
    ctx.strokeStyle = color;
    ctx.lineWidth = w / 900;
    for (let i = 0; i < 38; i++) { const a = roll(0, 6.28), from = roll(0.15, 0.5) * r * w, to = roll(0.7, 1) * r * w; ctx.globalAlpha = roll(0.4, 0.95); ctx.beginPath(); ctx.moveTo(x * w + Math.cos(a) * from, y * h + Math.sin(a) * from); ctx.lineTo(x * w + Math.cos(a) * to, y * h + Math.sin(a) * to); ctx.stroke(); dot(ctx, x * w + Math.cos(a) * to, y * h + Math.sin(a) * to, w / 700, color); }
    ctx.globalAlpha = 1;
  },
  /** The road through snowy pines to a castle under the aurora. */
  keep(ctx, w, h) {
    const band = (y, tall, color) => { const g = ctx.createLinearGradient(0, (y - tall) * h, 0, (y + tall) * h); g.addColorStop(0, `${color.slice(0, 7)}00`); g.addColorStop(0.5, color); g.addColorStop(1, `${color.slice(0, 7)}00`); ctx.fillStyle = g; ctx.fillRect(0, (y - tall) * h, w, tall * 2 * h); };
    band(0.16, 0.13, '#3f9a6a90');
    band(0.12, 0.05, '#7fd8a060');
    ART.stars(ctx, w, h, 120, '#ffffff90', 0.6, 13);
    for (const [x, tall, wide] of [[0.43, 0.2, 0.07], [0.56, 0.26, 0.08]]) {
      ctx.fillStyle = '#2a2f37';
      poly(ctx, [[(x - wide) * w, 0.62 * h], [x * w, (0.62 - tall) * h], [(x + wide) * w, 0.62 * h]]);
      ctx.fillStyle = '#c9ced6';
      poly(ctx, [[(x - wide * 0.3) * w, (0.62 - tall * 0.7) * h], [x * w, (0.62 - tall) * h], [(x + wide * 0.3) * w, (0.62 - tall * 0.7) * h], [(x + wide * 0.1) * w, (0.62 - tall * 0.6) * h], [(x - wide * 0.05) * w, (0.62 - tall * 0.66) * h]]);
    }
    // the castle, with lit windows
    const cx = 0.5 * w, base = 0.63 * h, u = w * 0.008;
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(cx - u * 3, base - u * 9, u * 6, u * 9);
    for (const dx of [-3.6, 3.6]) { ctx.fillRect(cx + dx * u - u * 1.1, base - u * 11, u * 2.2, u * 11); poly(ctx, [[cx + dx * u - u * 1.4, base - u * 11], [cx + dx * u, base - u * 14.5], [cx + dx * u + u * 1.4, base - u * 11]]); }
    ctx.fillRect(cx - u * 1.2, base - u * 13, u * 2.4, u * 4); poly(ctx, [[cx - u * 1.5, base - u * 13], [cx, base - u * 17], [cx + u * 1.5, base - u * 13]]);
    ctx.fillStyle = '#7dffaa';
    for (const [dx, dy] of [[-1.5, 6], [0.8, 6], [-1.5, 3.5], [0.8, 3.5], [-0.35, 11.5], [-4, 8], [3.2, 8]]) ctx.fillRect(cx + dx * u, base - dy * u, u * 0.7, u * 1.2);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(cx - u * 0.9, base - u * 2.2, u * 1.8, u * 2.2);
    // snow and the road
    ctx.fillStyle = '#aeb4bd';
    ctx.fillRect(0, base, w, h - base);
    ctx.fillStyle = '#c9ced6';
    poly(ctx, [[cx - u, base], [cx + u, base], [0.66 * w, h], [0.34 * w, h]]);
    ctx.strokeStyle = '#8d939c';
    ctx.lineWidth = w / 1400;
    ctx.beginPath(); ctx.moveTo(cx - u, base); ctx.lineTo(0.34 * w, h); ctx.moveTo(cx + u, base); ctx.lineTo(0.66 * w, h); ctx.stroke();
    // pines, far to near, on both sides of the road
    const pine = (x, foot, tall) => {
      const wide = tall * 0.42;
      for (let tier = 0; tier < 4; tier++) {
        const top = foot - tall + tier * tall * 0.2, bottom = top + tall * 0.42, half = wide * (0.45 + tier * 0.2);
        const shape = [[x, top], [x + half, bottom], [x - half, bottom]];
        ctx.fillStyle = '#0d0f12';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = tall * 0.02;
        ctx.lineJoin = 'round';
        ctx.beginPath(); for (const [px, py] of shape) ctx.lineTo(px, py); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = '#e8ecf0';
        ctx.lineWidth = tall * 0.05;
        ctx.beginPath(); ctx.moveTo(x - half, bottom - tall * 0.02); ctx.lineTo(x + half * 0.15, top + tall * 0.12); ctx.stroke();
        ctx.strokeStyle = '#6e747d';
        ctx.beginPath(); ctx.moveTo(x + half * 0.15, top + tall * 0.12); ctx.lineTo(x + half, bottom - tall * 0.02); ctx.stroke();
        ctx.restore();
      }
    };
    for (let depth = 0; depth < 7; depth++) {
      const t = depth / 6, foot = (0.66 + t * 0.4) * h, tall = (0.12 + t * t * 0.75) * h, gap = (0.035 + t * 0.32) * w;
      pine(cx - gap - tall * 0.25, foot, tall);
      pine(cx + gap + tall * 0.25, foot, tall);
    }
    for (const [x, r] of [[0.1, 0.12], [0.9, 0.13]]) { ctx.fillStyle = '#d5dae1'; ctx.beginPath(); ctx.ellipse(x * w, h * 1.02, r * w, r * w * 0.35, 0, Math.PI, 0); ctx.fill(); }
  },
};
