// The padlock itself: drawn lock bodies in several styles, and number dials you swipe like on a real one.
import { $$, clamp } from './util.js';

export const LOCK_STYLES = [
  { id: 'brass', name: 'Classic brass' },
  { id: 'steel', name: 'Steel' },
  { id: 'iron', name: 'Old iron' },
  { id: 'chest', name: 'Treasure' },
  { id: 'heart', name: 'Heart' },
  { id: 'sakura', name: 'Sakura' },
  { id: 'midnight', name: 'Midnight' },
  { id: 'cat', name: 'Cat' },
];
export const lockStyleOf = id => (LOCK_STYLES.some(s => s.id === id) ? id : 'brass');

/* ---------- artwork (300 × 300; the dials sit at x 45–255, y 158–246) ---------- */

const flower = (x, y, s, c = '#fff3f7', m = '#f2a03d') => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<path d="M0-1C-7-6-7-15-2-18L0-15 2-18C7-15 7-6 0-1z" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="3.4" fill="${m}"/></g>`;
const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="#f6dc8c"/>`;
const rivets = (pts, c, hi) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}"/><circle cx="${x - 1.5}" cy="${y - 2}" r="2.2" fill="${hi}"/>`).join('');
const BOX = (r = 34) => `<rect x="22" y="118" width="256" height="168" rx="${r}"`;

// metal: body gradient, light to dark. edge: outline. bar: shackle dark / light. shape(fill): body. deco: on top.
const ART = {
  brass: {
    metal: ['#fbe59b', '#dcab48', '#9a6b1d'], edge: '#7d5717', bar: ['#9aa3b0', '#eef2f7'], hole: '#3a2810',
    shape: f => `${BOX()} ${f}/>`,
    deco: '<rect x="33" y="129" width="234" height="146" rx="25" fill="none" stroke="#fff3c8" stroke-opacity=".5" stroke-width="2.5"/>',
  },
  steel: {
    metal: ['#f1f4f8', '#a9b3c0', '#626d7c'], edge: '#4b5563', bar: ['#5f6a78', '#dfe5ec'], hole: '#1f262f',
    shape: f => `<path d="M62 118H238Q278 118 278 158V246Q278 286 238 286H62Q22 286 22 246V158Q22 118 62 118z" ${f}/>`,
    deco: `<g stroke="#fff" stroke-opacity=".28" stroke-width="1.5">${[128, 136, 144, 254, 262, 270, 278].map(y => `<path d="M48 ${y}H252"/>`).join('')}</g><path d="M28 152H272M28 250H272" stroke="#4b5563" stroke-opacity=".5" stroke-width="2"/>`,
  },
  iron: {
    metal: ['#6d655f', '#45403d', '#24211f'], edge: '#151312', bar: ['#26221f', '#7d736a'], hole: '#0d0b0a',
    shape: f => `<path d="M26 116H274V206Q274 268 150 294Q26 268 26 206z" ${f}/>`,
    deco: '<path d="M37 127H263V205Q263 258 150 282Q37 258 37 205z" fill="none" stroke="#a08a6a" stroke-opacity=".6" stroke-width="2.5"/>' + rivets([[48, 139], [252, 139], [150, 270]], '#8d7a5e', '#d8c6a2') + '<path d="M118 142q16-12 32 0q16-12 32 0" fill="none" stroke="#a08a6a" stroke-width="3" stroke-linecap="round"/>',
  },
  chest: {
    metal: ['#b57a45', '#8a5529', '#5a3417'], edge: '#3b210e', bar: ['#6b4f1c', '#e9c766'], hole: '#241304',
    shape: f => `<path d="M22 158Q22 112 150 112T278 158V276Q278 288 266 288H34Q22 288 22 276z" ${f}/>`,
    deco: '<path d="M26 152H274M26 252H274M95 114V152M205 114V152M95 252V287M205 252V287" stroke="#3b210e" stroke-opacity=".55" stroke-width="2.5"/><path d="M24 143H276V156H24zM24 249H276V262H24z" fill="#d9ae49" stroke="#7d5717" stroke-width="1.5"/>' + rivets([[36, 150], [264, 150], [36, 256], [264, 256], [150, 256]], '#8f6a20', '#fff0b8'),
  },
  heart: {
    metal: ['#ffd0c4', '#e58d85', '#a94a58'], edge: '#8a3546', bar: ['#b06a62', '#ffe1d6'], hole: '#5a1626',
    shape: f => `<path d="M150 298C92 272 10 236 10 172C10 134 38 112 74 112C108 112 134 122 150 140C166 122 192 112 226 112C262 112 290 134 290 172C290 236 208 272 150 298z" ${f}/>`,
    deco: '<path d="M150 285C98 262 22 230 22 173C22 142 46 124 76 124C108 124 134 136 150 154C166 136 192 124 224 124C254 124 278 142 278 173C278 230 202 262 150 285z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/><path d="M40 150Q50 134 72 132" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/>',
  },
  sakura: {
    metal: ['#ffe3ec', '#f6a9c1', '#d06f92'], edge: '#a94e72', bar: ['#b98591', '#fff0f4'], hole: '#6e2444',
    shape: f => `${BOX(52)} ${f}/>`,
    deco: '<rect x="33" y="129" width="234" height="146" rx="42" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"/>' + flower(58, 145, 1) + flower(84, 137, .55, '#ffd4e1') + flower(244, 262, 1) + flower(217, 268, .55, '#ffd4e1') + flower(243, 143, .5) + flower(58, 262, .5),
  },
  midnight: {
    metal: ['#3d4f92', '#22305f', '#10183a'], edge: '#d3a94c', bar: ['#a27a2c', '#f8dd94'], hole: '#f0cd76',
    shape: f => `<path d="M60 118H240L278 154V250L240 286H60L22 250V154z" ${f}/>`,
    deco: '<path d="M65 129H235L267 159V245L235 275H65L33 245V159z" fill="none" stroke="#d3a94c" stroke-opacity=".7" stroke-width="2"/><path d="M155 133a10 10 0 100 19 12 12 0 010-19z" fill="#f6dc8c"/>' + star(96, 143, 7) + star(206, 143, 7) + star(120, 263, 5) + star(150, 266, 8) + star(180, 263, 5),
  },
  cat: {
    metal: ['#ffd9a3', '#eda45a', '#b96a30'], edge: '#7a4320', bar: ['#8c97a5', '#eef2f7'], hole: '#4a2512',
    shape: f => `<path d="M28 172L34 92Q36 84 44 90L88 122Q150 108 212 122L256 90Q264 84 266 92L272 172Q284 190 280 226Q272 290 150 290T20 226Q16 190 28 172z" ${f}/>`,
    deco: '<path d="M44 106L48 138L72 126zM256 106L252 138L228 126z" fill="#f7a7a7"/><path d="M137 116L140 134M150 114V136M163 116L160 134" stroke="#a45a28" stroke-width="6" stroke-linecap="round"/><path d="M98 142q9-9 18 0M184 142q9-9 18 0" fill="none" stroke="#4a2512" stroke-width="4" stroke-linecap="round"/><path d="M143 256h14l-7 7z" fill="#e0657a"/><path d="M150 263v5q-8 9-15 2M150 268q8 9 15 2" fill="none" stroke="#4a2512" stroke-width="3" stroke-linecap="round"/><path d="M38 252L12 248M42 263L18 268M262 252L288 248M258 263L282 268" stroke="#7a4320" stroke-width="3" stroke-linecap="round"/>',
  },
};

let uidN = 0;
const shackle = a => `<g class="pl-shackle"><path d="M88 140V78a62 62 0 01124 0v62" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="31"/><path d="M88 140V78a62 62 0 01124 0v62" fill="none" stroke="${a.bar[0]}" stroke-width="27"/><path d="M83 140V78a67 67 0 01124-34" fill="none" stroke="${a.bar[1]}" stroke-width="8" stroke-linecap="round" opacity=".85"/></g>`;

// dials: leave room for the number wheels instead of drawing a keyhole.
export function padlockSvg(open = false, cls = 'padlock-art', style = 'brass', dials = false) {
  const a = ART[lockStyleOf(style)], id = `pl${++uidN}`;
  return `<svg class="${cls}${open ? ' is-open' : ''}" viewBox="0 0 300 300" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a.metal[0]}"/><stop offset=".5" stop-color="${a.metal[1]}"/><stop offset="1" stop-color="${a.metal[2]}"/></linearGradient></defs>
    ${shackle(a)}${a.shape(`fill="url(#${id})" stroke="${a.edge}" stroke-width="4" stroke-linejoin="round"`)}${a.deco}
    ${dials ? '' : `<circle cx="150" cy="190" r="17" fill="${a.hole}"/><path d="M142 196h16l7 38h-30z" fill="${a.hole}"/>`}
  </svg>`;
}

/* ---------- number dials ---------- */

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const tick = () => { try { navigator.vibrate && navigator.vibrate(6); } catch { /* ignore */ } };
const wrap = v => ((v % 10) + 10) % 10;

function makeDial(index, onChange) {
  const el = document.createElement('div');
  el.className = 'dial';
  el.tabIndex = 0;
  el.setAttribute('role', 'spinbutton');
  el.setAttribute('aria-label', `Number ${index + 1}`);
  el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', 9);
  const nums = Array.from({ length: 5 }, () => el.appendChild(document.createElement('span')));
  let pos = 0, shown = 0, raf = 0;   // pos grows as the wheel turns upwards

  const draw = () => {
    const mid = Math.round(pos), step = el.clientHeight * 0.52 || 44;
    nums.forEach((n, i) => {
      const v = mid + i - 2, off = v - pos, a = off * 0.72;
      n.textContent = wrap(v);
      // Placed as if printed on a drum: lines bunch up and flatten towards the edges.
      n.style.transform = `translateY(${Math.sin(clamp(a, -1.5, 1.5)) * step * 1.35}px) scaleY(${Math.max(0, Math.cos(clamp(a, -1.5, 1.5)))})`;
      n.style.opacity = Math.max(0, 1 - Math.abs(off) * 0.55);
    });
    if (mid !== shown) { shown = mid; el.setAttribute('aria-valuenow', wrap(mid)); if (byHand) { tick(); onChange(); } }
  };
  const glide = to => {
    cancelAnimationFrame(raf);
    if (still()) { pos = to; draw(); return; }
    let last = performance.now();
    const run = now => {
      const k = 1 - Math.exp(-(now - last) / 55); last = now;
      pos += (to - pos) * k;
      if (Math.abs(to - pos) < 0.004) { pos = to; draw(); return; }
      draw(); raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
  };
  const settle = to => { target = to; glide(to); };
  let target = 0, drag = null, byHand = false;   // byHand: turned by a person, not spinning back to 0

  el.addEventListener('pointerdown', e => {
    if (drag) return;
    e.preventDefault(); el.focus({ preventScroll: true });
    cancelAnimationFrame(raf); byHand = true;
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    drag = { id: e.pointerId, y: e.clientY, from: pos, ly: e.clientY, lt: e.timeStamp, v: 0, moved: false };
  });
  el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const step = el.clientHeight * 0.42, dy = e.clientY - drag.y;
    if (Math.abs(dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    const dt = Math.max(1, e.timeStamp - drag.lt);
    drag.v = drag.v * 0.5 + ((drag.ly - e.clientY) / step / dt) * 0.5;
    drag.ly = e.clientY; drag.lt = e.timeStamp;
    pos = drag.from - dy / step; draw();
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.moved && e.type === 'pointerup') {   // a tap above or below the middle turns it by one
      const r = el.getBoundingClientRect(), f = (e.clientY - r.top) / r.height;
      settle(Math.round(target) + (f > 0.62 ? 1 : f < 0.38 ? -1 : 0));
      return;
    }
    const fling = e.timeStamp - d.lt < 70 ? clamp(d.v * 130, -4, 4) : 0;
    settle(Math.round(pos + fling));
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => {
    byHand = true;
    if (e.key === 'ArrowUp') settle(target + 1);
    else if (e.key === 'ArrowDown') settle(target - 1);
    else if (/^\d$/.test(e.key)) { settle(target + wrap(+e.key - wrap(target))); el.nextElementSibling && el.nextElementSibling.focus(); }
    else return;
    e.preventDefault();
  });
  el.setAttribute('aria-valuenow', 0);
  return { el, draw, value: () => wrap(target), moving: () => !!drag, reset() { drag = null; byHand = false; settle(Math.round(target / 10) * 10); } };
}

export function mountDials(root, count, onChange) {
  let dials = [];
  const set = n => {
    root.innerHTML = '';
    root.dataset.n = n;
    dials = Array.from({ length: n }, (_, i) => makeDial(i, onChange));
    root.append(...dials.map(d => d.el));
    dials.forEach(d => d.draw());
  };
  set(count);
  return {
    set, count: () => dials.length,
    value: () => dials.map(d => d.value()).join(''),
    busy: () => dials.some(d => d.moving()),
    reset: () => dials.forEach(d => d.reset()),
    redraw: () => dials.forEach(d => d.draw()),
  };
}

// Thumbnails to choose a style from. onPick(id) runs on every tap.
export function stylePicker(root, current, onPick) {
  root.classList.add('pl-styles');
  root.innerHTML = LOCK_STYLES.map(s => `<button type="button" data-ls="${s.id}" class="${s.id === current ? 'on' : ''}" aria-pressed="${s.id === current}">${padlockSvg(false, 'pl-mini', s.id)}<small>${s.name}</small></button>`).join('');
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-ls]');
    if (!b) return;
    for (const x of $$('[data-ls]', root)) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }
    onPick(b.dataset.ls);
  });
}
