// Live pixel wallpapers, part 2. Same shape as part 1: paint the still picture, return frame(Q, t).
import { TAU, clamp, smooth, mod, dith, lerpC, ramp, rolling, ridge, noise2, pine, stars, meteor, cloudSprite } from './pix.js';

export function aurora(P, R, u) {
  const { w: W, h: H } = P, shore = Math.round(H * 0.7);
  P.grad(0, shore, [0x030d18, 0x051a28, 0x08303c, 0x0f4a50], 20);
  const tw = stars(P, R, Math.round(W * 0.8), H * 0.56);
  const back = ridge(R, W, H * 0.655, 34 * u, 84 * u), front = ridge(R, W, H * 0.69, 50 * u, 104 * u);
  const peak = (top, rock, shade, snow, snowSh, line) => {
    for (let x = 0; x < W; x++) {
      const t = Math.round(top(x)), up = top(x + 3) < top(x - 3);
      for (let y = t; y < shore; y++) {
        const k = y - t, cap = line - (t - (shore - 50 * u)) * 0.2 + Math.sin(x * 0.7) * 3 + Math.sin(x * 0.31 + 1) * 4;
        P.put(x, y, k < cap ? (up ? snowSh : snow) : dith(x, y) + 0.5 < clamp((k - cap) / 10) ? (up ? shade : rock) : lerpC(up ? shade : rock, snowSh, 0.3));
      }
    }
  };
  peak(back, 0x1d4550, 0x173842, 0x86b3ba, 0x5c8c98, 7 * u); peak(front, 0x143440, 0x0e2631, 0xd9eef0, 0x86adb9, 13 * u);
  for (let x = 0; x < W; x += 2 + Math.floor(R() * 4)) pine(P, x, shore + 1, Math.round((5 + R() * 9) * u), 0x071a20);
  P.grad(shore, H, [0x11454c, 0x0a2f3a, 0x061d28, 0x030f18], 14);
  for (let y = shore; y < H; y++) for (let x = 0; x < W; x++) { const m = shore - (y - shore) * 1.5; if (m > shore - 62 * u && m > front(x + Math.sin(y * 0.9) * 1.5)) P.mix(x, y, 0x06202a, 0.6); }
  P.rect(0, shore, W, 1, 0x6fb0ae);
  const fg = new Set();
  const near = (x, h) => { pine(P, Math.round(x), H + 2, Math.round(h * u), 0x02090d, { R, lit: 0x0a2228 }); fg.add([x, h * u * 0.3]); };
  for (const [x, h] of [[0.02, 84], [0.1, 62], [0.17, 46], [0.24, 28], [0.98, 92], [0.9, 66], [0.83, 44]]) near(W * x, h);
  const top = Float32Array.from({ length: W }, (_, x) => Math.min(front(x), back(x)));
  const free = Uint8Array.from({ length: W * H }, (_, i) => { const x = i % W, y = (i / W) | 0; return P.get(x, y) === 0x02090d || P.get(x, y) === 0x0a2228 ? 0 : 1; });
  const LV = 20, cur = [
    { y: 0.4, a: 0.075, f: 1.05, v: 0.15, p: 0.2, l: 118, c: [0xd4ffd8, 0x4cf5a4, 0x1fcf98, 0x128a8a, 0x3a4a9c], s: 0.8 },
    { y: 0.49, a: 0.05, f: 0.8, v: -0.11, p: 2.6, l: 84, c: [0xe2d4ff, 0xa48cff, 0x6c5cf0, 0x38409c], s: 0.62 },
    { y: 0.29, a: 0.045, f: 1.4, v: 0.08, p: 4.9, l: 66, c: [0x9ff5e0, 0x24b8a4, 0x0d6f78], s: 0.3 },
  ].map(c => ({ ...c, pal: Array.from({ length: LV + 1 }, (_, i) => ramp(c.c, i / LV)) }));
  const folds = Float32Array.from({ length: 256 }, () => R()), fold = v => { const i = Math.floor(v), f = smooth(0, 1, v - i); return folds[i & 255] * (1 - f) + folds[(i + 1) & 255] * f; };
  const snow = Array.from({ length: 22 }, () => ({ x: R() * W, y: R() * H, v: 5 + R() * 6, p: R() * TAU }));
  return (Q, t) => {
    tw(Q, t);
    for (const c of cur) for (let x = 0; x < W; x += 2) {   // two-pixel columns: half the work, chunkier light
      const q = (x / W) * TAU * c.f, y0 = H * (c.y + c.a * Math.sin(q + t * c.v + c.p) + c.a * 0.35 * Math.sin(q * 2.3 - t * c.v * 1.7));
      const ray = fold(x * 0.11 / u + t * 0.35 + c.p * 20) * 0.6 + fold(x * 0.3 / u - t * 0.5 + c.p * 9) * 0.4, wide = fold(x * 0.022 / u - t * 0.12 + c.p * 5);
      const L = c.l * u * (0.5 + 0.7 * ray), I = c.s * (0.35 + 0.65 * ray) * (0.45 + 0.75 * wide), xi = x >> 1, tp = Math.min(top[x], top[Math.min(W - 1, x + 1)]);
      for (let k = -9; k < L; k++) {
        const y = Math.round(y0 - k); if (y >= tp || y < 0) continue;
        const f = k / L, e = k < 0 ? (1 + k / 9) ** 1.6 : (1 - f) ** 1.35, lv = Math.round(e * 9 + dith(xi, y)) / 9;
        if (lv > 0) { const col = c.pal[k < 0 ? 0 : Math.min(LV, Math.round(f * 1.1 * LV))]; Q.add(x, y, col, lv * I); Q.add(x + 1, y, col, lv * I); }
      }
      const RL = 78 * u;
      for (let k = 0; k < RL; k++) {   // mirrored in the lake
        const y = shore + 2 + k, sx = x + Math.round(Math.sin(k * 0.55 + t * 1.8) * 1.6); if (y >= H || sx < 0 || sx > W - 2 || !free[y * W + sx]) continue;
        const e = Math.round(Math.sin((k / RL) * Math.PI) * (k % 4 === 3 ? 3 : 6) + dith(xi, y)) / 6;
        if (e > 0) { Q.add(sx, y, c.c[1], e * 0.26 * I); Q.add(sx + 1, y, c.c[1], e * 0.26 * I); }
      }
    }
    for (const s of snow) Q.mix(mod(s.x + Math.sin(t * 0.6 + s.p) * 6, W), mod(s.y + t * s.v, H), 0xe8fbff, 0.6);
  };
}

export function sakura(P, R, u) {
  const { w: W, h: H } = P, fx = W * 0.6, fy = H * 0.525, fb = H * 0.755;
  P.grad(0, H * 0.8, [0x2f2454, 0x5a3f7c, 0x8e6098, 0xc684a6, 0xeea3b2, 0xfcc6bd], 28);
  const tw = stars(P, R, Math.round(W * 0.2), H * 0.34);
  P.glow(fx, H * 0.7, 130 * u, 0xffdcc8, 0.4, { bands: 8, squash: 0.6 });
  for (let y = Math.round(fy); y < fb; y++) {   // the mountain
    const k = (y - fy) / (fb - fy), hw = 10 * u + (k ** 1.55 * 0.72 + k * 0.28) * 102 * u;
    for (let x = Math.floor(fx - hw); x <= fx + hw; x++) {
      const s = (x - fx) / hw, line = 0.235 + 0.05 * Math.sin(x * 0.55) + 0.045 * Math.sin(x * 0.21 + 2) + (Math.abs(Math.round(x * 0.8) % 5) === 0 ? 0.05 : 0);
      let c = k < line ? (s > 0.18 + 0.1 * Math.sin(y * 0.5) ? 0xcdbfe0 : 0xfdf4fa) : ramp(s > 0.15 ? [0x4b3a72, 0x5c4785, 0x8a669e] : [0x5f4b8a, 0x735a9a, 0xa27bac], Math.round(clamp(k) * 7 + dith(x, y)) / 7);
      if (k >= line && k < line + 0.13 && mod(Math.round(x + s * y * 0.6), 7) < 2) c = lerpC(c, 0xe9dcf0, 0.55);
      P.put(x, y, c);
    }
  }
  for (let y = Math.round(H * 0.7); y < H * 0.78; y++) for (let x = 0; x < W; x++) P.mix(x, y, 0xf6bcc4, Math.round(smooth(H * 0.69, H * 0.77, y) * 0.6 * 6 + dith(x, y)) / 6);
  const h1 = rolling(R, H * 0.77, 4 * u, 150 * u), h2 = rolling(R, H * 0.83, 6 * u, 130 * u), h3 = rolling(R, H * 0.905, 6 * u, 150 * u);
  P.land(h1, [0x8f6aa0, 0x7a588f], { depth: 40 * u, rim: 0xc191b8, rimA: 0.6 });
  for (let i = 0; i < 26; i++) { const x = R() * W, r = (2 + R() * 3) * u; P.disc(x, h1(x) + 1, r, R() < 0.55 ? 0xd58fb4 : 0x6d4c84); P.disc(x - 1, h1(x), r * 0.5, 0xefaec8, 0.7); }
  P.land(h2, [0x5a3f78, 0x432e62], { depth: 46 * u, rim: 0x8a629e, rimA: 0.7 });
  for (let i = 0; i < 22; i++) { const x = R() * W, r = (3 + R() * 4) * u, y = h2(x) + 1; P.disc(x, y, r, 0xb06a98); P.disc(x - 1, y - 1, r * 0.66, 0xda8fb4); P.disc(x - 1, y - 2, r * 0.3, 0xf6b8d0); }
  P.land(h3, [0x2c1f45, 0x180f2b], { depth: 40 * u, rim: 0x573c74, rimA: 0.7 });
  // five-roof pagoda
  const px = Math.round(W * 0.2), pb = Math.round(h2(W * 0.2)) + 5;
  let y = pb; for (let i = 0; i < 5; i++) {
    const w = Math.round((15 - i * 2) * u), bh = Math.round((7 - i * 0.5) * u), rw = w + Math.round(7 * u);
    P.rect(px - (w >> 1), y - bh, w, bh, 0x3a1f3d); for (let k = 2; k < w - 1; k += 3) P.rect(px - (w >> 1) + k, y - bh + 2, 1, Math.max(2, bh - 3), 0xffc877);
    y -= bh; for (let k = 0; k < 4; k++) P.rect(px - (rw >> 1) + k * 2 - (k ? 0 : 1), y - k, rw - k * 4 + (k ? 0 : 2), 1, k === 3 ? 0x7c4668 : 0x241330);
    P.put(px - (rw >> 1) - 1, y - 1, 0x241330); P.put(px + (rw >> 1) + 1, y - 1, 0x241330); y -= 4;
  }
  P.rect(px, y - 9 * u, 1, 10 * u, 0x241330); P.rect(px - 1, y - 6 * u, 3, 1, 0x241330); P.rect(px - 1, y - 4 * u, 3, 1, 0x241330);
  // boughs
  const buds = [];
  const branch = (x, y0, a, l, w, depth) => {
    let cx = x, cy = y0;
    for (let i = 0; i < l; i++) {
      a += (R() - 0.5) * 0.24 + (a > 1.4 ? -0.02 : 0.004); cx += Math.cos(a); cy += Math.sin(a);
      const ww = Math.max(1, Math.round(w * (1 - (i / l) * 0.7))); P.rect(cx, cy, ww, ww, 0x2f1a2c); if (ww > 1) P.put(cx, cy, 0x6d4552);
      if (depth && R() < 0.07) branch(cx, cy, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.5), l * (0.35 + R() * 0.3), ww * 0.75, depth - 1);
      if (R() < (depth ? 0.13 : 0.3) && i > 5) buds.push([cx + (R() - 0.5) * 10 * u, cy + (R() - 0.5) * 9 * u]);
    }
  };
  branch(W + 4, H * 0.035, 2.95, 150 * u, 5 * u, 2); branch(W + 2, H * 0.1, 2.75, 84 * u, 4 * u, 2); branch(W * 0.62, -3, 1.9, 62 * u, 3 * u, 2); branch(-3, H * 0.03, 0.3, 44 * u, 3 * u, 1);
  const puffC = [0xb55e8c, 0xd77fa8, 0xf0a4c2, 0xfcc6d8];
  buds.forEach(([x, by], i) => { if (i % 2 === 0) P.disc(x + 1, by + 2, 4.4 * u, puffC[0], 0.92); });
  buds.forEach(([x, by], i) => { if (i % 2) P.disc(x, by, (3 + R() * 1.6) * u, puffC[1]); });
  const F = [['.aa..', 'aabaa', '.bcba', 'aabaa', 'a..aa'], ['.a.', 'aba', '.a.'], ['.aa.', 'abca', 'aaba', '.aa.']];
  for (const [x, by] of buds) for (let k = 0; k < 2; k++) { const lt = R(); P.spr(x + (R() - 0.5) * 7 * u - 2, by + (R() - 0.5) * 7 * u - 2, F[Math.floor(R() * 3)], { a: lt < 0.4 ? puffC[3] : lt < 0.8 ? puffC[2] : 0xffe6ee, b: 0xee88ae, c: 0xfff0b8 }); }
  const petals = Array.from({ length: 34 }, () => ({ x: R() * W, y: R() * H, v: 8 + R() * 10, a: 5 + R() * 11, s: 0.5 + R() * 0.9, p: R() * TAU, c: R() < 0.5 ? 0xffd3e0 : 0xf7a3c0 }));
  const PF = [['aa', '.a'], ['aa.', '.aa'], ['a', 'a'], ['.a', 'aa']];
  return (Q, t) => {
    tw(Q, t);
    const g = 5 + 3 * Math.sin(t * 0.3);
    for (const p of petals) Q.spr(mod(p.x - t * g * 0.9 + Math.sin(t * p.s + p.p) * p.a, W + 8) - 4, mod(p.y + t * p.v, H + 8) - 4, PF[Math.floor(mod(t * p.s * 3 + p.p, 4))], { a: p.c });
  };
}

export function space(P, R, u) {
  const { w: W, h: H } = P, n = noise2(R), S = 62 * u;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const yy = y / H, xx = x / W, a = n(x / S, y / S), b = n(x / S + 20, y / S + 31), c = n(x / (S * 0.6) + 40, y / (S * 0.6) + 7), d = dith(x, y) * 0.09;
    let col = ramp([0x03040d, 0x070a1c, 0x0a0d28], yy);
    const q = (v, k = 7) => Math.round((v + d) * k) / k;
    const blue = q(smooth(0.36, 0.8, a) * smooth(1.05, 0.1, Math.hypot(xx - 0.78, (yy - 0.28) * 1.5))), mag = q(smooth(0.38, 0.78, b) * smooth(0.95, 0.1, Math.hypot(xx - 0.14, (yy - 0.52) * 1.8))), teal = q(smooth(0.4, 0.8, 1 - a) * smooth(0.9, 0.1, Math.hypot(xx - 0.4, (yy - 0.88) * 1.9)));
    col = lerpC(col, 0x2b46c4, clamp(blue) * 0.72); col = lerpC(col, 0xa8357c, clamp(mag) * 0.62); col = lerpC(col, 0x1c8796, clamp(teal) * 0.6);
    const core = q(smooth(0.6, 0.86, c) * (blue + mag + teal) * 0.9, 6); if (core > 0) col = lerpC(col, 0xf0c8ff, clamp(core) * 0.42);
    P.put(x, y, col);
  }
  const tw = stars(P, R, Math.round(W * 1.25), H * 1.35, [0xffffff, 0xa9c4ff, 0xffd9b8, 0xe0c0ff]);
  const mx = Math.round(W * 0.2), my = Math.round(H * 0.6), mr = 8 * u;
  for (let y = -Math.ceil(mr); y <= mr; y++) for (let x = -Math.ceil(mr); x <= mr; x++) { if (Math.hypot(x, y) > mr) continue; const l = clamp(0.55 - (x + y) / mr * 0.42 + dith(x & 255, y & 255) * 0.16 - (Math.hypot(x + 2, y - 2) < 2 || Math.hypot(x - 2, y + 3) < 1.6 ? 0.2 : 0)); P.put(mx + x, my + y, ramp([0x1b1a38, 0x5a5478, 0xa8a0b8, 0xe6dfe6], Math.round(l * 6) / 6)); }
  const cx = Math.round(W * 0.65), cy = Math.round(H * 0.73), r = 27 * u, tilt = -0.3;
  P.glow(cx, cy, r * 2.3, 0xe6a878, 0.2, { bands: 6 });
  const body = [];
  for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
    if (Math.hypot(x, y) > r) continue;
    const vy = (-x * Math.sin(tilt) + y * Math.cos(tilt)) / r, bnd = Math.sin(vy * 9 + Math.sin(x * 0.12) * 0.35) * 0.5 + Math.sin(vy * 21) * 0.24, l = clamp(0.66 - (x * 0.75 + y * 0.62) / r * 0.5 + dith(x & 255, y & 255) * 0.13);
    body.push([cx + x, cy + y, lerpC(ramp([0x2a1636, 0x7a3f58, 0xc97b62, 0xf4b987, 0xffe3b4], Math.round(l * 8) / 8), bnd > 0.25 ? 0xfff0d0 : 0x8c3f58, Math.abs(bnd) * 0.3 * (0.3 + l))]);
  }
  const ringP = [];
  for (let k = 0; k < 11; k++) {
    if (k === 6) continue;
    const rr = r * (1.36 + k * 0.062), c = [0x8c6a70, 0xb08c80, 0xd8b498, 0xf3d8b4, 0xe2bd98, 0xc49a86, 0, 0xb99484, 0xdcb79a, 0xa8877e, 0x6f5866][k], N = Math.ceil(rr * 7);
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU, ex = Math.cos(a) * rr, ey = Math.sin(a) * rr * 0.27, x = Math.round(cx + ex * Math.cos(tilt) - ey * Math.sin(tilt)), y = Math.round(cy + ex * Math.sin(tilt) + ey * Math.cos(tilt)); ringP.push([x, y, c, Math.sin(a) > 0, a]); }
  }
  for (const [x, y, c, f] of ringP) if (!f) P.mix(x, y, c, 0.7);
  for (const [x, y, c] of body) P.put(x, y, c);
  for (const [x, y, c, f] of ringP) if (f) { P.mix(x, y + 4 * u, 0x2a1636, Math.hypot(x - cx, y + 4 * u - cy) < r ? 0.12 : 0); }
  for (const [x, y, c, f] of ringP) if (f) P.mix(x, y, c, 0.94);
  const outer = ringP.filter((q, i) => i % 23 === 0 && (q[3] || Math.hypot(q[0] - cx, q[1] - cy) > r));
  const big = [[0.65, 0.16], [0.77, 0.19], [0.08, 0.43], [0.86, 0.43], [0.13, 0.79], [0.5, 0.05], [0.93, 0.93]].map(([x, y], i) => ({ x: Math.round(W * x), y: Math.round(H * y), l: 4 + (i * 5) % 4, p: i * 1.7 }));
  const shoot = meteor(P, R, 7, H * 0.7);
  return (Q, t) => {
    tw(Q, t); shoot(Q, t);
    for (const s of big) { const k = 0.55 + 0.45 * Math.sin(t * 1.1 + s.p), l = Math.round(s.l * u * (0.6 + 0.5 * k)); Q.put(s.x, s.y, 0xffffff); for (let i = 1; i <= l; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) Q.mix(s.x + a, s.y + b, 0xd8e6ff, (1 - i / (l + 1)) * k); }
    outer.forEach(([x, y], i) => { const k = Math.sin(t * 2.4 + i * 1.3); if (k > 0.5) Q.mix(x, y, 0xffffff, (k - 0.5) * 1.6); });
    const a = t * 0.22, ox = cx + Math.cos(a) * r * 2.5, oy = cy + Math.sin(a) * r * 0.8; if (Math.sin(a) > 0 || Math.hypot(ox - cx, oy - cy) > r + 3) { Q.disc(ox, oy, 2.6 * u, 0x8fb7c9); Q.disc(ox - 1, oy - 1, 1.3 * u, 0xe4f6fa); }
  };
}

export function lavender(P, R, u) {
  const { w: W, h: H } = P, hz = Math.round(H * 0.55), vx = W * 0.54, sx = Math.round(W * 0.3), sy = Math.round(H * 0.475);
  P.grad(0, hz, [0x1b1238, 0x3a2358, 0x6b3a70, 0xae5c74, 0xe99468, 0xffce86], 28);
  const tw = stars(P, R, Math.round(W * 0.3), H * 0.3);
  P.glow(sx, sy, 100 * u, 0xffe0a0, 0.6, { bands: 10 }); P.disc(sx, sy, 12 * u, 0xfff3c4); P.ring(sx, sy, 12 * u, 0xffdf9a, 0.8);
  P.land(rolling(R, H * 0.49, 6 * u, 170 * u), [0xb06a8c, 0x8d5686], { depth: 26 * u, rim: 0xf0a888, rimA: 0.7, bottom: hz + 4 });
  P.land(rolling(R, H * 0.52, 4 * u, 130 * u), [0x7a4a84, 0x5e3a72], { depth: 22 * u, rim: 0xc47a94, rimA: 0.7, bottom: hz + 4 });
  for (let i = 0; i < 24; i++) { const x = W * (0.5 + R() * 0.5), r = (1.6 + R() * 2.6) * u; P.disc(x, hz - 1, r, 0x43305e); P.disc(x - 1, hz - 2, r * 0.5, 0x6d4a7c); }
  const vil = Math.round(W * 0.8); P.rect(vil, hz - 9 * u, 13 * u, 9 * u, 0x5a3b62); for (let i = 0; i < 5 * u; i++) P.rect(vil - 2 + i, hz - 9 * u - i, 13 * u + 4 - i * 2, 1, 0x7a3f56); P.rect(vil + 3, hz - 6 * u, 2, 2, 0xffd98a); P.rect(vil + 8, hz - 6 * u, 2, 2, 0xffd98a);
  P.grad(hz, H, [0x7c5a56, 0x4d5040, 0x2b3c30, 0x18281f], 14);
  for (let i = 0; i < W * 5; i++) { const k = R() ** 0.7; P.mix(R() * W, hz + k * (H - hz), R() < 0.5 ? 0x5f7a4a : 0x122018, 0.28); }
  // Rows run to one vanishing point; clumps grow as they come closer.
  const C = [0x3b2568, 0x5a3a94, 0x7d56bd, 0xa57fdb, 0xcfb0f2], near = [];
  for (let k = 0; k < 40; k++) {
    const z = (k / 40) ** 2.1, y = hz + 1 + z * (H - hz + 14 * u), r = (0.8 + z * 11) * u;
    for (let i = -9; i <= 9; i++) {
      const x = vx + i * (3.4 + z * 47) * u + (R() - 0.5) * r * 0.5; if (x < -r * 2 || x > W + r * 2) continue;
      if (r < 2.2) { P.rect(x - r * 0.7, y - r, Math.max(1, Math.round(r * 1.5)), Math.max(1, Math.round(r * 1.3)), lerpC(C[2 + ((i + k) & 1)], 0xe09a90, 0.3 * (1 - z * 6 > 0 ? 1 - z * 6 : 0))); continue; }
      P.oval(x + r * 0.2, y + r * 0.5, r * 1.15, r * 0.5, 0x0e1a16, 0.5); P.oval(x, y - r * 0.2, r * 0.95, r * 0.85, C[0]);
      const m = Math.round(5 + r * 1.7);
      for (let s = 0; s < m; s++) {
        const a = (s / (m - 1) - 0.5) * 2.1 + (R() - 0.5) * 0.15, l = r * (1.15 + R() * 0.6), bx = x + a * r * 0.42, by = y + r * 0.1;
        const spike = [bx, by, a, l, r];
        if (r > 7 * u && s % 3 === 0) near.push(spike); else drawSpike(P, spike, 0, C);
      }
    }
  }
  const tx = Math.round(W * 0.15), ty = hz + 9 * u;   // the old tree
  for (let i = 0; i < 24 * u; i++) P.rect(tx + Math.sin(i * 0.12) * 1.5 - (i < 4 ? 1 : 0), ty - i, i < 4 ? 5 : 3, 1, 0x2a1a30);
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU, d = (i % 3) * 5 * u; P.disc(tx + 1 + Math.cos(a) * d * 1.35 - pass * 1.2, ty - 31 * u + Math.sin(a) * d * 0.85 - pass * 2, (7 - pass * 1.9) * u, [0x2c1c3a, 0x46305a, 0x6b4a6e][pass], pass ? 0.75 : 1); }
  const flies = Array.from({ length: 16 }, () => ({ x: R() * W, y: H * (0.57 + R() * 0.4), a: 6 + R() * 14, s: 0.3 + R() * 0.5, p: R() * TAU }));
  const bf = [['a.a', 'aba', 'a.a'], ['.a.', '.b.', '.a.']], bfs = [0xfff2c8, 0xffc4dc, 0xffe08a].map((c, i) => ({ c, p: i * 2.2 }));
  return (Q, t) => {
    tw(Q, t);
    for (const s of near) drawSpike(Q, s, Math.sin(t * 1.3 + s[0] * 0.045 + s[1] * 0.02) * 0.13 + 0.04, C);
    for (const f of flies) { const k = Math.sin(t * f.s * 3 + f.p); if (k < 0) continue; const x = Math.round(f.x + Math.sin(t * f.s + f.p) * f.a), y = Math.round(f.y + Math.cos(t * f.s + f.p) * f.a * 0.4); Q.mix(x, y, 0xfff0a8, k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) Q.mix(x + a, y + b, 0xffd878, k * 0.35); }
    for (const b of bfs) Q.spr(W * (0.5 + 0.42 * Math.sin(t * 0.17 + b.p)), H * (0.72 + 0.1 * Math.sin(t * 0.37 + b.p * 2)), bf[Math.floor(mod(t * 7 + b.p, 2))], { a: b.c, b: 0x3a2040 });
  };
}
function drawSpike(P, [x, y, a, l, r], sway, C) {
  const n = Math.round(l), w = Math.max(1, Math.round(r * 0.16));
  for (let i = 0; i < n; i++) {
    const f = i / n, ang = a * 0.5 + sway * f * 2, px = x + Math.sin(ang) * i, py = y - Math.cos(ang) * i;
    if (f < 0.35) { P.put(px, py, 0x3f6a48); continue; }
    const ww = f > 0.9 ? 1 : w + (i % 3 ? 1 : 0), q = Math.floor(1 + f * 2.6);
    for (let k = 0; k < ww; k++) P.put(px - (ww >> 1) + k, py, C[clamp(q + (k === 0 ? 1 : 0) - (k === ww - 1 && ww > 1 ? 1 : 0), 0, 4)]);
  }
}

export function beach(P, R, u) {
  const { w: W, h: H } = P, hz = Math.round(H * 0.56), sx = Math.round(W * 0.64);
  P.grad(0, hz, [0x24124e, 0x4b1f6c, 0x8a2e78, 0xcb4470, 0xf26a52, 0xff9d45, 0xffd06a], 30);
  const tw = stars(P, R, Math.round(W * 0.3), H * 0.26);
  P.glow(sx, hz, 100 * u, 0xffe08a, 0.6, { bands: 10 });
  P.disc(sx, hz - 2, 17 * u, 0xfff0b0); P.ring(sx, hz - 2, 17 * u, 0xffd878, 0.8);
  P.grad(hz, H * 0.86, [0xd0605e, 0x84406a, 0x452a58, 0x261c44, 0x1b1636], 20);
  P.rect(0, hz, W, 1, 0xffc890);
  for (let k = 0; k < 7; k++) { const x = W * (0.86 + k * 0.03), h = [5, 9, 12, 10, 7, 4, 2][k] * u; for (let i = -5; i < 6; i++) for (let q = 0; q < h - Math.abs(i) * 1.4; q++) P.put(x + i, hz - q, 0x5a2a58); }
  for (let i = 0; i < W * 1.8; i++) { const k = R() ** 1.3; P.hmix(R() * W, hz + 2 + k * H * 0.27, 2 + k * 9, R() < 0.55 ? 0x1c1438 : 0xe0707c, 0.2); }
  const sand = rolling(R, H * 0.845, 4 * u, 220 * u);
  P.land(sand, [0x9c6660, 0x74484e, 0x4b2e40, 0x2e1c30], { depth: H * 0.16, steps: 8 });
  for (let i = 0; i < W * 2; i++) { const y = H * (0.88 + R() * 0.12); P.mix(R() * W, y, R() < 0.5 ? 0xd59a80 : 0x24142a, 0.3); }
  P.spr(W * 0.68, H * 0.945, ['...a...', '..aba..', 'aabbbaa', '.abbba.', '..aba..', '.aa.aa.', '.a...a.'], { a: 0xe88a58, b: 0xffb87a });
  P.spr(W * 0.85, H * 0.915, ['.aa..', 'abba.', 'bcbba', '.abb.'], { a: 0xf3d0b8, b: 0xd99a90, c: 0x8c5260 });
  const clouds = Array.from({ length: 13 }, () => ({ x: R() * W * 1.4, y: H * (0.16 + R() * 0.34), w: (26 + R() * 70) * u, v: 0.5 + R(), c: R() < 0.5 ? 0xff9a6a : 0xe0567c }));
  const palms = [{ x: 0.08, b: 1.02, h: 0.49, lean: 0.21, s: 47, n: 11 }, { x: -0.03, b: 1.0, h: 0.31, lean: 0.15, s: 35, n: 9 }].map((q, i) => ({ ...q, p: i * 2, j: Array.from({ length: 12 }, () => R()) }));
  const TR = 0x160b20, crown = [];
  for (const q of palms) {
    const x0 = q.x * W, y0 = q.b * H, y1 = y0 - q.h * H, n = Math.round(y0 - y1);
    for (let i = 0; i < n; i++) { const f = i / n, x = x0 + f ** 1.5 * q.lean * W, w = Math.max(2, Math.round((6 - f * 3.4) * u)); P.rect(x, y0 - i, w, 1, i % 6 === 0 ? 0x3d1f36 : TR); P.mix(Math.round(x + w - 1), y0 - i, 0xc25a50, i % 6 === 0 ? 0.6 : 0.32); }
    crown.push([x0 + q.lean * W + 1, y1]);
  }
  const lines = Array.from({ length: 26 }, (_, i) => ({ y: hz + 2 + (i / 26) ** 1.25 * H * 0.265, i, k: i / 26 }));
  return (Q, t) => {
    tw(Q, t);
    for (const s of clouds) { const x0 = mod(s.x + t * s.v, W * 1.4 + s.w) - s.w; for (let i = 0; i < s.w; i++) { const k = Math.sin((i / s.w) * Math.PI); Q.mix(x0 + i, s.y, s.c, 0.15 + k * 0.6); if (k > 0.7) Q.mix(x0 + i + 4, s.y + 1, s.c, 0.45); if (k > 0.93) Q.mix(x0 + i, s.y - 1, s.c, 0.35); } }
    for (const l of lines) { const w = (6 + 22 * Math.sin(Math.min(1, l.k * 1.5 + 0.12) * 2.2)) * u * (0.72 + 0.38 * Math.sin(t * 1.7 + l.i * 2.1)), o = Math.sin(t * 0.9 + l.i * 1.7) * 3 * l.k; Q.hmix(Math.round(sx - w / 2 + o), l.y, Math.max(2, Math.round(w)), 0xffd27a, 0.78 - l.k * 0.4); if (l.k > 0.4) Q.hmix(Math.round(sx - w / 3 + o), l.y + 1, Math.round(w * 0.66), 0xff9a5c, 0.4); }
    for (let w = 0; w < 2; w++) {   // the waterline breathes in and out
      const f = mod(t * 0.11 + w * 0.5, 1), reach = Math.sin(f * Math.PI) * 15 * u - 7 * u, a = Math.sin(f * Math.PI);
      for (let x = 0; x < W; x++) {
        const y = Math.round(sand(x) + reach + Math.sin(x * 0.055 + w * 2 + t * 0.2) * 2.4 + Math.sin(x * 0.17 + t * 0.4 + w) * 1.1);
        for (let yy = Math.round(sand(x)) - 9; yy < y; yy++) Q.mix(x, yy, 0x5c3a62, 0.42 * a);
        Q.mix(x, y, 0xfff0e4, 0.88 * a); Q.mix(x, y - 1, 0xf6c8c4, 0.55 * a); if (dith(x, y) > -0.1) Q.mix(x, y - 2 - (x % 3), 0xf6c8c4, 0.4 * a); Q.mix(x, y + 1, 0x24142a, 0.35 * a);
      }
    }
    palms.forEach((q, i) => {
      const [cx, cy] = crown[i];
      for (let f = 0; f < q.n; f++) {
        const a = Math.PI * (1.2 - (f / (q.n - 1)) * 1.4) + Math.sin(t * 0.9 + f * 0.8 + q.p) * 0.05, L = q.s * u * (0.8 + q.j[f] * 0.35), droop = 0.42 + q.j[f] * 0.26 + Math.sin(t * 1.2 + f + q.p) * 0.07;
        for (let k = 0; k < L; k++) {
          const v = k / L, x = cx + Math.cos(a) * k, y = cy - Math.sin(a) * k * 0.9 + v * v * L * droop, len = Math.sin(Math.min(1, v * 1.15 + 0.1) * Math.PI) * 8 * u;
          Q.rect(x, y, 2, 1, TR);
          for (let m = 1; m < len; m++) { if (k % 3) Q.put(x + Math.cos(a) * m * 0.55, y + m * 0.85, TR); if (k % 3 === 0 && m < len * 0.45) Q.put(x + Math.cos(a) * m * 0.9, y - m * 0.5, TR); }
          if (k & 1 && v < 0.8) Q.mix(x + 1, y - 1, 0xe0705a, 0.32);
        }
      }
      for (const [a, b] of [[-3, 2], [1, 3], [-1, 5]]) { Q.disc(cx + a * u, cy + b * u, 2.3 * u, 0x2a1426); Q.put(cx + a * u + 1, cy + b * u - 1, 0xa8503f); }
    });
  };
}

export function snowy(P, R, u) {
  const { w: W, h: H } = P, mx = Math.round(W * 0.74), my = Math.round(H * 0.15), mr = 12 * u;
  P.grad(0, H * 0.8, [0x050d26, 0x0b1d45, 0x173566, 0x2b5288, 0x4a76a8], 26);
  P.glow(mx, my, 72 * u, 0xb8d0ff, 0.42, { bands: 9 });
  for (let y = -Math.ceil(mr); y <= mr; y++) for (let x = -Math.ceil(mr); x <= mr; x++) { const d = Math.hypot(x, y); if (d > mr) continue; const l = 0.9 - (x + y) / mr * 0.16 - (Math.hypot(x + 3, y + 2) < 3 || Math.hypot(x - 4, y - 3) < 2.4 || Math.hypot(x - 2, y + 6) < 1.8 ? 0.3 : 0); P.put(mx + x, my + y, ramp([0x9fb2cc, 0xd5e0ec, 0xffffff], clamp(Math.round(l * 5 + dith(x & 255, y & 255) * 0.6) / 5))); }
  const tw = stars(P, R, Math.round(W * 0.6), H * 0.5);
  P.land(ridge(R, W, H * 0.65, 36 * u, 96 * u), [0x7f9fc6, 0x44689a, 0x37598c], { depth: 40 * u, rim: 0xd8e6f6, rimA: 0.8 });
  const h1 = rolling(R, H * 0.68, 5 * u, 150 * u); P.land(h1, [0x4d73a6, 0x3a5d92], { depth: 40 * u, rim: 0x86a8d0, rimA: 0.7 });
  for (let x = 0; x < W; x += 3 + Math.floor(R() * 5)) pine(P, x, Math.round(h1(x)) + 5, Math.round((8 + R() * 11) * u), 0x1d3a66, { snow: 0x9db9da });
  const h2 = rolling(R, H * 0.765, 4 * u, 190 * u); P.land(h2, [0xa9c3e2, 0x86a6cf, 0x6e90be], { depth: 46 * u, rim: 0xe4eefa, rimA: 0.9 });
  const cx = Math.round(W * 0.34), cb = Math.round(h2(W * 0.34)) + 12, cw = Math.round(38 * u), ch = Math.round(17 * u), rh = Math.round(17 * u);
  for (let i = 0; i < 9; i++) pine(P, Math.round(cx - 40 * u + i * 11 * u + R() * 5), cb - 5, Math.round((22 + R() * 20) * u), 0x16305a, { snow: 0xb8cde8, trunk: 0x20182a });
  P.glow(cx, cb - ch / 2, 58 * u, 0xffb45a, 0.46, { bands: 8, squash: 0.7 });
  for (let y = 0; y < ch; y++) P.rect(cx - cw / 2, cb - y, cw, 1, y % 4 === 0 ? 0x3e2118 : y % 4 === 3 ? 0x86543a : 0x6b3d2a);
  P.rect(cx + cw * 0.24, cb - ch - rh + 1, 6 * u, 12 * u, 0x5a3a38); P.rect(cx + cw * 0.24 - 1, cb - ch - rh - 1, 6 * u + 2, 3, 0xf4f9ff);
  for (let y = 0; y < rh; y++) { const w = cw / 2 + 5 * u - y * ((cw / 2 + 3 * u) / rh); P.rect(cx - w, cb - ch - y, w * 2, 1, y < 2 ? 0x9db8da : y % 5 === 4 ? 0xd9e6f5 : 0xf4f9ff); P.rect(cx + w * 0.35, cb - ch - y, w * 0.65, 1, y < 2 ? 0x86a2c8 : 0xc6d8ed); }
  for (let i = 0; i < cw + 8; i += 3 + Math.floor(R() * 3)) P.rect(cx - cw / 2 - 4 + i, cb - ch + 1, 1, 1 + R() * 3, 0xe4f1ff);
  const wn = [[-0.33, 0.62], [0.16, 0.62]].map(([a, b]) => [Math.round(cx + a * cw), Math.round(cb - ch * b - 2), Math.round(8 * u), Math.round(7 * u)]);
  P.rect(cx - 3 * u, cb - ch * 0.72, 6 * u, ch * 0.72 + 1, 0x3a1e18); P.rect(cx - 3 * u + 1, cb - ch * 0.72 + 1, 6 * u - 2, ch * 0.72, 0x9a4a34); P.put(cx + 1, cb - 5 * u, 0xffd98a);
  P.rect(cx - cw / 2 - 2, cb + 1, cw + 4, 2, 0xe6f0fb);
  for (let i = 0; i < 26 * u; i++) { const k = i / (26 * u); P.hmix(cx - 3 * u - k * 9 * u, cb + 3 + i, 6 * u + k * 9 * u, 0xffc070, 0.36 * (1 - k)); }
  const h3 = rolling(R, H * 0.875, 5 * u, 200 * u); P.land(h3, [0xe6f0fb, 0xc4d8ee, 0x97b4d8, 0x7a9ac6], { depth: 58 * u, steps: 8, rim: 0xffffff, rimA: 1 });
  for (let i = 0; i < 46; i++) { const x = R() * W, y = h3(x) + 6 + R() * H * 0.1; P.hmix(x, y, 3 + R() * 9, R() < 0.5 ? 0xffffff : 0x86a4ce, 0.4); }
  for (let i = 0; i < 12; i++) { const k = i / 11, x = cx - 4 * u + k * 34 * u + Math.sin(k * 7) * 3, y = h3(x) + 4 + k * 38 * u; P.oval(x + (i & 1 ? 2.5 : -2.5) * u, y, 1.6, 0.9, 0x7c9ac4); }
  for (const [x, b, h] of [[0.06, 0.965, 66], [0.2, 0.985, 46], [0.99, 0.975, 84], [0.87, 0.99, 58], [0.74, 1.0, 34], [0.64, 0.86, 26]]) { P.oval(W * x + 3, H * b, h * 0.27 * u, 2.4 * u, 0x7494c0, 0.6); pine(P, Math.round(W * x), Math.round(H * b), Math.round(h * u), 0x14305a, { snow: 0xeef5fd, trunk: 0x2a1c26, R }); }
  const flakes = Array.from({ length: Math.round(W * 0.6) }, (_, i) => { const z = i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0; return { x: R() * W, y: R() * H, z, v: [7, 12, 19][z] * (0.8 + R() * 0.4), a: 3 + R() * 7, s: 0.4 + R() * 0.7, p: R() * TAU }; });
  const smoke = Array.from({ length: 9 }, (_, i) => i / 9), sx = cx + cw * 0.24 + 3 * u, sy = cb - ch - rh - 3;
  return (Q, t) => {
    tw(Q, t);
    const fl = 0.86 + 0.1 * Math.sin(t * 5.3) * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 11);
    for (const [x, y, w, h] of wn) { Q.rect(x - 1, y - 1, w + 2, h + 2, 0x3a1e18); Q.rect(x, y, w, h, lerpC(0xf08a3a, 0xffe08a, fl)); Q.rect(x + 1, y + 1, w >> 1, h >> 1, lerpC(0xffc060, 0xfff6c8, fl)); Q.rect(x + (w >> 1), y, 1, h, 0x5a3020); Q.rect(x, y + (h >> 1), w, 1, 0x5a3020); Q.rect(x - 1, y + h + 1, w + 2, 1, 0xf0f6ff); }
    for (const s of smoke) { const f = mod(s + t * 0.07, 1), x = sx + Math.sin(f * 5 + t * 0.4) * (2 + f * 6) + f * 9, y = sy - f * 48 * u; Q.disc(x, y, (1.4 + f * 5) * u, 0xb4c6de, (1 - f) * 0.4); Q.disc(x - 1, y - 1, (0.8 + f * 3) * u, 0xe0eaf6, (1 - f) * 0.35); }
    for (const f of flakes) { const x = Math.round(mod(f.x + Math.sin(t * f.s + f.p) * f.a - t * 2.2, W + 4) - 2), y = Math.round(mod(f.y + t * f.v, H + 4) - 2); if (f.z === 2) { Q.rect(x, y, 2, 2, 0xffffff); } else Q.mix(x, y, 0xffffff, f.z ? 0.95 : 0.5); }
  };
}

export function rain(P, R, u) {
  const { w: W, h: H } = P, sill = Math.round(H * 0.9);
  P.grad(0, H, [0x05070f, 0x0a0d1e, 0x151630, 0x231d40, 0x2e2342], 18);
  P.glow(W * 0.55, H * 0.6, 130 * u, 0x4c3570, 0.45, { bands: 8 });
  for (const [b, c, a] of [[0.62, 0x171933, 0], [0.7, 0x10122a, 1]]) for (let x = -4; x < W;) {
    const w = Math.round((13 + R() * 17) * u), top = Math.round(H * (b + (R() - 0.5) * 0.17)); P.rect(x, top, w, H, c); P.rect(x, top, w, 1, lerpC(c, 0x5a5488, 0.3));
    if (a) for (let y = top + 4; y < sill; y += 5) for (let q = x + 2; q < x + w - 2; q += 4) if (R() < 0.3) { P.rect(q, y, 2, 2, lerpC([0xffc46a, 0xff9a5a, 0x7fa8ff][Math.floor(R() * 3)], c, 0.42)); P.mix(q - 1, y, 0xffc46a, 0.1); P.mix(q + 2, y, 0xffc46a, 0.1); }
    x += w + Math.floor(R() * 3);
  }
  const bc = [0xff9d5a, 0xffc46a, 0xd8587c, 0x6a7ae0, 0x3fa8a8, 0x9a62d0], bokeh = Array.from({ length: 28 }, () => ({ x: R() * W, y: H * (0.26 + R() ** 0.7 * 0.62), r: (4 + R() * 10) * u, c: bc[Math.floor(R() * 6)], p: R() * TAU, s: 0.3 + R() * 0.6 }));
  // Beads of water sitting on the glass
  const bead = (Q, x, y, r) => { Q.disc(x, y, r, 0x8fa4d0, 0.28); Q.mix(x - r * 0.4, y - r * 0.5, 0xffffff, 0.9); if (r > 1.4) { Q.ring(x, y, r, 0x0a0c1a, 0.4); Q.mix(x + r * 0.5, y + r * 0.6, 0xcfe0ff, 0.6); } };
  const beads = Array.from({ length: Math.round(W * 0.62) }, () => [Math.round(R() * W), Math.round(R() * sill), R() < 0.22 ? 2 + R() * 1.2 : 0.8 + R() * 0.7]);
  const runs = Array.from({ length: 15 }, () => ({ x: Math.round(R() * W), o: R() * 12, d: 5 + R() * 8, p: R() * TAU, l: (22 + R() * 34) * u }));
  const streak = Array.from({ length: 46 }, () => ({ x: R() * W, y: R() * H, v: 190 + R() * 120, l: 5 + R() * 9 }));
  // Window sill, cat, plant and mug
  P.rect(0, sill, W, H - sill, 0x3a2430); P.rect(0, sill, W, 2, 0x8a5a54); P.rect(0, sill + 2, W, 1, 0x5e3c42);
  for (let y = sill + 4; y < H; y++) for (let x = 0; x < W; x++) if (Math.sin(y * 1.9 + Math.sin(x * 0.045) * 2.2) > 0.72) P.mix(x, y, 0x20121e, 0.45);
  for (const [x, w] of [[0, 5], [W - 5, 5]]) { P.rect(x, 0, w, sill, 0x2a1a28); P.rect(x ? x : w - 1, 0, 1, sill, 0x6a4650); } P.rect(0, 0, W, 5, 0x2a1a28); P.rect(0, 4, W, 1, 0x6a4650);
  const potX = Math.round(W * 0.8);
  P.rect(potX - 8, sill - 13, 17, 13, 0xa04f42); P.rect(potX - 10, sill - 15, 21, 4, 0xc46a52); P.rect(potX - 10, sill - 15, 21, 1, 0xe89a78); P.rect(potX + 5, sill - 11, 4, 11, 0x7a3838);
  for (let i = 0; i < 15; i++) { const a = -Math.PI * (0.08 + (i / 14) * 0.84), L = (14 + R() * 13); for (let k = 0; k < L; k++) { const v = k / L, w = Math.sin(v * Math.PI) * 2.4; for (let q = Math.round(-w); q <= w; q++) P.put(potX + Math.cos(a) * k, sill - 15 + Math.sin(a) * k + v * v * 9 + q, q < 0 ? 0x6fa06a : q === 0 ? 0x2c5044 : 0x3f7355); } }
  const mug = Math.round(W * 0.6); P.rect(mug, sill - 10, 11, 10, 0xe8dcd0); P.rect(mug + 8, sill - 10, 3, 10, 0xb8a2a0); P.rect(mug, sill - 10, 11, 1, 0xfff8f0); P.rect(mug + 1, sill - 9, 9, 1, 0x6a3a28); P.rect(mug + 11, sill - 8, 3, 1, 0xc8b4b0); P.rect(mug + 13, sill - 8, 1, 6, 0xc8b4b0); P.rect(mug + 11, sill - 3, 3, 1, 0xc8b4b0); P.spr(mug + 3, sill - 6, ['a.a', 'aaa', '.a.'], { a: 0xd8587c });
  const catX = Math.round(W * 0.27), fur = 0xd08a4e, dk = 0x9a5a38, lt = 0xf0b878, cr = 0xfbe6cc;
  return (Q, t) => {
    for (const b of bokeh) { const a = 0.17 + 0.07 * Math.sin(t * b.s + b.p), x = b.x + Math.sin(t * 0.1 + b.p) * 2; if (x < 6 || x > W - 6) continue; for (let y = -Math.ceil(b.r); y <= b.r; y++) for (let q = -Math.ceil(b.r); q <= b.r; q++) { const d = Math.hypot(q, y) / b.r, xx = x + q, yy = b.y + y; if (d <= 1 && yy < sill && xx >= 5 && xx < W - 5) Q.mix(xx, yy, b.c, d > 0.84 ? a * 1.9 : a); } }
    for (const s of streak) { const y = mod(s.y + t * s.v, H + 20) - 20, x = mod(s.x - t * 12, W); for (let i = 0; i < s.l; i++) if (y + i < sill && y + i > 5 && x > 5 && x < W - 6) Q.mix(x - i * 0.08, y + i, 0x9fb4e8, 0.16); }
    for (const [x, y, r] of beads) if (x > 7 && x < W - 8 && y > 7 && y < sill - 3) bead(Q, x, y, r);
    for (const r of runs) {
      const n = Math.floor((t + r.o) / r.d), f = mod(t + r.o, r.d) / r.d, x0 = mod(r.x + n * 53, W - 18) + 9, y = 6 + (f + Math.sin(f * 19) * 0.018) * (sill + r.l);
      for (let i = 0; i < r.l; i++) { const yy = Math.round(y - i); if (yy > 5 && yy < sill) Q.mix(Math.round(x0 + Math.sin(yy * 0.07 + r.p) * 1.8), yy, 0xc4d4ff, 0.42 * (1 - i / r.l)); }
      if (y < sill - 2) bead(Q, Math.round(x0 + Math.sin(y * 0.07 + r.p) * 1.8), Math.round(y), 2.2);
    }
    const br = Math.sin(t * 1.5) > 0 ? 1 : 0, by = sill;   // a cat, breathing
    for (let i = 0; i < 26; i++) { const f = i / 26, w = Math.sin(t * 1.1) * 3 * f; Q.rect(catX + 19 + Math.sin(f * 2.6) * 11 + w * 0.4, by - 4 + f * 21, 3, 2, i % 7 < 2 ? dk : fur); }
    Q.oval(catX + 5, by - 8 - br * 0.5, 20, 9 + br, fur); Q.oval(catX + 3, by - 10 - br, 15, 5, lt, 0.55); Q.rect(catX - 16, by, 44, 1, 0x8a5a54);
    for (const k of [-2, 4, 10, 16]) for (let i = 0; i < 7; i++) Q.put(catX + k + i * 0.4, by - 16 - br + i + Math.abs(k - 4) * 0.22, dk);
    const hx = catX - 13, hy = by - 9; Q.oval(hx, hy, 9, 7.4, fur);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) Q.rect(hx + s * 5 - (5 - i) / 2 + 0.5, hy - 12 + i + (s > 0 && mod(t, 7) < 0.2 ? 1 : 0), 6 - i > 5 ? 1 : i + 1, 1, i > 2 ? fur : dk);
    Q.oval(hx, hy + 3, 4.4, 2.8, cr); Q.rect(hx - 6, hy, 3, 1, 0x3a2028); Q.put(hx - 7, hy - 1, 0x3a2028); Q.put(hx - 3, hy - 1, 0x3a2028); Q.rect(hx + 3, hy, 3, 1, 0x3a2028); Q.put(hx + 2, hy - 1, 0x3a2028); Q.put(hx + 6, hy - 1, 0x3a2028); Q.rect(hx - 1, hy + 2, 2, 1, 0xd8587c); Q.rect(hx - 1, hy - 7, 1, 3, dk); Q.rect(hx + 1, hy - 7, 1, 3, dk);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 13; k++) { const f = k / 13; Q.mix(mug + 3 + i * 2 + Math.sin(k * 0.5 + t * 1.6 + i * 2) * (0.6 + f * 1.8), sill - 12 - k, 0xf0e8ff, 0.3 * (1 - f)); }
  };
}

export function reef(P, R, u) {
  const { w: W, h: H } = P;
  P.grad(0, H, [0x5cc4d4, 0x2f95b8, 0x186a9c, 0x0d467c, 0x082c58, 0x051c40], 28);
  P.glow(W * 0.5, -H * 0.02, 150 * u, 0xd8fff0, 0.5, { bands: 9 });
  P.land(rolling(R, H * 0.8, 9 * u, 110 * u), [0x0f3f70, 0x0a2c56], { depth: 50 * u, rim: 0x1b5a90, rimA: 0.5 });
  P.land(rolling(R, H * 0.865, 7 * u, 90 * u), [0x0c305e, 0x082248], { depth: 50 * u, rim: 0x17507f, rimA: 0.5 });
  const floor = rolling(R, H * 0.955, 3 * u, 120 * u); P.land(floor, [0xb8a888, 0x7d8a8c, 0x3f5f78], { depth: 26 * u, rim: 0xe4d6ae, rimA: 0.8 });
  for (let i = 0; i < W; i++) P.mix(R() * W, H * (0.955 + R() * 0.045), R() < 0.5 ? 0xf0e2ba : 0x2c4a66, 0.4);
  const branchy = (x, y, a, l, w, c, hi) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; for (let i = 0; i <= l; i++) { const k = i / l, xx = x + (ex - x) * k, yy = y + (ey - y) * k, ww = Math.max(1, Math.round(w)); P.rect(xx - ww / 2, yy, ww, ww > 2 ? 2 : 1, c); P.put(xx - ww / 2, yy, hi); } if (w < 1.2 || l < 4) { P.disc(ex, ey, 1.3, hi); return; } const n = R() < 0.4 ? 3 : 2; for (let i = 0; i < n; i++) branchy(ex, ey, a + (i - (n - 1) / 2) * (0.62 + R() * 0.3), l * (0.68 + R() * 0.16), w * 0.7, c, hi); };
  const fan = (x, y, r, c, hi) => { for (let i = 0; i < 25; i++) { const a = -Math.PI * (0.12 + (i / 24) * 0.76); for (let k = 3; k < r * (0.88 + 0.12 * Math.sin(i * 2)); k++) if (k % 5 && (i % 2 === 0 || k > r * 0.4)) P.put(x + Math.cos(a) * k, y + Math.sin(a) * k, k > r * 0.8 ? hi : c); } for (let q = 6; q < r; q += 5) for (let a = 0.12; a < 0.88; a += 0.02) P.put(x - Math.cos(a * Math.PI) * q, y - Math.sin(a * Math.PI) * q, c); P.rect(x - 1, y - 4, 3, 6, c); };
  const tube = (x, y, h, w, c, hi, d) => { P.rect(x, y - h, w, h, c); P.rect(x, y - h, Math.max(1, w * 0.3), h, hi); P.rect(x + w - 1, y - h, 1, h, d); P.oval(x + w / 2 - 0.5, y - h, w / 2, 1.8, hi); P.oval(x + w / 2 - 0.5, y - h, w / 2 - 1.2, 1, d); for (let i = 4; i < h; i += 5) P.hmix(x + 1, y - h + i, w - 2, d, 0.3); };
  const brain = (x, y, r, c, hi, d) => { for (let yy = -Math.ceil(r); yy <= 0; yy++) for (let xx = -Math.ceil(r); xx <= r; xx++) if (Math.hypot(xx, yy * 1.15) <= r) { const m = Math.sin(xx * 0.9 + Math.sin(yy * 0.8) * 2) + Math.sin(yy * 1.1 + Math.cos(xx * 0.6) * 2); P.put(x + xx, y + yy, m > 0.7 ? d : (xx + yy * 1.4) / r < -0.7 ? hi : c); } };
  const g = k => Math.round(floor(clamp(k * W, 0, W))) + 4;
  fan(W * 0.55, g(0.55), 40 * u, 0x8450b4, 0xc088ec); fan(W * 0.97, g(0.97), 30 * u, 0x9a48a4, 0xe090dc);
  branchy(W * 0.12, g(0.12), -Math.PI / 2, 21 * u, 5 * u, 0xd9543f, 0xff9068); branchy(W * 0.77, g(0.77), -Math.PI / 2, 19 * u, 4.6 * u, 0xe07a3a, 0xffb868);
  brain(W * 0.24, g(0.24), 14 * u, 0xb8447a, 0xf080a8, 0x7c2a5e); brain(W * 0.93, g(0.93), 16 * u, 0xd05048, 0xff8a70, 0x8c2f40); brain(W * 0.63, g(0.63) + 3, 9 * u, 0x3f9a7a, 0x80d8a8, 0x1f6058);
  for (const [k, h] of [[0.33, 26], [0.37, 38], [0.415, 31], [0.46, 20]]) tube(Math.round(W * k), g(k) + 2, h * u, Math.round(8 * u), 0xe0a03c, 0xffd470, 0x9a5c2a); for (const [k, h] of [[0.665, 15], [0.7, 25], [0.735, 17]]) tube(Math.round(W * k), g(k) + 3, h * u, Math.round(6 * u), 0xd8588c, 0xff9ab8, 0x8c305e);
  P.spr(W * 0.5, H * 0.968, ['...a...', '..aba..', 'aabbbaa', '.abbba.', '.ab.ba.', 'a.....a'], { a: 0xf0a050, b: 0xffc878 });
  const weed = [[0.03, 48], [0.19, 30], [0.29, 24], [0.5, 40], [0.525, 28], [0.85, 46], [0.875, 34], [0.6, 22]].map(([k, h]) => ({ x: W * k, y: g(k) + 3, h: h * u, p: R() * TAU, c: R() < 0.5 ? [0x2f8a5c, 0x5cc47c] : [0x237a70, 0x4cb8a0] }));
  const rays = Array.from({ length: 7 }, (_, i) => ({ x: W * (0.02 + i * 0.15 + R() * 0.05), w: (8 + R() * 18) * u, s: 0.13 + R() * 0.16, p: R() * TAU, k: 0.18 + (i / 7) * 0.12 }));
  const FA = [['....aaaa......', '..aabbbbaa...a', '.abbbbbbbbaaab', 'aebbcccbbbbbbb', 'abbbcccbbbaaab', '.aabbbbaaa...a', '...aaaa.......'], ['....aaaa......', '..aabbbbaa..a.', '.abbbbbbbbaab.', 'aebbcccbbbbbb.', 'abbbcccbbbaab.', '.aabbbbaaa..a.', '...aaaa.......']];
  const FB = [['..aaa...', '.abbba.a', 'aebcbbab', '.abbba.a', '..aaa...'], ['..aaa...', '.abbbaa.', 'aebcbba.', '.abbbaa.', '..aaa...']];
  const FC = [['...a....', '.aaab..a', 'aebbbaab', '.aaab..a', '...a....'], ['...a....', '.aaab.a.', 'aebbbab.', '.aaab.a.', '...a....']];
  const pal = [{ a: 0xe08a28, b: 0xffc848, c: 0xfff4e0, e: 0x1c1430 }, { a: 0xd84c3c, b: 0xff8058, c: 0xffe8d8, e: 0x1c1430 }, { a: 0x3f6ad8, b: 0x6fb0ff, c: 0xffe070, e: 0x0c1030 }, { a: 0xc84898, b: 0xff8cc0, c: 0xfff0c0, e: 0x1c1430 }];
  const fish = [[0.4, FA, 0, 7, 1], [0.6, FA, 1, 6, -1], [0.33, FB, 0, 9, 1], [0.52, FB, 3, 8, -1], [0.7, FA, 2, 5.5, 1], [0.25, FB, 2, 10, -1]].map(([y, f, c, v, d]) => ({ y: H * y, f, c: pal[c], v, d, o: R() * 200, p: R() * 6 }));
  const school = Array.from({ length: 13 }, () => [R() * 44, R() * 24, R() * 3]);
  const bub = Array.from({ length: 30 }, () => ({ x: R() * W, y: R() * H, v: 9 + R() * 14, r: R() < 0.3 ? 2 : 1, p: R() * TAU }));
  return (Q, t) => {
    for (const r of rays) { const a = r.k * (0.6 + 0.4 * Math.sin(t * r.s * 3 + r.p)), sx = r.x + Math.sin(t * r.s + r.p) * 9; for (let y = 0; y < H * 0.8; y++) { const f = y / (H * 0.8), x0 = sx + y * 0.17 + (r.x - W / 2) * f * 0.35, w = r.w * (1 + f * 1.3), v = a * (1 - f) ** 1.1; for (let i = 0; i < w; i++) { const x = Math.round(x0 + i), q = Math.round(v * 16 + dith(x, y)) / 16; if (q > 0) Q.mix(x, y, 0xbdf6f0, q); } } }
    const cx = mod(t * 4.5, W + 120) - 60; for (const [x, y, p] of school) { const xx = cx + x + Math.sin(t + p) * 2, yy = H * 0.46 + y + Math.sin(t * 0.8 + p) * 3; Q.hmix(Math.round(xx), yy, 3, 0xbfe6f0, 0.75); Q.mix(xx - 1, yy + (mod(t * 6 + p, 2) < 1 ? -1 : 1), 0xbfe6f0, 0.5); }
    for (const w of weed) for (let i = 0; i < w.h; i++) { const f = i / w.h, x = Math.round(w.x + Math.sin(i * 0.16 - t * 1.5 + w.p) * (0.6 + f * 3.4)), ww = f > 0.9 ? 1 : 2; Q.rect(x, w.y - i, ww, 1, w.c[0]); if (i % 4 < 2) Q.put(x + (i % 8 < 4 ? ww : -1), w.y - i, w.c[1]); if (i % 3 === 0) Q.put(x, w.y - i, w.c[1]); }
    for (const f of fish) Q.spr((f.d > 0 ? mod(f.o + t * f.v, W + 50) : W - mod(f.o + t * f.v, W + 50)) - (f.d > 0 ? 25 : -10), f.y + Math.sin(t * 0.9 + f.p) * 5, f.f[mod(t * 4 + f.p, 2) < 1 ? 0 : 1], f.c, { flip: f.d > 0 });
    for (const b of bub) { const x = Math.round(b.x + Math.sin(t * 1.4 + b.p) * 3), y = Math.round(mod(b.y - t * b.v, H + 6) - 3); if (b.r > 1) { Q.ring(x, y, 2, 0xd8fbff, 0.75); Q.mix(x - 1, y - 1, 0xffffff, 0.9); } else { Q.mix(x, y, 0xe8fdff, 0.75); Q.mix(x + 1, y, 0xa8e4f0, 0.35); } }
  };
}

export function meadow(P, R, u) {
  const { w: W, h: H } = P, gy = H * 0.7;
  P.grad(0, H * 0.66, [0x1f4f80, 0x2f72a0, 0x5298b8, 0x8cc0c4, 0xd2e2c4], 26);
  P.glow(W * 0.24, H * 0.56, 120 * u, 0xfff4c8, 0.42, { bands: 8 });
  P.land(ridge(R, W, H * 0.6, 34 * u, 104 * u), [0x7fa9bc, 0x92b9bd, 0xa6c8b8], { depth: 40 * u, rim: 0xb8d4d4, rimA: 0.6 });
  const h1 = rolling(R, H * 0.605, 6 * u, 150 * u), h2 = rolling(R, H * 0.655, 7 * u, 170 * u), h3 = rolling(R, gy, 5 * u, 220 * u);
  const trees = (top, n, r0, r1, c) => { for (let i = 0; i < n; i++) { const x = R() * W, r = (r0 + R() * (r1 - r0)) * u, y = top(x) - r * 0.9; P.rect(x, y, Math.max(1, r * 0.3), r * 1.5, 0x4a3a30); P.oval(x + 1, y + r * 1.3, r * 1.3, r * 0.3, 0x1c4030, 0.3); for (const [a, b, q, k] of [[0, 0, 1, 0], [-0.55, 0.25, 0.7, 0], [0.6, 0.25, 0.7, 0], [-0.2, -0.25, 0.72, 1], [-0.6, 0.05, 0.42, 1], [-0.3, -0.45, 0.36, 2]]) P.disc(x + a * r, y + b * r, r * q, c[k]); } };
  P.land(h1, [0x7fb080, 0x6aa070], { depth: 40 * u, rim: 0xb2d49a, rimA: 0.7 }); trees(h1, 16, 2, 4, [0x4d8562, 0x6aa070, 0x90c080]);
  P.land(h2, [0x64a85a, 0x4b9050], { depth: 40 * u, rim: 0xa4d878, rimA: 0.8 }); trees(h2, 5, 6, 10, [0x2c6a46, 0x468a50, 0x7cb85c]);
  const bx = Math.round(W * 0.74), byy = Math.round(h2(W * 0.74));   // a windmill on the hill
  for (let y = 0; y < 24 * u; y++) { const w = (5 - (y / (24 * u)) * 2) * u; P.rect(bx - w, byy + 2 - y, w * 2, 1, 0xf2e8d4); P.rect(bx + w * 0.3, byy + 2 - y, w * 0.7, 1, 0xc8b8a8); }
  for (let i = 0; i < 5 * u; i++) P.rect(bx - 4 * u + i, byy + 2 - 24 * u - i, 8 * u - i * 2, 1, 0xb85a48); P.rect(bx - 1, byy - 3, 3, 5, 0x6a4636); P.rect(bx - 1, byy - 14 * u, 2, 3, 0x5a7a90);
  P.land(h3, [0x5cac48, 0x3f9042, 0x2a7038, 0x1a5230], { depth: H * 0.3, steps: 10, rim: 0xa8e070, rimA: 0.9 });
  const path = y => W * 0.42 + Math.sin((y - gy) * 0.035) * 20 * u + (y - gy) * 0.18; for (let y = Math.round(gy - 4); y < H; y++) { const k = (y - gy) / (H - gy), w = (1.5 + k * 13) * u; for (let x = Math.round(path(y) - w); x < path(y) + w; x++) if (y > h3(x)) P.mix(x, y, dith(x, y) > 0.1 ? 0xe0cc98 : 0xc8ae7c, Math.abs(x - path(y)) > w - 2 ? 0.45 : 0.85); }
  for (let i = 0; i < W * 9; i++) { const k = R() ** 0.8, x = R() * W, y = gy + 4 + k * (H - gy), l = 1 + k * 4; if (y < h3(x) + 2 || Math.abs(x - path(y)) < (1.5 + ((y - gy) / (H - gy)) * 12) * u) continue; P.line(x, y, x + (R() - 0.5) * 2, y - l, R() < 0.5 ? 0x7ccc58 : 0x226a38, 0.6); }
  const FC = [0xfff8e8, 0xffd84a, 0xff8ab0, 0xc89aff, 0xff6a5a, 0x9ad0ff], live = [];
  const ys = Array.from({ length: Math.round(W * 1.7) }, () => R() ** 0.72).sort((a, b) => a - b);
  for (const k of ys) {
    const x = Math.round(R() * W), y = Math.round(gy + 6 + k * (H - gy)), c = FC[Math.floor(R() * 6)]; if (y < h3(x) + 3 || Math.abs(x - path(y)) < (2 + ((y - gy) / (H - gy)) * 13) * u) continue;
    if (k < 0.28) P.put(x, y, c); else if (k < 0.6) { P.rect(x, y, 2, 2, c); P.put(x + 1, y + 1, lerpC(c, 0x6a3a50, 0.3)); P.put(x, y + 2, 0x226a38); } else live.push([x, y, c, 4 + k * 7, R() * TAU]);
  }
  const clouds = [[0.02, 0.09, 58, 1.6], [0.5, 0.05, 42, 1.1], [0.72, 0.2, 50, 1.9], [0.2, 0.3, 36, 1.3], [0.62, 0.38, 28, 0.9]].map(([x, y, w, v]) => ({ x: x * W, y: y * H, v, s: cloudSprite(R, Math.round(w * u), [0xffffff, 0xeef7fb, 0xc8dfec, 0x9cc2d8]) }));
  const wing = [['aa.aa', 'abdba', '.ada.', 'aadaa'], ['.....', '.ada.', '.ada.', '.ada.'], ['.....', '..d..', '..d..', '..d..']], bf = [[0xffa040, 0xffe080], [0xffffff, 0xffd0e0], [0x70b8ff, 0xd8f0ff], [0xffe04a, 0xffffff]];
  const seed = Array.from({ length: 22 }, () => ({ x: R() * W, y: H * (0.45 + R() * 0.5), v: 3 + R() * 5, p: R() * TAU }));
  const birds = flock2(R, W, H);
  return (Q, t) => {
    for (const c of clouds) Q.spr(mod(c.x + t * c.v, W + c.s.w * 2) - c.s.w, c.y, c.s.rows, c.s.pal);
    birds(Q, t);
    for (let b = 0; b < 4; b++) { const a = t * 0.5 + (b * TAU) / 4; for (let k = 2; k < 15 * u; k++) { const x = bx + Math.cos(a) * k, y = byy + 1 - 23 * u + Math.sin(a) * k; Q.put(x, y, 0x5a4038); if (k > 4) { Q.put(x - Math.sin(a) * 1.4, y + Math.cos(a) * 1.4, 0xfff4e0); Q.put(x - Math.sin(a) * 2.4, y + Math.cos(a) * 2.4, 0xe0d0b8); } } }
    for (const [x, y, c, l, p] of live) {
      const s = Math.sin(t * 1.4 + x * 0.05 + p * 0.3) * 1.5, hx = Math.round(x + s), hy = Math.round(y - l); Q.line(x, y, hx, hy, 0x1f6236); Q.put(x + 1, y - l * 0.4, 0x4ea84c);
      if (l > 8.6) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1], [-2, 0], [2, 0], [0, -2], [0, 2]]) Q.put(hx + a, hy + b, b > 0 ? lerpC(c, 0x7a3a60, 0.22) : c); Q.put(hx, hy, c === 0xffd84a ? 0xb8641e : 0xffc83a); }
      else { Q.put(hx - 1, hy, c); Q.put(hx + 1, hy, c); Q.put(hx, hy - 1, c); Q.put(hx, hy + 1, lerpC(c, 0x7a3a60, 0.22)); Q.put(hx, hy, 0xfff0a0); }
    }
    for (const s of seed) Q.mix(mod(s.x + t * s.v, W), s.y + Math.sin(t * 0.7 + s.p) * 9, 0xfffbe0, 0.55 + 0.35 * Math.sin(t + s.p));
    bf.forEach(([a, b], i) => Q.spr(W * (0.5 + 0.44 * Math.sin(t * (0.16 + i * 0.03) + i * 1.9)), H * (0.8 + 0.09 * Math.sin(t * 0.5 + i * 2.3)) + Math.sin(t * 3 + i) * 2, wing[[0, 1, 2, 1][Math.floor(mod(t * 9 + i, 4))]], { a, b, d: 0x2c2030 }));
  };
}
function flock2(R, W, H) {
  const F = [['a...a', '.a.a.', '..a..'], ['.....', 'aa.aa', '..a..'], ['.....', '..a..', 'aa.aa']], b = Array.from({ length: 5 }, (_, i) => [i * 9 + R() * 5, H * 0.44 + Math.abs(i - 2) * 5, i * 0.7]);
  return (Q, t) => { const x0 = mod(t * 7, W + 160) - 60; for (const [x, y, p] of b) Q.spr(x0 + x, y + Math.sin(t * 0.8 + p) * 2, F[[0, 1, 2, 1][Math.floor(mod(t * 5 + p, 4))]], { a: 0x2a4a66 }); };
}
