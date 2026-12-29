// Bottom sheets, dialogs, toasts and a focus-free slider.
import { $, esc, ic, clamp } from './util.js';

const stack = [];
let ignorePops = 0;
let popWaiters = [];

window.addEventListener('popstate', () => {
  const w = popWaiters; popWaiters = [];
  w.forEach(f => f());
  if (ignorePops) { ignorePops--; return; }
  if (stack.length) closeTop(true);
});

function closeTop(viaPop) {
  const s = stack.pop();
  if (!s) return Promise.resolve();
  s.el.classList.remove('open');
  setTimeout(() => s.el.remove(), 220);
  s.onClose && s.onClose();
  if (viaPop) return Promise.resolve();
  return new Promise(res => {
    ignorePops++;
    popWaiters.push(res);
    history.back();
    setTimeout(res, 400);
  });
}

// Resolves once a closing sheet has finished stepping back in the history, so it is safe to navigate.
export const idle = () => (ignorePops ? new Promise(r => { popWaiters.push(r); setTimeout(r, 400); }) : Promise.resolve());

export const sheetOpen = () => stack.length > 0;
export const closeSheet = () => closeTop(false);

// Open a bottom sheet. Returns { el, body, close }.
export function openSheet({ title = '', html = '', cls = '', onClose } = {}) {
  const el = document.createElement('div');
  el.className = `sheet-wrap ${cls}`;
  el.innerHTML = `<div class="sheet-scrim"></div><div class="sheet" role="dialog" aria-label="${esc(title)}">
    <div class="sheet-grab"></div>
    ${title ? `<div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn sheet-x" aria-label="Close">${ic('x')}</button></div>` : ''}
    <div class="sheet-body">${html}</div></div>`;
  $('#overlays').append(el);
  const entry = { el, onClose };
  stack.push(entry);
  history.pushState({ sheet: stack.length }, '');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  const close = () => (stack[stack.length - 1] === entry ? closeTop(false) : Promise.resolve());
  el.querySelector('.sheet-scrim').addEventListener('click', close);
  const x = el.querySelector('.sheet-x');
  if (x) x.addEventListener('click', close);
  return { el, body: el.querySelector('.sheet-body'), close };
}

export function confirmDialog(msg, { ok = 'Delete', cancel = 'Cancel', danger = true, detail = '' } = {}) {
  return new Promise(resolve => {
    let done = false;
    const s = openSheet({
      cls: 'dialog',
      html: `<p class="dlg-msg">${esc(msg)}</p>${detail ? `<p class="dlg-detail">${esc(detail)}</p>` : ''}
        <div class="dlg-actions"><button class="btn ghost" data-a="no">${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-a="yes">${esc(ok)}</button></div>`,
      onClose: () => { if (!done) { done = true; resolve(false); } },
    });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const yes = b.dataset.a === 'yes';
      done = true;
      s.close().then(() => resolve(yes));
    });
  });
}

let toastT = 0;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

// A slider that never takes focus (so the on-screen keyboard and the text selection stay put).
// opts: { min, max, value, log, step, onInput(v), onChange(v) }
export function slider(el, opts) {
  el.classList.add('sl');
  el.innerHTML = '<div class="sl-track"><div class="sl-fill"></div><div class="sl-thumb"></div></div>';
  const fill = el.querySelector('.sl-fill'), thumb = el.querySelector('.sl-thumb');
  const { min, max, log } = opts;
  let value = opts.value;
  const toT = v => (log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min));
  const fromT = t => (log ? min * Math.pow(max / min, t) : min + t * (max - min));
  const draw = () => { const t = clamp(toT(value), 0, 1); fill.style.width = `${t * 100}%`; thumb.style.left = `${t * 100}%`; };
  const pick = e => {
    const r = el.getBoundingClientRect();
    let v = fromT(clamp((e.clientX - r.left) / r.width, 0, 1));
    v = opts.step ? Math.round(v / opts.step) * opts.step : v;
    v = clamp(v, min, max);
    if (v !== value) { value = v; draw(); opts.onInput && opts.onInput(v); }
  };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    pick(e);
    const move = ev => pick(ev);
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); opts.onChange && opts.onChange(value); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
  draw();
  return { set(v) { value = v; draw(); }, get: () => value };
}
