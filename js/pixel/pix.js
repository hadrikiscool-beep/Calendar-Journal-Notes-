// A tiny software canvas for pixel art. Colours are 0xRRGGBB numbers, coordinates are whole art pixels.
// It has no DOM in it, so the same code runs in a worker, on the page, or in Node (for thumbnails).

export function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mod = (a, n) => ((a % n) + n) % n;

// 4×4 ordered dither, -0.5 … 0.5
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
export const dith = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];

export function lerpC(a, b, t) {
  const r = (a >> 16) + ((b >> 16) - (a >> 16)) * t;
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t;
  const l = (a & 255) + ((b & 255) - (a & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(l);
}
export function ramp(stops, t) {
  const v = clamp(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(v));
  return lerpC(stops[i], stops[i + 1], v - i);
}

const pack = c => (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;

export class Pix {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.d = new Uint32Array(w * h);
  }

  copy(src) { this.d.set(src.d); }

  put(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = pack(c);
  }

  // Blend towards c by a (0…1).
  mix(x, y, c, a) {
    x |= 0; y |= 0;
    if (a <= 0 || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x, o = this.d[i], k = a >= 1 ? 256 : (a * 256) | 0;
    const r = o & 255, g = (o >> 8) & 255, b = (o >> 16) & 255;
    this.d[i] = (0xff000000 | ((b + ((((c & 255) - b) * k) >> 8)) << 16) | ((g + ((((c >> 8 & 255) - g) * k) >> 8)) << 8) | (r + ((((c >> 16) - r) * k) >> 8))) >>> 0;
  }

  // Add light.
  add(x, y, c, a) {
    x |= 0; y |= 0;
    if (a <= 0 || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x, o = this.d[i];
    const r = Math.min(255, (o & 255) + (c >> 16) * a), g = Math.min(255, ((o >> 8) & 255) + ((c >> 8) & 255) * a), b = Math.min(255, ((o >> 16) & 255) + (c & 255) * a);
    this.d[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  }

  get(x, y) {
    const o = this.d[clamp(y | 0, 0, this.h - 1) * this.w + clamp(x | 0, 0, this.w - 1)];
    return ((o & 255) << 16) | (o & 0xff00) | ((o >> 16) & 255);
  }

  rect(x, y, w, h, c) {
    const x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0), x1 = Math.min(this.w, (x | 0) + (w | 0)), y1 = Math.min(this.h, (y | 0) + (h | 0));
    if (x1 <= x0) return;
    const p = pack(c);
    for (let yy = y0; yy < y1; yy++) this.d.fill(p, yy * this.w + x0, yy * this.w + x1);
  }

  hmix(x, y, w, c, a) { for (let i = 0; i < w; i++) this.mix(x + i, y, c, a); }

  line(x0, y0, x1, y1, c, a = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.mix(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c, a);
  }

  disc(cx, cy, r, c, a = 1) { this.oval(cx, cy, r, r, c, a); }
  oval(cx, cy, rx, ry, c, a = 1) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const k = 1 - ((y - cy) / ry) ** 2;
      if (k < 0) continue;
      const hw = rx * Math.sqrt(k);
      for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) this.mix(x, y, c, a);
    }
  }

  ring(cx, cy, r, c, a = 1) {
    const n = Math.ceil(r * 7);
    let lx = NaN, ly = NaN;
    for (let i = 0; i < n; i++) {
      const x = Math.round(cx + Math.cos((i / n) * TAU) * r), y = Math.round(cy + Math.sin((i / n) * TAU) * r);
      if (x === lx && y === ly) continue;
      this.mix(x, y, c, a); lx = x; ly = y;
    }
  }

  // Vertical gradient in a limited number of dithered bands.
  grad(y0, y1, stops, steps = 18, x0 = 0, x1 = this.w) {
    y0 = Math.round(y0); y1 = Math.round(y1);
    const pal = Array.from({ length: steps + 1 }, (_, i) => pack(ramp(stops, i / steps)));
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++) {
      const v = ((y - y0) / Math.max(1, y1 - y0 - 1)) * steps;
      for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) this.d[y * this.w + x] = pal[clamp(Math.round(v + dith(x, y)), 0, steps)];
    }
  }

  // Soft light in dithered rings. kind 'mix' tints, 'add' brightens.
  glow(cx, cy, r, c, str = 0.6, { bands = 7, squash = 1, kind = 'mix' } = {}) {
    for (let y = Math.max(0, Math.ceil(cy - r * squash)); y <= Math.min(this.h - 1, cy + r * squash); y++) {
      for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(this.w - 1, cx + r); x++) {
        const d = Math.hypot(x - cx, (y - cy) / squash) / r;
        if (d >= 1) continue;
        const k = Math.round((1 - d) * (1 - d) * bands + dith(x, y)) / bands;
        if (k > 0) this[kind](x, y, c, k * str);
      }
    }
  }

  // Fill below a skyline: top(x) gives the first row. Colours run stops[0] → last over `depth` rows.
  land(top, stops, { depth = this.h * 0.2, steps = 6, rim = null, rimA = 1, bottom = this.h } = {}) {
    const pal = Array.from({ length: steps + 1 }, (_, i) => ramp(stops, i / steps));
    for (let x = 0; x < this.w; x++) {
      const t = Math.round(top(x));
      for (let y = Math.max(0, t); y < bottom; y++) this.put(x, y, pal[clamp(Math.round(((y - t) / depth) * steps + dith(x, y)), 0, steps)]);
      if (rim !== null) this.mix(x, t, rim, rimA);
    }
  }

  // Sprite from rows of characters; '.' and ' ' are empty.
  spr(x, y, rows, pal, { flip = false, a = 1 } = {}) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j], n = row.length;
      for (let i = 0; i < n; i++) {
        const c = pal[row[flip ? n - 1 - i : i]];
        if (c !== undefined) this.mix(x + i, y + j, c, a);
      }
    }
  }
}

/* ---------- shapes that several scenes share ---------- */

// Rolling skyline from a few sines.
export function rolling(R, base, amp, wave = 60) {
  const s = [1, 0.5, 0.28].map((a, i) => [a * amp, TAU / (wave / (1 + i * 1.2) * (0.8 + R() * 0.5)), R() * TAU]);
  return x => base + s.reduce((v, [a, f, p]) => v + a * Math.sin(x * f + p), 0);
}

// Mountain skyline: straight-ish slopes between uneven peaks, roughened a little.
export function ridge(R, w, base, amp, gap) {
  const pts = [[-gap, 0]];
  for (let x = -gap * 0.4, up = true; x < w + gap * 2; up = !up) { pts.push([x, up ? 0.55 + R() * 0.45 : R() * 0.3]); x += gap * (0.3 + R() * 0.4); }
  const ns = Array.from({ length: 101 }, () => R() - 0.5), bump = v => { const i = Math.floor(v), f = v - i; return ns[mod(i, 101)] * (1 - f) + ns[mod(i + 1, 101)] * f; };
  return x => {
    let i = 0; while (i < pts.length - 2 && pts[i + 1][0] <= x) i++;
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], t = clamp((x - ax) / (bx - ax));
    return base - (ay + (by - ay) * t) * amp + bump(x / 9) * amp * 0.2 + bump(x / 3.5 + 40) * amp * 0.09;
  };
}

// Smooth 2D noise 0…1.
export function noise2(R) {
  const g = Float32Array.from({ length: 4096 }, R);
  const at = (x, y) => g[((y & 63) << 6) | (x & 63)];
  const one = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(0, 1, x - xi), fy = smooth(0, 1, y - yi);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx, b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
  return (x, y) => one(x, y) * 0.55 + one(x * 2.1 + 9, y * 2.1 + 5) * 0.3 + one(x * 4.3 + 3, y * 4.3 + 17) * 0.15;
}

export function pine(P, x, base, h, c, { lit = null, snow = null, trunk = null, R = null } = {}) {
  const tiers = Math.max(3, Math.round(h / 8)), hw = h * 0.27;
  if (trunk !== null) P.rect(x - (h > 34 ? 1 : 0), base - 1, h > 34 ? 3 : 1, Math.max(2, h * 0.07), trunk);
  for (let y = 0; y < h; y++) {
    const t = y / h, v = t * tiers, f = v - Math.floor(v);
    const w = Math.max(0, hw * (0.12 + 0.88 * ((Math.floor(v) + 0.35 + f * 0.9) / (tiers + 0.25))) - (1 - f) * hw * 0.1);
    const jl = R ? R() * 1.4 : 0, jr = R ? R() * 1.4 : 0;
    for (let i = Math.round(-w + jl); i <= Math.round(w - jr); i++) {
      let col = c;
      if (lit !== null && i < -w * 0.15 && f > 0.35 && ((i + y) & 1)) col = lit;
      if (snow !== null && f < 0.42 && Math.abs(i) > w * 0.12 - 1 && y > 1) col = i < w * 0.25 ? snow : lerpC(snow, c, 0.45);
      if (snow !== null && y <= 2) col = snow;
      P.put(x + i, base - h + y, col);
    }
  }
}

export function stars(P, R, n, yMax, cols = [0xffffff, 0xbfd0ff, 0xfff0cc]) {
  const tw = [];
  for (let i = 0; i < n; i++) {
    const x = Math.floor(R() * P.w), y = Math.floor(R() ** 1.25 * yMax), c = cols[Math.floor(R() * cols.length)], a = 0.25 + R() * 0.65;
    if (i % 3) P.mix(x, y, c, a * (1 - (y / yMax) * 0.5));
    else tw.push({ x, y, c, s: 0.8 + R() * 2.2, p: R() * TAU, big: R() < 0.16 });
  }
  return (Q, t) => {
    for (const s of tw) {
      const k = 0.5 + 0.5 * Math.sin(t * s.s + s.p);
      Q.mix(s.x, s.y, s.c, 0.25 + k * 0.75);
      if (s.big && k > 0.6) { const a = (k - 0.6) * 1.1; Q.mix(s.x - 1, s.y, s.c, a); Q.mix(s.x + 1, s.y, s.c, a); Q.mix(s.x, s.y - 1, s.c, a); Q.mix(s.x, s.y + 1, s.c, a); }
    }
  };
}

// A streak across the sky every `every` seconds.
export function meteor(P, R, every, yMax) {
  const k0 = R() * 100;
  return (Q, t) => {
    const n = Math.floor(t / every), f = (t - n * every) / 0.9;
    if (f > 1 || n < 1) return;
    const r = rng(n * 97 + k0 * 1000), x = P.w * (0.25 + r() * 0.8) - f * 70, y = r() * yMax * 0.6 + f * 34;
    for (let i = 0; i < 18; i++) Q.mix(Math.round(x + i), Math.round(y - i * 0.48), 0xffffff, (1 - i / 18) * Math.sin(f * Math.PI));
  };
}

// Puffy cloud as its own little picture: top light, flat shaded base.
export function cloudSprite(R, w, cols) {
  const h = Math.round(w * 0.6), rows = Array.from({ length: h }, () => Array(w).fill('.'));
  const n = 5 + Math.floor(w / 16), puffs = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, r = w * (0.11 + 0.13 * Math.sin(u * Math.PI) * (0.75 + R() * 0.5));
    const rr = Math.min(r, w * (0.08 + 0.8 * u), w * (0.92 - 0.8 * u));
    puffs.push([w * (0.1 + 0.8 * u), h - rr * (0.7 + Math.sin(u * Math.PI) * (0.25 + R() * 0.45)), rr]);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = -1;
    for (const [cx, cy, r] of puffs) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d <= 1) best = Math.max(best, clamp(0.62 - ((y - cy) / r) * 0.42 - ((x - cx) / r) * 0.14));
    }
    if (best < 0) continue;
    const v = best * 0.7 + (1 - y / h) * 0.42 + dith(x, y) * 0.1;
    rows[y][x] = v > 0.72 ? 'a' : v > 0.5 ? 'b' : v > 0.32 ? 'c' : 'd';
  }
  return { w, h, rows: rows.map(r => r.join('')), pal: { a: cols[0], b: cols[1], c: cols[2], d: cols[3] ?? cols[2] } };
}
