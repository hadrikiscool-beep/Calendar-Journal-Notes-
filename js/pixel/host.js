// Puts a wallpaper into an element: its picture straight away, then the live version fades in over it.
import { pixelSceneById, pixelThumb } from './list.js';

const hosts = new Map();   // element -> live wallpaper
let worker = null, noWorker = typeof Worker === 'undefined' || !HTMLCanvasElement.prototype.transferControlToOffscreen;
let keys = 0;

export const pixelThumbHtml = id => `<img class="px-img" src="${pixelThumb(id)}" alt="" draggable="false" decoding="async" loading="lazy">`;

function getWorker() {
  if (worker || noWorker) return worker;
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { for (const h of hosts.values()) if (h.key === data.key) { if (data.ok) h.canvas.classList.add('on'); else console.warn('Wallpaper failed', data.error); } };
    worker.onerror = e => {   // can't run here: draw on the page instead
      e.preventDefault && e.preventDefault();
      noWorker = true; worker = null;
      for (const h of [...hosts.values()]) launch(h);
    };
  } catch { noWorker = true; worker = null; }
  return worker;
}

const allowed = h => !document.hidden && !(h.el.id === 'menuBg' && document.body.classList.contains('editing'));
function refresh() { for (const h of hosts.values()) { const on = allowed(h); if (on !== h.on) { h.on = on; h.run && h.run(on); } } }
document.addEventListener('visibilitychange', refresh);
new MutationObserver(refresh).observe(document.body, { attributes: true, attributeFilter: ['class'] });

function halt(h) { h.stop && h.stop(); h.run = h.stop = null; if (h.canvas) h.canvas.remove(); h.canvas = null; }

function launch(h) {
  const cw = h.el.clientWidth, ch = h.el.clientHeight;
  if (!cw || !ch) return;   // not on screen yet; the ResizeObserver calls again
  halt(h);
  h.cw = cw; h.ch = ch; h.key = ++keys; h.on = allowed(h);
  // One art pixel is a whole number of screen pixels, so every pixel comes out square and the same size.
  const dpr = window.devicePixelRatio || 1;
  let k = Math.max(1, Math.round((Math.min(cw, ch) * dpr) / (cw > ch ? 270 : 205)));
  while ((cw * dpr / k) * (ch * dpr / k) > 150000) k++;
  const w = Math.ceil((cw * dpr) / k), hh = Math.ceil((ch * dpr) / k);
  const c = h.canvas = document.createElement('canvas');
  c.className = 'px-canvas'; c.width = w; c.height = hh;
  c.style.width = `${(w * k) / dpr}px`; c.style.height = `${(hh * k) / dpr}px`;
  h.el.appendChild(c);
  const wk = getWorker(), opts = { id: h.id, w, h: hh, run: h.on };
  if (wk) {
    const off = c.transferControlToOffscreen(), key = h.key;
    wk.postMessage({ type: 'start', key, canvas: off, ...opts }, [off]);
    h.run = run => wk.postMessage({ type: 'run', key, run });
    h.stop = () => wk.postMessage({ type: 'stop', key });
  } else {
    const key = h.key;
    import('./runner.js').then(({ start }) => {
      if (h.key !== key || hosts.get(h.el) !== h) return;
      const s = start(c.getContext('2d', { alpha: false }), { ...opts, run: h.on }, () => c.classList.add('on'));
      h.run = s.run; h.stop = s.stop;
    }).catch(e => console.warn('Wallpaper failed', e));
  }
}

export function unmountPixelScene(el) {
  const h = hosts.get(el);
  if (!h) return;
  hosts.delete(el);
  h.ro.disconnect(); clearTimeout(h.timer);
  halt(h);
}

export function mountPixelScene(el, sceneId, { still = false } = {}) {
  if (!el) return;
  const def = pixelSceneById(sceneId);
  if (!def) return;
  const quiet = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cur = hosts.get(el);
  if (cur && cur.id === def.id && !quiet) return;
  unmountPixelScene(el);
  el.style.background = def.base;
  el.innerHTML = pixelThumbHtml(def.id);
  if (quiet) return;
  const h = { el, id: def.id, timer: 0 };
  hosts.set(el, h);
  // Redraw for a new width or a taller screen. A shorter one is just the keyboard: leave the picture alone.
  h.ro = new ResizeObserver(() => {
    if (!h.canvas) { launch(h); return; }
    if (el.clientWidth === h.cw && el.clientHeight <= h.ch + 2) return;
    clearTimeout(h.timer);
    h.timer = setTimeout(() => { if (el.clientWidth !== h.cw || el.clientHeight > h.ch + 2) launch(h); }, 180);
  });
  h.ro.observe(el);
}
