// App shell: routing, notes home with customizable folders/notebooks + custom emblems + padlocks,
// smooth 60fps 3D calendar page flip, menu themes (Standard + Pixel), and menu-only banner ads.
import { $, $$, debounce, esc, ic, textOf, sanitize, today, fmtShort, fmtLong, MON, uid } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import * as Ink from './ink.js';
import * as Editor from './editor.js';
import { paintBg } from './backgrounds.js';
import { monthGridHtml, dowHtml } from './calgrid.js';
import { FONTS } from './fonts.js';
import * as Sync from './sync.js';
import * as Themes from './themes.js';
import * as Emblems from './emblems.js';
import * as Lock from './lock.js';
import * as Monetize from './monetize.js';
import { isNative } from './native.js';

const S = Store.S;
const PV_CROP = 46;
let query = '';
let activeFolderId = null;
let nbViewMode = 'pages';
let nbPageIdx = 0;
let selectMode = false;
let selectedNotes = new Set();

let calSel = 'all';
let calY, calM, calDay;
let openedFromApp = false;
let pendingNew = null;

/* ====================================================================== */
/* folder looks                                                           */
/* ====================================================================== */

export const FOLDER_STYLES = [
  { id: 'notebook', name: 'Notebook', desc: 'Stitched cover — notes act as flip-through pages', emblem: 'book' },
  { id: 'folder', name: 'Stationery Folder', desc: 'Tabbed paper folder with peeking notes', emblem: 'leaf' },
  { id: 'binder', name: 'Ring Binder', desc: 'Hardcover 3-ring scrapbook with divider tabs', emblem: 'quill' },
  { id: 'envelope', name: 'Letter Pouch', desc: 'Kraft envelope with wax seal', emblem: 'heart' },
  { id: 'box', name: 'Keepsake Box', desc: 'Warm wooden desk tray with nameplate', emblem: 'lantern' },
];

const FOLDER_COLORS = [
  '#2d5a3b', '#8d5b3e', '#3b577c', '#7c445c', '#5b4c7a',
  '#b57c3a', '#466a65', '#6e4d3a', '#3f4652', '#a85a4a',
];

/* ====================================================================== */
/* boot                                                                   */
/* ====================================================================== */

async function main() {
  await Store.init();
  calSel = Store.getKv('calSel', 'all');
  if (calSel !== 'all' && !S.calendars.some(c => c.id === calSel)) calSel = 'all';
  const t = new Date();
  calY = t.getFullYear(); calM = t.getMonth(); calDay = today();

  Themes.applyMenuTheme();
  Monetize.initAds();

  Editor.initEditor({
    onBack: () => { if (openedFromApp) history.back(); else location.replace(activeFolderId ? `#folder-${activeFolderId}` : '#notes'); },
    newCalendar: cb => calendarForm(null, cb),
    openNote: id => { location.replace(`#note-${id}`); },
    moveToFolder: note => moveNoteSheet(note.id),
    deleteNote: async id => {
      await Editor.closeEditor({ discard: true });
      UI.toast('Note deleted');
      if (openedFromApp) history.back(); else location.replace(activeFolderId ? `#folder-${activeFolderId}` : '#notes');
    },
  });

  bindHome();
  bindCalendar();
  window.addEventListener('hashchange', route);
  window.addEventListener('cozy-relock', refresh);
  let homeW = 0;
  new ResizeObserver(() => { const w = $('#home').clientWidth; if (w && w !== homeW) { homeW = w; sizePreviews(); } }).observe($('#home'));
  await route();
  document.body.classList.add('ready');
  (window.requestIdleCallback || setTimeout)(() => setTimeout(Store.gcBlobs, 3000));

  if (!isNative && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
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
/* routing:  #notes  #folder-<id>  #calendar  #note-<id>                  */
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
    // Protect direct hash navigation to a locked note
    if (Lock.isEffectivelyLocked(n)) {
      const res = await Lock.promptUnlockItem(n, 'note');
      if (!res || !res.unlocked) { location.replace(activeFolderId ? `#folder-${activeFolderId}` : '#notes'); return; }
      if ('resetHash' in res) await Store.saveNote({ ...n, lockHash: res.resetHash });
    }
    const isNew = pendingNew === id;
    pendingNew = null;
    Monetize.setMenuAdVisible(false); // NEVER show ads inside Notes
    await Editor.openEditor(Store.noteById(id), { isNew });
    return;
  }
  if (Editor.isOpen()) {
    await Editor.closeEditor();
    Themes.applyMenuTheme();
  }
  openedFromApp = false;
  Monetize.setMenuAdVisible(true); // Menu-only non-intrusive banner (Store flavor only)

  if (h.startsWith('folder-')) {
    const fid = h.slice(7);
    const f = Store.folderById(fid);
    if (!f) { location.replace('#notes'); return; }
    if (Lock.isEffectivelyLocked(f)) {
      const res = await Lock.promptUnlockItem(f, 'group');
      if (!res || !res.unlocked) { location.replace('#notes'); return; }
      if ('resetHash' in res) await Store.saveFolder({ ...f, lockHash: res.resetHash });
    }
    if (activeFolderId !== fid) {
      activeFolderId = fid;
      nbPageIdx = 0;
      nbViewMode = f.style === 'notebook' ? 'pages' : 'grid';
    }
    document.body.dataset.tab = 'notes';
    for (const a of $$('.tabbar button')) a.classList.toggle('on', a.dataset.tab === 'notes');
    renderNotes();
    return;
  }
  activeFolderId = null;
  const tab = h === 'calendar' ? 'calendar' : 'notes';
  document.body.dataset.tab = tab;
  for (const a of $$('.tabbar button')) a.classList.toggle('on', a.dataset.tab === tab);
  if (tab === 'notes') renderNotes(); else renderCalendar();
}

async function openNote(id) {
  const n = Store.noteById(id);
  if (!n) return;
  if (Lock.isEffectivelyLocked(n)) {
    const res = await Lock.promptUnlockItem(n, 'note');
    if (!res || !res.unlocked) return;
    if ('resetHash' in res) await Store.saveNote({ ...n, lockHash: res.resetHash });
  }
  openedFromApp = true;
  location.hash = `#note-${id}`;
}

async function openFolder(id) {
  const f = Store.folderById(id);
  if (!f) return;
  if (Lock.isEffectivelyLocked(f)) {
    const res = await Lock.promptUnlockItem(f, 'group');
    if (!res || !res.unlocked) return;
    if ('resetHash' in res) await Store.saveFolder({ ...f, lockHash: res.resetHash });
  }
  exitSelectMode();
  location.hash = `#folder-${id}`;
}

async function createNote(fields = {}) {
  const f = activeFolderId ? { folderId: activeFolderId, ...fields } : fields;
  const n = Store.newNote(f);
  await Store.saveNote(n);
  pendingNew = n.id;
  openedFromApp = true;
  location.hash = `#note-${n.id}`;
}

/* ====================================================================== */
/* previews (locked notes blur content & display brass padlock!)          */
/* ====================================================================== */

// Only a shell: hydratePreviews() fills in the note itself once the card is near the screen.
function previewHtml(n) {
  const locked = Lock.isEffectivelyLocked(n);
  const pages = n.pages && n.pages.length > 1 ? n.pages.length : 1;
  return `<div class="pv${locked ? ' pv-locked' : ''}" data-pv="${n.id}">
    <div class="pv-bg"></div>
    ${locked ? `<div class="pv-lock-veil">${Lock.padlockSvg(false, 'pv-padlock')}<span>Locked note</span></div>` : ''}
    ${n.pinned ? `<span class="pv-pin">${ic('pin')}</span>` : ''}
    ${Lock.isItemLocked(n) && !locked ? `<span class="pv-lock-badge" title="Unlocked for session">${ic('unlock')}</span>` : ''}
    ${pages > 1 && !locked ? `<span class="pv-pages">${ic('pages')}${pages}</span>` : ''}
  </div>`;
}

const pvSeen = new IntersectionObserver(list => {
  for (const e of list) if (e.isIntersecting) { pvSeen.unobserve(e.target); fillPreview(e.target); }
}, { rootMargin: '300px 0px' });

function hydratePreviews(root) {
  for (const el of $$('[data-pv]', root)) pvSeen.observe(el);
}

async function fillPreview(el) {
  const n = Store.noteById(el.dataset.pv);
  if (!n) return;
  if (Store.blobIdsOf(n).length) await Store.preloadBlobs(n);
  if (!el.isConnected) return;
  const p0 = Store.notePages(n)[0] || n;
  const bg = p0.bg || { id: 'forest-canopy' };
  const def = paintBg(el.querySelector('.pv-bg'), bg, { still: true, photoUrl: bg.blob ? Store.blobUrlSync(bg.blob) : '' });
  if (el.classList.contains('pv-locked')) return;
  el.classList.toggle('pv-pixel', !!def.pixel && def.ui === 'dark');
  const st = p0.style || {};
  const size = st.fontSize || 18;
  const vars = `--ink:${def.ink};--nf:${st.fontFamily || FONTS[0].css};--ns:${size}px;--ts:${Math.max(24, Math.round(size * 1.55))}px;${st.color ? `--nc:${st.color};` : ''}`;
  el.querySelector('.pv-bg').insertAdjacentHTML('afterend', `<div class="pv-world"><div class="npage" style="${esc(vars)}">
      <div class="meta"></div>
      <div class="title-row"><div class="title">${esc(p0.title || '')}</div></div>
      <div class="rule"></div>
      <div class="body">${sanitize(p0.html || '')}</div>
    </div><div class="pv-stk">${Editor.stickersHtml(p0.stickers || [])}</div></div>${p0.strokes && p0.strokes.length ? '<canvas class="pv-ink"></canvas>' : ''}`);
  if (def.page) el.querySelector('.pv-world').style.background = def.page;
  for (const img of $$('.stk img', el)) {
    const s = (p0.stickers || []).find(x => x.id === img.closest('.stk').dataset.id);
    if (s && s.kind === 'img') img.src = Store.blobUrlSync(s.v);
  }
  sizePreview(el);
}

function sizePreviews(root = document) { for (const el of $$('[data-pv]', root)) sizePreview(el); }

function sizePreview(el) {
  const world = el.querySelector('.pv-world');
  const w = el.clientWidth, h = el.clientHeight;
  if (!world || !w) return;
  const k = w / 400;
  world.style.transform = `translate(0, ${-PV_CROP * k}px) scale(${k})`;
  const c = el.querySelector('.pv-ink');
  if (!c) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  const n = Store.noteById(el.dataset.pv);
  const p0 = n ? (Store.notePages(n)[0] || n) : null;
  if (p0 && p0.strokes && p0.strokes.length) Ink.render(c.getContext('2d'), p0.strokes, { z: k, r: 0, x: 0, y: -PV_CROP * k }, d, w, h);
}

/* ====================================================================== */
/* notes home & folders / notebooks                                       */
/* ====================================================================== */

function refreshAfterData() {
  if (calSel !== 'all' && !S.calendars.some(c => c.id === calSel)) calSel = 'all';
  if (activeFolderId && !Store.folderById(activeFolderId)) activeFolderId = null;
  Themes.applyMenuTheme();
  if (document.body.dataset.tab === 'calendar') renderCalendar(); else renderNotes();
}

const searchText = new WeakMap();
function noteSearchText(n) {
  if (Lock.isEffectivelyLocked(n)) return (n.title || '').toLowerCase();
  let txt = searchText.get(n);   // a save replaces the note object, so this never goes stale
  if (txt === undefined) {
    txt = Store.notePages(n).map(p => `${p.title || ''} ${textOf(p.html || '')}`).join(' ').toLowerCase();
    searchText.set(n, txt);
  }
  return txt;
}

function folderCardHtml(f) {
  const items = S.notes.filter(n => n.folderId === f.id);
  const style = f.style || 'notebook';
  const locked = Lock.isEffectivelyLocked(f);
  const countLbl = locked
    ? 'Locked'
    : style === 'notebook'
      ? (items.length === 1 ? '1 page' : `${items.length} pages`)
      : (items.length === 1 ? '1 note' : `${items.length} notes`);
  const peeks = items.slice(0, 2).map(() => '<i class="fk-peek"></i>').join('');
  const emblemId = f.emblem || f.emoji || 'leaf';
  return `<button class="folder-card fs-${esc(style)}${locked ? ' is-locked-card' : ''}" data-fid="${f.id}" style="--fc:${esc(f.color || '#2d5a3b')}">
    <div class="fk-art">
      ${style === 'notebook' ? '<span class="fk-spine"></span><span class="fk-band"></span><span class="fk-edges"></span>' : ''}
      ${style === 'folder' ? `<span class="fk-tab"></span><span class="fk-peeks">${peeks}</span>` : ''}
      ${style === 'binder' ? '<span class="fk-rings"><i></i><i></i><i></i></span><span class="fk-dividers"><i></i><i></i><i></i></span>' : ''}
      ${style === 'envelope' ? '<span class="fk-flap"></span><span class="fk-seal"></span>' : ''}
      ${style === 'box' ? '<span class="fk-lid"></span><span class="fk-plate"></span>' : ''}
      ${Lock.isItemLocked(f) ? `<span class="fk-lock-tag" title="${locked ? 'Locked' : 'Unlocked for session'}">${ic(locked ? 'lock' : 'unlock')}</span>` : ''}
      <div class="fk-cover">
        <span class="fk-emblem">${Emblems.renderEmblem(emblemId)}</span>
        <b class="fk-name">${esc(f.name)}</b>
        <small class="fk-cnt">${esc(countLbl)}</small>
      </div>
    </div>
  </button>`;
}

function noteCardHtml(n) {
  const locked = Lock.isEffectivelyLocked(n);
  const pages = Store.notePages(n);
  const snippet = locked ? 'Tap to unlock' : n.title ? '' : textOf(n.html).slice(0, 80);
  const sel = selectedNotes.has(n.id);
  const metaParts = [];
  if (locked) metaParts.push('Padlock protected');
  else {
    if (n.date) metaParts.push(fmtShort(n.date));
    if (pages.length > 1) metaParts.push(`${pages.length} pages`);
    if (!metaParts.length) metaParts.push('Note');
  }
  return `<button class="card${sel ? ' picking-on' : ''}" data-id="${n.id}">
    ${selectMode ? `<span class="pick-chk">${sel ? ic('check') : ''}</span>` : ''}
    ${previewHtml(n)}
    <span class="card-meta"><b>${esc(n.title || snippet || 'Untitled')}</b>
    <small>${esc(metaParts.join(' · '))}</small></span></button>`;
}

function renderNotebookSpread(folder, notes) {
  const viewer = $('#notebookViewer');
  const emblemId = folder.emblem || folder.emoji || 'book';
  if (!notes.length) {
    viewer.innerHTML = `<div class="nb-spread nb-empty-book" style="--fc:${esc(folder.color || '#2d5a3b')}">
      <div class="nb-spine"></div>
      <div class="nb-sheet">
        <span class="nb-emo">${Emblems.renderEmblem(emblemId, 'nb-emblem-svg')}</span>
        <h3>${esc(folder.name)}</h3>
        <p>This notebook has no pages yet. Write a new page or add existing notes.</p>
        <div class="nb-empty-acts">
          <button class="btn primary small-btn" data-nb="new">${ic('plus')} New page</button>
          <button class="btn ghost small-btn" data-nb="add-existing">${ic('folderPlus')} Add existing</button>
        </div>
      </div>
    </div>`;
    return;
  }

  nbPageIdx = Math.max(0, Math.min(nbPageIdx, notes.length - 1));
  const cur = notes[nbPageIdx];
  const pages = Store.notePages(cur);
  viewer.innerHTML = `
    <div class="nb-stage" id="nbStage">
      <div class="nb-spread" style="--fc:${esc(folder.color || '#2d5a3b')}">
        <div class="nb-spine"></div>
        <div class="nb-sheet" data-open-note="${cur.id}">
          <div class="nb-sheet-top">
            <span class="nb-pg-num">Page ${nbPageIdx + 1} of ${notes.length}${pages.length > 1 ? ` · ${pages.length} sheets` : ''}</span>
            <span class="nb-pg-date">${cur.date ? esc(fmtShort(cur.date)) : 'Tap page to write'}</span>
          </div>
          <div class="nb-sheet-pv">${previewHtml(cur)}</div>
          <div class="nb-sheet-foot">
            <b>${esc(cur.title || (Lock.isEffectivelyLocked(cur) ? 'Locked page' : textOf(cur.html).slice(0, 48)) || 'Untitled page')}</b>
            <span class="nb-open-hint">${Lock.isEffectivelyLocked(cur) ? 'Unlock →' : 'Open & edit →'}</span>
          </div>
        </div>
        <div class="nb-stack-edge"></div>
      </div>
    </div>
    <div class="nb-nav">
      <button class="btn ghost small-btn" data-nb="prev" ${nbPageIdx <= 0 ? 'disabled' : ''}>${ic('chevl')} Prev page</button>
      <div class="nb-dots">${notes.slice(0, 9).map((_, i) => `<i class="${i === nbPageIdx ? 'on' : ''}" data-nb-goto="${i}"></i>`).join('')}</div>
      <button class="btn ghost small-btn" data-nb="next" ${nbPageIdx >= notes.length - 1 ? 'disabled' : ''}>Next page ${ic('chevr')}</button>
    </div>`;
  hydratePreviews(viewer);
}

function flipNotebookPage(delta) {
  const folder = Store.folderById(activeFolderId);
  if (!folder) return;
  const notes = folderNotes(folder.id);
  const next = nbPageIdx + delta;
  if (next < 0 || next >= notes.length) return;
  const stage = $('#nbStage');
  if (stage && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const spread = stage.querySelector('.nb-spread');
    if (spread) {
      const leaf = spread.cloneNode(true);
      leaf.classList.add('nb-flip-leaf', delta > 0 ? 'flip-next' : 'flip-prev');
      stage.appendChild(leaf);
      setTimeout(() => leaf.remove(), 380);
    }
  }
  nbPageIdx = next;
  renderNotebookSpread(folder, notes);
}

function folderNotes(fid) {
  const q = query.trim().toLowerCase();
  return S.notes
    .filter(n => n.folderId === fid)
    .filter(n => !q || noteSearchText(n).includes(q))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
}

function renderNotes() {
  const q = query.trim().toLowerCase();
  const folder = activeFolderId ? Store.folderById(activeFolderId) : null;
  const backBtn = $('#folderBackBtn');
  const titleEl = $('#homeTitle');
  const banner = $('#folderBanner');
  const shelf = $('#folderShelf');
  const nbViewer = $('#notebookViewer');
  const secHead = $('#notesSectionHead');
  const grid = $('#noteGrid');
  const empty = $('#notesEmpty');
  const newFolderBtn = $('#newFolderBtn');

  backBtn.hidden = !folder;
  newFolderBtn.hidden = !!folder;
  titleEl.textContent = folder ? folder.name : 'Notes';

  if (folder) {
    shelf.hidden = true;
    secHead.hidden = true;
    const styleDef = FOLDER_STYLES.find(s => s.id === (folder.style || 'notebook')) || FOLDER_STYLES[0];
    const list = folderNotes(folder.id);
    const isNb = (folder.style || 'notebook') === 'notebook';
    const emblemId = folder.emblem || folder.emoji || 'book';

    banner.hidden = false;
    banner.style.setProperty('--fc', folder.color || '#2d5a3b');
    banner.innerHTML = `
      <div class="fb-left">
        <span class="fb-emblem">${Emblems.renderEmblem(emblemId)}</span>
        <div>
          <b>${esc(styleDef.name)}</b>
          <small>${list.length} ${isNb ? (list.length === 1 ? 'page' : 'pages') : (list.length === 1 ? 'note' : 'notes')}${Lock.isItemLocked(folder) ? ' · Locked' : ''}</small>
        </div>
      </div>
      <div class="fb-acts">
        ${isNb ? `<button class="fb-pill" data-fb="toggle-view">${ic(nbViewMode === 'pages' ? 'grid' : 'book')}<span>${nbViewMode === 'pages' ? 'Grid' : 'Pages'}</span></button>` : ''}
        <button class="fb-pill" data-fb="add-notes">${ic('plus')}<span>Add</span></button>
        <button class="fb-pill" data-fb="edit">${ic('sliders')}<span>Look</span></button>
      </div>`;

    if (isNb && nbViewMode === 'pages') {
      nbViewer.hidden = false;
      grid.hidden = true;
      empty.hidden = true;
      renderNotebookSpread(folder, list);
    } else {
      nbViewer.hidden = true;
      grid.hidden = false;
      grid.innerHTML = list.map(noteCardHtml).join('');
      empty.hidden = list.length > 0;
      empty.innerHTML = q
        ? `<p>No notes match “${esc(query)}”.</p>`
        : `<p>No notes in “${esc(folder.name)}” yet.</p><div class="empty-acts"><button class="btn primary" data-new>${ic('plus')} New note</button><button class="btn ghost" data-add-existing>${ic('folderPlus')} Add existing</button></div>`;
      hydratePreviews(grid);
    }
    return;
  }

  banner.hidden = true;
  nbViewer.hidden = true;
  grid.hidden = false;

  const folders = S.folders.filter(f => !q || f.name.toLowerCase().includes(q));
  const looseNotes = S.notes
    .filter(n => (q ? true : !n.folderId || !Store.folderById(n.folderId)))
    .filter(n => !q || noteSearchText(n).includes(q))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);

  if (folders.length || (!q && S.notes.length > 0)) {
    shelf.hidden = false;
    shelf.innerHTML = `
      <div class="sec-head">
        <span>Notebooks &amp; Groups</span>
        <button class="sec-act" data-new-folder>${ic('plus')} New group</button>
      </div>
      ${folders.length
        ? `<div class="folder-grid">${folders.map(folderCardHtml).join('')}</div>`
        : `<button class="folder-cta" data-new-folder>
            <span class="fcta-ic">${Emblems.renderEmblem('book', 'fcta-emblem')}</span>
            <span><b>Group your notes into a Notebook or Folder</b><small>Custom emblems, 5 physical looks &amp; optional padlock</small></span>
            ${ic('chevr')}
          </button>`}`;
  } else {
    shelf.hidden = true;
  }

  secHead.hidden = looseNotes.length === 0 || !!q;
  const gBtn = $('#groupSelectBtn');
  if (gBtn) gBtn.textContent = selectMode ? 'Done' : 'Group notes';

  grid.innerHTML = looseNotes.map(noteCardHtml).join('');
  empty.hidden = looseNotes.length > 0 || folders.length > 0;
  empty.innerHTML = q
    ? `<p>No notes match “${esc(query)}”.</p>`
    : `<p>No notes here yet.</p><button class="btn primary" data-new>${ic('plus')} Write one</button>`;
  hydratePreviews(grid);
  updateSelectBar();
}

function exitSelectMode() {
  selectMode = false;
  selectedNotes.clear();
  updateSelectBar();
}

function updateSelectBar() {
  const bar = $('#selectBar');
  if (!bar) return;
  bar.hidden = !selectMode;
  document.body.classList.toggle('selecting', selectMode);
  $('#selectCount').textContent = `${selectedNotes.size} selected`;
  $('#selectGroupBtn').disabled = selectedNotes.size === 0;
}

function bindHome() {
  $('#fab').addEventListener('click', () => createNote());
  $('#folderBackBtn').addEventListener('click', () => { location.replace('#notes'); });
  $('#newFolderBtn').addEventListener('click', () => folderForm(null));
  $('#themeBtn').addEventListener('click', () => Themes.openThemeSheet(() => renderNotes()));
  const syncBtn = $('#syncBtn');
  if (syncBtn) syncBtn.addEventListener('click', () => Sync.openSyncSheet(refreshAfterData));

  $('#searchBtn').addEventListener('click', () => {
    const bar = $('#searchBar');
    bar.hidden = !bar.hidden;
    if (!bar.hidden) $('#searchIn').focus(); else { query = ''; $('#searchIn').value = ''; renderNotes(); }
  });
  const search = debounce(() => renderNotes(), 120);
  $('#searchIn').addEventListener('input', e => { query = e.target.value; search(); });

  $('#folderShelf').addEventListener('click', e => {
    if (e.target.closest('[data-new-folder]')) { folderForm(null); return; }
    const fc = e.target.closest('[data-fid]');
    if (fc) openFolder(fc.dataset.fid);
  });
  $('#folderShelf').addEventListener('contextmenu', e => {
    const fc = e.target.closest('[data-fid]');
    if (fc) { e.preventDefault(); folderMenu(fc.dataset.fid); }
  });
  longPress($('#folderShelf'), '.folder-card', el => folderMenu(el.dataset.fid));

  $('#folderBanner').addEventListener('click', e => {
    const b = e.target.closest('[data-fb]');
    if (!b || !activeFolderId) return;
    const f = Store.folderById(activeFolderId);
    if (!f) return;
    if (b.dataset.fb === 'toggle-view') {
      nbViewMode = nbViewMode === 'pages' ? 'grid' : 'pages';
      renderNotes();
    } else if (b.dataset.fb === 'edit') {
      folderForm(f);
    } else if (b.dataset.fb === 'add-notes') {
      addNotesToFolderSheet(f);
    }
  });

  $('#notebookViewer').addEventListener('click', e => {
    const nav = e.target.closest('[data-nb]');
    if (nav) {
      const a = nav.dataset.nb;
      if (a === 'prev') flipNotebookPage(-1);
      else if (a === 'next') flipNotebookPage(1);
      else if (a === 'new') createNote();
      else if (a === 'add-existing') { const f = Store.folderById(activeFolderId); if (f) addNotesToFolderSheet(f); }
      return;
    }
    const dot = e.target.closest('[data-nb-goto]');
    if (dot) {
      const target = +dot.dataset.nbGoto;
      if (target !== nbPageIdx) flipNotebookPage(target - nbPageIdx);
      return;
    }
    const open = e.target.closest('[data-open-note]');
    if (open) openNote(open.dataset.openNote);
  });

  $('#groupSelectBtn').addEventListener('click', () => {
    if (selectMode) exitSelectMode(); else selectMode = true;
    renderNotes();
  });
  $('#selectCancel').addEventListener('click', () => { exitSelectMode(); renderNotes(); });
  $('#selectGroupBtn').addEventListener('click', () => {
    if (!selectedNotes.size) return;
    groupSelectedSheet([...selectedNotes]);
  });

  $('#notesEmpty').addEventListener('click', e => {
    if (e.target.closest('[data-new]')) createNote();
    if (e.target.closest('[data-add-existing]')) {
      const f = Store.folderById(activeFolderId);
      if (f) addNotesToFolderSheet(f);
    }
  });

  $('#noteGrid').addEventListener('click', e => {
    const c = e.target.closest('.card');
    if (!c) return;
    if (selectMode) {
      const id = c.dataset.id;
      if (selectedNotes.has(id)) selectedNotes.delete(id); else selectedNotes.add(id);
      renderNotes();
      return;
    }
    openNote(c.dataset.id);
  });
  $('#noteGrid').addEventListener('contextmenu', e => {
    const c = e.target.closest('.card');
    if (c && !selectMode) { e.preventDefault(); noteMenu(c.dataset.id); }
  });
  longPress($('#noteGrid'), '.card', el => { if (!selectMode) noteMenu(el.dataset.id); });

  for (const b of $$('.tabbar button')) {
    b.addEventListener('click', () => {
      exitSelectMode();
      location.replace(`#${b.dataset.tab}`);
    });
  }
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

/* ====================================================================== */
/* folder sheets, custom emblems & padlock toggling                       */
/* ====================================================================== */

function folderForm(folder, { initialNoteIds = [], onSaved } = {}) {
  const editing = !!folder;
  let style = folder ? (folder.style || 'notebook') : 'notebook';
  let color = folder ? (folder.color || FOLDER_COLORS[0]) : FOLDER_COLORS[S.folders.length % FOLDER_COLORS.length];
  let emblem = folder ? (folder.emblem || 'leaf') : Emblems.EMBLEMS[S.folders.length % Emblems.EMBLEMS.length].id;
  let lockHash = folder ? (folder.lockHash || null) : null;

  const s = UI.openSheet({
    title: editing ? 'Customize group' : 'New group / notebook',
    cls: 'tall',
    html: `<form class="cal-form" autocomplete="off">
      <div class="ff-preview-wrap" id="ffPreview"></div>
      <label class="field"><span>Name</span><input id="ffName" maxlength="40" placeholder="e.g. Travel Diary, Poetry, Recipes" value="${esc(folder ? folder.name : '')}" required></label>
      <div class="flabel">Look</div>
      <div class="fstyle-grid" id="ffStyle">
        ${FOLDER_STYLES.map(st => `<button type="button" class="fstyle-opt${st.id === style ? ' on' : ''}" data-st="${st.id}"><span class="fstyle-emb">${Emblems.renderEmblem(st.emblem)}</span><b>${esc(st.name)}</b><small>${esc(st.desc)}</small></button>`).join('')}
      </div>
      <div class="flabel">Cover colour</div>
      <div class="swatches" id="ffCol">${FOLDER_COLORS.map(c => `<button type="button" class="sw${c === color ? ' on' : ''}" data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>
      <div class="flabel">Custom emblem</div>
      <div class="emblem-grid" id="ffEmb">${Emblems.EMBLEMS.map(e => `<button type="button" data-emb="${e.id}" class="${e.id === emblem ? 'on' : ''}" title="${esc(e.name)}" aria-label="${esc(e.name)}">${Emblems.renderEmblem(e.id)}</button>`).join('')}</div>
      <div class="lock-row-card">
        <div>
          <b>${ic('lock')} Padlock protection</b>
          <small id="ffLockLbl">${lockHash ? 'Numeric padlock enabled' : 'Optional numeric PIN lock'}</small>
        </div>
        <button type="button" class="btn ghost small-btn" id="ffLockBtn">${lockHash ? 'Remove lock' : 'Set padlock'}</button>
      </div>
      <div class="dlg-actions">
        ${editing ? `<button type="button" class="btn danger ghost" data-del>${ic('trash')} Delete</button>` : ''}
        <button class="btn primary" type="submit">${editing ? 'Save look' : 'Create group'}</button>
      </div>
    </form>`,
  });

  const form = s.body.querySelector('form');
  const drawPreview = () => {
    const name = form.querySelector('#ffName').value.trim() || 'My Notebook';
    form.querySelector('#ffPreview').innerHTML = folderCardHtml({ id: 'prev', name, style, color, emblem, lockHash });
    form.querySelector('#ffLockLbl').textContent = lockHash ? 'Numeric padlock enabled' : 'Optional numeric PIN lock';
    form.querySelector('#ffLockBtn').textContent = lockHash ? 'Remove lock' : 'Set padlock';
  };
  drawPreview();

  form.querySelector('#ffName').addEventListener('input', drawPreview);
  form.addEventListener('click', async e => {
    const sb = e.target.closest('[data-st]');
    if (sb) { style = sb.dataset.st; for (const b of $$('[data-st]', form)) b.classList.toggle('on', b === sb); drawPreview(); return; }
    const cb = e.target.closest('[data-c]');
    if (cb) { color = cb.dataset.c; for (const b of $$('[data-c]', form)) b.classList.toggle('on', b === cb); drawPreview(); return; }
    const eb = e.target.closest('[data-emb]');
    if (eb) { emblem = eb.dataset.emb; for (const b of $$('[data-emb]', form)) b.classList.toggle('on', b === eb); drawPreview(); return; }
    if (e.target.closest('#ffLockBtn')) {
      if (lockHash) {
        lockHash = null;
        drawPreview();
        UI.toast('Padlock removed (save to apply)');
      } else {
        const h = await Lock.promptSetItemLock(form.querySelector('#ffName').value.trim() || 'this group');
        if (h) { lockHash = h; drawPreview(); }
      }
      return;
    }
    if (e.target.closest('[data-del]')) {
      await s.close();
      const count = S.notes.filter(n => n.folderId === folder.id).length;
      if (!(await UI.confirmDialog(`Delete “${folder.name}”?`, { detail: count ? `Its ${count} note${count > 1 ? 's' : ''} will stay safe as loose notes.` : 'This group is empty.' }))) return;
      await Store.deleteFolder(folder.id, { deleteNotes: false });
      if (activeFolderId === folder.id) { activeFolderId = null; location.replace('#notes'); }
      UI.toast('Group removed');
      renderNotes();
    }
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.querySelector('#ffName').value.trim();
    if (!name) return;
    const f = editing
      ? { ...folder, name, style, color, emblem, lockHash }
      : { id: uid(), name, style, color, emblem, lockHash, order: S.folders.length, created: Date.now() };
    await Store.saveFolder(f);
    if (lockHash) Lock.markUnlocked(f.id); // creator stays unlocked until relocked
    for (const nid of initialNoteIds) {
      const n = Store.noteById(nid);
      if (n) await Store.saveNote({ ...n, folderId: f.id });
    }
    await s.close();
    if (editing && activeFolderId === f.id && style === 'notebook') nbViewMode = 'pages';
    UI.toast(editing ? 'Group updated' : `Created “${name}”`);
    onSaved && onSaved(f);
    renderNotes();
  });
  if (!editing) setTimeout(() => form.querySelector('#ffName').focus(), 250);
}

function folderMenu(fid) {
  const f = Store.folderById(fid);
  if (!f) return;
  const locked = Lock.isItemLocked(f);
  const s = UI.openSheet({
    title: f.name,
    html: `<div class="menu">
      <button data-m="open">${ic('book')}<span>Open</span></button>
      <button data-m="edit">${ic('sliders')}<span>Customize look &amp; emblem</span></button>
      <button data-m="lock">${ic(locked ? 'unlock' : 'lock')}<span>${locked ? 'Remove padlock' : 'Lock group with PIN'}</span></button>
      <button data-m="add">${ic('folderPlus')}<span>Add existing notes</span></button>
      <button data-m="del" class="danger">${ic('trash')}<span>Delete group</span></button>
    </div>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    await s.close();
    if (b.dataset.m === 'open') openFolder(f.id);
    if (b.dataset.m === 'edit') {
      if (Lock.isEffectivelyLocked(f)) {
        const res = await Lock.promptUnlockItem(f, 'group');
        if (!res || !res.unlocked) return;
      }
      folderForm(f);
    }
    if (b.dataset.m === 'lock') {
      if (locked) {
        const res = await Lock.promptUnlockItem(f, 'group');
        if (!res || !res.unlocked) return;
        await Store.saveFolder({ ...f, lockHash: null });
        UI.toast('Padlock removed');
      } else {
        const h = await Lock.promptSetItemLock(f.name);
        if (!h) return;
        await Store.saveFolder({ ...f, lockHash: h });
        Lock.lockItemSession(f.id);
        UI.toast(`Locked “${f.name}”`);
      }
      renderNotes();
    }
    if (b.dataset.m === 'add') addNotesToFolderSheet(f);
    if (b.dataset.m === 'del') {
      if (Lock.isEffectivelyLocked(f)) {
        const res = await Lock.promptUnlockItem(f, 'group');
        if (!res || !res.unlocked) return;
      }
      const count = S.notes.filter(n => n.folderId === f.id).length;
      if (!(await UI.confirmDialog(`Delete “${f.name}”?`, { detail: count ? `Its ${count} note${count > 1 ? 's' : ''} will stay safe as loose notes.` : 'This group is empty.' }))) return;
      await Store.deleteFolder(f.id, { deleteNotes: false });
      UI.toast('Group removed');
      renderNotes();
    }
  });
}

function addNotesToFolderSheet(folder) {
  const list = S.notes.filter(n => n.folderId !== folder.id).sort((a, b) => b.updated - a.updated);
  const picked = new Set();
  const s = UI.openSheet({
    title: `Add notes to ${folder.name}`,
    cls: 'tall',
    html: list.length
      ? `<div class="pick-list" id="addNoteList">${list.map(n => `
          <button class="pick" data-id="${n.id}">
            <span class="pick-box"></span>
            <span><b>${esc(n.title || (Lock.isEffectivelyLocked(n) ? 'Locked note' : textOf(n.html).slice(0, 44)) || 'Untitled')}</b>
            <small>${n.folderId && Store.folderById(n.folderId) ? `Currently in ${esc(Store.folderById(n.folderId).name)}` : 'Loose note'}</small></span>
          </button>`).join('')}</div>
        <div class="dlg-actions"><button class="btn primary" id="addNotesConfirm" disabled>Add selected</button></div>`
      : '<p class="day-empty">All your notes are already in this group.</p>',
  });
  const btn = s.body.querySelector('#addNotesConfirm');
  s.body.addEventListener('click', async e => {
    const p = e.target.closest('[data-id]');
    if (p) {
      const id = p.dataset.id;
      if (picked.has(id)) picked.delete(id); else picked.add(id);
      p.classList.toggle('on', picked.has(id));
      if (btn) { btn.disabled = !picked.size; btn.textContent = picked.size ? `Add ${picked.size} note${picked.size > 1 ? 's' : ''}` : 'Add selected'; }
      return;
    }
    if (e.target.closest('#addNotesConfirm') && picked.size) {
      for (const id of picked) {
        const n = Store.noteById(id);
        if (n) await Store.saveNote({ ...n, folderId: folder.id });
      }
      await s.close();
      UI.toast(`Added to ${folder.name}`);
      renderNotes();
    }
  });
}

function groupSelectedSheet(noteIds) {
  const s = UI.openSheet({
    title: `Group ${noteIds.length} note${noteIds.length > 1 ? 's' : ''}`,
    html: `<div class="cal-list">
      ${S.folders.map(f => `<button class="cal-row" data-fid="${f.id}"><span class="cal-emo cal-emb" style="--c:${esc(f.color)}">${Emblems.renderEmblem(f.emblem || f.emoji || 'leaf')}</span><span>${esc(f.name)}</span></button>`).join('')}
      <button class="cal-row add" data-fid="new"><span class="cal-emo">${ic('plus')}</span><span>Create new group / notebook</span></button>
    </div>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-fid]');
    if (!b) return;
    await s.close();
    if (b.dataset.fid === 'new') {
      folderForm(null, { initialNoteIds: noteIds, onSaved: () => { exitSelectMode(); renderNotes(); } });
      return;
    }
    const f = Store.folderById(b.dataset.fid);
    if (!f) return;
    for (const id of noteIds) {
      const n = Store.noteById(id);
      if (n) await Store.saveNote({ ...n, folderId: f.id });
    }
    exitSelectMode();
    UI.toast(`Moved to ${f.name}`);
    renderNotes();
  });
}

function moveNoteSheet(noteId) {
  const n = Store.noteById(noteId);
  if (!n) return;
  const s = UI.openSheet({
    title: 'Move to group',
    html: `<div class="cal-list">
      ${n.folderId ? `<button class="cal-row" data-fid="none"><span class="cal-emo">${ic('file')}</span><span>Remove from group (loose note)</span></button>` : ''}
      ${S.folders.map(f => `<button class="cal-row${f.id === n.folderId ? ' on' : ''}" data-fid="${f.id}"><span class="cal-emo cal-emb" style="--c:${esc(f.color)}">${Emblems.renderEmblem(f.emblem || f.emoji || 'leaf')}</span><span>${esc(f.name)}</span>${f.id === n.folderId ? ic('check') : ''}</button>`).join('')}
      <button class="cal-row add" data-fid="new"><span class="cal-emo">${ic('plus')}</span><span>New group / notebook</span></button>
    </div>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-fid]');
    if (!b) return;
    await s.close();
    if (b.dataset.fid === 'new') {
      folderForm(null, { initialNoteIds: [noteId] });
      return;
    }
    const fid = b.dataset.fid === 'none' ? null : b.dataset.fid;
    await Store.saveNote({ ...n, folderId: fid });
    UI.toast(fid ? `Moved to ${Store.folderById(fid).name}` : 'Removed from group');
    refresh();
  });
}

function noteMenu(id) {
  const n = Store.noteById(id);
  if (!n) return;
  const locked = Lock.isItemLocked(n);
  const s = UI.openSheet({
    title: n.title || 'Untitled',
    html: `<div class="menu">
      <button data-m="move">${ic('folder')}<span>${n.folderId ? 'Change group / folder' : 'Move to group / notebook'}</span></button>
      <button data-m="lock">${ic(locked ? 'unlock' : 'lock')}<span>${locked ? 'Remove padlock' : 'Lock note with PIN'}</span></button>
      <button data-m="pin">${ic('pin')}<span>${n.pinned ? 'Unpin' : 'Pin to top'}</span></button>
      <button data-m="dup">${ic('copy')}<span>Duplicate</span></button>
      <button data-m="del" class="danger">${ic('trash')}<span>Delete</span></button></div>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    await s.close();
    if (b.dataset.m === 'move') { moveNoteSheet(id); return; }
    if (b.dataset.m === 'lock') {
      if (locked) {
        const res = await Lock.promptUnlockItem(n, 'note');
        if (!res || !res.unlocked) return;
        await Store.saveNote({ ...n, lockHash: null });
        UI.toast('Padlock removed');
      } else {
        const h = await Lock.promptSetItemLock(n.title || 'this note');
        if (!h) return;
        await Store.saveNote({ ...n, lockHash: h });
        Lock.lockItemSession(n.id);
        UI.toast('Note locked');
      }
      refresh();
      return;
    }
    if (b.dataset.m === 'pin') await Store.saveNote({ ...n, pinned: !n.pinned });
    if (b.dataset.m === 'dup') {
      if (Lock.isEffectivelyLocked(n)) {
        const res = await Lock.promptUnlockItem(n, 'note');
        if (!res || !res.unlocked) return;
      }
      await Store.saveNote({ ...n, id: uid(), title: n.title ? `${n.title} (copy)` : '', created: Date.now(), updated: Date.now(), pinned: false, lockHash: null });
    }
    if (b.dataset.m === 'del') {
      if (Lock.isEffectivelyLocked(n)) {
        const res = await Lock.promptUnlockItem(n, 'note');
        if (!res || !res.unlocked) return;
      }
      if (!(await UI.confirmDialog('Delete this note?', { detail: 'This cannot be undone.' }))) return;
      await Store.deleteNote(id);
      UI.toast('Note deleted');
    }
    refresh();
  });
}

function refresh() { if (document.body.dataset.tab === 'calendar') renderCalendar(); else renderNotes(); }

/* ====================================================================== */
/* calendar + butter-smooth GPU 3D page-flip animation                    */
/* ====================================================================== */

function chipsHtml(active, { addBtn = false, editActive = false } = {}) {
  return `<button class="chip${active === 'all' ? ' on' : ''}" data-chip="all">All</button>` +
    S.calendars.map(c => `<button class="chip${active === c.id ? ' on' : ''}" data-chip="${c.id}" style="--c:${esc(c.color)}"><span class="chip-emo">${esc(c.emoji)}</span>${esc(c.name)}${editActive && active === c.id ? `<span class="chip-edit" data-edit="${c.id}" aria-label="Edit calendar">${ic('edit')}</span>` : ''}</button>`).join('') +
    (addBtn ? `<button class="chip add" data-chip="new">${ic('plus')}New calendar</button>` : '');
}

function calNotes() { return S.notes.filter(n => n.date && (calSel === 'all' || n.calendarId === calSel)); }

let flipAnim = null;
function animateMonthFlip(dir, updateGridFn) {
  const card = $('#calCard');
  const inner = $('#calInner');
  if (!card || !inner || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    updateGridFn();
    return;
  }
  if (flipAnim) {
    flipAnim.cancel();
    flipAnim = null;
    for (const old of $$('.cal-sheet-flip', card)) old.remove();
  }

  // Snapshot ONLY the lightweight month header + grid (no heavy shadows or filters)
  const leaf = document.createElement('div');
  leaf.className = `cal-sheet-flip ${dir > 0 ? 'dir-next' : 'dir-prev'}`;
  leaf.setAttribute('aria-hidden', 'true');
  leaf.innerHTML = `<div class="csf-front">${inner.innerHTML}</div><div class="csf-shade"></div><div class="csf-back"></div>`;
  card.appendChild(leaf);

  // Immediately update the underlying calendar month grid (deferring heavy day preview hydration)
  updateGridFn();

  // Smooth GPU-composited Web Animations API 3D turn (zero layout thrashing, locked 60fps)
  const startRot = dir > 0 ? 'rotateY(0deg)' : 'rotateY(0deg)';
  const midRot = dir > 0 ? 'rotateY(-62deg) translateZ(14px)' : 'rotateY(62deg) translateZ(14px)';
  const endRot = dir > 0 ? 'rotateY(-118deg) translateZ(4px)' : 'rotateY(118deg) translateZ(4px)';

  const shade = leaf.querySelector('.csf-shade');
  shade.animate([{ opacity: 0 }, { opacity: 0.42, offset: 0.48 }, { opacity: 0.65 }], { duration: 420, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' });

  flipAnim = leaf.animate([
    { transform: startRot, opacity: 1 },
    { transform: midRot, opacity: 0.98, offset: 0.48 },
    { transform: endRot, opacity: 0 },
  ], { duration: 420, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' });

  flipAnim.onfinish = () => {
    leaf.remove();
    flipAnim = null;
  };
}

function renderCalendarGridOnly() {
  $('#monthLbl').textContent = `${MON[calM]} ${calY}`;
  const marks = new Map();
  for (const n of calNotes()) {
    const c = Store.calById(n.calendarId);
    if (!marks.has(n.date)) marks.set(n.date, []);
    marks.get(n.date).push(c ? c.color : '#e8b31a');
  }
  $('#calGrid').innerHTML = monthGridHtml(calY, calM, { selected: calDay, marks });
}

function renderCalendar() {
  $('#calChips').innerHTML = chipsHtml(calSel, { addBtn: true, editActive: true });
  renderCalendarGridOnly();
  const active = calSel === 'all' ? null : Store.calById(calSel);
  if (active) $('#calView').style.setProperty('--accent', active.color);
  else $('#calView').style.removeProperty('--accent');
  renderDay();
}

function renderDay() {
  const notes = calNotes().filter(n => n.date === calDay).sort((a, b) => a.created - b.created);
  const active = calSel === 'all' ? null : Store.calById(calSel);
  $('#dayPanel').innerHTML = `
    <div class="day-head"><div><h2>${esc(fmtLong(calDay))}</h2><small>${active ? `${esc(active.emoji)} ${esc(active.name)}` : 'All calendars'} · ${notes.length ? `${notes.length} note${notes.length > 1 ? 's' : ''}` : 'nothing yet'}</small></div></div>
    <div class="day-notes">${notes.map(n => {
      const c = Store.calById(n.calendarId);
      const locked = Lock.isEffectivelyLocked(n);
      return `<button class="day-note" data-id="${n.id}">${previewHtml(n)}<span class="dn-text"><b>${esc(n.title || 'Untitled')}</b><small>${locked ? 'Padlock protected' : (esc(textOf(n.html).slice(0, 120)) || '&nbsp;')}</small><em><i class="dot" style="background:${esc(c ? c.color : '#888')}"></i>${esc(c ? c.name : '')}</em></span></button>`;
    }).join('')}</div>
    ${notes.length ? '' : `<p class="day-empty">No note attached to this day${active ? ` in ${esc(active.name)}` : ''}.</p>`}
    <div class="day-actions"><button class="btn primary" data-day="new">${ic('plus')} New note for this day</button><button class="btn ghost" data-day="attach">${ic('link')} Attach existing</button></div>`;
  hydratePreviews($('#dayPanel'));
}

function bindCalendar() {
  $('#calDow').innerHTML = dowHtml();
  $('#calThemeBtn').addEventListener('click', () => Themes.openThemeSheet(() => renderCalendar()));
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
  const shift = d => {
    animateMonthFlip(d, () => {
      calM += d;
      if (calM < 0) { calM = 11; calY--; }
      if (calM > 11) { calM = 0; calY++; }
      renderCalendarGridOnly();
    });
  };
  $('#prevM').addEventListener('click', () => shift(-1));
  $('#nextM').addEventListener('click', () => shift(1));
  $('#todayBtn').addEventListener('click', () => {
    const t = new Date();
    const ty = t.getFullYear(), tm = t.getMonth();
    const curVal = calY * 12 + calM, tgtVal = ty * 12 + tm;
    if (curVal !== tgtVal) {
      animateMonthFlip(tgtVal > curVal ? 1 : -1, () => { calY = ty; calM = tm; calDay = today(); renderCalendarGridOnly(); });
      setTimeout(() => renderDay(), 430);
    } else {
      calDay = today();
      renderCalendar();
    }
  });
  $('#monthBtn').addEventListener('click', monthPicker);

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
    if (mb) {
      const targetM = +mb.dataset.m;
      const dir = (y * 12 + targetM) >= (calY * 12 + calM) ? 1 : -1;
      s.close();
      animateMonthFlip(dir, () => { calY = y; calM = targetM; renderCalendarGridOnly(); });
    }
  });
}

function attachSheet() {
  const list = S.notes.filter(n => n.date !== calDay || (calSel !== 'all' && n.calendarId !== calSel)).sort((a, b) => b.updated - a.updated);
  const s = UI.openSheet({
    title: `Attach a note to ${fmtShort(calDay)}`,
    cls: 'tall',
    html: list.length ? `<div class="pick-list">${list.map(n => {
      const c = Store.calById(n.calendarId);
      return `<button class="pick" data-id="${n.id}"><i class="dot" style="background:${esc(c ? c.color : '#888')}"></i><span><b>${esc(n.title || (Lock.isEffectivelyLocked(n) ? 'Locked note' : textOf(n.html).slice(0, 40)) || 'Untitled')}</b><small>${esc(c ? c.name : '')}${n.date ? ` · now on ${fmtShort(n.date)}` : ' · no date'}</small></span></button>`;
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
