// Draws the wallpaper thumbnails (icons/pixel/*.png). Run after changing a scene:  node scripts/make-pixel-thumbs.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const load = f => import(new URL(`../js/pixel/${f}`, import.meta.url));
const { PIXEL_SCENES } = await load('list.js');
const { build, START } = await load('runner.js');

const W = 200, H = 420, OUT = new URL('../icons/pixel/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const chunk = (type, data) => {
  const b = Buffer.alloc(12 + data.length);
  b.writeUInt32BE(data.length); b.write(type, 4); data.copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
};
for (const s of PIXEL_SCENES) {
  const { out, draw } = build(s.id, W, H);
  draw(START);
  const px = new Uint8Array(out.d.buffer), raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0, o = 0; y < H; y++) { o++; for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) raw[o++] = px[(y * W + x) * 4 + c]; }
  const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  writeFileSync(new URL(`${s.id}.png`, OUT), png);
  console.log(s.id, `${Math.round(png.length / 1024)} KB`);
}
