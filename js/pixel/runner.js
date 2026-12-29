// Runs one wallpaper on a 2D canvas context. Used inside the worker, or on the page where workers can't draw.
import { Pix, rng } from './pix.js';
import * as A from './scenes-a.js';
import * as B from './scenes-b.js';

const SCENES = { ...A, ...B };
export const START = 7;   // seconds into the loop: the shipped thumbnails show this same moment
const FRAME = 50;         // 20 pictures a second suits pixel art and is easy on the battery

export function build(id, w, h) {
  const name = id.replace('px-', ''), still = new Pix(w, h);
  const unit = Math.max(0.5, Math.min(w / 200, h / 420, 1.6));
  const seed = [...name].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
  const frame = SCENES[name](still, rng(seed), unit);
  const out = new Pix(w, h);
  return { out, draw(t) { out.copy(still); frame(out, t); } };
}

export function start(ctx, { id, w, h, run = true }, onFirst) {
  const { out, draw } = build(id, w, h);
  const img = new ImageData(new Uint8ClampedArray(out.d.buffer), w, h);
  let t = START, last = 0, timer = 0, running = false;
  const tick = () => {
    const now = performance.now();
    t += Math.min(0.25, (now - last) / 1000); last = now;
    draw(t);
    ctx.putImageData(img, 0, 0);
    // Slow device: draw less often, so this never takes more than about a quarter of one core.
    if (running) timer = setTimeout(tick, Math.max(FRAME - (performance.now() - now), (performance.now() - now) * 3));
  };
  const set = on => {
    if (on === running) return;
    running = on; clearTimeout(timer);
    if (on) { last = performance.now(); tick(); }
  };
  draw(t); ctx.putImageData(img, 0, 0);
  onFirst && onFirst();
  set(run);
  return { run: set, stop: () => set(false) };
}
