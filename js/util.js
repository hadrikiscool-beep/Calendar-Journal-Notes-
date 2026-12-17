// Small shared helpers: DOM, ids, dates, icons, sanitising.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function debounce(fn, ms) {
  let t = 0;
  const d = () => { clearTimeout(t); t = setTimeout(fn, ms); };
  d.flush = () => { clearTimeout(t); fn(); };
  d.cancel = () => clearTimeout(t);
  return d;
}

// Seeded random so decorative backgrounds look the same every time.
export function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- dates (always local, never UTC) ---------- */
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON = MONTHS.map(m => m.slice(0, 3));
export const fmtEdited = ts => { const d = new Date(ts); return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const fmtShort = s => { const d = parseYmd(s); return `${MON[d.getMonth()]} ${d.getDate()}`; };
export const fmtLong = s => parseYmd(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- sanitise stored note HTML before it goes back into the DOM ---------- */
export function sanitize(html) {
  const t = document.createElement('template');
  t.innerHTML = html || '';
  t.content.querySelectorAll('script,style,iframe,object,embed,link,meta,form').forEach(n => n.remove());
  t.content.querySelectorAll('*').forEach(el => {
    for (const a of [...el.attributes]) {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name);
    }
  });
  return t.innerHTML;
}

export const textOf = html => {
  const t = document.createElement('template');
  t.innerHTML = (html || '').replace(/<(div|p|br|li)[^>]*>/gi, ' $&');
  return t.content.textContent.replace(/​/g, '').replace(/\s+/g, ' ').trim();
};

/* ---------- icons (24px stroke icons) ---------- */
const P = {
  back: 'M20 12H5M11 5l-7 7 7 7',
  pin: 'M9 4h6l-1 5.5 3.5 3V15h-11v-2.5l3.5-3z M12 15v6',
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 2-2 5 5 M15.5 9h.01',
  smile: 'M12 21a9 9 0 110-18 9 9 0 010 18z M8.5 14s1.2 2 3.5 2 3.5-2 3.5-2 M9 9.5h.01M15 9.5h.01',
  palette: 'M12 3a9 9 0 100 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.3-.9-.3-1.4 0-.8.6-1.5 1.5-1.5H17a4 4 0 004-4c0-5-4-9.5-9-9.5z M7.5 11h.01 M10 7.3h.01 M14.6 7.3h.01',
  pen: 'M15 5.4l3.6 3.6M4 20l1-4.6L16.4 4a1.8 1.8 0 012.6 0l1 1a1.8 1.8 0 010 2.6L8.6 19z',
  marker: 'M4 21h7 M7.5 17.5l-2-2 9.3-9.3a2.1 2.1 0 013 3l-9.3 9.3z M12.5 8.5l3 3',
  hl: 'M9 11l-6 6v3h9l3-3 M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4',
  eraser: 'M7 21h12 M5.5 14.5l8-8a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L13 19H8.5l-3-3a1 1 0 010-1.5z M10 10l5 5',
  serase: 'M2.5 7.5c2-3.5 3.5 3.5 5.5 0s3.5 3.5 5.5 0 M9 21h11 M9.5 19l-2-2a1.5 1.5 0 010-2.1l6-6a1.5 1.5 0 012.1 0l3.4 3.4a1.5 1.5 0 010 2.1L14.5 19z',
  undo: 'M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 010 11H11',
  redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 000 11H13',
  check: 'M4 12.5l5 5L20 6.5',
  cal: 'M4 6.5A1.5 1.5 0 015.5 5h13A1.5 1.5 0 0120 6.5v12a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5z M4 10h16 M8 3v4M16 3v4 M8 14h3',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14z M20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6M14 11v6',
  copy: 'M8 8h11v12H8z M16 8V4H5v12h3',
  flip: 'M12 3v18 M9 7L3 17h6z M15 7l6 10h-6z',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  layers: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5',
  rotl: 'M3.5 12a8.5 8.5 0 108.5-8.5A9 9 0 005.8 6.2L3.5 8.5 M3.5 3.5v5h5',
  rotr: 'M20.5 12A8.5 8.5 0 1112 3.5a9 9 0 016.2 2.7l2.3 2.3 M20.5 3.5v5h-5',
  fit: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  hand: 'M8 13V5.5a1.5 1.5 0 013 0V11 M11 10.5v-7a1.5 1.5 0 013 0V11 M14 10.5V5a1.5 1.5 0 013 0v6 M17 8.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-2a6 6 0 01-5-2.7L4.6 15a1.5 1.5 0 012.4-1.8L8 14.5',
  lock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 017 0v3',
  unlock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 016.8-1.2',
  chevd: 'M6 9l6 6 6-6',
  chevl: 'M15 6l-6 6 6 6',
  chevr: 'M9 6l6 6-6 6',
  notes: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7M9 16h5',
  edit: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',
  text: 'M5 6V4h14v2 M12 4v16 M9 20h6',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1 M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  alignl: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  alignc: 'M4 6h16M7 10h10M4 14h16M7 18h10',
  alignr: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  ul: 'M9 6h11M9 12h11M9 18h11 M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  ol: 'M10 6h10M10 12h10M10 18h10 M4 5l1.5-1V9 M3.8 14.2a1.3 1.3 0 012.4.6c0 1-2.4 2-2.4 3.2h2.6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  cloud: 'M7 19h10.5a4.5 4.5 0 00.5-8.98A6.5 6.5 0 005.6 9.2 5 5 0 007 19z',
  file: 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z M14 3v5h5 M9 13h6 M9 17h4',
  download: 'M12 4v11 M7 10l5 5 5-5 M5 20h14',
  upload: 'M12 16V5 M7 10l5-5 5 5 M5 20h14',
  sync: 'M20 12a8 8 0 01-14.3 4.9 M4 12a8 8 0 0114.3-4.9 M18.5 3.5v3.8h-3.8 M5.5 20.5v-3.8h3.8',
  folder: 'M3 7a2 2 0 012-2h4.6l2 2H19a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  folderPlus: 'M3 7a2 2 0 012-2h4.6l2 2H19a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z M12 11v5 M9.5 13.5h5',
  book: 'M5 4h11a3 3 0 013 3v13H7a2 2 0 01-2-2z M5 17a2 2 0 012-2h12 M9 4v11',
  pagePlus: 'M6 3h8l4 4v14H6z M14 3v4h4 M12 11v6 M9 14h6',
  sparkles: 'M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8-4.8-1.7 4.8-1.7z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  sunCloud: 'M12 4v2 M5.6 6.6l1.4 1.4 M18.4 6.6l-1.4 1.4 M9 12a3.5 3.5 0 116.5-1.5 M8 19h9.5a3.5 3.5 0 00.4-7 5 5 0 00-9.6-1 3.8 3.8 0 00-.3 8z',
  pinLoc: 'M12 21s-6-5.6-6-10a6 6 0 1112 0c0 4.4-6 10-6 10z M12 11a2 2 0 100-4 2 2 0 000 4z',
  sliders: 'M4 7h16 M4 17h16 M9 4v6 M15 14v6',
  bag: 'M6 8h12l1 12H5z M9 8V6a3 3 0 016 0v2',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  pages: 'M8 4h11v13H8z M5 8v12h11',
  checkCircle: 'M12 21a9 9 0 110-18 9 9 0 010 18z M8.5 12.2l2.3 2.3 4.8-5',
};
export const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || ''}"/></svg>`;
