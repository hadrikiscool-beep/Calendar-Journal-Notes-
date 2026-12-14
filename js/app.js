// App shell: routing, the notes list and the calendar view.
import { $, $$, esc, ic, textOf, sanitize, today, parseYmd, ymd, fmtShort, fmtLong, MONTHS, MON, uid } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import * as Ink from './ink.js';
import * as Editor from './editor.js';
import { paintBg } from './backgrounds.js';
import { monthGridHtml, dowHtml } from './calgrid.js';
import { FONTS } from './fonts.js';
import * as Sync from './sync.js';
import { isNative } from './native.js';

const S = Store.S;
const PV_CROP = 46;          // page units hidden above the title in previews
let noteFilter = 'all';
let query = '';
let calSel = 'all';
let calY, calM, calDay;
let openedFromApp = false;
let pendingNew = null;

/* ====================================================================== */
/* boot                                                                   */
/* ====================================================================== */

async function main() {
  await Store.init();
  noteFilter = Store.getKv('noteFilter', 'all');
  calSel = Store.getKv('calSel', 'all');
  if (calSel !== 'all' && !S.calendars.some(c => c.id === calSel)) calSel = 'all';
  if (noteFilter !== 'all' && !S.calendars.some(c => c.id === noteFilter)) noteFilter = 'all';
  const t = new Date();
  calY = t.getFullYear(); calM = t.getMonth(); calDay = today();

  Editor.initEditor({
    onBack: () => { if (openedFromApp) history.back(); else location.replace('#notes'); },
    newCalendar: cb => calendarForm(null, cb),
    openNote: id => { location.replace(`#note-${id}`); },
    deleteNote: async id => {
      await Editor.closeEditor({ discard: true });
      UI.toast('Note deleted');
      if (openedFromApp) history.back(); else location.replace('#notes');
    },
  });

  bindHome();
  bindCalendar();
  window.addEventListener('hashchange', route);
  new ResizeObserver(() => sizePreviews()).observe($('#noteGrid'));
  await route();
  document.body.classList.add('ready');

  if (!isNative && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    // When an update takes over, reload once so every file is from the same version.
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading || Editor.isOpen() || UI.sheetOpen()) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/* ====================================================================== */
/* routing:  #notes  #calendar  #note-<id>                                */
/* ====================================================================== */

let routing = Promise.resolve();
function route() { routing = routing.then(doRoute, doRoute); return routing; }

async function doRoute() {
  const h = location.hash.slice(1);
  if (h.startsWith('note-')) {
    const id = h.slice(5);
    if (Editor.currentId() === id) return;
    if (Editor.isOpen()) await Editor.closeEditor();
    const n = Store.noteById(id);
    if (!n) { location.replace('#notes'); return; }
    const isNew = pendingNew === id;
    pendingNew = null;
    await Editor.openEditor(n, { isNew });
    return;
  }
  if (Editor.isOpen()) await Editor.closeEditor();
  openedFromApp = false;
  const tab = h === 'calendar' ? 'calendar' : 'notes';
  document.body.dataset.tab = tab;
  for (const a of $$('.tabbar button')) a.classList.toggle('on', a.dataset.tab === tab);
  if (tab === 'notes') renderNotes(); else renderCalendar();
}

function openNote(id) {
  openedFromApp = true;
  location.hash = `#note-${id}`;
}

async function createNote(fields = {}) {
  const n = Store.newNote(fields);
  await Store.saveNote(n);
  pendingNew = n.id;
  openNote(n.id);
}

/* ====================================================================== */
/* previews                                                               */
/* ====================================================================== */

function previewHtml(n) {
  const st = n.style || {};
  const size = st.fontSize || 18;
  const vars = `--nf:${st.fontFamily || FONTS[0].css};--ns:${size}px;--ts:${Math.max(24, Math.round(size * 1.55))}px;${st.color ? `--nc:${st.color};` : ''}`;
  return `<div class="pv" data-pv="${n.id}">
    <div class="pv-bg"></div>
    <div class="pv-world"><div class="npage" style="${esc(vars)}">
      <div class="meta"></div>
      <div class="title-row"><div class="title">${esc(n.title)}</div></div>
      <div class="rule"></div>
      <div class="body">${sanitize(n.html)}</div>
    </div><div class="pv-stk">${Editor.stickersHtml(n.stickers || [])}</div></div>
    <canvas class="pv-ink"></canvas>
    ${n.pinned ? `<span class="pv-pin">${ic('pin')}</span>` : ''}
  </div>`;
}

async function hydratePreviews(root) {
  for (const el of $$('[data-pv]', root)) {
    const n = Store.noteById(el.dataset.pv);
    if (!n) continue;
    await Store.preloadBlobs(n);
    const bg = n.bg || { id: 'starry' };
    const def = paintBg(el.querySelector('.pv-bg'), bg, { still: true, photoUrl: bg.blob ? Store.blobUrlSync(bg.blob) : '' });
    const pg = el.querySelector('.npage');
    pg.style.setProperty('--ink', def.ink);
    if (def.page) { el.querySelector('.pv-world').style.background = def.page; }
    for (const img of $$('.stk img', el)) {
      const s = (n.stickers || []).find(x => x.id === img.closest('.stk').dataset.id);
      if (s && s.kind === 'img') img.src = Store.blobUrlSync(s.v);
    }
  }
  sizePreviews(root);
}

function sizePreviews(root = document) {
  for (const el of $$('[data-pv]', root)) {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w) continue;
    const k = w / 400;
    el.querySelector('.pv-world').style.transform = `translate(0, ${-PV_CROP * k}px) scale(${k})`;
    const c = el.querySelector('.pv-ink');
    const d = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.round(w * d); c.height = Math.round(h * d);
    const n = Store.noteById(el.dataset.pv);
    if (n && n.strokes && n.strokes.length) Ink.render(c.getContext('2d'), n.strokes, { z: k, r: 0, x: 0, y: -PV_CROP * k }, d, w, h);
  }
}

/* ====================================================================== */
/* notes list                                                             */
/* ====================================================================== */

function chipsHtml(active, { addBtn = false, editActive = false } = {}) {
  return `<button class="chip${active === 'all' ? ' on' : ''}" data-chip="all">All</button>` +
    S.calendars.map(c => `<button class="chip${active === c.id ? ' on' : ''}" data-chip="${c.id}" style="--c:${esc(c.color)}"><span class="chip-emo">${esc(c.emoji)}</span>${esc(c.name)}${editActive && active === c.id ? `<span class="chip-edit" data-edit="${c.id}" aria-label="Edit calendar">${ic('edit')}</span>` : ''}</button>`).join('') +
    (addBtn ? `<button class="chip add" data-chip="new">${ic('plus')}New calendar</button>` : '');
}

// Notes or calendars may have arrived, changed or gone after a sync or restore.
function refreshAfterSync() {
  if (calSel !== 'all' && !S.calendars.some(c => c.id === calSel)) calSel = 'all';
  if (noteFilter !== 'all' && !S.calendars.some(c => c.id === noteFilter)) noteFilter = 'all';
  if (document.body.dataset.tab === 'calendar') renderCalendar(); else renderNotes();
  updateSyncDot();
}

// A small dot on the cloud button when there are changes Drive doesn't have yet.
function updateSyncDot() {
  const dot = $('#syncBtn .sync-dot');
  if (dot) dot.hidden = !Sync.pendingChanges();
}

function renderNotes() {
  updateSyncDot();
  $('#noteChips').innerHTML = chipsHtml(noteFilter);
  const q = query.trim().toLowerCase();
  const list = S.notes
    .filter(n => noteFilter === 'all' || n.calendarId === noteFilter)
    .filter(n => !q || `${n.title} ${textOf(n.html)}`.toLowerCase().includes(q))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
  const grid = $('#noteGrid');
  grid.innerHTML = list.map(n => {
    const c = Store.calById(n.calendarId);
    const snippet = textOf(n.html).slice(0, 80);
    return `<button class="card" data-id="${n.id}">
      ${previewHtml(n)}
      <span class="card-meta"><b>${esc(n.title || snippet || 'Untitled')}</b>
      <small><i class="dot" style="background:${esc(c ? c.color : '#888')}"></i>${esc(c ? c.name : '')}${n.date ? ` · ${fmtShort(n.date)}` : ''}</small></span></button>`;
  }).join('');
  $('#notesEmpty').hidden = list.length > 0;
  $('#notesEmpty').innerHTML = q ? `<p>No notes match “${esc(query)}”.</p>` : `<p>No notes here yet.</p><button class="btn primary" data-new>${ic('plus')} Write one</button>`;
  hydratePreviews(grid);
}

function bindHome() {
  $('#fab').addEventListener('click', () => createNote(noteFilter !== 'all' ? { calendarId: noteFilter } : {}));
  $('#notesEmpty').addEventListener('click', e => { if (e.target.closest('[data-new]')) $('#fab').click(); });
  $('#noteGrid').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openNote(c.dataset.id); });
  $('#noteGrid').addEventListener('contextmenu', e => { const c = e.target.closest('.card'); if (c) { e.preventDefault(); noteMenu(c.dataset.id); } });
  longPress($('#noteGrid'), '.card', el => noteMenu(el.dataset.id));
  $('#noteChips').addEventListener('click', e => {
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    noteFilter = b.dataset.chip;
    Store.setKv('noteFilter', noteFilter);
    renderNotes();
  });
  const syncBtn = $('#syncBtn');
  if (syncBtn) syncBtn.addEventListener('click', () => Sync.openSyncSheet(refreshAfterSync));
  $('#searchBtn').addEventListener('click', () => {
    const bar = $('#searchBar');
    bar.hidden = !bar.hidden;
    if (!bar.hidden) $('#searchIn').focus(); else { query = ''; $('#searchIn').value = ''; renderNotes(); }
  });
  $('#searchIn').addEventListener('input', e => { query = e.target.value; renderNotes(); });
  for (const b of $$('.tabbar button')) b.addEventListener('click', () => location.replace(`#${b.dataset.tab}`));
}

function longPress(root, sel, cb) {
  let t = 0, sx = 0, sy = 0, fired = false;
  root.addEventListener('pointerdown', e => {
    const el = e.target.closest(sel);
    if (!el || e.pointerType === 'mouse') return;
    sx = e.clientX; sy = e.clientY; fired = false;
    t = setTimeout(() => { fired = true; cb(el); }, 550);
  });
  root.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clearTimeout(t); });
  root.addEventListener('pointerup', () => clearTimeout(t));
  root.addEventListener('pointercancel', () => clearTimeout(t));
  root.addEventListener('click', e => { if (fired) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
}

function noteMenu(id) {
  const n = Store.noteById(id);
  if (!n) return;
  const s = UI.openSheet({
    title: n.title || 'Untitled',
    html: `<div class="menu">
      <button data-m="pin">${ic('pin')}<span>${n.pinned ? 'Unpin' : 'Pin to top'}</span></button>
      <button data-m="dup">${ic('copy')}<span>Duplicate</span></button>
      <button data-m="del" class="danger">${ic('trash')}<span>Delete</span></button></div>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    await s.close();
    if (b.dataset.m === 'pin') await Store.saveNote({ ...n, pinned: !n.pinned });
    if (b.dataset.m === 'dup') await Store.saveNote({ ...n, id: uid(), title: n.title ? `${n.title} (copy)` : '', created: Date.now(), updated: Date.now(), pinned: false });
    if (b.dataset.m === 'del') {
      if (!(await UI.confirmDialog('Delete this note?', { detail: 'This cannot be undone.' }))) return;
      await Store.deleteNote(id);
      UI.toast('Note deleted');
    }
    refresh();
  });
}

function refresh() { if (document.body.dataset.tab === 'calendar') renderCalendar(); else renderNotes(); }

/* ====================================================================== */
/* calendar                                                               */
/* ====================================================================== */

function calNotes() { return S.notes.filter(n => n.date && (calSel === 'all' || n.calendarId === calSel)); }

function renderCalendar() {
  $('#calChips').innerHTML = chipsHtml(calSel, { addBtn: true, editActive: true });
  $('#monthLbl').textContent = `${MON[calM]} ${calY}`;
  const marks = new Map();
  for (const n of calNotes()) {
    const c = Store.calById(n.calendarId);
    if (!marks.has(n.date)) marks.set(n.date, []);
    marks.get(n.date).push(c ? c.color : '#e8b31a');
  }
  $('#calGrid').innerHTML = monthGridHtml(calY, calM, { selected: calDay, marks });
  const active = calSel === 'all' ? null : Store.calById(calSel);
  $('#calView').style.setProperty('--accent', active ? active.color : '#c49a0a');
  renderDay();
}

function renderDay() {
  const notes = calNotes().filter(n => n.date === calDay).sort((a, b) => a.created - b.created);
  const active = calSel === 'all' ? null : Store.calById(calSel);
  $('#dayPanel').innerHTML = `
    <div class="day-head"><div><h2>${esc(fmtLong(calDay))}</h2><small>${active ? `${esc(active.emoji)} ${esc(active.name)}` : 'All calendars'} · ${notes.length ? `${notes.length} note${notes.length > 1 ? 's' : ''}` : 'nothing yet'}</small></div></div>
    <div class="day-notes">${notes.map(n => {
      const c = Store.calById(n.calendarId);
      return `<button class="day-note" data-id="${n.id}">${previewHtml(n)}<span class="dn-text"><b>${esc(n.title || 'Untitled')}</b><small>${esc(textOf(n.html).slice(0, 120)) || '&nbsp;'}</small><em><i class="dot" style="background:${esc(c ? c.color : '#888')}"></i>${esc(c ? c.name : '')}</em></span></button>`;
    }).join('')}</div>
    ${notes.length ? '' : `<p class="day-empty">No note attached to this day${active ? ` in ${esc(active.name)}` : ''}.</p>`}
    <div class="day-actions"><button class="btn primary" data-day="new">${ic('plus')} New note for this day</button><button class="btn ghost" data-day="attach">${ic('link')} Attach existing</button></div>`;
  hydratePreviews($('#dayPanel'));
}

function bindCalendar() {
  $('#calDow').innerHTML = dowHtml();
  $('#calChips').addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]');
    if (ed) { e.stopPropagation(); calendarForm(Store.calById(ed.dataset.edit), () => renderCalendar()); return; }
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    if (b.dataset.chip === 'new') { calendarForm(null, c => { calSel = c.id; Store.setKv('calSel', calSel); renderCalendar(); }); return; }
    calSel = b.dataset.chip;
    Store.setKv('calSel', calSel);
    renderCalendar();
  });
  $('#calGrid').addEventListener('click', e => {
    const c = e.target.closest('[data-date]');
    if (!c) return;
    calDay = c.dataset.date;
    renderCalendar();
    const notes = calNotes().filter(n => n.date === calDay);
    if (notes.length) $('#dayPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  const shift = d => { calM += d; if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; } renderCalendar(); };
  $('#prevM').addEventListener('click', () => shift(-1));
  $('#nextM').addEventListener('click', () => shift(1));
  $('#todayBtn').addEventListener('click', () => { const t = new Date(); calY = t.getFullYear(); calM = t.getMonth(); calDay = today(); renderCalendar(); });
  $('#monthBtn').addEventListener('click', monthPicker);

  // Swipe the month grid left/right.
  let sx = null, sy = 0;
  const grid = $('#calGrid');
  grid.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  grid.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shift(dx < 0 ? 1 : -1);
  });

  $('#dayPanel').addEventListener('click', e => {
    const n = e.target.closest('.day-note');
    if (n) { openNote(n.dataset.id); return; }
    const a = e.target.closest('[data-day]');
    if (!a) return;
    const calendarId = calSel === 'all' ? Store.getKv('lastCal', S.calendars[0].id) : calSel;
    if (a.dataset.day === 'new') createNote({ calendarId: Store.calById(calendarId).id, date: calDay });
    else attachSheet();
  });
}

function monthPicker() {
  let y = calY;
  const s = UI.openSheet({
    title: 'Jump to month',
    html: `<div class="mc-head"><button class="icon-btn" data-y="-1" aria-label="Previous year">${ic('chevl')}</button><b id="mpYear"></b><button class="icon-btn" data-y="1" aria-label="Next year">${ic('chevr')}</button></div><div class="month-grid" id="mpGrid"></div>`,
  });
  const draw = () => {
    s.body.querySelector('#mpYear').textContent = y;
    s.body.querySelector('#mpGrid').innerHTML = MON.map((m, i) => `<button data-m="${i}" class="${y === calY && i === calM ? 'on' : ''}">${m}</button>`).join('');
  };
  draw();
  s.body.addEventListener('click', e => {
    const yb = e.target.closest('[data-y]');
    if (yb) { y += +yb.dataset.y; draw(); return; }
    const mb = e.target.closest('[data-m]');
    if (mb) { calY = y; calM = +mb.dataset.m; s.close(); renderCalendar(); }
  });
}

function attachSheet() {
  const list = S.notes.filter(n => n.date !== calDay || (calSel !== 'all' && n.calendarId !== calSel)).sort((a, b) => b.updated - a.updated);
  const s = UI.openSheet({
    title: `Attach a note to ${fmtShort(calDay)}`,
    cls: 'tall',
    html: list.length ? `<div class="pick-list">${list.map(n => {
      const c = Store.calById(n.calendarId);
      return `<button class="pick" data-id="${n.id}"><i class="dot" style="background:${esc(c ? c.color : '#888')}"></i><span><b>${esc(n.title || textOf(n.html).slice(0, 40) || 'Untitled')}</b><small>${esc(c ? c.name : '')}${n.date ? ` · now on ${fmtShort(n.date)}` : ' · no date'}</small></span></button>`;
    }).join('')}</div>` : '<p class="day-empty">No other notes yet.</p>',
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    const n = Store.noteById(b.dataset.id);
    const patch = { date: calDay };
    if (calSel !== 'all') patch.calendarId = calSel;
    await Store.saveNote({ ...n, ...patch });
    await s.close();
    UI.toast(`Attached to ${fmtShort(calDay)}`);
    renderCalendar();
  });
}

const CAL_EMOJI = '🌙 📔 📚 📷 ✏️ 🎨 🌸 🍵 💼 🏃 🎵 ✈️ 🌿 💭 ⭐ 🧸 🍳 💪 🎬 🐾 💌 🔬 🪴 🎮'.split(' ');
const CAL_COLORS = ['#e8b31a', '#ff9f6e', '#f78fb3', '#d78bff', '#8c9eff', '#6ea8fe', '#4dd0e1', '#4db6ac', '#81c784', '#c5e17a', '#ef5350', '#a1887f'];

function calendarForm(cal, done) {
  const editing = !!cal;
  let emoji = cal ? cal.emoji : CAL_EMOJI[Math.floor(Math.random() * CAL_EMOJI.length)];
  let color = cal ? cal.color : CAL_COLORS[S.calendars.length % CAL_COLORS.length];
  const s = UI.openSheet({
    title: editing ? 'Edit calendar' : 'New calendar',
    html: `<form class="cal-form" autocomplete="off">
      <label class="field"><span>Name</span><input id="cfName" maxlength="40" placeholder="e.g. Journal, Study notes, Photography" value="${esc(cal ? cal.name : '')}" required></label>
      <div class="flabel">Icon</div><div class="emo-grid small" id="cfEmo">${CAL_EMOJI.map(x => `<button type="button" data-e="${x}" class="${x === emoji ? 'on' : ''}">${x}</button>`).join('')}</div>
      <div class="flabel">Colour</div><div class="swatches" id="cfCol">${CAL_COLORS.map(c => `<button type="button" class="sw${c === color ? ' on' : ''}" data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>
      <div class="dlg-actions">${editing ? `<button type="button" class="btn danger ghost" data-del>${ic('trash')} Delete</button>` : ''}<button class="btn primary" type="submit">${editing ? 'Save' : 'Create calendar'}</button></div>
    </form>`,
  });
  const form = s.body.querySelector('form');
  form.addEventListener('click', async e => {
    const eb = e.target.closest('[data-e]');
    if (eb) { emoji = eb.dataset.e; for (const b of $$('[data-e]', form)) b.classList.toggle('on', b === eb); return; }
    const cb = e.target.closest('[data-c]');
    if (cb) { color = cb.dataset.c; for (const b of $$('[data-c]', form)) b.classList.toggle('on', b === cb); return; }
    if (e.target.closest('[data-del]')) {
      if (S.calendars.length <= 1) { UI.toast('You need at least one calendar'); return; }
      await s.close();
      const count = S.notes.filter(n => n.calendarId === cal.id).length;
      const other = S.calendars.find(c => c.id !== cal.id);
      if (!(await UI.confirmDialog(`Delete “${cal.name}”?`, { detail: count ? `Its ${count} note${count > 1 ? 's' : ''} will move to “${other.name}”.` : 'It has no notes.' }))) return;
      await Store.deleteCalendar(cal.id);
      if (calSel === cal.id) { calSel = 'all'; Store.setKv('calSel', 'all'); }
      if (noteFilter === cal.id) { noteFilter = 'all'; Store.setKv('noteFilter', 'all'); }
      refresh();
    }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.querySelector('#cfName').value.trim();
    if (!name) return;
    const c = editing ? { ...cal, name, emoji, color } : { id: uid(), name, emoji, color, order: S.calendars.length, created: Date.now() };
    await Store.saveCalendar(c);
    Store.setKv('lastCal', c.id);
    await s.close();
    UI.toast(editing ? 'Calendar saved' : `Created “${name}”`);
    done && done(c);
  });
  if (!editing) setTimeout(() => form.querySelector('#cfName').focus(), 250);
}

main().catch(err => { console.error(err); if (window.__bootFail) window.__bootFail(); });
