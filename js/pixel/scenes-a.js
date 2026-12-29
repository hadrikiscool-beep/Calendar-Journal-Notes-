// Live pixel wallpapers, part 1. Each scene paints a still picture once into P, then returns
// frame(Q, t): draw only what moves, on top of a fresh copy of that picture. u is the size of one "unit" (1 on a phone).
import { TAU, clamp, smooth, mod, dith, lerpC, ramp, rng, rolling, noise2, pine, ridge, stars, meteor, cloudSprite } from './pix.js';

export function city(P, R, u) {
  const { w: W, h: H } = P;
  P.grad(0, H * 0.86, [0x040718, 0x080d2b, 0x11154a, 0x262a78, 0x4a3f98], 22);
  const mx = Math.round(W * 0.74), my = Math.round(H * 0.13), mr = 11 * u;
  P.glow(mx, my, 58 * u, 0x7f8fe0, 0.42, { bands: 9 });
  const twinkle = stars(P, R, Math.round(W * 0.55), H * 0.6);
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
    if (Math.hypot(x, y) > mr || Math.hypot(x - mr * 0.52, y + mr * 0.2) < mr * 0.88) continue;
    P.put(mx + x, my + y, x < -mr * 0.62 ? 0xfffbe6 : y > mr * 0.45 ? 0xd9cfae : 0xf3ead0);
  }
  const wins = [], beacons = [];
  const block = (base, hMin, hMax, wMin, wMax, body, edge, lights, density) => {
    let x = -Math.floor(R() * 6);
    while (x < W) {
      const bw = Math.round((wMin + R() * (wMax - wMin)) * u), bh = Math.round((hMin + R() * (hMax - hMin)) * u), top = base - bh;
      for (let yy = top; yy < H; yy++) for (let xx = x; xx < x + bw; xx++) P.put(xx, yy, lerpC(body[0], body[1], clamp((yy - top) / (90 * u) + dith(xx, yy) * 0.12)));
      P.rect(x, top, bw, 1, edge); P.rect(x + bw - 1, top, 1, H - top, lerpC(body[0], 0x000008, 0.35));
      const k = R();
      if (k < 0.22) { P.rect(x + (bw >> 1), top - 9 * u, 1, 9 * u, body[0]); if (lights) beacons.push([x + (bw >> 1), top - Math.round(9 * u), R() * 4]); }
      else if (k < 0.45) { P.rect(x + 2, top - 3, Math.max(2, bw >> 1), 3, body[0]); P.rect(x + 2, top - 3, Math.max(2, bw >> 1), 1, edge); }
      else if (k < 0.58) for (let i = 0; i < bw >> 1; i++) P.rect(x + i, top - i, bw - i * 2, 1, body[0]);
      else if (k < 0.68) { P.rect(x + 3, top - 5, 6, 4, body[0]); P.rect(x + 4, top - 1, 1, 1, body[0]); P.rect(x + 7, top - 1, 1, 1, body[0]); P.rect(x + 4, top - 6, 4, 1, edge); }
      if (lights) for (let yy = top + 4; yy < H - 2; yy += 4) for (let xx = x + 2; xx < x + bw - 2; xx += 3) {
        const on = R() < density, c = lights[Math.floor(R() * lights.length)];
        if (on) { P.rect(xx, yy, 1, 2, c); if (R() < 0.12) wins.push([xx, yy, c, body[0], 5 + R() * 14, R() * 20]); } else P.rect(xx, yy, 1, 2, lerpC(body[0], 0x4b559a, 0.22));
      }
      x += bw + (R() < 0.2 ? 2 : 0);
    }
  };
  block(H * 0.78, 34, 78, 9, 20, [0x2b3182, 0x353a90], 0x4850ab, null, 0);
  for (let y = Math.round(H * 0.68); y < H * 0.86; y++) P.hmix(0, y, W, 0x5a50a8, 0);
  P.glow(W * 0.5, H * 0.86, W * 0.75, 0x7a55b0, 0.4, { squash: 0.35, bands: 6 });
  block(H * 0.9, 34, 86, 11, 22, [0x171b4d, 0x1e2158], 0x343a80, [0xffd98a, 0xffc466, 0xfff0c0, 0x9fc4ff], 0.42);
  block(H * 1.0, 22, 62, 14, 26, [0x090b22, 0x0c0e2a], 0x23285c, [0xffcf70, 0xffb24d, 0xffe7a8, 0xff8f6a], 0.5);
  const shoot = meteor(P, R, 11, H * 0.45);
  return (Q, t) => {
    twinkle(Q, t); shoot(Q, t);
    for (const [x, y, off, dark, per, ph] of wins) if (mod(t + ph, per) < per * 0.45) Q.rect(x, y, 1, 2, dark, off);
    for (const [x, y, p] of beacons) if (mod(t + p, 2.4) < 1) { Q.put(x, y, 0xff5a5a); Q.mix(x - 1, y, 0xff5a5a, 0.35); Q.mix(x + 1, y, 0xff5a5a, 0.35); Q.mix(x, y - 1, 0xff5a5a, 0.35); }
    const px = mod(t * 7, W + 60) - 30, py = H * 0.27 - px * 0.06;   // a plane on its way home
    Q.put(px, py, 0xdfe6ff); Q.put(px + 1, py, 0x98a4d8); if (mod(t, 1.2) < 0.25) { Q.put(px - 1, py, 0xff6b6b); Q.put(px + 2, py, 0xffffff); }
  };
}

const birdFrames = [['a...a', '.a.a.', '..a..'], ['.....', 'aa.aa', '..a..'], ['.....', '..a..', 'aa.aa']];
function flock(R, W, H, n, yMin, yMax, c) {
  const b = Array.from({ length: n }, (_, i) => ({ o: R() * 40 + (i >> 2) * 46, y: yMin + R() * (yMax - yMin), v: 5 + R() * 2.5, p: R() * 4 }));
  return (Q, t) => {
    for (const s of b) Q.spr(mod(t * s.v + s.o * 3, W + 40) - 20, s.y + Math.sin(t * 0.7 + s.p) * 3, birdFrames[[0, 1, 2, 1][Math.floor(mod(t * 5 + s.p, 4))]], { a: c });
  };
}

export function sunset(P, R, u) {
  const { w: W, h: H } = P, sx = Math.round(W * 0.5), sy = Math.round(H * 0.645), sr = 32 * u;
  P.grad(0, H * 0.8, [0x26134a, 0x4a2270, 0x83368a, 0xc34e80, 0xef7565, 0xfda259, 0xffc873], 30);
  P.glow(sx, sy, 105 * u, 0xffd98a, 0.55, { bands: 10 });
  const tw = stars(P, R, Math.round(W * 0.16), H * 0.26);
  for (let y = -sr; y <= sr; y++) for (let x = -sr; x <= sr; x++) if (Math.hypot(x, y) <= sr) P.put(sx + x, sy + y, ramp([0xfff6c9, 0xffe493, 0xffc062, 0xff9a58], clamp(Math.round(((y + sr) / (2 * sr)) * 8 + dith(x & 255, y & 255)) / 8)));
  const streaks = Array.from({ length: 15 }, () => ({ x: R() * W * 1.4, y: H * (0.24 + R() * 0.4), w: (24 + R() * 66) * u, v: 0.6 + R() * 1.4, c: R() < 0.5 ? 0xffb27a : 0xe86f88, d: R() < 0.35 }));
  const layers = [[0.705, 7, 190, [0xb94c82, 0x9c3f80], 0xf79a80], [0.76, 9, 150, [0x8f3a80, 0x742f74], 0xc65f88], [0.82, 10, 165, [0x672a6e, 0x502260], 0x8f4283], [0.88, 10, 130, [0x43205a, 0x331a4c], 0x643072], [0.94, 9, 120, [0x26133d, 0x170b28], 0x3f2058]];
  const tops = layers.map(([b, a, wv]) => rolling(R, H * b, a * u, wv * u));
  layers.forEach(([, , , cols, rim], i) => {
    P.land(tops[i], cols, { depth: 60 * u, steps: 5, rim, rimA: 0.75 });
    if (i < 4) for (let x = 0; x < W; x++) { const base = Math.round(tops[i + 1](x)); for (let k = 0; k < 20 * u; k++) P.mix(x, base - k, lerpC(cols[0], 0xff9a78, 0.4), Math.round((1 - k / (20 * u)) * 5 + dith(x, base - k) * 0.8) * 0.075); }
  });
  for (let i = 0; i < 13; i++) { const x = Math.round(R() * W); pine(P, x, Math.round(tops[4](x)) + 3, Math.round((9 + R() * 13) * u), 0x1b0d30); }
  for (let i = 0; i < 9; i++) { const x = Math.round(R() * W); pine(P, x, Math.round(tops[3](x)) + 2, Math.round((5 + R() * 6) * u), 0x351a4e); }
  const birds = flock(R, W, H, 9, H * 0.3, H * 0.5, 0x33163f);
  const skyline = Float32Array.from({ length: W }, (_, x) => tops[0](x));
  return (Q, t) => {
    tw(Q, t);
    for (const s of streaks) {
      const x0 = mod(s.x + t * s.v, W * 1.4 + s.w) - s.w;
      for (let i = 0; i < s.w; i++) {
        const x = Math.round(x0 + i), k = Math.sin((i / s.w) * Math.PI);
        if (x < 0 || x >= W || s.y >= skyline[x] - 2) continue;
        Q.mix(x, s.y, s.c, 0.2 + k * 0.6);
        if (s.d && k > 0.55) Q.mix(x + 5, s.y + 1, s.c, 0.4);
        if (k > 0.86) Q.mix(x, s.y - 1, s.c, 0.35);
      }
    }
    birds(Q, t);
  };
}

export function ocean(P, R, u) {
  const { w: W, h: H } = P, hz = Math.round(H * 0.56), sx = Math.round(W * 0.62), sy = Math.round(H * 0.515);
  P.grad(0, hz, [0x0b3580, 0x1857a6, 0x3f8cca, 0x8dc3dc, 0xe8e2bd, 0xffe3a4], 28);
  P.glow(sx, sy, 96 * u, 0xfff0b8, 0.62, { bands: 10 });
  P.disc(sx, sy, 10 * u, 0xfffbe0); P.ring(sx, sy, 10 * u, 0xffeeb0, 0.8);
  const isl = rolling(R, 0, 3 * u, 50 * u);
  for (let x = 0; x < W; x++) {
    const a = Math.max(0, 1 - Math.abs(x - W * 0.14) / (W * 0.27)), b = Math.max(0, 1 - Math.abs(x - W * 0.95) / (W * 0.24));
    const h = Math.round((Math.sin(a * Math.PI / 2) * 11 + Math.sin(b * Math.PI / 2) * 8) * u + (a + b > 0 ? isl(x) * 0.5 : 0));
    for (let k = 0; k < h; k++) P.put(x, hz - 1 - k, k > h - 2 ? 0x5f93b8 : (dith(x, k) > 0.1 ? 0x3b719d : 0x34668f));
  }
  P.grad(hz, H, [0x86c6d8, 0x4b9fc8, 0x2a7ab4, 0x17599a, 0x0c3f7a, 0x062a58], 26);
  P.rect(0, hz, W, 1, 0xd9efe6);
  for (let i = 0; i < W * 2.4; i++) { const k = R() ** 1.4, y = hz + 3 + k * (H - hz), l = 2 + k * 9; P.hmix(R() * W, y, l, R() < 0.5 ? 0x9fd6e8 : 0x0a3e78, 0.14 + 0.1 * R()); }
  const waves = Array.from({ length: 8 }, (_, i) => { const k = ((i + 0.8) / 8) ** 1.55; return { y: hz + k * (H - hz - 8), a: 0.8 + k * 3.4, f: TAU / ((36 + k * 90) * u), v: 0.5 + R() * 0.5, p: R() * 9, k }; });
  const glit = Array.from({ length: 130 }, () => { const k = R() ** 1.3; return { x: (R() - 0.5) * (12 + k * 62) * u, y: hz + 2 + k * (H - hz) * 0.82, l: 1 + Math.round(R() * (2 + k * 4)), s: 1.5 + R() * 3, p: R() * TAU }; });
  const clouds = [[0.1, 0.33, 46], [0.7, 0.24, 34], [0.45, 0.41, 26]].map(([x, y, w]) => ({ x: x * W, y: y * H, s: cloudSprite(R, Math.round(w * u), [0xffffff, 0xdcedf5, 0xa9cfe6, 0x86b7d8]) }));
  const boat = ['......s.....', '.....ms.....', '....wms.....', '....wmss....', '...wwmss....', '..wwwmsss...', '..wwwmsss...', '.wwwwmssss..', '.wwwwmssss..', '.....m......', 'hhhhhhhhhhhh', '.hrrrrrrrrh.', '..hhhhhhhh..'];
  const gull = flock(R, W, H, 4, H * 0.36, H * 0.46, 0xf4fbff);
  return (Q, t) => {
    for (const c of clouds) Q.spr(mod(c.x + t * 1.3, W + c.s.w * 2) - c.s.w, c.y, c.s.rows, c.s.pal, { a: 0.72 });
    gull(Q, t);
    for (const g of glit) { const k = Math.sin(t * g.s + g.p); if (k > 0.05) Q.hmix(Math.round(sx + g.x - g.l / 2), g.y, g.l, 0xfff4c4, 0.3 + k * 0.6); }
    const bx = mod(W * 0.26 + t * 1.6, W + 40) - 20, by = hz + 16 * u + Math.round(Math.sin(t * 1.1) * 1.2);
    for (const wv of waves) {
      for (let x = 0; x < W; x++) {
        const y = Math.round(wv.y + Math.sin(x * wv.f + t * wv.v + wv.p) * wv.a + Math.sin(x * wv.f * 2.7 - t * wv.v * 1.3) * wv.a * 0.35);
        const br = Math.sin(x * wv.f * 1.9 + wv.p * 3 + t * 0.35);
        if (br > -0.55) Q.mix(x, y, 0xe9fbff, 0.32 + wv.k * 0.4 + br * 0.12);
        if (wv.k > 0.18) { Q.mix(x, y + 1, 0xbfe9f4, br > 0 ? 0.35 : 0.1); if (dith(x, y) > 0) { Q.mix(x, y + 2, 0x7cc4e0, 0.22); Q.mix(x, y + 3, 0x7cc4e0, 0.14); } }
      }
    }
    Q.spr(bx, by - 12, boat, { s: 0xffffff, w: 0xd6e6f0, m: 0x6b4a35, h: 0x7c3b2e, r: 0xc9563f });
    for (let i = 0; i < 9; i++) if (mod(i + Math.floor(t * 3), 3)) Q.mix(bx + 1 + i, by + 2, 0xf2fbff, 0.5);
  };
}

export function misty(P, R, u) {
  const { w: W, h: H } = P;
  P.grad(0, H * 0.62, [0x5f6190, 0x7d7a9f, 0x9f92ab, 0xc7aeb2, 0xe9cdbd, 0xf2dcc8], 26);
  P.glow(W * 0.68, H * 0.44, 90 * u, 0xffe9cf, 0.45, { bands: 8 });
  P.land(ridge(R, W, H * 0.575, 30 * u, 74 * u), [0x8d8bb2, 0xaaa3bb, 0xc6bcc6], { depth: 46 * u, steps: 6, rim: 0xb9b2cc, rimA: 0.6 });
  P.land(ridge(R, W, H * 0.605, 20 * u, 46 * u), [0x7b86a2, 0xa1acb2, 0xbcc4c0], { depth: 34 * u, steps: 5 });
  const rows = [[0.63, 13, 22, 5, 0xa2b4b3, 0xb2c1bd], [0.685, 20, 34, 7, 0x809b97, 0x93aca5], [0.755, 30, 50, 10, 0x5b7d74, 0x6f9184], [0.845, 44, 72, 14, 0x37594e, 0x4a7060], [0.965, 62, 98, 20, 0x1a3730, 0x2b5043]];
  const flies = [];
  rows.forEach(([b, h0, h1, gap, c, lit], i) => {
    const g = rolling(R, H * b, 3 * u, 60 * u);
    for (let x = -4; x < W + 6; x += gap * u * (0.55 + R() * 0.8)) pine(P, Math.round(x), Math.round(g(x)) + 3, Math.round((h0 + R() * (h1 - h0)) * u), c, { lit, R, trunk: lerpC(c, 0x1b1512, 0.5) });
    P.land(g, [c, lerpC(c, 0x0c1a16, i > 2 ? 0.4 : 0.1)], { depth: 40 * u, steps: 4, rim: lit, rimA: 0.35 });
    if (i < 4) {   // mist settles between the rows
      const y1 = H * rows[i + 1][0], y0 = y1 - 40 * u;
      for (let y = Math.round(y0); y < y1; y++) for (let x = 0; x < W; x++) { const k = smooth(y0, y1, y) * (0.6 - i * 0.11); P.mix(x, y, 0xd3dbd5, Math.round(k * 9 + dith(x, y)) / 9); }
    }
  });
  for (let x = 0; x < W; x += 1 + Math.floor(R() * 3)) { const l = 2 + R() * 7 * u; P.line(x, H - 1, x + (R() - 0.5) * 4, H - l, R() < 0.4 ? 0x3e6a50 : 0x10261f); }
  const n = noise2(R), fog = [[0.665, 15, 0.42], [0.73, 18, 0.4], [0.81, 22, 0.34], [0.905, 24, 0.24]].map(([y, h, a], i) => ({ y: H * y, h: h * u, a, v: (i % 2 ? -1 : 1) * (1.6 + i * 0.7), z: i * 13 }));
  for (let i = 0; i < 20; i++) flies.push({ x: R() * W, y: H * (0.66 + R() * 0.32), a: 5 + R() * 16, s: 0.25 + R() * 0.5, p: R() * TAU });
  const birds = flock(R, W, H, 5, H * 0.38, H * 0.47, 0x5d5a7c);
  return (Q, t) => {
    birds(Q, t);
    for (const f of fog) for (let y = Math.round(f.y - f.h); y < f.y + f.h; y++) {
      const e = 1 - Math.abs(y - f.y) / f.h;
      for (let x = 0; x < W; x += 2) {
        const k = smooth(0.42, 0.72, n((x + t * f.v) / (34 * u) + f.z, y / (13 * u) + f.z)) * e;
        if (k > 0.04) { const q = Math.round(k * 5 + dith(x >> 1, y)) / 5; Q.mix(x, y, 0xe6e9e2, q * f.a); Q.mix(x + 1, y, 0xe6e9e2, q * f.a); }
      }
    }
    for (const f of flies) {
      const k = Math.sin(t * f.s * 3 + f.p); if (k < 0) continue;
      const x = Math.round(f.x + Math.sin(t * f.s + f.p) * f.a), y = Math.round(f.y + Math.cos(t * f.s * 0.8 + f.p * 2) * f.a * 0.5);
      Q.put(x, y, 0xfaffb0); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) Q.mix(x + a, y + b, 0xe4ff7a, k * 0.5);
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) Q.mix(x + a, y + b, 0xd2f25a, k * 0.2);
    }
  };
}

export function synth(P, R, u) {
  const { w: W, h: H } = P, hz = Math.round(H * 0.62), cx = W / 2, sr = 57 * u, sy = Math.round(H * 0.525);
  P.grad(0, hz, [0x05010f, 0x0e0426, 0x240a4e, 0x54127c, 0xa31f92, 0xf0489a], 30);
  const tw = stars(P, R, Math.round(W * 0.6), H * 0.42);
  P.glow(cx, sy, 118 * u, 0xff3fa8, 0.5, { bands: 9 });
  const sunC = y => ramp([0xfff27a, 0xffd24a, 0xff9a4a, 0xff5a78, 0xf0389c], clamp(Math.round(((y + sr) / (2 * sr)) * 12) / 12));
  P.grad(hz, H, [0x4a0d78, 0x2a0858, 0x16053a, 0x0b0322], 16);
  const peaks = []; for (let x = -14 * u; x < W + 20;) { const hw = (17 + R() * 15) * u; peaks.push([x + hw, hw, hw * (0.72 + R() * 0.4) + (Math.abs(x + hw - cx) < 30 * u ? 4 * u : 0)]); x += hw * 1.45; }
  const mount = Q => {
    for (const [px, hw, h] of peaks) {
      for (let y = 0; y < h; y++) { const w = (y / h) * hw; for (let x = Math.round(px - w); x <= px + w; x++) Q.put(x, hz - h + y, x < px + Math.sin(y * 0.8) * 2 ? 0x1c0738 : 0x100322); }
      for (const s of [-1, -0.45, 0.12, 0.6, 1]) Q.line(px, hz - h, px + hw * s, hz - 1, Math.abs(s) === 1 ? 0x6df3ff : 0x8a37d8, Math.abs(s) === 1 ? 0.95 : 0.5);
      for (const k of [0.38, 0.7]) Q.line(px - hw * k, hz - h + h * k, px + hw * k, hz - h + h * k, 0x8a37d8, 0.42);
    }
  };
  for (let i = -30; i <= 30; i++) { const e = cx + i * 27 * u; P.line(cx + i * 3.2 * u, hz, cx + (e - cx) * 2.1, H, i % 2 ? 0xe83fd0 : 0x55d8f0, 0.5); }
  const palms = [];
  for (const [x, h] of [[W * 0.06, 74], [W * 0.95, 60]]) palms.push([x, h * u]);
  return (Q, t) => {
    tw(Q, t);
    for (let y = -Math.floor(sr); y <= sr; y++) {
      const v = (y + sr) / (2 * sr);
      if (v > 0.42 && mod(y - t * 2.2, 8 * u) < (v - 0.4) * 7.2 * u) continue;
      const hw = Math.floor(Math.sqrt(sr * sr - y * y)); if (sy + y < hz) Q.rect(cx - hw, sy + y, hw * 2, 1, sunC(y));
    }
    mount(Q);
    const f = mod(t * 0.42, 1);
    for (let i = 0; i < 17; i++) { const k = (i + f) / 17, y = Math.round(hz + k ** 2.5 * (H - hz)); Q.hmix(0, y, W, 0xff4fd8, 0.3 + k * 0.6); if (k > 0.45) Q.hmix(0, y + 1, W, 0xff4fd8, 0.22); }
    const pulse = 0.75 + 0.25 * Math.sin(t * 1.6);
    Q.rect(0, hz, W, 1, 0xffd9ff); for (let k = 1; k < 7; k++) { Q.hmix(0, hz - k, W, 0xff5fe0, (0.42 - k * 0.06) * pulse); Q.hmix(0, hz + k, W, 0xff5fe0, (0.5 - k * 0.07) * pulse); }
  };
}

export function paper(P, R, u) {
  const { w: W, h: H } = P;
  P.grad(0, H * 0.5, [0xe9d7b0, 0xe4cfa3, 0xdcc391], 10);
  const sx = Math.round(W * 0.68), sy = Math.round(H * 0.3);
  const shadowDisc = (cx, cy, r, c) => { for (let k = 4; k > 0; k--) P.disc(cx + k * 0.6, cy + k, r + 0.6, 0x6b4520, 0.09); P.disc(cx, cy, r, c); P.ring(cx, cy, r - 0.5, 0xffffff, 0.16); };
  shadowDisc(sx, sy, 34 * u, 0xe9cb93); shadowDisc(sx, sy, 27 * u, 0xefb970); shadowDisc(sx, sy, 19 * u, 0xec9c4c);
  const cols = [[0xf0dfb6, 0xe5cd98], [0xe5bd8a, 0xd8a56d], [0xd48b57, 0xc67442], [0xb95c38, 0xa1492c], [0x8d9449, 0x747c38], [0x5f6e34, 0x445026]];
  const ys = [0.455, 0.545, 0.635, 0.725, 0.81, 0.905], tops = [];
  cols.forEach((c, i) => {
    const base = rolling(R, H * ys[i], (7 + R() * 5) * u, (95 + R() * 40) * u), rag = rolling(R, 0, 1.5, 13 * u), top = x => base(x) + rag(x);
    tops.push(top);
    for (let x = 0; x < W; x++) { const y = Math.round(top(x)); for (let k = 1; k <= 7; k++) P.mix(x, y - k, 0x4a2a12, 0.3 * (1 - k / 8) ** 1.5); }
    P.land(top, c, { depth: 52 * u, steps: 5, rim: 0xfff4d8, rimA: 0.6 });
    for (let x = 0; x < W; x++) P.mix(x, Math.round(top(x)) + 1, 0xfff4d8, 0.22);
    const put = (x, f) => f(Math.round(x), Math.round(top(x)));
    if (i === 3) for (let k = 0; k < 4; k++) put(W * (0.12 + k * 0.25 + R() * 0.1), (x, y) => { const r = (5 + R() * 3) * u; P.rect(x, y - r * 1.4, 1, r * 1.6, 0x6b3a22); P.disc(x + 1, y - r * 1.8 + 2, r, 0x4a2a12, 0.25); P.disc(x, y - r * 1.8, r, 0xd9894a); P.disc(x - 1, y - r * 1.8 - 1, r * 0.62, 0xe7a35e); });
    if (i === 4) for (let k = 0; k < 6; k++) put(W * (0.05 + k * 0.18 + R() * 0.08), (x, y) => { const h = (17 + R() * 13) * u; for (let q = 0; q < h; q++) { const w = (q / h) * h * 0.27; P.hmix(x - w + 2, y - h + q + 2, w * 2, 0x2c2a10, 0.2); } for (let q = 0; q < h; q++) { const w = (q / h) * h * 0.27; for (let a = Math.round(-w); a <= w; a++) P.put(x + a, y - h + q + 2, a < 0 ? 0x6f7f3c : 0x5a6930); } });
  });
  for (let i = 0; i < W * H * 0.05; i++) P.mix(R() * W, R() * H, R() < 0.5 ? 0xffffff : 0x5a3a18, 0.07);   // paper grain
  const mk = (w, c) => cloudSprite(R, Math.round(w * u), c), CC = [0xfffaf0, 0xf9efdc, 0xf0e2c6, 0xe6d4b2];
  const clouds = [[0.05, 0.13, 40, 1.5], [0.52, 0.075, 28, 1], [0.8, 0.2, 34, 1.9], [0.3, 0.37, 30, 1.3]].map(([x, y, w, v]) => ({ x: x * W, y: y * H, v, s: mk(w, CC) }));
  const crane = [['.....a......', '....ab......', '...abb...c..', 'aaabbbbcc...', '...dbbcc....', '.....dd.....'], ['............', '............', '.........c..', 'aaabbbbcc...', '...dbbcc....', '....bb......', '.....a......']];
  const cranes = Array.from({ length: 3 }, (_, i) => ({ x: i * W * 0.4 + R() * 30, y: H * (0.22 + i * 0.075), p: R() * 3 }));
  return (Q, t) => {
    for (const c of clouds) {
      const x = mod(c.x + t * c.v, W + c.s.w * 2) - c.s.w, sh = { a: 0x5a3a18, b: 0x5a3a18, c: 0x5a3a18, d: 0x5a3a18 };
      Q.spr(x + 2, c.y + 3, c.s.rows, sh, { a: 0.16 }); Q.spr(x, c.y, c.s.rows, c.s.pal);
    }
    for (const c of cranes) { const x = mod(c.x + t * 6, W + 40) - 20, y = c.y + Math.sin(t + c.p) * 4, f = crane[mod(t * 1.8 + c.p, 2) < 1.1 ? 0 : 1]; Q.spr(x + 2, y + 3, f, { a: 0x5a3a18, b: 0x5a3a18, c: 0x5a3a18, d: 0x5a3a18 }, { a: 0.16, flip: true }); Q.spr(x, y, f, { a: 0xffffff, b: 0xf6ead4, c: 0xd7633f, d: 0xd9c5a0 }, { flip: true }); }
  };
}

function rose(P, cx, cy, r, pal, R) {
  const [dark, mid, lit, hi] = pal;
  for (let ring = 0; ring < 4; ring++) {
    const n = [8, 7, 5, 4][ring], d = r * [0.66, 0.46, 0.27, 0.1][ring], pr = r * [0.42, 0.33, 0.25, 0.17][ring], a0 = R() * TAU, k = ring / 3;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      for (let y = Math.floor(-pr); y <= pr; y++) for (let x = Math.floor(-pr); x <= pr; x++) {
        const q = Math.hypot(x, y) / pr; if (q > 1) continue;
        const out = (x * Math.cos(a) + y * Math.sin(a)) / pr, l = out * 0.55 - (x + y * 1.5) / pr * 0.28 + dith(Math.round(px + x) & 255, Math.round(py + y) & 255) * 0.28;
        let c = l > 0.52 ? hi : l > 0.12 ? lit : l > -0.28 ? mid : dark;
        if (q > 0.86) c = out > 0.2 ? hi : dark;
        if (k > 0.3) c = lerpC(c, dark, k * 0.34);
        P.put(Math.round(px + x), Math.round(py + y), c);
      }
    }
  }
  const s = Math.max(1, r * 0.1); P.disc(cx, cy, s, lerpC(dark, 0x3a0418, 0.35)); P.put(cx - s, cy - s, lit);
}
function leaf(P, x, y, a, l, c, hi) {
  for (let i = 0; i < l; i++) { const w = Math.sin(((i + 0.5) / l) * Math.PI) * l * 0.27; for (let k = Math.round(-w); k <= w; k++) P.put(Math.round(x + Math.cos(a) * i - Math.sin(a) * k), Math.round(y + Math.sin(a) * i + Math.cos(a) * k), k === 0 ? lerpC(c, 0x16321c, 0.4) : k < 0 ? hi : c); }
}

export function roses(P, R, u) {
  const { w: W, h: H } = P;
  P.grad(0, H, [0xb9588a, 0xcb6c97, 0xdc84a4, 0xe99db2, 0xf3b9c0, 0xf6cbc8], 26);
  P.glow(W * 0.3, H * 0.24, 120 * u, 0xffd6dc, 0.32, { bands: 8 });
  for (let i = 0; i < 16; i++) { const x = R() * W, y = R() * H, r = (7 + R() * 14) * u; P.disc(x, y, r, 0xffe4ec, 0.09); P.ring(x, y, r, 0xfff0f4, 0.16); }
  const G = [0x3a6b45, 0x5e9a5c, 0x284e36];
  const stem = pts => {   // quadratic runs, with leaves and thorns
    for (let s = 0; s + 2 < pts.length; s += 2) {
      const [a, b, c] = [pts[s], pts[s + 1], pts[s + 2]];
      for (let i = 0; i <= 90; i++) {
        const t = i / 90, k = 1 - t, x = k * k * a[0] + 2 * k * t * b[0] + t * t * c[0], y = k * k * a[1] + 2 * k * t * b[1] + t * t * c[1];
        P.put(x, y, G[0]); P.put(x + 1, y, G[2]); P.put(x, y - 1, G[1]);
        if (i % 18 === 9) { const ang = Math.atan2(c[1] - a[1], c[0] - a[0]) + ((i / 18) & 1 ? 1 : -1) * (0.75 + R() * 0.4); leaf(P, x, y, ang, (10 + R() * 5) * u, G[0], G[1]); }
        if (i % 18 === 1) P.put(x + 2, y, G[2]);
      }
    }
  };
  const X = v => v * W, Y = v => v * H;
  stem([[X(-0.02), Y(1.01)], [X(0.2), Y(0.93)], [X(0.17), Y(0.8)], [X(0.12), Y(0.71)], [X(0.05), Y(0.64)]]);
  stem([[X(1.02), Y(1.0)], [X(0.9), Y(0.98)], [X(0.76), Y(0.9)]]);
  stem([[X(1.03), Y(0.86)], [X(0.93), Y(0.78)], [X(0.93), Y(0.68)], [X(0.96), Y(0.6)], [X(1.02), Y(0.52)]]);
  stem([[X(1.03), Y(0.02)], [X(0.96), Y(0.02)], [X(0.9), Y(0.09)]]);
  stem([[X(0.42), Y(1.02)], [X(0.46), Y(0.97)], [X(0.43), Y(0.93)]]);
  const red = [0x8c1c44, 0xb93560, 0xdc5d80, 0xf58fa6], pink = [0xb9466f, 0xdf6f92, 0xf397b0, 0xffc4d0], cream = [0xc98a8c, 0xecc0b8, 0xfbe0d2, 0xfff6ea];
  rose(P, X(0.2), Y(0.8), 22 * u, pink, R); rose(P, X(0.07), Y(0.655), 15 * u, cream, R);
  rose(P, X(0.76), Y(0.885), 27 * u, red, R); rose(P, X(0.93), Y(0.7), 16 * u, pink, R);
  rose(P, X(0.89), Y(0.1), 14 * u, cream, R); rose(P, X(0.43), Y(0.93), 12 * u, cream, R);
  const petals = Array.from({ length: 24 }, () => ({ x: R() * W, y: R() * H, v: 7 + R() * 9, a: 6 + R() * 12, s: 0.5 + R() * 0.8, p: R() * TAU, c: [0xffd3dc, 0xf59ab0, 0xd9587e][Math.floor(R() * 3)] }));
  const PF = [['.aa', 'aab', 'ab.'], ['aab', '.b.'], ['a..', 'aab', '.ab'], ['.ab', '.a.']];
  const bok = Array.from({ length: 7 }, () => ({ x: R() * W, y: R() * H, r: (5 + R() * 9) * u, v: 1.5 + R() * 2, p: R() * TAU }));
  const wing = [['aa...aa', 'abb.bba', 'abbdbba', '.abdba.', '.aadaa.'], ['.......', '.aa.aa.', '.abdba.', '.abdba.', '..ada..'], ['.......', '..a.a..', '..ada..', '..ada..', '...d...']];
  return (Q, t) => {
    for (const b of bok) { const y = mod(b.y - t * b.v, H + 40) - 20, x = b.x + Math.sin(t * 0.2 + b.p) * 8; Q.disc(x, y, b.r, 0xfff0f4, 0.09 + 0.05 * Math.sin(t + b.p)); Q.ring(x, y, b.r, 0xffffff, 0.14); }
    for (const p of petals) Q.spr(mod(p.x + t * 3.5 + Math.sin(t * p.s + p.p) * p.a, W + 12) - 6, mod(p.y + t * p.v, H + 12) - 6, PF[Math.floor(mod(t * p.s * 2.4 + p.p, 4))], { a: p.c, b: lerpC(p.c, 0x8c1c44, 0.3) });
    for (let i = 0; i < 2; i++) { const x = W * (0.5 + 0.34 * Math.sin(t * 0.19 + i * 2.6)), y = H * (0.5 + i * 0.16 + 0.07 * Math.sin(t * 0.41 + i)); Q.spr(x, y, wing[[0, 1, 2, 1][Math.floor(mod(t * 8 + i, 4))]], i ? { a: 0x8c3f78, b: 0xffe0a0, d: 0x3a1630 } : { a: 0xffffff, b: 0xffd0a8, d: 0x5a2038 }); }
  };
}

export function mono(P, R, u) {
  const { w: W, h: H } = P, cx = Math.round(W / 2), cy = Math.round(H * 0.7), M = 97 * u;
  P.grad(0, H, [0x050505, 0x0b0b0c, 0x111113, 0x0a0a0b], 8);
  for (let y = Math.round(H * 0.36); y < H; y++) for (let x = 0; x < W; x++) {
    const gx = mod(x - cx, Math.round(12 * u)) === 0, gy = mod(y - cy, Math.round(12 * u)) === 0; if (!gx && !gy) continue;
    P.mix(x, y, 0xffffff, 0.085 * smooth(H * 0.36, H * 0.55, y));
  }
  for (const [r, a] of [[1.24, 0.1], [1.12, 0.16], [0.98, 0.42], [0.86, 0.13], [0.52, 0.3], [0.49, 0.2], [0.34, 0.14], [0.17, 0.2]]) P.ring(cx, cy, r * M, 0xffffff, a);
  for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, l = i % 6 ? 2 : 5; P.line(cx + Math.cos(a) * 0.98 * M, cy + Math.sin(a) * 0.98 * M, cx + Math.cos(a) * (0.98 * M - l), cy + Math.sin(a) * (0.98 * M - l), 0xffffff, i % 6 ? 0.28 : 0.7); }
  P.line(cx - M * 0.5, cy, cx + M * 0.5, cy, 0xffffff, 0.12); P.line(cx, cy - M * 0.5, cx, cy + M * 0.5, 0xffffff, 0.12);
  const mx = Math.round(W * 0.82), my = Math.round(H * 0.115); P.ring(mx, my, 11 * u, 0xffffff, 0.32); P.ring(mx, my, 15 * u, 0xffffff, 0.1); P.disc(mx, my, 1.4, 0xffffff);
  const tw = stars(P, R, Math.round(W * 0.22), H * 0.4, [0xffffff]);
  // Every pixel of an arc band with its angle, worked out once.
  const band = (r0, r1) => { const o = []; for (let y = Math.floor(-r1); y <= r1; y++) for (let x = Math.floor(-r1); x <= r1; x++) { const d = Math.hypot(x, y); if (d >= r0 && d < r1) o.push([cx + x, cy + y, mod(Math.atan2(y, x), TAU)]); } return o; };
  const arcs = [
    { b: band(0.83 * M, 0.83 * M + 3.4), len: 1.75, v: 0.22, o: 3.4, c: 1 }, { b: band(1.06 * M, 1.06 * M + 5), len: 0.75, v: -0.1, o: 4.3, c: 0.55 },
    { b: band(0.73 * M, 0.73 * M + 1.4), len: 0.6, v: -0.5, o: 1, c: 0.8 }, { b: band(0.73 * M, 0.73 * M + 1.4), len: 0.35, v: -0.5, o: 4, c: 0.6 },
    { b: band(0.6 * M, 0.6 * M + 2), len: 1.5, v: 0.36, o: 0.2, c: 0.5 }, { b: band(0.6 * M, 0.6 * M + 1), len: 0.8, v: 0.36, o: 3.2, c: 0.85 },
    { b: band(0.41 * M, 0.41 * M + 1.2), len: 2.4, v: -0.3, o: 2, c: 0.32 }, { b: band(0.24 * M, 0.24 * M + 1.6), len: 1.2, v: 0.8, o: 0, c: 0.6 },
  ];
  const sweep = band(0.05 * M, 0.49 * M), motes = Array.from({ length: 26 }, () => ({ a: R() * TAU, r: (0.2 + R() * 1.05) * M, v: (R() - 0.5) * 0.3, s: R() * 3, c: 0.2 + R() * 0.6 }));
  return (Q, t) => {
    tw(Q, t);
    const sa = mod(t * 0.7, TAU);
    for (const [x, y, a] of sweep) { const k = 1 - mod(sa - a, TAU) / 1.3; if (k > 0) Q.mix(x, y, 0xffffff, Math.max(0, Math.round(k * k * 6 + dith(x, y)) / 6) * 0.24); }
    for (const s of arcs) { const st = mod(s.o + t * s.v, TAU); for (const [x, y, a] of s.b) if (mod(a - st, TAU) < s.len) Q.mix(x, y, 0xffffff, s.c); }
    for (const m of motes) Q.mix(Math.round(cx + Math.cos(m.a + t * m.v) * m.r), Math.round(cy + Math.sin(m.a + t * m.v) * m.r), 0xffffff, m.c * (0.6 + 0.4 * Math.sin(t * 1.4 + m.s)));
    const o = -0.85 + t * 0.16, ox = cx + Math.cos(o) * 0.6 * M, oy = cy + Math.sin(o) * 0.6 * M; Q.disc(ox, oy, 6.2 * u, 0x0c0c0d); Q.disc(ox, oy, 4.2 * u, 0xffffff);
    const p = 1.9 - t * 0.27; Q.disc(cx + Math.cos(p) * 0.98 * M, cy + Math.sin(p) * 0.98 * M, 2, 0xffffff);
    Q.disc(cx, cy, 1.6 + 0.8 * Math.sin(t * 2.2), 0xffffff);
    const pr = mod(t * 0.22, 1); Q.ring(cx, cy, pr * 1.24 * M, 0xffffff, (1 - pr) * 0.32);
  };
}

export function desert(P, R, u) {
  const { w: W, h: H } = P, mx = Math.round(W * 0.42), my = Math.round(H * 0.36), mr = 40 * u;
  P.grad(0, H * 0.7, [0x2a1a5a, 0x4a2566, 0x7b366f, 0xb8506c, 0xe67a56, 0xf8a954, 0xffc873], 30);
  const tw = stars(P, R, Math.round(W * 0.34), H * 0.3);
  P.glow(mx, my, 88 * u, 0xffd9a4, 0.42, { bands: 9 });
  const crat = Array.from({ length: 9 }, () => { const a = R() * TAU, d = R() * 0.72; return [Math.cos(a) * d * mr, Math.sin(a) * d * mr, (3 + R() * 7) * u]; });
  for (let y = Math.floor(-mr); y <= mr; y++) for (let x = Math.floor(-mr); x <= mr; x++) {
    const d = Math.hypot(x, y) / mr; if (d > 1) continue;
    let l = 0.82 - ((x * 0.6 + y * 0.8) / mr) * 0.32 - d ** 5 * 0.16 + dith(x & 255, y & 255) * 0.12;
    for (const [a, b, r] of crat) { const q = Math.hypot(x - a, y - b) / r; if (q < 1) l -= 0.17; else if (q < 1.25 && x + y > a + b) l += 0.1; }
    P.put(mx + x, my + y, ramp([0xc9956f, 0xe8c598, 0xf8e4bd, 0xfff6de], Math.round(clamp(l) * 6) / 6));
  }
  // mesas
  let x = -10; const far = Math.round(H * 0.625);
  while (x < W) { const w = (22 + R() * 34) * u, h = (7 + R() * 20) * u; for (let i = 0; i < w; i++) { const e = Math.min(i, w - i), hh = Math.min(h, e * 2.6) + (i % 7 < 2 ? 0 : 1); for (let k = -12; k < hh; k++) P.put(x + i, far - k, k > hh - 2 ? 0xe08c70 : i > w * 0.66 ? 0xa04c62 : (k % 6 === 3 ? 0xb35a66 : 0xc06a68)); } x += w + R() * 20 * u; }
  const dune = (b, a, wv, lit, shade, rim) => {
    const top = rolling(R, H * b, a * u, wv * u), ph = R() * wv * u;
    for (let px = 0; px < W; px++) {
      const t0 = Math.round(top(px));
      for (let y = Math.max(0, t0); y < H; y++) {
        const k = (y - t0) / (46 * u), s = mod(px + ph - k * 46 * u * 1.15 - Math.sin(k * 5) * 5 * u, wv * u * 0.92) / (wv * u * 0.92);   // slip face curls away from the crest
        const light = s < 0.5 && k < 1.35 * (1 - s * 1.2), tone = clamp(k * 0.75 + dith(px, y) * 0.2);
        let c = light ? ramp(lit, Math.round(tone * 5) / 5) : ramp(shade, Math.round(tone * 5) / 5);
        if (light && mod(y + Math.sin(px * 0.16) * 2, 5) < 1) c = lerpC(c, shade[0], 0.2);
        P.put(px, y, c);
      }
      P.mix(px, t0, rim, 0.8);
    }
    return top;
  };
  dune(0.625, 4, 120, [0xe38a66, 0xd07560], [0xb75e63, 0xa5525f], 0xf4a878);
  const d2 = dune(0.7, 8, 130, [0xffb96a, 0xe48f57], [0x8f4459, 0x773a52], 0xffd28c);
  const d3 = dune(0.785, 9, 150, [0xffab5c, 0xd67d4c], [0x6d3350, 0x562a47], 0xffc77c);
  const d4 = dune(0.885, 9, 135, [0xf0954f, 0xb8603f], [0x43213f, 0x2c1730], 0xf9b06a);
  const cactus = (cx, by, h, c, hi) => {
    const w = Math.max(2, Math.round(h * 0.15)), bar = (x, y, bw, bh) => { P.rect(x, y, bw, bh, c); P.rect(x + bw - 1, y, 1, bh, hi); };
    bar(cx, by - h, w, h + 2); P.rect(cx + 1, by - h - 1, w - 2, 1, c);
    bar(cx - w * 2, by - h * 0.68, w, h * 0.32); P.rect(cx - w * 2, by - h * 0.42, w * 2, w, c);
    bar(cx + w * 2, by - h * 0.86, w, h * 0.38); P.rect(cx + w, by - h * 0.55, w * 2, w, c);
    for (let i = 0; i < h * 0.9; i++) P.mix(cx + w + i, by + 2 + i * 0.25, 0x1c0d24, 0.35);
  };
  const cx1 = Math.round(W * 0.2), cx2 = Math.round(W * 0.68), cx3 = Math.round(W * 0.9), cx4 = Math.round(W * 0.42);
  cactus(cx3, Math.round(d2(cx3)) + 3, Math.round(12 * u), 0x5a2c46, 0xc06a58); cactus(cx1, Math.round(d3(cx1)) + 4, Math.round(26 * u), 0x35203a, 0xb8604f);
  cactus(cx2, Math.round(d3(cx2)) + 5, Math.round(20 * u), 0x35203a, 0xb8604f); cactus(cx4, Math.round(d4(cx4)) + 6, Math.round(38 * u), 0x1e1228, 0x8a4744);
  for (let i = 0; i < 14; i++) { const px = R() * W, y = d4(px) + 8 + R() * H * 0.08, r = 1 + R() * 2.4; P.oval(px, y, r * 1.5, r, 0x1c1026); P.hmix(px - r, y - r, r, 0x9b5648, 0.7); }
  const camel = [['..........aa.', '...a...a..aaa', '..aaa.aaa.a..', '.aaaaaaaaaa..', 'aaaaaaaaaa...', 'a.aa...aa....', '..a.a..a.a...', '..a.a..a.a...', '.a..a.a..a...'], ['..........aa.', '...a...a..aaa', '..aaa.aaa.a..', '.aaaaaaaaaa..', 'aaaaaaaaaa...', 'a.aa...aa....', '...aa...aa...', '...aa...aa...', '...aa...aa...']];
  const sand = Array.from({ length: 34 }, () => ({ x: R() * W, y: H * (0.68 + R() * 0.3), v: 12 + R() * 26, l: 2 + R() * 5, p: R() * 9 }));
  return (Q, t) => {
    tw(Q, t);
    for (let i = 0; i < 4; i++) { const px = mod(W * 0.75 + t * 2.4 - i * 17, W + 90) - 45; if (px > -14 && px < W) Q.spr(px, d2(clamp(px + 6, 0, W)) - 8, camel[Math.floor(mod(t * 2 + i * 0.6, 2))], { a: 0x3d1d3a }); }
    for (const s of sand) { const k = Math.sin(t * 0.5 + s.p); if (k > 0) Q.hmix(mod(s.x + t * s.v, W + 10) - 5, s.y + Math.sin(t + s.p) * 2, s.l, 0xffd9a0, k * 0.3); }
  };
}
