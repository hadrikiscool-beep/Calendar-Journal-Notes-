// PixelCore WebGL2 Animated Themes for Cozy Notes (Page 2 — Pro / Personal).
// Built directly on the bundled PixelCore WebGL2 deferred 2D lighting engine:
// depth planes, painted surfaces with normals, computed key + point lights, bloom, shafts,
// wind-driven leaf rustle warps, swaying flower/grass fields, weather sheets, and puffs.

import {
  setFrame, createRenderer, layerStack, bakeScene, buildPalette, registerPalette,
  hexToLinear, keyLight, Plate, ridgeline, planeTones,
  skyGradient, cloudField, starField, lightCurtain, discBody,
  treeTrunk, crownMass, bakeOcclusion,
  createWind, createLife, createField, createWarp, createBlades, createStrands,
  createWeather, createAmbience, createPuffs, createLamp, createParticles,
  OCC_CAST,
} from './pixelcore/pixelcore.js';

const W = 180;
const H = 320;
const LOOP_T = 12;

export const PIXEL_SCENES = [
  { id: 'px-forest', name: 'Pixel Forest', menuId: 'forest', ui: 'light', ink: '#1e2c1c', desc: 'Sunlit woodland canopy, rustling leaves & shafts' },
  { id: 'px-sakura', name: 'Pixel Sakura', menuId: 'sakura', ui: 'light', ink: '#42202c', desc: 'Cherry trees over a blooming pink flower field' },
  { id: 'px-starry', name: 'Pixel Starry Night', menuId: 'midnight', ui: 'dark', ink: '#f4efe3', desc: 'Moonlit mountain ridge, twinkling stars & lantern' },
  { id: 'px-snow', name: 'Pixel Snowy Cabin', menuId: 'cabin', ui: 'dark', ink: '#f2f6ff', desc: 'Glowing alpine cabin, chimney smoke & snowfall' },
  { id: 'px-ocean', name: 'Pixel Moonlit Sea', menuId: 'ocean', ui: 'dark', ink: '#eaf6ff', desc: 'Full moon shimmering across coastal pixel waves' },
  { id: 'px-cocoa', name: 'Pixel Warm Café', menuId: 'cafe', ui: 'dark', ink: '#fff2e6', desc: 'Cozy café window, steaming cocoa & amber lamp' },
  { id: 'px-rain', name: 'Pixel Rainy Window', ui: 'dark', ink: '#eef3f8', desc: 'Twilight rain streaks over glowing streetlamps' },
  { id: 'px-candle', name: 'Pixel Candlelight', ui: 'dark', ink: '#fff1df', desc: 'Flickering desk candle casting warm 2D light' },
  { id: 'px-fireflies', name: 'Pixel Firefly Woods', ui: 'dark', ink: '#eaf6e6', desc: 'Misty night pines with drifting emerald fireflies' },
  { id: 'px-dusk', name: 'Pixel Lavender Dusk', ui: 'dark', ink: '#fff3f0', desc: 'Swaying lavender hillside under sunset clouds' },
  { id: 'px-aurora', name: 'Pixel Aurora', ui: 'dark', ink: '#eafbf5', desc: 'Arctic northern lights glowing over snowy pines' },
  { id: 'px-autumn', name: 'Pixel Autumn Maple', ui: 'dark', ink: '#fff1e4', desc: 'Crimson maple grove, rustling crowns & falling leaves' },
  { id: 'px-library', name: 'Pixel Observatory', ui: 'dark', ink: '#f8ecdc', desc: 'Starlit arched window & warm brass reading lamp' },
  { id: 'px-bamboo', name: 'Pixel Misty Bamboo', ui: 'light', ink: '#213326', desc: 'Celadon bamboo grove in soft morning light shafts' },
  { id: 'px-lake', name: 'Pixel Lakeside', ui: 'dark', ink: '#eef5fb', desc: 'Twilight mirror lake, pier lantern & swaying reeds' },
  { id: 'px-garden', name: 'Pixel Greenhouse', ui: 'light', ink: '#213526', desc: 'Sunlit conservatory arches & swaying hanging vines' },
];

export const pixelSceneById = id => PIXEL_SCENES.find(s => s.id === id) || null;
export const pixelSceneForMenu = menuId => PIXEL_SCENES.find(s => s.menuId === menuId) || PIXEL_SCENES[0];

/* ====================================================================== */
/* Helpers for Rich Multi-Plane PixelCore Composition                     */
/* ====================================================================== */

function paintRectLit(pb, x, y, w, h, col, { z, occ = 0, emis = 0, nx = 0, ny = 0 } = {}) {
  const b = pb.brush({ z, occ, emis, nx, ny });
  for (let yy = Math.max(0, y | 0); yy < Math.min(pb.h, (y + h) | 0); yy++) {
    for (let xx = Math.max(0, x | 0); xx < Math.min(pb.w, (x + w) | 0); xx++) {
      b.put(xx, yy, col);
    }
  }
}

function paintDiscEmis(pb, cx, cy, r, col, { z, emis = 115 } = {}) {
  const b = pb.brush({ z, occ: 0, emis, nx: 0, ny: 0 });
  const r2 = r * r;
  for (let yy = Math.max(0, (cy - r) | 0); yy <= Math.min(pb.h - 1, Math.ceil(cy + r)); yy++) {
    for (let xx = Math.max(0, (cx - r) | 0); xx <= Math.min(pb.w - 1, Math.ceil(cx + r)); xx++) {
      const dx = xx - cx, dy = yy - cy;
      if (dx * dx + dy * dy <= r2) b.put(xx, yy, col);
    }
  }
}

function paintFlowers(pb, yTop, yBot, grassRamp, flowerCols, seed, z) {
  let s = seed >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  // Rolling meadow bed
  for (let y = yTop; y < yBot; y++) {
    const t = (y - yTop) / Math.max(1, yBot - yTop);
    for (let x = 0; x < pb.w; x++) {
      const wave = Math.sin(x * 0.045 + seed) * 5 + Math.cos(x * 0.11) * 2.5;
      if (y < yTop + wave) continue;
      const gi = Math.min(grassRamp.length - 1, Math.max(0, Math.floor(t * (grassRamp.length - 1) + (rnd() - 0.5) * 0.6)));
      pb.brush({ z, occ: 0, emis: 0, nx: 0, ny: -0.35 }).put(x, y, grassRamp[gi]);
    }
  }
  // Clustered wildflowers (2x2 and 3x2 pixel blossoms, denser toward bottom)
  for (let i = 0; i < 210; i++) {
    const t = Math.pow(rnd(), 0.72);
    const y = Math.floor(yTop + 6 + t * (yBot - yTop - 10));
    const x = Math.floor(rnd() * (pb.w - 4)) + 2;
    const col = flowerCols[Math.floor(rnd() * flowerCols.length)];
    const b = pb.brush({ z: z - 0.005, occ: 0, emis: 0, nx: 0, ny: -0.4 });
    b.put(x, y, col);
    b.put(x + 1, y, col);
    if (t > 0.32) b.put(x, y - 1, col);
    if (t > 0.58) b.put(x + 1, y + 1, flowerCols[0]);
  }
}

function paintWaterBand(pb, yTop, yBot, waterRamp, shimmerCol, moonX, seed, z) {
  let s = seed >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = yTop; y < yBot; y++) {
    const t = (y - yTop) / Math.max(1, yBot - yTop);
    const baseIdx = Math.min(waterRamp.length - 1, Math.floor((1 - t) * (waterRamp.length - 1)));
    for (let x = 0; x < pb.w; x++) {
      const dist = Math.abs(x - moonX);
      const spread = 10 + t * 34;
      const ripple = Math.sin(y * 0.65 + x * 0.08) * 0.5 + 0.5;
      const isShimmer = shimmerCol && dist < spread && ripple > (0.48 + (dist / spread) * 0.42) && (y % 2 === 0);
      const col = isShimmer ? shimmerCol : waterRamp[Math.max(0, Math.min(waterRamp.length - 1, baseIdx + (rnd() < 0.12 ? -1 : 0)))];
      pb.brush({ z, occ: 0, emis: isShimmer ? 70 : 0, nx: 0, ny: -0.2 }).put(x, y, col);
    }
  }
}

function paintWindowFrame(pb, frameCol, sillCol, z) {
  paintRectLit(pb, 0, 0, 12, H, frameCol, { z, occ: 200, nx: 0.3, ny: 0 });
  paintRectLit(pb, W - 12, 0, 12, H, frameCol, { z, occ: 200, nx: -0.3, ny: 0 });
  paintRectLit(pb, 0, 0, W, 14, frameCol, { z, occ: 200, nx: 0, ny: 0.3 });
  paintRectLit(pb, 0, H - 44, W, 44, sillCol, { z, occ: 200, nx: 0, ny: -0.4 });
  paintRectLit(pb, 0, H - 46, W, 3, frameCol, { z: z - 0.004, occ: 0, nx: 0, ny: -0.6 });
  // Mullions
  paintRectLit(pb, (W >> 1) - 3, 14, 6, H - 60, frameCol, { z, occ: 160, nx: 0.2, ny: 0 });
  paintRectLit(pb, 12, Math.floor(H * 0.46), W - 24, 5, frameCol, { z, occ: 160, nx: 0, ny: -0.2 });
}

/* ====================================================================== */
/* Scene Builder Registry (all 16 PixelCore Scenes)                       */
/* ====================================================================== */

function buildSceneData(sceneId) {
  setFrame(W, H);
  const seed = [...sceneId].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);

  // Per-scene artistic configuration
  const configs = {
    'px-forest': {
      sky: [0xcce4b4, 0xd8ecc0, 0xe8f4cf, 0xf2f7db, 0xd4e6bc, 0xa8c98a],
      haze: { preset: 'day', color: 0xcbe0b4 },
      key: { azimuth: 56, elevation: 42, color: [1.0, 0.96, 0.84], intensity: 1.15 },
      ambient: { near: [0.22, 0.28, 0.20], far: [0.36, 0.44, 0.34] },
      shafts: { enabled: true, intensity: 0.45, color: [1.0, 0.96, 0.78] },
      bloom: { threshold: 0.78, intensity: 0.4, halo: 0 },
      bark: [0x2c2017, 0x423022, 0x5c4430, 0x785c42, 0x947658],
      leaf: [0x1c3a1f, 0x2a5429, 0x3f7334, 0x5d9442, 0x82b554, 0xadd26c],
      hill: [0x2f5333, 0x477145, 0x67915c, 0x8cb078],
      ground: [0x264424, 0x3a6130, 0x55803d, 0x76a14e],
      flowers: [0xf7f2c8, 0xe8d98b, 0xffffff, 0xc9e493],
      kind: 'forest',
    },
    'px-sakura': {
      sky: [0xf9d3e0, 0xfce1ea, 0xffeef3, 0xfff5f7, 0xfadce6, 0xf4c7d8],
      haze: { preset: 'day', color: 0xfbe0ea },
      key: { azimuth: 48, elevation: 46, color: [1.0, 0.94, 0.92], intensity: 1.12 },
      ambient: { near: [0.34, 0.28, 0.32], far: [0.46, 0.40, 0.44] },
      shafts: { enabled: true, intensity: 0.32, color: [1.0, 0.92, 0.94] },
      bloom: { threshold: 0.82, intensity: 0.35, halo: 0 },
      bark: [0x3b2626, 0x543838, 0x6e4b49, 0x88615c],
      leaf: [0xb95c7c, 0xd87c9b, 0xf09fb8, 0xffc2d4, 0xffe2eb],
      hill: [0xa6748b, 0xc391a7, 0xdcb1c3, 0xf0d2de],
      ground: [0x4c7c4e, 0x679a62, 0x87b778, 0xa8cf92],
      flowers: [0xff94b4, 0xffbdd2, 0xffe0eb, 0xffffff, 0xf26f98],
      kind: 'sakura',
    },
    'px-starry': {
      sky: [0x091026, 0x0f1a3b, 0x162654, 0x1e336c, 0x28417f, 0x354f8f],
      haze: { color: 0x1e3263, from: 0.14, to: 0.56 },
      key: { azimuth: 125, elevation: 38, color: [0.76, 0.86, 1.0], intensity: 0.72 },
      ambient: { near: [0.09, 0.12, 0.22], far: [0.16, 0.22, 0.36] },
      shafts: { enabled: false },
      bloom: { threshold: 0.65, intensity: 0.62, halo: 0 },
      bark: [0x151b2c, 0x202940, 0x2c3956, 0x3a4a6e],
      leaf: [0x111c30, 0x1a2a46, 0x243b60, 0x33507d],
      hill: [0x14203b, 0x1d2e54, 0x2a406e, 0x3b568a],
      ground: [0x0f182d, 0x172440, 0x213256],
      accent: 0xffd76a,
      kind: 'starry',
    },
    'px-snow': {
      sky: [0x10182b, 0x172442, 0x21345c, 0x2d4675, 0x3f5c8f, 0x5575a6],
      haze: { color: 0x45608a, from: 0.15, to: 0.58 },
      key: { azimuth: 132, elevation: 35, color: [0.80, 0.88, 1.0], intensity: 0.75 },
      ambient: { near: [0.14, 0.19, 0.30], far: [0.24, 0.31, 0.44] },
      shafts: { enabled: false },
      bloom: { threshold: 0.62, intensity: 0.65, halo: 0 },
      bark: [0x352219, 0x4d3224, 0x684532, 0x825a43],
      leaf: [0x17293c, 0x233b54, 0x34516e, 0xd8e4f2, 0xf2f7ff],
      hill: [0x4c6282, 0x6f86a8, 0x9ab0cc, 0xcad8ea],
      ground: [0x8ea4c2, 0xb8cae0, 0xdce7f5, 0xf5f9ff],
      accent: 0xffc864,
      kind: 'snow',
    },
    'px-ocean': {
      sky: [0x061020, 0x0b1c36, 0x112b4f, 0x193c66, 0x25507d, 0x346694],
      haze: { color: 0x264e73, from: 0.15, to: 0.55 },
      key: { azimuth: 90, elevation: 40, color: [0.86, 0.92, 1.0], intensity: 0.85 },
      ambient: { near: [0.09, 0.16, 0.26], far: [0.18, 0.28, 0.42] },
      shafts: { enabled: false },
      bloom: { threshold: 0.62, intensity: 0.65, halo: 0 },
      hill: [0x0d2136, 0x15304a, 0x204261, 0x2f597a],
      water: [0x071a2d, 0x0d2942, 0x143b5c, 0x1e5078, 0x2d6996],
      accent: 0xfff1c4,
      kind: 'ocean',
    },
    'px-cocoa': {
      sky: [0x261414, 0x3f201d, 0x653429, 0x965037, 0xc7774a, 0xe8a46b],
      haze: { color: 0x5c3424, from: 0.12, to: 0.45 },
      key: { azimuth: 62, elevation: 32, color: [1.0, 0.82, 0.58], intensity: 0.85 },
      ambient: { near: [0.16, 0.11, 0.08], far: [0.24, 0.16, 0.12] },
      shafts: { enabled: false },
      bloom: { threshold: 0.62, intensity: 0.62, halo: 0 },
      wood: [0x26150e, 0x3b2116, 0x543222, 0x704632, 0x8e5d44],
      ceramic: [0xb99d84, 0xd8c0a8, 0xefe0ce, 0xfff5e8],
      accent: 0xffc66e,
      kind: 'cocoa',
    },
    'px-rain': {
      sky: [0x141b26, 0x1c2635, 0x253347, 0x304259, 0x3c526e],
      haze: { color: 0x2b3b52, from: 0.15, to: 0.55 },
      key: { azimuth: 110, elevation: 40, color: [0.72, 0.82, 0.96], intensity: 0.65 },
      ambient: { near: [0.11, 0.15, 0.22], far: [0.18, 0.24, 0.34] },
      shafts: { enabled: false },
      bloom: { threshold: 0.58, intensity: 0.72, halo: 0 },
      hill: [0x161f2d, 0x202d40, 0x2b3c54, 0x384d69],
      wood: [0x1b2029, 0x262d3a, 0x353e4f],
      accent: 0xffb86b,
      kind: 'rain',
    },
    'px-candle': {
      sky: [0x120a07, 0x1e110c, 0x2e1a11, 0x422518, 0x5a3320],
      haze: { color: 0x361e12, from: 0.10, to: 0.38 },
      key: { azimuth: 70, elevation: 30, color: [1.0, 0.78, 0.45], intensity: 0.45 },
      ambient: { near: [0.10, 0.06, 0.04], far: [0.15, 0.09, 0.06] },
      shafts: { enabled: false },
      bloom: { threshold: 0.55, intensity: 0.78, halo: 0 },
      wood: [0x21130c, 0x331e13, 0x4a2c1c, 0x633d27, 0x7d5034],
      wax: [0xb89c78, 0xd8be9a, 0xf0dcbe, 0xfff3de],
      accent: 0xffc65c,
      kind: 'candle',
    },
    'px-fireflies': {
      sky: [0x071211, 0x0c1e1b, 0x122b25, 0x1a3a30, 0x244c3d],
      haze: { color: 0x1c3d32, from: 0.16, to: 0.56 },
      key: { azimuth: 120, elevation: 42, color: [0.80, 0.94, 0.84], intensity: 0.65 },
      ambient: { near: [0.08, 0.15, 0.12], far: [0.15, 0.26, 0.21] },
      shafts: { enabled: true, intensity: 0.25, color: [0.84, 0.98, 0.82] },
      bloom: { threshold: 0.58, intensity: 0.74, halo: 0 },
      bark: [0x111f1a, 0x1a2e26, 0x254035, 0x325446],
      leaf: [0x0f261e, 0x183a2c, 0x23523e, 0x326e52],
      hill: [0x122921, 0x1c3c30, 0x285242],
      ground: [0x0d2119, 0x153327, 0x214937],
      accent: 0xd8ff78,
      kind: 'fireflies',
    },
    'px-dusk': {
      sky: [0x1c1438, 0x362254, 0x62396a, 0x995370, 0xcf7b72, 0xeda782, 0xf7c999],
      haze: { color: 0xb06b74, from: 0.14, to: 0.52 },
      key: { azimuth: 30, elevation: 18, color: [1.0, 0.74, 0.56], intensity: 1.05 },
      ambient: { near: [0.20, 0.15, 0.26], far: [0.34, 0.24, 0.36] },
      shafts: { enabled: true, intensity: 0.28, color: [1.0, 0.78, 0.62] },
      bloom: { threshold: 0.70, intensity: 0.50, halo: 0 },
      hill: [0x3b264e, 0x57396c, 0x79508a, 0x9c6fa6],
      ground: [0x2f2140, 0x45315c, 0x5f467a],
      flowers: [0xba8cf0, 0xd4aef8, 0x9c6ad6, 0xf2c8f5],
      kind: 'dusk',
    },
    'px-aurora': {
      sky: [0x050b19, 0x081429, 0x0d213d, 0x132f4f, 0x1c3f63],
      haze: { color: 0x183852, from: 0.14, to: 0.54 },
      key: { azimuth: 90, elevation: 55, color: [0.52, 0.96, 0.82], intensity: 0.72 },
      ambient: { near: [0.09, 0.18, 0.22], far: [0.16, 0.30, 0.36] },
      shafts: { enabled: false },
      bloom: { threshold: 0.55, intensity: 0.78, halo: 0 },
      leaf: [0x0b1c26, 0x132c3a, 0x1d4052, 0x2c596e],
      hill: [0x142c3c, 0x1f4054, 0x2d5870, 0x8eb8c8],
      ground: [0x4c7084, 0x7ba0b4, 0xb2d2e0, 0xdcf0f5],
      curtain: [0x185c5e, 0x2ca88e, 0x5ef0b4, 0x9efcd4, 0x8d6eff],
      kind: 'aurora',
    },
    'px-autumn': {
      sky: [0x3b1f1c, 0x5d2d24, 0x8a452d, 0xba693b, 0xde934f, 0xf2be72],
      haze: { color: 0xbd6e42, from: 0.14, to: 0.50 },
      key: { azimuth: 42, elevation: 28, color: [1.0, 0.80, 0.52], intensity: 1.1 },
      ambient: { near: [0.22, 0.14, 0.10], far: [0.36, 0.24, 0.16] },
      shafts: { enabled: true, intensity: 0.38, color: [1.0, 0.84, 0.54] },
      bloom: { threshold: 0.72, intensity: 0.48, halo: 0 },
      bark: [0x2b1913, 0x42281e, 0x5c392a, 0x784c38],
      leaf: [0x7a2219, 0xa83620, 0xd45526, 0xeb842e, 0xf5b842],
      hill: [0x5c2e22, 0x7d422d, 0xa35d3b, 0xc77d4e],
      ground: [0x4a2519, 0x6c3823, 0x94522d, 0xbd723b],
      kind: 'autumn',
    },
    'px-library': {
      sky: [0x091024, 0x111d3c, 0x1c2f59, 0x294375],
      haze: { color: 0x2c1b12, from: 0.10, to: 0.38 },
      key: { azimuth: 120, elevation: 40, color: [0.78, 0.86, 1.0], intensity: 0.5 },
      ambient: { near: [0.12, 0.08, 0.06], far: [0.18, 0.13, 0.10] },
      shafts: { enabled: false },
      bloom: { threshold: 0.58, intensity: 0.70, halo: 0 },
      wood: [0x24140d, 0x382015, 0x523120, 0x6e442d, 0x8c5b3e],
      books: [0x6e2b2b, 0x2f4d3b, 0x2c3d5e, 0x825a2b, 0x5e344c],
      accent: 0xffce6b,
      kind: 'library',
    },
    'px-bamboo': {
      sky: [0xdbece0, 0xe8f3eb, 0xf2f8f3, 0xd4e7da, 0xb8d4c2],
      haze: { preset: 'day', color: 0xd8eadc },
      key: { azimuth: 52, elevation: 44, color: [1.0, 0.98, 0.90], intensity: 1.08 },
      ambient: { near: [0.26, 0.34, 0.28], far: [0.40, 0.48, 0.42] },
      shafts: { enabled: true, intensity: 0.42, color: [0.98, 1.0, 0.88] },
      bloom: { threshold: 0.84, intensity: 0.30, halo: 0 },
      bark: [0x3b5c43, 0x507858, 0x6b9670, 0x8ab58b],
      leaf: [0x2a4a33, 0x3e6948, 0x588a60, 0x7aad7c, 0xa2cc9e],
      hill: [0x688c74, 0x88ab92, 0xacc8b3],
      ground: [0x3d5c45, 0x557a5c, 0x729976],
      kind: 'bamboo',
    },
    'px-lake': {
      sky: [0x1c2f4f, 0x334d73, 0x596d91, 0x997f8f, 0xd49b87, 0xf0be95],
      haze: { color: 0x8c788a, from: 0.14, to: 0.52 },
      key: { azimuth: 38, elevation: 22, color: [1.0, 0.82, 0.64], intensity: 0.98 },
      ambient: { near: [0.18, 0.20, 0.28], far: [0.30, 0.30, 0.38] },
      shafts: { enabled: false },
      bloom: { threshold: 0.64, intensity: 0.60, halo: 0 },
      hill: [0x26384d, 0x395069, 0x526b85, 0x738ba3],
      water: [0x182b3e, 0x253e57, 0x3a5670, 0x5c7288, 0x9e868e],
      wood: [0x2e1e15, 0x472f21, 0x634431],
      accent: 0xffc870,
      kind: 'lake',
    },
    'px-garden': {
      sky: [0xb8dece, 0xd2ece0, 0xe8f6ef, 0xf7fbf8, 0xd8eee2],
      haze: { preset: 'day', color: 0xd5ece0 },
      key: { azimuth: 58, elevation: 48, color: [1.0, 0.98, 0.88], intensity: 1.1 },
      ambient: { near: [0.28, 0.36, 0.30], far: [0.42, 0.50, 0.44] },
      shafts: { enabled: true, intensity: 0.42, color: [1.0, 0.98, 0.84] },
      bloom: { threshold: 0.82, intensity: 0.32, halo: 0 },
      leaf: [0x1e442c, 0x2e613e, 0x458253, 0x65a36c, 0x8ec48a],
      frame: [0x9eb8a8, 0xc4d9cb, 0xe4f0e8],
      ground: [0x3c5942, 0x547858, 0x739973],
      flowers: [0xffb7c8, 0xffe48c, 0xffffff, 0xb8d8ff],
      kind: 'garden',
    },
  };

  const C = configs[sceneId] || configs['px-forest'];

  // Collect palette colors cleanly
  const allCols = [];
  const pushCols = arr => { if (Array.isArray(arr)) for (const c of arr) if (typeof c === 'number') allCols.push(c); };
  pushCols(C.sky); pushCols(C.bark); pushCols(C.leaf); pushCols(C.hill);
  pushCols(C.ground); pushCols(C.flowers); pushCols(C.water); pushCols(C.wood);
  pushCols(C.ceramic); pushCols(C.wax); pushCols(C.curtain); pushCols(C.books); pushCols(C.frame);
  if (C.accent) allCols.push(C.accent, 0xfff8dc, 0xffffff);
  allCols.push(0x111418, 0x222830, 0x444c58, 0xd8e0e8, 0xf6f2e8);

  const palName = `pc_${sceneId}`;
  registerPalette(palName, buildPalette({ colors: allCols }));

  const stack = layerStack({
    planes: [
      { name: 'bg3', depth: 0.88, parallax: 0.2 },
      { name: 'bg2', depth: 0.68, parallax: 0.45 },
      { name: 'bg1', depth: 0.42, parallax: 0.75 },
    ],
    near: 0,
    haze: C.haze,
    light: false,
  });

  const hillTones = (ramp, z) => {
    const t = planeTones(ramp, z, C.haze.color, 3);
    while (t.length < 3) t.push(t[t.length - 1]);
    return t;
  };

  const lamps = [];
  const warpRegions = [];

  const baked = bakeScene({
    layers: stack.layers,
    view: [W, H],
    size: [W, H],
    seed,
    stages: [
      {
        name: 'sky',
        paint(ctx) {
          const pb = ctx.layers.bg3;
          const skyB = pb.brush({ z: 0.99, occ: 0, emis: 0 });
          skyGradient(skyB, 0, 0, W, H, C.sky, { seed, seam: 6, warp: 4 });
          if (C.kind === 'starry' || C.kind === 'snow' || C.kind === 'ocean' || C.kind === 'fireflies' || C.kind === 'aurora' || C.kind === 'library') {
            starField(skyB, 0, 0, W, Math.floor(H * 0.62), [0xdce6ff, 0xfff4d4, 0xffffff], { density: 0.9, seed });
          }
          if (C.kind === 'aurora') {
            lightCurtain(skyB, { x0: 8, x1: W - 8, top: 24, bottom: 138, tones: C.curtain, seed, waves: 2.2 });
          }
          if (C.kind === 'starry') {
            discBody(skyB, Math.floor(W * 0.76), 54, 18, [0x6e6a7c, 0xc8c09c, 0xf4e3a8, 0xfff8dc], { phase: -0.45, seed });
          } else if (C.kind === 'ocean' || C.kind === 'snow' || C.kind === 'fireflies') {
            const mx = C.kind === 'ocean' ? Math.floor(W * 0.5) : C.kind === 'fireflies' ? 38 : Math.floor(W * 0.78);
            discBody(skyB, mx, 52, 16, [0x8e9bb5, 0xc8d4e6, 0xedf2fa, 0xffffff], { phase: 1, seed });
          }
          if (C.kind === 'forest' || C.kind === 'sakura' || C.kind === 'dusk' || C.kind === 'autumn' || C.kind === 'lake' || C.kind === 'garden') {
            const P = new Plate(W, H);
            cloudField(P, {
              top: 22, bottom: 130, cover: C.kind === 'dusk' ? 0.52 : 0.36,
              tones: { shade: 1, body: 2, lit: 3, rim: 4 },
              light: [-0.8, -0.5], seed,
            });
            const cTones = C.kind === 'dusk'
              ? [0x69426f, 0xa85e70, 0xe89b7e, 0xffd5a6]
              : C.kind === 'autumn'
                ? [0x824432, 0xb86a42, 0xe8a55d, 0xffd996]
                : [0xd2dce6, 0xe4ecf2, 0xf5f9fc, 0xffffff];
            P.flush(skyB, cTones);
          }
        },
      },

      {
        name: 'bg3',
        paint(ctx) {
          if (!C.hill) return;
          const pb = ctx.layers.bg3;
          const P = new Plate(W, H);
          const base = C.kind === 'ocean' ? 0.62 : C.kind === 'lake' ? 0.56 : 0.64;
          ridgeline(P, { base, amp: 0.14, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 11 });
          P.flush(pb.brush({ z: 0.90, occ: 0, emis: 0 }), hillTones(C.hill, 0.88));
        },
      },

      {
        name: 'bg2',
        paint(ctx) {
          const pb = ctx.layers.bg2;
          if (C.kind === 'sakura') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.68, amp: 0.08, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 23 });
            P.flush(pb.brush({ z: 0.84, occ: 0, emis: 0 }), planeTones(C.hill, 0.72, C.haze.color, 3));
            for (const [tx, ty, th, rx] of [[34, 224, 54, 28], [136, 218, 60, 32], [88, 210, 42, 22]]) {
              const tr = treeTrunk(pb.brush({ z: 0.83, occ: 0 }), { x: tx, y: ty, h: th, w: 6, lean: (tx - 90) * 0.08, limbs: 3, ramp: C.bark, seed: seed + tx });
              crownMass(pb.brush({ z: 0.82, occ: 0 }), { x: tr.top[0], y: tr.top[1] + 4, rx, ry: Math.round(rx * 0.62), ramp: C.leaf, clumps: 5, seed: seed + tx + 5 });
              warpRegions.push({ layer: 'bg2', x: Math.max(0, tr.top[0] - rx - 4), y: Math.max(0, tr.top[1] - Math.round(rx * 0.65)), w: Math.min(W, rx * 2 + 8), h: Math.round(rx * 1.4), amp: 1.5 });
            }
            return;
          }
          if (C.kind === 'ocean') {
            paintWaterBand(pb, Math.floor(H * 0.60), H, C.water, 0xfff1c4, Math.floor(W * 0.5), seed + 40, 0.84);
            warpRegions.push({ layer: 'bg2', x: 0, y: Math.floor(H * 0.62), w: W, h: Math.floor(H * 0.36), amp: 1.2 });
            paintRectLit(pb, W - 26, Math.floor(H * 0.53), 6, 22, 0xd8e0e8, { z: 0.83, occ: 0 });
            paintDiscEmis(pb, W - 23, Math.floor(H * 0.53) - 2, 2.5, 0xfff5c0, { z: 0.82, emis: 120 });
            lamps.push({ x: W - 23, y: Math.floor(H * 0.53) - 2, radius: 44, color: 0xffe49a, intensity: 0.75 });
            return;
          }
          if (C.kind === 'lake') {
            paintWaterBand(pb, Math.floor(H * 0.58), H, C.water, 0xffd0a0, Math.floor(W * 0.44), seed + 44, 0.84);
            warpRegions.push({ layer: 'bg2', x: 0, y: Math.floor(H * 0.60), w: W, h: Math.floor(H * 0.38), amp: 1.1 });
            return;
          }
          if (C.kind === 'rain') {
            let bx = 6;
            let s = seed + 77;
            const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
            while (bx < W - 8) {
              const bw = 14 + Math.floor(rnd() * 18);
              const bh = 62 + Math.floor(rnd() * 88);
              const by = H - 36 - bh;
              paintRectLit(pb, bx, by, bw, bh, C.hill[Math.floor(rnd() * 2)], { z: 0.84, occ: 0 });
              for (let wy = by + 6; wy < H - 54; wy += 9) {
                for (let wx = bx + 3; wx < bx + bw - 4; wx += 5) {
                  if (rnd() < 0.34) paintRectLit(pb, wx, wy, 2, 4, rnd() < 0.75 ? 0xffc570 : 0x98c4ff, { z: 0.83, emis: 105 });
                }
              }
              bx += bw + 3;
            }
            lamps.push({ x: 52, y: H - 86, radius: 55, color: 0xffb86b, intensity: 0.85 });
            lamps.push({ x: 132, y: H - 72, radius: 50, color: 0xff9e60, intensity: 0.75 });
            return;
          }
          if (C.kind === 'forest' || C.kind === 'autumn' || C.kind === 'fireflies') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.74, amp: 0.09, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 19 });
            P.flush(pb.brush({ z: 0.84, occ: 0, emis: 0 }), planeTones(C.hill, 0.70, C.haze.color, 3));
            for (const [tx, th, rx] of [[24, 118, 30], [154, 128, 34], [92, 92, 24]]) {
              const tr = treeTrunk(pb.brush({ z: 0.83, occ: 0 }), { x: tx, y: H - 46, h: th, w: 7, limbs: 3, ramp: C.bark, seed: seed + tx });
              crownMass(pb.brush({ z: 0.82, occ: 0 }), { x: tr.top[0], y: tr.top[1] + 6, rx, ry: Math.round(rx * 0.72), ramp: C.leaf, clumps: 5, seed: seed + tx + 9 });
              warpRegions.push({ layer: 'bg2', x: Math.max(0, tr.top[0] - rx - 4), y: Math.max(0, tr.top[1] - Math.round(rx * 0.7)), w: Math.min(W, rx * 2 + 8), h: Math.round(rx * 1.5), amp: 1.5 });
            }
            return;
          }
          if (C.kind === 'snow' || C.kind === 'aurora' || C.kind === 'starry') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.75, amp: 0.11, tone: 2, lit: 3, dark: 1, lightX: -1, seed: seed + 31 });
            P.flush(pb.brush({ z: 0.84, occ: 0, emis: 0 }), planeTones(C.hill, 0.68, C.haze.color, 3));
            for (let px = 12; px < W - 8; px += 22) {
              const ph = 34 + ((px * 17) % 24);
              crownMass(pb.brush({ z: 0.83, occ: 0 }), { x: px, y: H - 58 - (ph >> 1), rx: 11, ry: ph >> 1, flat: 0.55, ramp: C.leaf, clumps: 3, seed: seed + px });
            }
            return;
          }
          if (C.kind === 'dusk') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.72, amp: 0.08, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 51 });
            P.flush(pb.brush({ z: 0.84, occ: 0, emis: 0 }), planeTones(C.hill, 0.70, C.haze.color, 3));
            return;
          }
          if (C.kind === 'bamboo') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.78, amp: 0.10, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 61 });
            P.flush(pb.brush({ z: 0.84, occ: 0, emis: 0 }), planeTones(C.hill, 0.72, C.haze.color, 3));
            for (const [bx, bw] of [[18, 4], [38, 3], [142, 4], [160, 5], [124, 3]]) {
              paintRectLit(pb, bx, 0, bw, H - 24, C.bark[1], { z: 0.83, occ: 0, nx: -0.35, ny: 0 });
              for (let ny = 24; ny < H - 30; ny += 34) paintRectLit(pb, bx - 1, ny, bw + 2, 2, C.bark[0], { z: 0.82 });
              crownMass(pb.brush({ z: 0.82, occ: 0 }), { x: bx + 6, y: 58 + (bx % 40), rx: 18, ry: 10, flat: 0.4, ramp: C.leaf, clumps: 3, seed: seed + bx });
              warpRegions.push({ layer: 'bg2', x: Math.max(0, bx - 16), y: 40 + (bx % 40), w: 42, h: 32, amp: 1.5 });
            }
          }
        },
      },

      {
        name: 'surface',
        paint(ctx) {
          const pb = ctx.layers.surface;
          if (C.kind === 'sakura') {
            // Lush pink flower field across the bottom 36% of the frame
            paintFlowers(pb, Math.floor(H * 0.64), H, C.ground, C.flowers, seed + 101, 0.46);
            treeTrunk(pb.brush({ z: 0.42, occ: OCC_CAST }), { x: -4, y: 158, h: 150, w: 12, lean: 24, limbs: 3, ramp: C.bark, seed: seed + 2 });
            crownMass(pb.brush({ z: 0.40, occ: OCC_CAST }), { x: 38, y: 42, rx: 48, ry: 26, ramp: C.leaf, clumps: 6, seed: seed + 3 });
            crownMass(pb.brush({ z: 0.40, occ: OCC_CAST }), { x: W - 26, y: 56, rx: 42, ry: 24, ramp: C.leaf, clumps: 5, seed: seed + 4 });
            warpRegions.push({ layer: 'surface', x: 0, y: 10, w: 94, h: 66, amp: 1.8 });
            warpRegions.push({ layer: 'surface', x: W - 76, y: 24, w: 76, h: 60, amp: 1.8 });
          } else if (C.kind === 'forest' || C.kind === 'autumn' || C.kind === 'fireflies') {
            paintFlowers(pb, Math.floor(H * 0.78), H, C.ground, C.flowers || C.leaf, seed + 107, 0.46);
            treeTrunk(pb.brush({ z: 0.44, occ: OCC_CAST }), { x: 8, y: H - 18, h: 250, w: 16, lean: 6, flare: 10, limbs: 3, ramp: C.bark, seed: seed + 5 });
            treeTrunk(pb.brush({ z: 0.44, occ: OCC_CAST }), { x: W - 10, y: H - 14, h: 260, w: 18, lean: -8, flare: 10, limbs: 3, ramp: C.bark, seed: seed + 6 });
            crownMass(pb.brush({ z: 0.40, occ: OCC_CAST }), { x: 36, y: 38, rx: 52, ry: 28, ramp: C.leaf, clumps: 6, seed: seed + 7 });
            crownMass(pb.brush({ z: 0.40, occ: OCC_CAST }), { x: W - 36, y: 34, rx: 56, ry: 30, ramp: C.leaf, clumps: 6, seed: seed + 8 });
            warpRegions.push({ layer: 'surface', x: 0, y: 6, w: 96, h: 72, amp: 1.8 });
            warpRegions.push({ layer: 'surface', x: W - 96, y: 4, w: 96, h: 72, amp: 1.8 });
          } else if (C.kind === 'snow') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.80, amp: 0.05, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 71 });
            P.flush(pb.brush({ z: 0.48, occ: 0, emis: 0 }), C.ground);
            const cx = 62, cy = H - 86;
            paintRectLit(pb, cx, cy, 52, 34, C.bark[2], { z: 0.44, occ: OCC_CAST, nx: -0.2, ny: 0 });
            for (let r = 0; r < 22; r++) {
              paintRectLit(pb, cx - 6 + r, cy - r, 64 - r * 2, 2, r > 15 ? 0xf5f9ff : C.bark[0], { z: 0.43, occ: OCC_CAST, nx: 0, ny: -0.5 });
            }
            paintRectLit(pb, cx + 38, cy - 22, 8, 16, C.bark[1], { z: 0.44, occ: OCC_CAST });
            paintRectLit(pb, cx + 10, cy + 10, 14, 12, 0xffd274, { z: 0.42, emis: 120 });
            paintRectLit(pb, cx + 16, cy + 10, 2, 12, C.bark[0], { z: 0.41 });
            paintRectLit(pb, cx + 10, cy + 15, 14, 2, C.bark[0], { z: 0.41 });
            paintRectLit(pb, cx + 32, cy + 14, 11, 20, C.bark[0], { z: 0.43 });
            lamps.push({ x: cx + 17, y: cy + 16, radius: 68, color: 0xffb854, intensity: 1.05, soft: true });
          } else if (C.kind === 'starry') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.84, amp: 0.07, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 83 });
            P.flush(pb.brush({ z: 0.46, occ: 0 }), C.ground);
            paintRectLit(pb, 42, H - 64, 4, 18, 0x26324d, { z: 0.44 });
            paintDiscEmis(pb, 44, H - 66, 3, 0xffdf7a, { z: 0.42, emis: 125 });
            lamps.push({ x: 44, y: H - 66, radius: 60, color: 0xffcf64, intensity: 0.95 });
          } else if (C.kind === 'cocoa') {
            paintWindowFrame(pb, C.wood[2], C.wood[1], 0.46);
            const mx = W - 58, my = H - 66;
            paintRectLit(pb, mx, my, 32, 34, C.ceramic[2], { z: 0.42, occ: OCC_CAST, nx: -0.35, ny: 0 });
            paintRectLit(pb, mx + 22, my + 2, 10, 30, C.ceramic[1], { z: 0.42, occ: OCC_CAST, nx: 0.35, ny: 0 });
            paintRectLit(pb, mx + 32, my + 8, 8, 4, C.ceramic[1], { z: 0.43 });
            paintRectLit(pb, mx + 36, my + 8, 4, 16, C.ceramic[1], { z: 0.43 });
            paintRectLit(pb, mx + 32, my + 20, 8, 4, C.ceramic[1], { z: 0.43 });
            paintRectLit(pb, mx + 3, my + 2, 26, 5, 0x5c341f, { z: 0.41 });
            paintRectLit(pb, 42, 0, 2, 46, C.wood[0], { z: 0.44 });
            paintDiscEmis(pb, 43, 50, 5, 0xffd584, { z: 0.42, emis: 125 });
            lamps.push({ x: 43, y: 52, radius: 92, color: 0xffb85e, intensity: 1.0 });
          } else if (C.kind === 'rain') {
            paintWindowFrame(pb, C.wood[1], C.wood[0], 0.44);
          } else if (C.kind === 'candle') {
            paintRectLit(pb, 0, H - 54, W, 54, C.wood[2], { z: 0.48, occ: 0, nx: 0, ny: -0.45 });
            paintRectLit(pb, 0, H - 56, W, 3, C.wood[3], { z: 0.47, occ: 0, nx: 0, ny: -0.6 });
            paintRectLit(pb, W - 76, H - 72, 62, 16, 0x5e2824, { z: 0.45, occ: OCC_CAST, nx: -0.2, ny: -0.2 });
            paintRectLit(pb, W - 70, H - 84, 52, 12, 0x2d4a3a, { z: 0.44, occ: OCC_CAST, nx: -0.2, ny: -0.2 });
            const cx = 36, cy = H - 108;
            paintRectLit(pb, cx, cy, 20, 54, C.wax[2], { z: 0.44, occ: OCC_CAST, nx: -0.35, ny: 0 });
            paintRectLit(pb, cx + 13, cy, 7, 54, C.wax[1], { z: 0.44, occ: OCC_CAST, nx: 0.35, ny: 0 });
            paintRectLit(pb, cx + 9, cy - 6, 2, 6, 0x2b1b12, { z: 0.43 });
            paintDiscEmis(pb, cx + 10, cy - 12, 4.5, 0xffe48c, { z: 0.41, emis: 128 });
            lamps.push({ x: cx + 10, y: cy - 12, radius: 112, color: 0xffaa44, intensity: 1.15, flicker: true });
          } else if (C.kind === 'dusk') {
            paintFlowers(pb, Math.floor(H * 0.72), H, C.ground, C.flowers, seed + 123, 0.46);
          } else if (C.kind === 'aurora') {
            const P = new Plate(W, H);
            ridgeline(P, { base: 0.80, amp: 0.06, tone: 2, lit: 3, dark: 1, lightX: 1, seed: seed + 131 });
            P.flush(pb.brush({ z: 0.46, occ: 0 }), C.ground);
          } else if (C.kind === 'library') {
            paintRectLit(pb, 0, 0, 38, H, C.wood[1], { z: 0.44, occ: OCC_CAST, nx: 0.3, ny: 0 });
            paintRectLit(pb, W - 38, 0, 38, H, C.wood[1], { z: 0.44, occ: OCC_CAST, nx: -0.3, ny: 0 });
            paintRectLit(pb, 0, H - 52, W, 52, C.wood[2], { z: 0.45, occ: 0, nx: 0, ny: -0.4 });
            for (let sy = 30; sy < H - 64; sy += 34) {
              paintRectLit(pb, 4, sy + 24, 30, 4, C.wood[0], { z: 0.43 });
              paintRectLit(pb, W - 34, sy + 24, 30, 4, C.wood[0], { z: 0.43 });
              for (let bx = 5; bx < 30; bx += 6) {
                const bh = 16 + ((bx + sy) % 8);
                paintRectLit(pb, bx, sy + 24 - bh, 5, bh, C.books[(bx + sy) % C.books.length], { z: 0.43 });
                paintRectLit(pb, W - 34 + bx, sy + 24 - bh, 5, bh, C.books[(bx * 3 + sy) % C.books.length], { z: 0.43 });
              }
            }
            paintRectLit(pb, 46, H - 72, 4, 20, 0xb88c3a, { z: 0.42 });
            paintRectLit(pb, 40, H - 78, 16, 7, 0x2f6b47, { z: 0.42 });
            paintDiscEmis(pb, 48, H - 70, 3.5, 0xffe49c, { z: 0.41, emis: 124 });
            lamps.push({ x: 48, y: H - 70, radius: 98, color: 0xffc668, intensity: 1.05 });
          } else if (C.kind === 'lake') {
            paintRectLit(pb, 0, H - 50, 74, 10, C.wood[1], { z: 0.45, occ: OCC_CAST, nx: 0, ny: -0.4 });
            paintRectLit(pb, 66, H - 88, 5, 48, C.wood[0], { z: 0.44, occ: OCC_CAST });
            paintDiscEmis(pb, 68, H - 86, 3.5, 0xffe08a, { z: 0.42, emis: 125 });
            lamps.push({ x: 68, y: H - 86, radius: 74, color: 0xffbe60, intensity: 1.0 });
          } else if (C.kind === 'garden') {
            paintRectLit(pb, 14, 0, 3, H, C.frame[1], { z: 0.44 });
            paintRectLit(pb, W - 17, 0, 3, H, C.frame[1], { z: 0.44 });
            paintRectLit(pb, 14, 72, W - 28, 3, C.frame[1], { z: 0.44 });
            paintRectLit(pb, 14, 180, W - 28, 3, C.frame[1], { z: 0.44 });
            paintFlowers(pb, Math.floor(H * 0.78), H, C.ground, C.flowers, seed + 141, 0.46);
            crownMass(pb.brush({ z: 0.41, occ: OCC_CAST }), { x: 34, y: 28, rx: 38, ry: 20, ramp: C.leaf, clumps: 5, seed: seed + 9 });
            crownMass(pb.brush({ z: 0.41, occ: OCC_CAST }), { x: W - 32, y: 32, rx: 40, ry: 22, ramp: C.leaf, clumps: 5, seed: seed + 10 });
            warpRegions.push({ layer: 'surface', x: 0, y: 4, w: 78, h: 54, amp: 1.5 });
            warpRegions.push({ layer: 'surface', x: W - 78, y: 8, w: 78, h: 54, amp: 1.5 });
          } else if (C.kind === 'bamboo') {
            paintRectLit(pb, 0, H - 30, W, 30, C.ground[1], { z: 0.46 });
            for (const [bx, bw] of [[148, 7], [166, 6], [12, 6]]) {
              paintRectLit(pb, bx, 0, bw, H - 14, C.bark[2], { z: 0.43, occ: OCC_CAST, nx: -0.35, ny: 0 });
              for (let ny = 18; ny < H - 18; ny += 30) paintRectLit(pb, bx - 1, ny, bw + 2, 2, C.bark[0], { z: 0.42 });
            }
            crownMass(pb.brush({ z: 0.40, occ: OCC_CAST }), { x: 146, y: 46, rx: 36, ry: 18, flat: 0.45, ramp: C.leaf, clumps: 5, seed: seed + 14 });
            warpRegions.push({ layer: 'surface', x: 106, y: 22, w: 74, h: 48, amp: 1.8 });
          }
          bakeOcclusion(pb, { radius: 3, strength: 0.35 });
        },
      },
    ],
  });

  // Build PixelCore environment
  const key = keyLight(C.key);
  const env = stack.apply({
    palette: palName,
    loop: LOOP_T,
    ...key,
    ambient: C.ambient,
    shafts: C.shafts,
    bloom: C.bloom,
    lights: { dither: 0.02 },
    grade: { dither: 0.04 },
  });

  return { C, stack, baked, env, lamps, warpRegions, seed };
}

function attachLife(data, events) {
  const { C, stack, baked, lamps, warpRegions, seed } = data;
  const wind = createWind({ x: 8, gust: 14, seed, loop: LOOP_T });
  const life = createLife({ wind, events, view: [W, H], seed, loop: LOOP_T, layers: stack });
  const airField = life.add(createField('wind', { amp: 2.5 }));
  const ps = createParticles({ capacity: 140, seed });

  // Rustling tree leaves, crowns & water ripples via PixelCore createWarp
  for (const wr of warpRegions) {
    const layer = baked.buffers[wr.layer];
    const plane = stack.planes.find(p => p.name === wr.layer);
    if (!layer || wr.w < 4 || wr.h < 4) continue;
    const x = Math.max(0, Math.min(W - 4, wr.x | 0));
    const y = Math.max(0, Math.min(H - 4, wr.y | 0));
    const w = Math.min(W - x, wr.w | 0);
    const h = Math.min(H - y, wr.h | 0);
    life.add(createWarp({ layer, name: wr.layer, ...(plane ? { plane } : {}), x, y, w, h, field: airField, pin: 'top', amp: wr.amp }));
  }

  // Swaying foreground grass / flower blades / lake reeds
  if (C.kind === 'sakura') {
    life.add(createBlades({ x: 0, y: H - 2, w: W, count: 44, height: 18, head: 3, colors: [0x507d50, 0x76a86c, 0xffb3cb], seed }));
    life.add(createWeather(ps, { kind: 'petals', density: 0.85, colors: [0xffb7ce, 0xffd9e6, 0xffffff] }));
  } else if (C.kind === 'forest') {
    life.add(createBlades({ x: 0, y: H - 2, w: W, count: 38, height: 15, colors: [0x264725, 0x3f6e33, 0x6ea14b], seed }));
    life.add(createAmbience(ps, [{ source: 'view', emit: 'motes', rate: 7, colors: [0xfef7c4, 0xd8f09c], alpha: 0.65 }]));
  } else if (C.kind === 'autumn') {
    life.add(createWeather(ps, { kind: 'leaves', density: 0.75, colors: [0xd94e26, 0xeb842e, 0xf5bd44] }));
  } else if (C.kind === 'snow') {
    life.add(createWeather(ps, { kind: 'snow', density: 0.9, colors: [0xd8e6f8, 0xffffff] }));
    life.add(createPuffs({ x: 104, y: H - 108, w: 6, height: 54, colors: [0x8899b4, 0xb8c8de, 0xe4eef8], seed }));
  } else if (C.kind === 'rain') {
    life.add(createWeather(ps, { kind: 'rain', density: 1.0, colors: [0xa6c4e8, 0xd4e6ff] }));
  } else if (C.kind === 'fireflies') {
    life.add(createBlades({ x: 0, y: H - 2, w: W, count: 32, height: 14, colors: [0x11291e, 0x1e4734, 0x316e4d], seed }));
    life.add(createAmbience(ps, [{ source: 'view', emit: 'spores', rate: 9, colors: [0xc8ff68, 0xeaff9e], alpha: 0.85 }]));
  } else if (C.kind === 'dusk') {
    life.add(createBlades({ x: 0, y: H - 2, w: W, count: 44, height: 22, head: 4, colors: [0x3d2a52, 0x68488a, 0xc99cf5], seed }));
  } else if (C.kind === 'cocoa') {
    life.add(createPuffs({ x: W - 42, y: H - 68, w: 8, height: 42, colors: [0xccbda8, 0xe8dfd0, 0xfff8ee], seed }));
  } else if (C.kind === 'candle') {
    life.add(createAmbience(ps, [{ source: 'view', emit: 'motes', rate: 6, colors: [0xffc46b, 0xffe49e], alpha: 0.7 }]));
  } else if (C.kind === 'lake') {
    life.add(createBlades({ x: W - 62, y: H - 2, w: 62, count: 22, preset: 'reeds', colors: [0x1b2c2a, 0x2c4740, 0x5c735a], seed }));
  } else if (C.kind === 'garden') {
    life.add(createStrands({ x: 24, y: 12, w: W - 48, count: 14, length: 48, colors: [0x265436, 0x458052, 0x73b078], seed }));
    life.add(createAmbience(ps, [{ source: 'view', emit: 'motes', rate: 6, colors: [0xfff8d4, 0xdff5d0], alpha: 0.65 }]));
  } else if (C.kind === 'aurora') {
    life.add(createWeather(ps, { kind: 'snow', density: 0.35, colors: [0xa6f2dc, 0xffffff] }));
  } else if (C.kind === 'starry' || C.kind === 'library') {
    life.add(createAmbience(ps, [{ source: 'view', emit: 'sparkle', rate: 6, colors: [0xffe79c, 0xffffff], alpha: 0.7 }]));
  } else if (C.kind === 'bamboo') {
    life.add(createAmbience(ps, [{ source: 'view', emit: 'motes', rate: 5, colors: [0xf7fae6, 0xd2ebd2], alpha: 0.55 }]));
  }

  // Flickering or steady local lamps
  const liveLamps = lamps.map((l, i) => {
    if (l.flicker) {
      return life.add(createLamp({ x: l.x, y: l.y, radius: l.radius, color: hexToLinear(l.color), intensity: l.intensity, flicker: 0.14, seed: seed + i }));
    }
    return { static: true, spec: { x: l.x, y: l.y, radius: l.radius, color: hexToLinear(l.color), intensity: l.intensity, kind: 'point', ...(l.soft ? { soft: true } : {}) } };
  });

  return { life, ps, liveLamps };
}

/* ====================================================================== */
/* Live WebGL2 Canvas Mounting + Offscreen Cached Thumbnails              */
/* ====================================================================== */

const activeHosts = new WeakMap();
const thumbCache = new Map();
let thumbCanvas = null;
let thumbRenderer = null;

function ensureThumbRenderer() {
  if (thumbRenderer) return thumbRenderer;
  thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = W;
  thumbCanvas.height = H;
  try {
    thumbRenderer = createRenderer(thumbCanvas, { width: W, height: H, autoResize: false, nopasses: ['gi'] });
  } catch (e) {
    console.warn('PixelCore WebGL2 unavailable for thumbnails', e);
    thumbRenderer = null;
  }
  return thumbRenderer;
}

export function renderPixelThumb(sceneId) {
  if (thumbCache.has(sceneId)) return thumbCache.get(sceneId);
  const r = ensureThumbRenderer();
  if (!r) return '';
  try {
    const data = buildSceneData(sceneId);
    const { life, liveLamps } = attachLife(data, null);
    r.setEnvironment(data.env);
    r.setLayers(data.baked.layers);
    life.update(0, { x: 0, y: 0 });
    life.update(1 / 30, { x: 0, y: 0 });
    r.begin({ x: 0, y: 0 }, 0.5);
    life.draw(r.batch, 0, { x: 0, y: 0 });
    life.draw(r.batch, 1);
    life.drawFx(r.fx);
    life.lights(r);
    for (const l of liveLamps) if (l.static) r.addLight(l.spec);
    r.end();
    const url = typeof r.captureDataURL === 'function' ? r.captureDataURL('final', 1) : thumbCanvas.toDataURL('image/png');
    thumbCache.set(sceneId, url);
    return url;
  } catch (e) {
    console.warn('PixelCore thumb failed for', sceneId, e);
    return '';
  }
}

export function unmountPixelScene(el) {
  const prev = activeHosts.get(el);
  if (!prev) return;
  prev.stop();
  activeHosts.delete(el);
}

export function mountPixelScene(el, sceneId, { still = false } = {}) {
  if (!el) return;
  const existing = activeHosts.get(el);
  if (existing && existing.sceneId === sceneId && existing.still === still) return;
  unmountPixelScene(el);

  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const url = renderPixelThumb(sceneId);
    el.innerHTML = url ? `<img class="px-img" src="${url}" alt="" draggable="false">` : '';
    el.style.background = '#151820';
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'px-canvas';
  canvas.width = W;
  canvas.height = H;
  el.innerHTML = '';
  el.style.background = '#11141a';
  el.appendChild(canvas);

  let r;
  try {
    r = createRenderer(canvas, { width: W, height: H, autoResize: false, nopasses: ['gi'] });
  } catch (e) {
    console.warn('PixelCore live WebGL2 failed, falling back to thumb', e);
    const url = renderPixelThumb(sceneId);
    el.innerHTML = url ? `<img class="px-img" src="${url}" alt="" draggable="false">` : '';
    return;
  }

  let data, runtime;
  try {
    data = buildSceneData(sceneId);
    runtime = attachLife(data, null);
    r.setEnvironment(data.env);
    r.setLayers(data.baked.layers);
    runtime.life.update(0, { x: 0, y: 0 });
  } catch (e) {
    console.warn('PixelCore scene build failed', sceneId, e);
    try { r.dispose && r.dispose(); } catch { /* ignore */ }
    return;
  }

  let raf = 0;
  let dead = false;
  let lastTs = performance.now();
  let acc = 0;
  let simT = 0;
  const DT = 1 / 30; // smooth crisp 30fps pixel animation, light on mobile battery

  const frame = now => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden || !el.isConnected) return;
    // Pause menu background animation while editor covers screen
    if (el.id === 'menuBg' && document.body.classList.contains('editing')) return;
    const elapsed = Math.min(0.1, (now - lastTs) / 1000);
    lastTs = now;
    acc += elapsed;
    if (acc < DT) return;
    while (acc >= DT) {
      runtime.life.update(DT, { x: 0, y: 0 });
      simT = (simT + DT) % LOOP_T;
      acc -= DT;
    }
    try {
      r.begin({ x: 0, y: 0 }, simT);
      runtime.life.draw(r.batch, 0, { x: 0, y: 0 });
      runtime.life.draw(r.batch, 1);
      runtime.life.drawFx(r.fx);
      runtime.life.lights(r);
      for (const l of runtime.liveLamps) if (l.static) r.addLight(l.spec);
      r.end();
    } catch { /* ignore transient context loss */ }
  };

  // Render frame 0 right away so there's zero blank flash
  try {
    r.begin({ x: 0, y: 0 }, 0);
    runtime.life.draw(r.batch, 0, { x: 0, y: 0 });
    runtime.life.draw(r.batch, 1);
    runtime.life.drawFx(r.fx);
    runtime.life.lights(r);
    for (const l of runtime.liveLamps) if (l.static) r.addLight(l.spec);
    r.end();
  } catch { /* ignore */ }

  raf = requestAnimationFrame(frame);

  activeHosts.set(el, {
    sceneId,
    still,
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      try { r.dispose && r.dispose(); } catch { /* ignore */ }
    },
  });
}
