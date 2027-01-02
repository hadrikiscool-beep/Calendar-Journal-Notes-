// The note editor: rich text, multi-page notes, drawing layer with zoom/rotate, stickers & photos,
// tall vertical draggable Undo/Redo/Save oval (with inline Simple Mode & covered naturally by keyboard),
// top-down wooden stationery drawer, Note Details sheet, padlock locking, and 2-page Standard + Pixel themes.
import { $, $$, uid, clamp, debounce, esc, ic, fmtEdited, fmtShort, sanitize, textOf, MONTHS, today, parseYmd } from './util.js';
import * as Ink from './ink.js';
import { BGS, PIXEL_BGS, bgById, paintBg, clearBg } from './backgrounds.js';
import { pixelThumbHtml } from './pixel/host.js';
import { STICKERS, stickerById, EMOJI } from './stickers.js';
import { FONTS, SIZE_MIN, SIZE_MAX, SIZE_PRESETS, TEXT_COLORS, HIGHLIGHTS, PEN_COLORS } from './fonts.js';
import { monthGridHtml, dowHtml } from './calgrid.js';
import * as UI from './ui.js';
import * as Store from './store.js';
import * as Drawer from './drawer.js';
import * as Lock from './lock.js';
import * as Monetize from './monetize.js';
import * as TP from './textpos.js';

const PAGE_W = 400;
const BASE_SIZE = 18;
const E = {};
let api = {};

let note = null;
let pages = [];
let pageIdx = 0;
let mode = 'type';           // 'type' | 'draw' | 'arrange'
let s0 = 1, offX = 0, pageH = 1000;
let view = { z: 1, r: 0, x: 0, y: 0 };
let animating = false;
let dpr = 1, cw = 0, ch = 0;
let ctx, cache, cctx, raf = 0, inkDirty = true;
let live = null, ring = null;
let selId = null;
let savedRange = null;
let panel = '';              // '' | 'fmt' | 'color'
let fmtScope = 'text';
let colorTarget = 'color';
let hist = [], hi = -1, textDirty = false;
let dwOpen = false;
let simpleExpanded = false;
let orbPos = null;
let findOpen = false;
let findQuery = '';
let findMatches = [];         // { page, field: 'title' | 'body', a, b }
let findCur = -1;
let fullViewportH = innerHeight; // tracks full non-keyboard viewport height so keyboard covers oval naturally

const pen = Object.assign({
  tool: 'pen',
  colors: { pen: '#ffffff', marker: '#f5c542', hl: '#fff176' },
  sizes: { pen: 4, marker: 10, hl: 26, erase: 30, serase: 26 },
  fingerDraw: true,
}, Store.getKv('pen', {}));
const savePen = debounce(() => Store.setKv('pen', pen), 400);
const save = debounce(() => {
  if (!note) return;
  Store.saveNote(buildSavedNote());
}, 450);
const textCommit = debounce(() => { if (textDirty) { textDirty = false; pushHist(); } }, 700);

/* ====================================================================== */
/* template                                                               */
/* ====================================================================== */

const TEMPLATE = `
<div id="edBg"></div>
<div id="scroller"><div id="sizer"><div id="world">
  <div id="page" class="npage">
    <div class="meta">
      <span id="edited"></span>
      <button id="datePill" class="date-pill" hidden aria-label="Linked date">${ic('cal')}<span></span></button>
    </div>
    <div class="title-row">
      <div id="title" class="title" contenteditable="true" spellcheck="true" data-ph="Title" enterkeyhint="next"></div>
    </div>
    <div class="rule"></div>
    <div id="body" class="body" contenteditable="true" spellcheck="true" data-ph="Please enter content here..."></div>
  </div>
  <div id="stickers"></div>
  <div id="sel" hidden><div class="sel-frame"></div>
    <button class="h h-del" aria-label="Delete sticker">${ic('x')}</button>
    <button class="h h-scale" aria-label="Resize and rotate">${ic('rotr')}</button></div>
</div></div></div>
<canvas id="ink"></canvas>

<header class="ed-top">
  <button id="edBack" class="icon-btn" aria-label="Back">${ic('back')}</button>
  <div class="sp"></div>
  <div class="page-ctrl" id="pageCtrl">
    <button class="pg-nav" id="pgPrev" aria-label="Previous page" hidden>${ic('chevl')}</button>
    <button class="pg-ind" id="pgInd" aria-label="Manage pages" hidden><span id="pgLbl">1 / 1</span></button>
    <button class="pg-nav" id="pgNext" aria-label="Next page" hidden>${ic('chevr')}</button>
    <button class="pg-add" id="pgAdd" aria-label="Add extra page">${ic('pagePlus')}<span>+ Page</span></button>
  </div>
  <div class="sp"></div>
  <button id="edFind" class="icon-btn" aria-label="Find in note">${ic('search')}</button>
  <button id="edMore" class="icon-btn" aria-label="More">${ic('more', 'fat')}</button>
</header>

<div id="findBar" class="find-bar" role="search" hidden>
  <span class="find-ic">${ic('search')}</span>
  <input id="findIn" type="search" placeholder="Find in note" aria-label="Find in note" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false">
  <span id="findCount" class="find-count" aria-live="polite"></span>
  <button id="findPrev" aria-label="Previous match">${ic('up')}</button>
  <button id="findNext" aria-label="Next match">${ic('down')}</button>
  <button id="findClose" aria-label="Close find">${ic('x')}</button>
</div>

<div id="hud" class="hud">
  <button data-hud="rotl" aria-label="Rotate left">${ic('rotl')}</button>
  <button data-hud="rot0" class="hv" id="hudRot" aria-label="Reset rotation">0°</button>
  <button data-hud="rotr" aria-label="Rotate right">${ic('rotr')}</button>
  <i class="hs"></i>
  <button data-hud="zout" aria-label="Zoom out">${ic('minus')}</button>
  <button data-hud="z1" class="hv" id="hudZoom" aria-label="Reset zoom">100%</button>
  <button data-hud="zin" aria-label="Zoom in">${ic('plus')}</button>
  <i class="hs"></i>
  <button data-hud="fit" aria-label="Reset view">${ic('fit')}</button>
  <button data-hud="lock" id="hudLock" aria-label="Lock rotation">${ic('unlock')}</button>
  <button data-hud="finger" id="hudFinger" aria-label="Finger draws or pans">${ic('hand')}</button>
</div>

<div id="drawPanel" class="tpanel dpanel">
  <div class="drow" id="penColors"></div>
  <div class="drow"><span class="size-dot"><i id="sizeDot"></i></span><div id="sizeSl" class="grow"></div><span class="size-lbl" id="sizeLbl"></span></div>
</div>
<div id="fmtPanel" class="tpanel fpanel">
  <div class="frow tools">
    <button data-cmd="bold" aria-label="Bold"><b>B</b></button><button data-cmd="italic" aria-label="Italic"><i>I</i></button>
    <button data-cmd="underline" aria-label="Underline"><u>U</u></button><button data-cmd="strikeThrough" aria-label="Strikethrough"><s>S</s></button>
    <i class="fsep"></i>
    <button data-cmd="justifyLeft" aria-label="Align left">${ic('alignl')}</button><button data-cmd="justifyCenter" aria-label="Centre">${ic('alignc')}</button><button data-cmd="justifyRight" aria-label="Align right">${ic('alignr')}</button>
    <i class="fsep"></i>
    <button data-cmd="insertUnorderedList" aria-label="Bullet list">${ic('ul')}</button><button data-cmd="insertOrderedList" aria-label="Numbered list">${ic('ol')}</button>
  </div>
  <div class="seg" id="scopeSeg"><button data-scope="text">Selected text</button><button data-scope="note">Whole page</button></div>
  <div class="flabel">Font</div>
  <div class="fonts" id="fontList"></div>
  <div class="flabel">Size <b id="sizeVal">18</b></div>
  <div class="frow sizer-row"><button data-size="-" aria-label="Smaller">${ic('minus')}</button><div id="fontSl" class="grow"></div><button data-size="+" aria-label="Bigger">${ic('plus')}</button></div>
  <div class="presets" id="sizePresets"></div>
</div>
<div id="colorStrip" class="tpanel cstrip">
  <div class="seg small" id="ctSeg"><button data-ct="color" class="on">Text</button><button data-ct="backgroundColor">Highlight</button></div>
  <div class="swatches" id="swatches"></div>
</div>
<div id="stkBar" class="stkbar">
  <button data-s="dup">${ic('copy')}<span>Copy</span></button>
  <button data-s="flip">${ic('flip')}<span>Flip</span></button>
  <button data-s="fwd">${ic('up')}<span>Front</span></button>
  <button data-s="back">${ic('down')}<span>Back</span></button>
  <button data-s="behind" id="behindBtn">${ic('layers')}<span>Behind text</span></button>
  <button data-s="del">${ic('trash')}<span>Delete</span></button>
</div>

<footer class="ed-bar">
  <div class="bar bar-draw">
    <button data-tool="pen" aria-label="Pen">${ic('pen')}</button>
    <button data-tool="marker" aria-label="Marker">${ic('marker')}</button>
    <button data-tool="hl" aria-label="Highlighter">${ic('hl')}</button>
    <button data-tool="erase" aria-label="Eraser">${ic('eraser')}</button>
    <button data-tool="serase" aria-label="Stroke eraser">${ic('serase')}</button>
    <i class="sep"></i>
    <button data-act="exit" class="wide done-pill" aria-label="Finish drawing">${ic('check')}<span>Done</span></button>
  </div>
  <div class="bar bar-arrange">
    <button data-act="stickers" class="wide">${ic('smile')}<span>Sticker</span></button>
    <button data-act="photo" class="wide">${ic('image')}<span>Photo</span></button>
    <i class="sep"></i>
    <button data-act="exit" class="wide done-pill" aria-label="Done arranging">${ic('check')}<span>Done</span></button>
  </div>
</footer>

<!-- Top-down Wooden Stationery Drawer mount -->
<div id="dwMount"></div>

<!-- Draggable Vertical Oval: Undo, Redo, Save (+ Simple Mode button & icons INSIDE the oval!) -->
<div id="actionOrb" class="action-oval" role="toolbar" aria-label="Quick actions (drag to move)">
  <div class="oval-core" id="orbCore">
    <span class="oval-grip" aria-hidden="true"></span>
    <button data-act="undo" aria-label="Undo">${ic('undo')}</button>
    <button data-act="redo" aria-label="Redo">${ic('redo')}</button>
    <button id="simpleMoreBtn" class="oval-simple-btn" aria-label="Tools" hidden>${ic('sliders')}</button>
    <div class="oval-simple-icons" id="orbSimpleTray" hidden>
      <span class="oval-sep"></span>
      <button data-act="draw" aria-label="Draw">${ic('pen')}</button>
      <button data-act="fmt" class="aa" aria-label="Text style">Aa</button>
      <button data-act="color" aria-label="Text colour"><span class="cdot" id="cdot"></span></button>
      <button data-act="stickers" aria-label="Stickers and photos">${ic('smile')}</button>
      <button data-act="bg" aria-label="Background">${ic('palette')}</button>
      <button data-act="pin" id="simplePinBtn" aria-label="Pin note">${ic('pin')}</button>
      <button data-act="date" id="simpleDateBtn" aria-label="Link date">${ic('link')}</button>
      <button data-act="lock" id="simpleLockBtn" aria-label="Lock note">${ic('lock')}</button>
      <button data-act="details" aria-label="Note details">${ic('file')}</button>
      <button data-act="addPage" aria-label="Add extra page">${ic('pagePlus')}</button>
    </div>
    <button data-act="done" class="oval-save" aria-label="Save">${ic('check')}</button>
  </div>
</div>

<input type="file" id="photoIn" accept="image/*" hidden>
<input type="file" id="bgIn" accept="image/*" hidden>
<input type="color" id="colorIn" class="color-in" tabindex="-1">
`;

/* ====================================================================== */
/* setup                                                                  */
/* ====================================================================== */

export function initEditor(callbacks) {
  api = callbacks;
  const root = $('#editor');
  root.innerHTML = TEMPLATE;
  E.root = root;
  for (const id of [
    'edBg', 'scroller', 'sizer', 'world', 'page', 'edited', 'datePill', 'title', 'body', 'stickers', 'sel', 'ink',
    'edBack', 'edMore', 'edFind', 'findBar', 'findIn', 'findCount', 'findPrev', 'findNext', 'findClose', 'pageCtrl', 'pgPrev', 'pgInd', 'pgLbl', 'pgNext', 'pgAdd',
    'hud', 'hudRot', 'hudZoom', 'hudFinger', 'hudLock', 'drawPanel', 'penColors', 'sizeSl', 'sizeDot', 'sizeLbl',
    'fmtPanel', 'scopeSeg', 'fontList', 'sizeVal', 'fontSl', 'sizePresets', 'colorStrip', 'ctSeg', 'swatches', 'stkBar', 'behindBtn',
    'dwMount', 'actionOrb', 'orbCore', 'simpleMoreBtn', 'orbSimpleTray', 'simplePinBtn', 'simpleDateBtn', 'simpleLockBtn',
    'photoIn', 'bgIn', 'colorIn', 'cdot',
  ]) E[id] = document.getElementById(id);

  ctx = E.ink.getContext('2d');
  cache = document.createElement('canvas');
  cctx = cache.getContext('2d');

  for (const el of $$('.ed-bar, .tpanel, .hud, .stkbar, .ed-top, #findBar, #actionOrb, #dwMount', root)) {
    el.addEventListener('pointerdown', e => { if (!e.target.closest('input')) e.preventDefault(); });
    el.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  }

  bindText();
  bindStickers();
  bindDraw();
  bindBars();
  bindPages();
  bindFind();
  bindActionOval();
  buildFmtPanel();
  buildDrawPanel();
  mountDrawer();

  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerHeight > fullViewportH || Math.abs(innerWidth - lastW) > 40) {
      fullViewportH = innerHeight;
      lastW = innerWidth;
      if (note) clampOrbToViewport();
    }
    if (note) layout();
  });
  if (window.visualViewport) visualViewport.addEventListener('resize', onViewport);
  document.addEventListener('selectionchange', onSelChange);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => { if (document.hidden && note) { commitTextNow(); save.flush(); } });
  new ResizeObserver(() => note && measure()).observe(E.page);
}

export const isOpen = () => !!note;
export const currentId = () => note && note.id;

/* ====================================================================== */
/* multi-page helpers                                                     */
/* ====================================================================== */

function curPage() { return pages[pageIdx] || pages[0]; }

function commitCurrentPage() {
  if (!note || !pages.length) return;
  const p = curPage();
  p.title = note.title || '';
  p.html = note.html || '';
  p.strokes = note.strokes || [];
  p.stickers = note.stickers || [];
  p.bg = note.bg || { id: 'forest-canopy' };
  p.style = { ...(note.style || {}) };
}

function buildSavedNote() {
  commitCurrentPage();
  const copy = { ...note };
  return Store.syncNotePages(copy, pages);
}

function loadPageIntoDom(idx, { animateDir = 0 } = {}) {
  commitCurrentPage();
  pageIdx = clamp(idx, 0, pages.length - 1);
  const p = curPage();

  note.title = p.title || '';
  note.html = p.html || '';
  note.strokes = p.strokes || [];
  note.stickers = p.stickers || [];
  note.bg = p.bg || { id: 'forest-canopy' };
  note.style = { ...(p.style || {}) };

  if (animateDir && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    E.world.classList.remove('page-flip-in-next', 'page-flip-in-prev');
    void E.world.offsetWidth;
    E.world.classList.add(animateDir > 0 ? 'page-flip-in-next' : 'page-flip-in-prev');
    setTimeout(() => E.world.classList.remove('page-flip-in-next', 'page-flip-in-prev'), 360);
  }

  E.title.textContent = note.title;
  E.body.innerHTML = sanitize(note.html);
  savedRange = null;
  selId = null;
  live = null;
  applyNoteStyle();
  renderBg();
  renderStickers();
  updatePageUI();
  E.scroller.scrollTop = 0;
  measure();
  requestRender(true);
  if (findOpen && !findJumping) refreshFind();
}

function addExtraPage() {
  commitTextNow();
  commitCurrentPage();
  const base = curPage();
  const np = {
    id: uid(),
    title: '',
    html: '',
    strokes: [],
    stickers: [],
    bg: base && base.bg ? { ...base.bg } : { id: 'forest-canopy' },
    style: base && base.style ? { ...base.style } : {},
  };
  pages.push(np);
  loadPageIntoDom(pages.length - 1, { animateDir: 1 });
  changed({ measure: true });
  UI.toast(`Added page ${pages.length}`);
  setTimeout(() => E.title.focus(), 120);
}

function updatePageUI() {
  const n = pages.length;
  const multi = n > 1;
  E.pgPrev.hidden = !multi;
  E.pgNext.hidden = !multi;
  E.pgInd.hidden = !multi;
  if (multi) {
    E.pgLbl.textContent = `${pageIdx + 1} / ${n}`;
    E.pgPrev.disabled = pageIdx <= 0;
    E.pgNext.disabled = pageIdx >= n - 1;
  }
}

function bindPages() {
  E.pgPrev.addEventListener('click', () => {
    if (pageIdx <= 0) return;
    commitTextNow();
    loadPageIntoDom(pageIdx - 1, { animateDir: -1 });
  });
  E.pgNext.addEventListener('click', () => {
    if (pageIdx >= pages.length - 1) return;
    commitTextNow();
    loadPageIntoDom(pageIdx + 1, { animateDir: 1 });
  });
  E.pgAdd.addEventListener('click', () => addExtraPage());
  E.pgInd.addEventListener('click', pagesSheet);
}

function pagesSheet() {
  blurText();
  commitTextNow();
  commitCurrentPage();
  const s = UI.openSheet({
    title: `Pages (${pages.length})`,
    html: `<div class="pages-list" id="pagesList">
      ${pages.map((p, i) => `
        <div class="page-row${i === pageIdx ? ' on' : ''}" data-pidx="${i}">
          <button class="page-row-main" data-jump="${i}">
            <span class="page-num">${i + 1}</span>
            <span><b>${esc(p.title || `Page ${i + 1}`)}</b><small>${esc((p.html || '').replace(/<[^>]+>/g, ' ').trim().slice(0, 48) || 'Blank page')}</small></span>
          </button>
          ${pages.length > 1 ? `<button class="icon-btn danger-ic" data-pdel="${i}" aria-label="Delete page">${ic('trash')}</button>` : ''}
        </div>`).join('')}
    </div>
    <div class="dlg-actions"><button class="btn primary" data-padd>${ic('pagePlus')} Add extra page</button></div>`,
  });
  s.body.addEventListener('click', async e => {
    const j = e.target.closest('[data-jump]');
    if (j) {
      const idx = +j.dataset.jump;
      await s.close();
      if (idx !== pageIdx) loadPageIntoDom(idx, { animateDir: idx > pageIdx ? 1 : -1 });
      return;
    }
    const del = e.target.closest('[data-pdel]');
    if (del) {
      const idx = +del.dataset.pdel;
      if (pages.length <= 1) return;
      await s.close();
      if (!(await UI.confirmDialog(`Delete Page ${idx + 1}?`, { detail: 'Only this page will be removed.' }))) return;
      pages.splice(idx, 1);
      pageIdx = Math.min(pageIdx, pages.length - 1);
      const p = pages[pageIdx];
      note.title = p.title; note.html = p.html; note.strokes = p.strokes; note.stickers = p.stickers; note.bg = p.bg; note.style = p.style;
      loadPageIntoDom(pageIdx);
      changed({ measure: true });
      UI.toast('Page removed');
      return;
    }
    if (e.target.closest('[data-padd]')) {
      await s.close();
      addExtraPage();
    }
  });
}

/* ====================================================================== */
/* open / close editor                                                    */
/* ====================================================================== */

export async function openEditor(n, { isNew = false } = {}) {
  pages = Store.notePages(n).map(p => ({ ...p, style: { ...(p.style || {}) } }));
  pageIdx = 0;
  const p0 = pages[0];
  note = {
    ...n,
    title: p0.title,
    html: p0.html,
    strokes: p0.strokes,
    stickers: p0.stickers,
    bg: p0.bg,
    style: { ...p0.style },
  };
  Store.keepSig(n.id);
  await Store.preloadBlobs(note);
  fullViewportH = Math.max(fullViewportH, innerHeight);
  mode = '';
  applyMode('type');
  closePanels();
  setDrawerOpen(false);
  applyDrawerConfigToUI();
  E.scroller.classList.remove('locked');
  E.title.textContent = note.title || '';
  E.body.innerHTML = sanitize(note.html || '');
  savedRange = null;
  selId = null;
  live = null;
  E.root.hidden = false;
  document.body.classList.add('editing');
  applyNoteStyle();
  renderBg();
  renderStickers();
  updateMeta();
  updatePageUI();
  hist = []; hi = -1; textDirty = false;
  closeFind({ silent: true });
  pushHist();
  layout();
  restoreOrbPos();
  E.scroller.scrollTop = 0;
  requestRender(true);
  if (isNew) setTimeout(() => E.title.focus(), 60);
}

export async function closeEditor({ discard = false } = {}) {
  if (!note) return null;
  commitTextNow();
  const savedCopy = buildSavedNote();
  if (mode === 'draw') { animating = false; E.scroller.classList.remove('locked'); }
  const hasAnyContent = pages.some(p =>
    (p.title && p.title.trim()) ||
    ((p.html || '').replace(/<[^>]+>/g, '').replace(/\u200b/g, '').trim()) ||
    (p.strokes && p.strokes.length) ||
    (p.stickers && p.stickers.length)
  );
  const empty = discard || !hasAnyContent;
  save.cancel();
  closePanels();
  closeFind({ silent: true });
  setDrawerOpen(false);
  clearBg(E.edBg);
  if (empty) await Store.deleteNote(savedCopy.id);
  else await Store.saveNote(savedCopy);
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  note = null;
  pages = [];
  E.root.hidden = true;
  document.body.classList.remove('editing');
  E.body.innerHTML = '';
  E.stickers.innerHTML = '';
  return empty ? null : savedCopy;
}

/* ====================================================================== */
/* top-down wooden drawer & simple mode                                   */
/* ====================================================================== */

function mountDrawer() {
  const cfg = Drawer.getDrawerConfig();
  E.dwMount.innerHTML = Drawer.renderDrawerHtml(cfg);
  bindDrawerGestures();
  applyDrawerConfigToUI();
}

function applyDrawerConfigToUI() {
  const cfg = Drawer.getDrawerConfig();
  E.root.dataset.simple = cfg.simpleMode ? '1' : '0';
  E.dwMount.hidden = !!cfg.simpleMode;
  E.simpleMoreBtn.hidden = !cfg.simpleMode;
  E.orbSimpleTray.hidden = !cfg.simpleMode || !simpleExpanded;
  E.actionOrb.classList.toggle('is-simple', !!cfg.simpleMode);
  E.actionOrb.classList.toggle('expanded', !!(cfg.simpleMode && simpleExpanded));
  if (cfg.simpleMode) setDrawerOpen(false);
  updateMeta();
  updateColorDot();
  requestAnimationFrame(() => clampOrbToViewport());
}

function setDrawerOpen(open) {
  dwOpen = !!open;
  const dock = $('#dwDock');
  if (!dock) return;
  dock.dataset.open = dwOpen ? '1' : '0';
  const body = $('#dwBody');
  if (body) body.style.transform = '';
  const hint = $('#dwHintLbl');
  if (hint) hint.textContent = dwOpen ? 'Slide down to close' : 'Pull up drawer';
}

function bindDrawerGestures() {
  const dock = $('#dwDock');
  const handle = $('#dwHandle');
  const scrim = $('#dwScrim');
  const body = $('#dwBody');
  const closeBtn = $('#dwCloseBtn');
  if (!dock || !handle || !body) return;

  let dragging = false, sy = 0, moved = false, startOpen = false;

  handle.addEventListener('pointerdown', e => {
    if (mode !== 'type') return;
    dragging = true;
    moved = false;
    sy = e.clientY;
    startOpen = dwOpen;
    try { handle.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    body.classList.add('dragging');
  });

  handle.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dy = e.clientY - sy;
    if (Math.abs(dy) > 6) moved = true;
    if (!startOpen) {
      const pull = clamp(-dy, 0, 260);
      body.style.transform = `translateY(${-pull * 0.45}px)`;
    } else {
      const push = clamp(dy, 0, 260);
      body.style.transform = `translateY(${push * 0.7}px)`;
    }
  });

  const endDrag = e => {
    if (!dragging) return;
    dragging = false;
    body.classList.remove('dragging');
    const dy = e.clientY - sy;
    body.style.transform = '';
    if (!moved) {
      setDrawerOpen(!dwOpen);
      return;
    }
    if (!startOpen && dy < -30) setDrawerOpen(true);
    else if (startOpen && dy > 36) setDrawerOpen(false);
    else setDrawerOpen(startOpen);
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);

  if (scrim) scrim.addEventListener('click', () => setDrawerOpen(false));
  if (closeBtn) closeBtn.addEventListener('click', () => setDrawerOpen(false));

  dock.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'customizeDrawer') {
      setDrawerOpen(false);
      Drawer.openDrawerCustomizeSheet(() => mountDrawer());
      return;
    }
    setDrawerOpen(false);
    runToolAction(act);
  });
}

/* ====================================================================== */
/* draggable tall vertical oval (keyboard covers it naturally at bottom!) */
/* ====================================================================== */

function restoreOrbPos() {
  const saved = Store.getKv('actionOvalPos', null);
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    orbPos = { x: saved.x, y: saved.y };
  } else {
    orbPos = { x: Math.max(12, innerWidth - 78), y: Math.max(100, fullViewportH - 280) };
  }
  applyOrbPos();
  clampOrbToViewport();
}

function applyOrbPos() {
  if (!orbPos || !E.actionOrb) return;
  E.actionOrb.style.left = `${Math.round(orbPos.x)}px`;
  E.actionOrb.style.top = `${Math.round(orbPos.y)}px`;
}

// Clamps against fullViewportH (NOT the shrunk keyboard height!) so when the user puts
// the oval near the bottom, the on-screen keyboard naturally covers it instead of pushing it up.
function clampOrbToViewport(size) {
  if (!E.actionOrb || !orbPos) return;
  const r = size && size.h ? { width: size.w, height: size.h } : E.actionOrb.getBoundingClientRect();
  const w = r.width || 62, h = r.height || 176;
  const pad = 8;
  const maxH = Math.max(fullViewportH, innerHeight);
  orbPos.x = clamp(orbPos.x, pad, Math.max(pad, innerWidth - w - pad));
  orbPos.y = clamp(orbPos.y, 56, Math.max(56, maxH - h - pad));
  applyOrbPos();
}

function bindActionOval() {
  const orb = E.actionOrb, core = E.orbCore;
  let drag = null;

  orb.addEventListener('pointerdown', e => {
    if (drag) return;
    const r = orb.getBoundingClientRect();
    // Opened out on a small screen it can be taller than fits: then the grip moves it and the rest scrolls.
    const scrolls = core.scrollHeight > core.clientHeight + 4 && !e.target.closest('.oval-grip');
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, w: r.width, h: r.height, top: core.scrollTop, scrolls, moved: false };
  });

  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 7) return;
      drag.moved = true;
      if (Math.abs(dx) > Math.abs(dy) * 1.4) drag.scrolls = false;   // sideways always means "move it"
      if (!drag.scrolls) orb.classList.add('grabbing');
    }
    if (drag.scrolls) { core.scrollTop = drag.top - dy; return; }
    orbPos = { x: drag.ox + dx, y: drag.oy + dy };
    clampOrbToViewport(drag);
  });

  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    orb.classList.remove('grabbing');
    if (drag.moved) {
      if (!drag.scrolls) Store.setKv('actionOvalPos', orbPos);
      orb._justDragged = performance.now();
    }
    drag = null;
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  orb.addEventListener('click', e => {
    if (orb._justDragged && performance.now() - orb._justDragged < 240) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.target.closest('#simpleMoreBtn')) {
      simpleExpanded = !simpleExpanded;
      applyDrawerConfigToUI();
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    runToolAction(b.dataset.act);
  });
}

async function toggleNoteLock() {
  if (!note) return;
  if (Lock.isItemLocked(note)) {
    const res = await Lock.promptUnlockItem(note, 'note');
    if (!res || !res.unlocked) return;
    Object.assign(note, Lock.NO_LOCK);
    changed({ hist: false });
    UI.toast('Padlock removed from note');
  } else {
    const h = await Lock.promptSetItemLock(note.title || 'this note');
    if (!h) return;
    Object.assign(note, h);
    Lock.markUnlocked(note.id);
    changed({ hist: false });
    UI.toast('Note locked with padlock');
  }
}

function runToolAction(a) {
  if (a === 'undo') return undo();
  if (a === 'redo') return redo();
  if (a === 'fmt') return togglePanel('fmt');
  if (a === 'color') return togglePanel('color');
  if (a === 'draw') return setMode('draw');
  if (a === 'exit') return setMode('type');
  if (a === 'done') {
    if (mode !== 'type') { setMode('type'); return; }
    closePanels();
    blurText();
    commitTextNow();
    save.flush();
    UI.toast('Saved');
    return;
  }
  if (a === 'bg') { closePanels(); blurText(); bgSheet(); return; }
  if (a === 'stickers') { closePanels(); blurText(); stickerSheet(); return; }
  if (a === 'photo') { E.photoIn.click(); return; }
  if (a === 'pin') {
    note.pinned = !note.pinned;
    changed({ hist: false });
    UI.toast(note.pinned ? 'Pinned to the top' : 'Unpinned');
    return;
  }
  if (a === 'date') { closePanels(); dateSheet(); return; }
  if (a === 'addPage') { closePanels(); addExtraPage(); return; }
  if (a === 'lock') { closePanels(); blurText(); toggleNoteLock(); return; }
  if (a === 'details') { closePanels(); detailsSheet(); return; }
}

/* ====================================================================== */
/* Note Details Sheet (Word count, Char count, Created, Edited, Stats)    */
/* ====================================================================== */

function countStats(str) {
  const clean = (str || '').replace(/\u200b/g, '').trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
  const chars = clean.length;
  const charsNoSpace = clean.replace(/\s+/g, '').length;
  return { words, chars, charsNoSpace };
}

function fmtDateFull(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function detailsSheet() {
  blurText();
  commitCurrentPage();
  const pageTexts = pages.map(p => [p.title || '', textOf(p.html || '')].filter(Boolean).join(' '));
  const total = countStats(pageTexts.join(' '));
  const cur = countStats(pageTexts[pageIdx] || '');
  const totalStrokes = pages.reduce((a, p) => a + (p.strokes ? p.strokes.length : 0), 0);
  const totalStickers = pages.reduce((a, p) => a + (p.stickers ? p.stickers.length : 0), 0);
  const readMin = Math.max(1, Math.ceil(total.words / 200));
  const folder = Store.folderById(note.folderId);

  UI.openSheet({
    title: 'Note Details',
    html: `<div class="det-grid">
      <div class="det-stat"><b>${total.words.toLocaleString()}</b><span>Words</span></div>
      <div class="det-stat"><b>${total.chars.toLocaleString()}</b><span>Characters</span></div>
      <div class="det-stat"><b>${total.charsNoSpace.toLocaleString()}</b><span>No spaces</span></div>
      <div class="det-stat"><b>${pages.length}</b><span>${pages.length === 1 ? 'Page' : 'Pages'}</span></div>
    </div>
    ${pages.length > 1 ? `<p class="det-sub">Current page (${pageIdx + 1}/${pages.length}): <b>${cur.words}</b> words · <b>${cur.chars}</b> characters</p>` : ''}
    <div class="det-list">
      <div><span>Date created</span><b>${esc(fmtDateFull(note.created))}</b></div>
      <div><span>Last edited</span><b>${esc(fmtDateFull(note.updated))}</b></div>
      <div><span>Reading time</span><b>${total.words ? `~${readMin} min` : '< 1 min'}</b></div>
      <div><span>Drawings &amp; stickers</span><b>${totalStrokes} stroke${totalStrokes === 1 ? '' : 's'} · ${totalStickers} sticker${totalStickers === 1 ? '' : 's'}</b></div>
      <div><span>Group / Notebook</span><b>${folder ? esc(folder.name) : 'Loose note'}</b></div>
      <div><span>Linked calendar date</span><b>${note.date ? esc(fmtShort(note.date)) : 'Not linked'}</b></div>
      <div><span>Padlock</span><b>${Lock.isItemLocked(note) ? 'Locked' : 'Unlocked'}</b></div>
    </div>`,
  });
}

/* ====================================================================== */
/* layout & view transforms                                               */
/* ====================================================================== */

function layout() {
  const vw = innerWidth;
  s0 = Math.min(vw / PAGE_W, 1.3);
  offX = (vw - PAGE_W * s0) / 2;
  E.world.style.setProperty('--s0', s0);
  E.world.style.setProperty('--inv', 1 / s0);
  E.body.style.minHeight = `${Math.max(160, (fullViewportH - 230) / s0)}px`;
  safeTop = parseFloat(getComputedStyle(E.sizer).marginTop) || 0;
  resizeCanvas();
  measure();
  setWorld();
  requestRender(true);
}

function resizeCanvas() {
  dpr = Math.min(devicePixelRatio || 1, 2.5);
  cw = innerWidth; ch = innerHeight;
  for (const c of [E.ink, cache]) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); }
}

function measure() {
  if (!note) return;
  let m = E.page.offsetHeight + 40;
  m = Math.max(m, Ink.maxY(note.strokes) + 220);
  for (const s of note.stickers) m = Math.max(m, s.y + Math.max(s.w, s.h) / 2 + 140);
  pageH = Math.max(m, fullViewportH / s0);
  E.world.style.height = `${pageH}px`;
  E.sizer.style.height = `${pageH * s0 + 140}px`;
}

let safeTop = 0;
const textView = () => ({ z: s0, r: 0, x: offX, y: safeTop - E.scroller.scrollTop });
const curView = () => (mode === 'draw' || animating ? view : textView());
const matrix = v => { const c = Math.cos(v.r) * v.z, s = Math.sin(v.r) * v.z; return `matrix(${c},${s},${-s},${c},${v.x},${v.y})`; };

function setWorld() {
  E.world.style.transform = mode === 'draw' || animating ? matrix({ ...view, y: view.y - safeTop }) : matrix({ z: s0, r: 0, x: offX, y: 0 });
}

function viewChanged() {
  view.r = Math.atan2(Math.sin(view.r), Math.cos(view.r));
  setWorld();
  requestRender(true);
  updateHud();
  updateSizeLabel();
}

function requestRender(dirty) {
  if (dirty) inkDirty = true;
  if (!raf) raf = requestAnimationFrame(frame);
}

function frame() {
  raf = 0;
  if (!note) return;
  const v = curView();
  if (inkDirty) { Ink.render(cctx, note.strokes, v, dpr, cw, ch); inkDirty = false; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, E.ink.width, E.ink.height);
  ctx.drawImage(cache, 0, 0);
  if (live) {
    Ink.applyView(ctx, v, dpr);
    Ink.drawStroke(ctx, live, true);
  }
  if (ring && mode === 'draw') {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const r = Math.max(2, pen.sizes[pen.tool] / 2);
    ctx.beginPath(); ctx.arc(ring.x, ring.y, r + 1, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
  }
}

function animateView(to, ms, done) {
  const from = { ...view };
  const cx = cw / 2, cy = ch / 2;
  const pf = Ink.toPage(from, cx, cy), pt = Ink.toPage(to, cx, cy);
  let dr = to.r - from.r;
  dr = Math.atan2(Math.sin(dr), Math.cos(dr));
  const t0 = performance.now();
  const step = now => {
    let t = Math.min(1, (now - t0) / ms);
    t = 1 - (1 - t) ** 3;
    const z = from.z * Math.pow(to.z / from.z, t), r = from.r + dr * t;
    const px = pf[0] + (pt[0] - pf[0]) * t, py = pf[1] + (pt[1] - pf[1]) * t;
    const c = Math.cos(r) * z, s = Math.sin(r) * z;
    view = { z, r, x: cx - (c * px - s * py), y: cy - (s * px + c * py) };
    if (t < 1) { viewChanged(); requestAnimationFrame(step); } else { view = { ...to }; viewChanged(); done && done(); }
  };
  requestAnimationFrame(step);
}

// Intentionally do NOT move or clamp #actionOrb on keyboard open so the keyboard covers it cleanly!
function onViewport() {
  const vv = visualViewport;
  const kb = Math.max(0, fullViewportH - vv.height - vv.offsetTop);
  E.root.style.setProperty('--kb', `${kb}px`);
  const kbOpen = kb > 90;
  E.root.classList.toggle('kb-open', kbOpen);
  if (kbOpen && dwOpen) setDrawerOpen(false);
}

/* ====================================================================== */
/* modes                                                                  */
/* ====================================================================== */

function applyMode(m) {
  mode = m;
  E.root.dataset.mode = m;
  const editable = m === 'type';
  E.body.contentEditable = editable ? 'true' : 'false';
  E.title.contentEditable = editable ? 'true' : 'false';
  if (m !== 'arrange') select(null);
  if (m !== 'type') setDrawerOpen(false);
  ring = null;
  updateDrawUI();
}

function setMode(m) {
  if (m === mode || animating) return;
  closePanels();
  if (m !== 'type' && findOpen) closeFind();
  if (mode === 'draw') return leaveDraw(m);
  if (m === 'draw') return enterDraw();
  if (m !== 'type') blurText();
  applyMode(m);
}

function enterDraw() {
  blurText();
  commitTextNow();
  const st = E.scroller.scrollTop;
  view = { z: s0, r: 0, x: offX, y: safeTop - st };
  E.scroller.classList.add('locked');
  E.scroller.scrollTop = 0;
  const light = E.root.dataset.ui === 'light';
  for (const t of ['pen', 'marker']) {
    const c = String(pen.colors[t]).toLowerCase();
    if (light && c === '#ffffff') pen.colors[t] = '#1b1b1b';
    if (!light && c === '#1b1b1b') pen.colors[t] = '#ffffff';
  }
  applyMode('draw');
  viewChanged();
}

function leaveDraw(next) {
  live = null;
  ring = null;
  measure();
  const p = Ink.toPage(view, cw / 2, ch / 2);
  const maxS = Math.max(0, pageH * s0 + 140 - ch);
  const st = clamp(p[1] * s0 + safeTop - ch / 2, 0, maxS);
  const to = { z: s0, r: 0, x: offX, y: safeTop - st };
  animating = true;
  animateView(to, 280, () => {
    animating = false;
    E.scroller.classList.remove('locked');
    applyMode(next);
    setWorld();
    E.scroller.scrollTop = st;
    requestRender(true);
  });
}

function blurText() {
  const a = document.activeElement;
  if (a === E.body || a === E.title) a.blur();
  const s = getSelection();
  if (s.rangeCount && (E.body.contains(s.anchorNode) || E.title.contains(s.anchorNode))) s.removeAllRanges();
  savedRange = null;
}

/* ====================================================================== */
/* history & saving                                                       */
/* ====================================================================== */

const snap = () => ({
  pageIdx,
  title: note.title,
  html: note.html,
  strokes: note.strokes,
  stickers: note.stickers,
  bg: note.bg,
  style: note.style,
});

function pushHist() {
  hist = hist.slice(0, hi + 1);
  hist.push(snap());
  if (hist.length > 150) hist.shift();
  hi = hist.length - 1;
  updUndo();
}

function commitTextNow() {
  if (textDirty) { textDirty = false; textCommit.cancel(); pushHist(); }
}

function changed(opts = {}) {
  note.updated = Date.now();
  commitCurrentPage();
  updateMeta();
  save();
  if (opts.hist !== false) { commitTextNow(); pushHist(); }
  if (opts.measure) measure();
}

function undo() {
  commitTextNow();
  if (hi <= 0) return;
  hi--;
  restore(hist[hi]);
}
function redo() {
  if (hi >= hist.length - 1) return;
  hi++;
  restore(hist[hi]);
}

function restore(s) {
  if (Number.isFinite(s.pageIdx) && s.pageIdx !== pageIdx && s.pageIdx < pages.length) {
    pageIdx = s.pageIdx;
    updatePageUI();
  }
  const before = caretInfo();
  note.title = s.title;
  if (E.title.textContent !== s.title) E.title.textContent = s.title;
  note.html = s.html;
  if (E.body.innerHTML !== s.html) E.body.innerHTML = s.html;
  placeCaretAfterRestore(before);
  const bgChanged = note.bg !== s.bg;
  note.strokes = s.strokes;
  note.stickers = s.stickers;
  note.bg = s.bg;
  note.style = s.style;
  commitCurrentPage();
  if (selId && !note.stickers.some(x => x.id === selId)) select(null);
  applyNoteStyle();
  if (bgChanged) renderBg();
  renderStickers();
  requestRender(true);
  note.updated = Date.now();
  updateMeta();
  save();
  measure();
  updUndo();
  if (findOpen) refreshFind();
}

// Undo/redo replace the page's text, which would drop the caret at the start.
// Instead, note where it was, and afterwards put it where the undone change happened.
function caretInfo() {
  const a = document.activeElement;
  const field = a === E.body || a === E.title ? a : null;
  const info = { field, body: TP.flatten(E.body).text, title: TP.flatten(E.title).text, k: 0 };
  const sel = getSelection();
  if (field && sel.rangeCount && field.contains(sel.anchorNode)) {
    info.k = TP.offsetOf(TP.flatten(field), sel.anchorNode, sel.anchorOffset);
  }
  return info;
}

function placeCaretAfterRestore(before) {
  const body = TP.flatten(E.body), title = TP.flatten(E.title);
  let field = null, flat = null, k = 0;
  if (body.text !== before.body) { field = E.body; flat = body; k = TP.changeEnd(before.body, body.text); }
  else if (title.text !== before.title) { field = E.title; flat = title; k = TP.changeEnd(before.title, title.text); }
  else if (before.field) { field = before.field; flat = field === E.body ? body : title; k = Math.min(before.k, flat.text.length); }
  if (!field) return;
  const r = TP.rangeFor(flat, k, k);
  if (before.field) {
    // The keyboard is up: keep typing right where the change was.
    if (document.activeElement !== field) field.focus({ preventScroll: true });
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    if (field === E.body) savedRange = r.cloneRange();
  }
  if (mode === 'type') revealRange(r, { onlyIfHidden: true });
}

// Scroll the note so a piece of text is comfortably on screen (not under the top bar or keyboard).
function revealRange(r, { onlyIfHidden = false, smooth = false } = {}) {
  let rect = r.getBoundingClientRect();
  if (!rect.height && !rect.width) {
    const n = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    if (n) rect = n.getBoundingClientRect();
  }
  const visH = window.visualViewport ? visualViewport.height : innerHeight;
  const topSafe = (findOpen ? 120 : 72), bottomSafe = visH - 90;
  if (onlyIfHidden && rect.top >= topSafe && rect.bottom <= bottomSafe) return;
  const target = Math.max(topSafe + 10, visH * 0.32);
  const top = E.scroller.scrollTop + rect.top - target;
  E.scroller.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
}

/* ====================================================================== */
/* find in note                                                           */
/* ====================================================================== */

let findJumping = false;
const FIND_ALL = 'cozy-find', FIND_CUR = 'cozy-find-cur';
const canHighlight = () => typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight === 'function';
const refreshFindSoon = debounce(() => refreshFind(), 250);

function bindFind() {
  const search = debounce(() => { findQuery = E.findIn.value; refreshFind({ jump: true }); }, 120);
  // A new search lands on the first match from here; the arrows then step from it.
  const step = d => {
    if (E.findIn.value !== findQuery) { search.flush(); return; }
    stepFind(d);
  };
  E.findIn.addEventListener('input', search);
  E.findIn.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFind(); }
  });
  E.findPrev.addEventListener('click', () => step(-1));
  E.findNext.addEventListener('click', () => step(1));
  E.findClose.addEventListener('click', () => closeFind());
  // Android's back button closes the find bar first.
  addEventListener('popstate', () => {
    if (findOpen && !(history.state && history.state.findBar)) closeFind({ fromPop: true });
  });
}

function openFind() {
  if (!note) return;
  if (mode !== 'type') setMode('type');
  closePanels();
  const sel = getSelection();
  const picked = sel.rangeCount && !sel.isCollapsed && (E.body.contains(sel.anchorNode) || E.title.contains(sel.anchorNode))
    ? sel.toString().trim() : '';
  if (picked && picked.length <= 80 && !picked.includes('\n')) E.findIn.value = picked;
  if (!findOpen) {
    findOpen = true;
    E.findBar.hidden = false;
    E.root.dataset.find = '1';
    history.pushState({ ...(history.state || {}), findBar: 1 }, '');
  }
  findQuery = E.findIn.value;
  E.findIn.focus();
  E.findIn.select();
  refreshFind({ jump: true });
}

function closeFind({ silent = false, fromPop = false } = {}) {
  if (!findOpen) return Promise.resolve();
  findOpen = false;
  E.findBar.hidden = true;
  delete E.root.dataset.find;
  refreshFindSoon.cancel();
  findMatches = [];
  findCur = -1;
  if (canHighlight()) { CSS.highlights.delete(FIND_ALL); CSS.highlights.delete(FIND_CUR); }
  if (document.activeElement === E.findIn) E.findIn.blur();
  if (silent || fromPop || !(history.state && history.state.findBar)) return Promise.resolve();
  return new Promise(res => {
    let done = false;
    const finish = () => { if (done) return; done = true; removeEventListener('popstate', finish); res(); };
    addEventListener('popstate', finish);
    setTimeout(finish, 400);
    history.back();
  });
}

function pageTextBox(value, isHtml) {
  const d = document.createElement('div');
  if (isHtml) d.innerHTML = sanitize(value || ''); else d.textContent = value || '';
  return d;
}

// Search every page of the note (title and text). jump: go to the first match from where you are.
function refreshFind({ jump = false } = {}) {
  if (!findOpen || !note) return;
  commitCurrentPage();
  const prev = findMatches[findCur];
  findMatches = [];
  if (findQuery.trim()) {
    pages.forEach((p, i) => {
      const here = i === pageIdx;
      const t = TP.flatten(here ? E.title : pageTextBox(p.title, false)).text;
      const b = TP.flatten(here ? E.body : pageTextBox(p.html, true)).text;
      for (const [x, y] of TP.findAll(t, findQuery)) findMatches.push({ page: i, field: 'title', a: x, b: y });
      for (const [x, y] of TP.findAll(b, findQuery)) findMatches.push({ page: i, field: 'body', a: x, b: y });
    });
  }
  if (!findMatches.length) findCur = -1;
  else if (jump || !prev) findCur = firstMatchFromHere();
  else {
    // Still typing in the note: stay on the same match (or the next one).
    const key = m => m.page * 1e9 + (m.field === 'body' ? 5e8 : 0) + m.a;
    const i = findMatches.findIndex(m => key(m) >= key(prev));
    findCur = i >= 0 ? i : findMatches.length - 1;
  }
  paintFind();
  if (jump && findCur >= 0) gotoMatch(findCur, { smooth: true });
}

// The first match on screen or below it, on this page; else on a later page; else the first.
function firstMatchFromHere() {
  const rs = pageMatchRanges();
  const onScreen = rs.find(([, r]) => r.getBoundingClientRect().bottom >= 110);
  if (onScreen) return onScreen[0];
  if (rs.length) return rs[0][0];
  const later = findMatches.findIndex(m => m.page > pageIdx);
  return later >= 0 ? later : 0;
}

// [matchIndex, Range] for the matches on the page being shown.
function pageMatchRanges() {
  const ft = TP.flatten(E.title), fb = TP.flatten(E.body);
  const out = [];
  findMatches.forEach((m, i) => {
    if (m.page !== pageIdx) return;
    try { out.push([i, TP.rangeFor(m.field === 'title' ? ft : fb, m.a, m.b)]); } catch { /* text changed under it */ }
  });
  return out;
}

function paintFind() {
  const n = findMatches.length, q = findQuery.trim();
  E.findCount.textContent = q ? `${n ? findCur + 1 : 0}/${n}` : '';
  E.findBar.classList.toggle('none', !!q && !n);
  E.findPrev.disabled = E.findNext.disabled = n === 0;
  if (!canHighlight()) return;
  const all = new Highlight(), cur = new Highlight();
  for (const [i, r] of pageMatchRanges()) (i === findCur ? cur : all).add(r);
  CSS.highlights.set(FIND_ALL, all);
  CSS.highlights.set(FIND_CUR, cur);
}

function stepFind(d) {
  const n = findMatches.length;
  if (!n) return;
  findCur = ((findCur < 0 ? (d > 0 ? -1 : 0) : findCur) + d + n) % n;
  gotoMatch(findCur, { smooth: true });
}

function gotoMatch(i, { smooth = false } = {}) {
  const m = findMatches[i];
  if (!m) return;
  let samePage = true;
  if (m.page !== pageIdx) {
    samePage = false;
    commitTextNow();
    findJumping = true;
    loadPageIntoDom(m.page, { animateDir: m.page > pageIdx ? 1 : -1 });
    findJumping = false;
  }
  paintFind();
  const hit = pageMatchRanges().find(([j]) => j === i);
  if (hit) revealRange(hit[1], { smooth: smooth && samePage });
}

function updUndo() {
  for (const b of $$('[data-act="undo"]', E.root)) b.disabled = hi <= 0 && !textDirty;
  for (const b of $$('[data-act="redo"]', E.root)) b.disabled = hi >= hist.length - 1;
}

/* ====================================================================== */
/* meta row, background, note style                                       */
/* ====================================================================== */

function updateMeta() {
  if (!note) return;
  E.edited.textContent = `Edited: ${fmtEdited(note.updated)}`;
  if (note.date) {
    E.datePill.hidden = false;
    E.datePill.querySelector('span').textContent = fmtShort(note.date);
  } else {
    E.datePill.hidden = true;
  }

  const dwPin = E.dwMount.querySelector('[data-act="pin"]');
  if (dwPin) dwPin.classList.toggle('is-active', !!note.pinned);
  const dwPinLbl = E.dwMount.querySelector('#dwPinLbl');
  if (dwPinLbl) dwPinLbl.textContent = note.pinned ? 'Pinned' : 'Pin';

  const dwDateLbl = E.dwMount.querySelector('#dwDateLbl');
  if (dwDateLbl) dwDateLbl.textContent = note.date ? fmtShort(note.date) : 'Link';

  const locked = Lock.isItemLocked(note);
  const dwLock = E.dwMount.querySelector('[data-act="lock"]');
  if (dwLock) dwLock.classList.toggle('is-active', locked);
  const dwLockLbl = E.dwMount.querySelector('#dwLockLbl');
  if (dwLockLbl) dwLockLbl.textContent = locked ? 'Locked' : 'Lock';

  if (E.simplePinBtn) E.simplePinBtn.classList.toggle('on', !!note.pinned);
  if (E.simpleDateBtn) E.simpleDateBtn.classList.toggle('on', !!note.date);
  if (E.simpleLockBtn) E.simpleLockBtn.classList.toggle('on', locked);
}

function renderBg() {
  const bg = note.bg || { id: 'forest-canopy' };
  const def = paintBg(E.edBg, bg, { photoUrl: bg.blob ? Store.blobUrlSync(bg.blob) : '' });
  E.root.dataset.ui = def.ui;
  E.world.style.background = def.page || '';
  E.world.classList.toggle('paper', !!def.page);
  E.root.classList.toggle('on-pixel', !!def.pixel);
  E.page.style.setProperty('--ink', def.ink);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = def.ui === 'light' ? '#efe6d6' : '#0b0a09';
}

function applyNoteStyle() {
  const st = note.style || {};
  E.page.style.setProperty('--nf', st.fontFamily || FONTS[0].css);
  E.page.style.setProperty('--ns', `${st.fontSize || BASE_SIZE}px`);
  E.page.style.setProperty('--ts', `${Math.max(24, Math.round((st.fontSize || BASE_SIZE) * 1.55))}px`);
  if (st.color) E.page.style.setProperty('--nc', st.color); else E.page.style.removeProperty('--nc');
}

/* ====================================================================== */
/* text                                                                   */
/* ====================================================================== */

function bindText() {
  try { document.execCommand('defaultParagraphSeparator', false, 'div'); } catch { /* ignore */ }

  E.body.addEventListener('input', () => {
    if (E.body.innerHTML === '<br>') E.body.innerHTML = '';
    note.html = E.body.innerHTML;
    textDirty = true;
    textCommit();
    changed({ hist: false });
    updUndo();
    if (findOpen) refreshFindSoon();
  });
  E.title.addEventListener('input', () => {
    if (E.title.innerHTML === '<br>') E.title.innerHTML = '';
    note.title = E.title.textContent;
    textDirty = true;
    textCommit();
    changed({ hist: false });
    updUndo();
    if (findOpen) refreshFindSoon();
  });
  E.title.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); caretTo(E.body, false); }
  });
  for (const el of [E.title, E.body]) {
    el.addEventListener('paste', e => {
      e.preventDefault();
      const t = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, el === E.title ? t.replace(/\s*\n\s*/g, ' ') : t);
    });
    el.addEventListener('beforeinput', e => {
      if (e.inputType === 'historyUndo') { e.preventDefault(); undo(); }
      if (e.inputType === 'historyRedo') { e.preventDefault(); redo(); }
    });
    el.addEventListener('focus', () => { if (panel === 'fmt') syncFmtPanel(); });
  }
  E.scroller.addEventListener('click', e => {
    if (mode !== 'type') return;
    const t = e.target;
    if (t === E.scroller || t === E.sizer || t === E.world || t === E.page || t === E.stickers) caretTo(E.body, true);
  });
  E.scroller.addEventListener('scroll', () => { if (mode !== 'draw') requestRender(true); }, { passive: true });
  E.datePill.addEventListener('click', dateSheet);
}

function caretTo(el, end) {
  el.focus({ preventScroll: !end });
  const r = document.createRange();
  r.selectNodeContents(el);
  r.collapse(!end);
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
}

function onSelChange() {
  if (!note || mode !== 'type') return;
  const s = getSelection();
  if (!s.rangeCount) return;
  const r = s.getRangeAt(0);
  if (E.body.contains(r.commonAncestorContainer)) {
    savedRange = r.cloneRange();
    updateColorDot();
    if (panel === 'fmt') syncFmtPanel();
  }
}

function workRange() {
  const s = getSelection();
  if (s.rangeCount) {
    const r = s.getRangeAt(0);
    if (E.body.contains(r.commonAncestorContainer)) return r;
  }
  if (savedRange && E.body.contains(savedRange.commonAncestorContainer)) return savedRange;
  return null;
}

function setRange(r) {
  savedRange = r.cloneRange();
  if (document.activeElement === E.body) {
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }
}

function styledElAt(r) {
  let n = r ? r.startContainer : null;
  if (n && n.nodeType === 1 && n.childNodes[r.startOffset]) n = n.childNodes[r.startOffset];
  if (n && n.nodeType === 3) n = n.parentElement;
  return n && E.body.contains(n) ? n : E.body;
}

function applyInline(range, prop, value) {
  if (range.collapsed) {
    let n = range.startContainer, span = null;
    if (n.nodeType === 3 && n.data === '\u200b' && n.parentElement.tagName === 'SPAN') span = n.parentElement;
    if (!span) {
      span = document.createElement('span');
      span.textContent = '\u200b';
      range.insertNode(span);
    }
    span.style[prop] = value;
    const r = document.createRange();
    r.setStart(span.firstChild, span.firstChild.length);
    r.collapse(true);
    setRange(r);
    return;
  }
  const nodes = [];
  const root = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentNode : range.commonAncestorContainer;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) if (range.intersectsNode(t)) nodes.push(t);
  if (root.nodeType === 3 && range.intersectsNode(root)) nodes.push(root);
  const { startContainer: sc, startOffset: so, endContainer: ec, endOffset: eo } = range;
  let first = null, last = null;
  for (let t of nodes) {
    const start = t === sc ? so : 0;
    const end = t === ec ? eo : t.length;
    if (start >= end) continue;
    if (!t.data.trim() && t.parentNode === E.body) continue;
    if (end < t.length) t.splitText(end);
    if (start > 0) t = t.splitText(start);
    let span = t.parentNode;
    if (!(span.tagName === 'SPAN' && span.childNodes.length === 1 && span !== E.body)) {
      span = document.createElement('span');
      t.replaceWith(span);
      span.append(t);
    }
    span.style[prop] = value;
    for (const inner of span.querySelectorAll('[style]')) inner.style[prop] = '';
    first = first || span;
    last = span;
  }
  if (first) {
    const r = document.createRange();
    r.setStartBefore(first);
    r.setEndAfter(last);
    setRange(r);
  }
}

function styleText(prop, value, scope) {
  const r = workRange();
  if (scope === 'note' || !r) {
    note.style = { ...note.style, [prop]: prop === 'fontSize' ? parseFloat(value) : value };
    for (const el of E.body.querySelectorAll('[style]')) {
      el.style[prop] = '';
      if (!el.getAttribute('style')) el.removeAttribute('style');
    }
    applyNoteStyle();
  } else {
    applyInline(r, prop, value);
  }
  note.html = E.body.innerHTML;
  changed({ measure: true });
  updateColorDot();
}

function execFocus(cmd) {
  const r = workRange();
  E.body.focus({ preventScroll: true });
  if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  try { document.execCommand('styleWithCSS', false, false); } catch { /* ignore */ }
  document.execCommand(cmd, false, null);
  note.html = E.body.innerHTML;
  changed({ measure: true });
}

function updateColorDot() {
  if (!E.body) return;
  const col = getComputedStyle(styledElAt(workRange())).color;
  if (E.cdot) E.cdot.style.background = col;
  E.root.style.setProperty('--cur-color', col);
}

/* ---------- format panel ---------- */

let fontSl;
function buildFmtPanel() {
  E.fontList.innerHTML = FONTS.map((f, i) => `<button data-font="${i}" style="font-family:${esc(f.css)}"><span>Aa</span><small>${esc(f.name)}</small></button>`).join('');
  E.sizePresets.innerHTML = SIZE_PRESETS.map(s => `<button data-px="${s}">${s}</button>`).join('');
  fontSl = UI.slider(E.fontSl, {
    min: SIZE_MIN, max: SIZE_MAX, log: true, step: 1, value: BASE_SIZE,
    onInput: v => { E.sizeVal.textContent = v; },
    onChange: v => setSize(v),
  });
  E.fmtPanel.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cmd) return execFocus(b.dataset.cmd);
    if (b.dataset.scope) { fmtScope = b.dataset.scope; syncFmtPanel(); return; }
    if (b.dataset.font) { styleText('fontFamily', FONTS[+b.dataset.font].css, fmtScope); syncFmtPanel(); return; }
    if (b.dataset.px) return setSize(+b.dataset.px);
    if (b.dataset.size) {
      const cur = currentSize();
      const step = cur >= 40 ? 4 : cur >= 20 ? 2 : 1;
      return setSize(clamp(cur + (b.dataset.size === '+' ? step : -step), SIZE_MIN, SIZE_MAX));
    }
  });
}

function currentSize() {
  if (fmtScope === 'note') return note.style.fontSize || BASE_SIZE;
  return Math.round(parseFloat(getComputedStyle(styledElAt(workRange())).fontSize)) || BASE_SIZE;
}

function setSize(px) {
  styleText('fontSize', `${px}px`, fmtScope);
  syncFmtPanel();
}

function syncFmtPanel() {
  if (!workRange()) fmtScope = 'note';
  for (const b of $$('button', E.scopeSeg)) b.classList.toggle('on', b.dataset.scope === fmtScope);
  const el = fmtScope === 'note' ? E.body : styledElAt(workRange());
  const fam = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
  for (const b of $$('[data-font]', E.fontList)) {
    const f = FONTS[+b.dataset.font];
    b.classList.toggle('on', f.css.split(',')[0].replace(/["']/g, '').trim().toLowerCase() === fam);
  }
  const sz = currentSize();
  E.sizeVal.textContent = sz;
  fontSl.set(sz);
  for (const b of $$('[data-px]', E.sizePresets)) b.classList.toggle('on', +b.dataset.px === sz);
}

/* ---------- colour strip ---------- */

function buildSwatches() {
  const recent = Store.getKv('recentColors', []);
  const list = colorTarget === 'color' ? TEXT_COLORS : HIGHLIGHTS;
  const rec = colorTarget === 'color' ? recent.filter(c => !list.includes(c)).slice(0, 4) : [];
  E.swatches.innerHTML =
    rec.map(c => `<button class="sw recent" data-c="${esc(c)}" style="--c:${esc(c)}" aria-label="${esc(c)}"></button>`).join('') +
    list.map(c => `<button class="sw${c === 'transparent' ? ' none' : ''}" data-c="${c}" style="--c:${c}" aria-label="${c === 'transparent' ? 'No highlight' : c}"></button>`).join('') +
    `<button class="sw custom" data-c="custom" aria-label="Custom colour">${ic('plus')}</button>`;
}

function pickColor(c) {
  if (colorTarget === 'backgroundColor' && !workRange()) { UI.toast('Select some text to highlight'); return; }
  styleText(colorTarget, c, workRange() ? 'text' : 'note');
  if (c !== 'transparent' && colorTarget === 'color') {
    const rec = [c, ...Store.getKv('recentColors', []).filter(x => x !== c)].slice(0, 8);
    Store.setKv('recentColors', rec);
  }
}

/* ---------- panels ---------- */

function togglePanel(p) {
  panel = panel === p ? '' : p;
  E.root.dataset.panel = panel;
  if (panel === 'fmt') {
    const r = workRange();
    fmtScope = r && (!r.collapsed || document.activeElement === E.body) ? 'text' : 'note';
    syncFmtPanel();
  }
  if (panel === 'color') buildSwatches();
}
function closePanels() { panel = ''; E.root.dataset.panel = ''; }

/* ====================================================================== */
/* stickers                                                               */
/* ====================================================================== */

const stickerById2 = id => note.stickers.find(s => s.id === id);

function stkInner(s) {
  if (s.kind === 'emoji') return `<span class="emo" style="font-size:${s.h * 0.84}px;line-height:${s.h}px">${esc(s.v)}</span>`;
  const src = s.kind === 'img' ? Store.blobUrlSync(s.v) : (stickerById(s.v) || {}).src || '';
  return `<img src="${src}" alt="" draggable="false">`;
}

const stkStyle = s => `left:${s.x - s.w / 2}px;top:${s.y - s.h / 2}px;width:${s.w}px;height:${s.h}px;transform:rotate(${s.r}deg)${s.flip ? ' scaleX(-1)' : ''};z-index:${s.behind ? 1 : 3}`;

export const stickersHtml = list => [...list].sort((a, b) => (a.z || 0) - (b.z || 0))
  .map(s => `<div class="stk${s.behind ? ' behind' : ''} is-${s.kind}" data-id="${s.id}" style="${stkStyle(s)}">${stkInner(s)}</div>`).join('');

function renderStickers() {
  E.stickers.innerHTML = stickersHtml(note.stickers);
  positionSel();
}

function updateStkEl(s) {
  const el = E.stickers.querySelector(`[data-id="${s.id}"]`);
  if (!el) return;
  el.style.cssText = stkStyle(s);
  const emo = el.querySelector('.emo');
  if (emo) { emo.style.fontSize = `${s.h * 0.84}px`; emo.style.lineHeight = `${s.h}px`; }
}

function positionSel(s = selId && stickerById2(selId)) {
  if (!s) { E.sel.hidden = true; return; }
  E.sel.hidden = false;
  E.sel.style.cssText = `left:${s.x - s.w / 2}px;top:${s.y - s.h / 2}px;width:${s.w}px;height:${s.h}px;transform:rotate(${s.r}deg)`;
  E.behindBtn.classList.toggle('on', !!s.behind);
}

function select(id) {
  selId = id;
  E.root.dataset.sel = id ? '1' : '';
  for (const el of $$('.stk.selected', E.stickers)) el.classList.remove('selected');
  if (id) { const el = E.stickers.querySelector(`[data-id="${id}"]`); if (el) el.classList.add('selected'); }
  positionSel();
}

function setStickers(list, keepSel = true) {
  note.stickers = list;
  renderStickers();
  if (keepSel && selId) select(selId);
  changed({ measure: true });
}

function addSticker(fields) {
  const t = textView();
  const cy = Math.max(120, (ch * 0.42 - t.y) / s0);
  const z = note.stickers.reduce((m, s) => Math.max(m, s.z || 0), 0) + 1;
  const s = { id: uid(), x: PAGE_W / 2 + (Math.random() - 0.5) * 60, y: cy + (Math.random() - 0.5) * 40, r: 0, z, ...fields };
  setStickers([...note.stickers, s]);
  if (mode !== 'arrange') setMode('arrange');
  select(s.id);
}

function stickerAction(a) {
  const s = selId && stickerById2(selId);
  if (!s) return;
  const zs = note.stickers.map(x => x.z || 0);
  const repl = patch => setStickers(note.stickers.map(x => (x.id === s.id ? { ...x, ...patch } : x)));
  if (a === 'del') { setStickers(note.stickers.filter(x => x.id !== s.id)); select(null); }
  if (a === 'dup') {
    const c = { ...s, id: uid(), x: s.x + 24, y: s.y + 24, z: Math.max(...zs) + 1 };
    setStickers([...note.stickers, c]);
    select(c.id);
  }
  if (a === 'flip') repl({ flip: !s.flip });
  if (a === 'fwd') repl({ z: Math.max(...zs) + 1 });
  if (a === 'back') repl({ z: Math.min(...zs) - 1 });
  if (a === 'behind') { repl({ behind: !s.behind }); UI.toast(!s.behind ? 'Sticker is behind the text now' : 'Sticker is above the text now'); }
}

function bindStickers() {
  const pts = new Map();
  let g = null;

  const pageDelta = (dx, dy) => [dx / s0, dy / s0];
  const centerScreen = s => { const r = E.world.getBoundingClientRect(); return [r.left + s.x * s0, r.top + s.y * s0]; };
  const snapDeg = d => { const n = Math.round(d / 45) * 45; return Math.abs(d - n) < 4 ? n : d; };

  E.world.addEventListener('pointerdown', e => {
    if (mode === 'draw' || animating) return;
    const handle = e.target.closest('.h');
    const el = e.target.closest('.stk');
    if (g && pts.size === 1 && mode === 'arrange') {
      e.preventDefault();
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...pts.values()];
      g = { id: g.id, kind: 'pinch', s: { ...(g.cur || g.s) }, ids: [...pts.keys()], a, b };
      return;
    }
    if (!handle && !el) {
      if (mode === 'arrange' && !e.target.closest('#sel')) select(null);
      return;
    }
    e.preventDefault();
    if (mode === 'type') { blurText(); closePanels(); applyMode('arrange'); }
    if (handle && handle.classList.contains('h-del')) { stickerAction('del'); return; }
    const id = handle ? selId : el.dataset.id;
    if (!id) return;
    if (id !== selId) select(id);
    const s = stickerById2(id);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    E.scroller.classList.add('locked');
    if (handle) {
      const [cx, cy] = centerScreen(s);
      g = { id, kind: 'scale', s: { ...s }, cx, cy, vx: e.clientX - cx, vy: e.clientY - cy };
    } else {
      g = { id, kind: 'move', s: { ...s }, sx: e.clientX, sy: e.clientY };
    }
  });

  addEventListener('pointermove', e => {
    if (!g || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = { ...g.s };
    if (g.kind === 'move') {
      const [dx, dy] = pageDelta(e.clientX - g.sx, e.clientY - g.sy);
      s.x += dx; s.y += dy;
    } else if (g.kind === 'scale') {
      const vx = e.clientX - g.cx, vy = e.clientY - g.cy;
      const k = Math.hypot(vx, vy) / Math.max(1, Math.hypot(g.vx, g.vy));
      s.w = Math.max(16, g.s.w * k);
      s.h = s.w * (g.s.h / g.s.w);
      s.r = snapDeg(g.s.r + (Math.atan2(vy, vx) - Math.atan2(g.vy, g.vx)) * 180 / Math.PI);
    } else {
      const a = pts.get(g.ids[0]), b = pts.get(g.ids[1]);
      if (!a || !b) return;
      const k = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y));
      s.w = Math.max(16, g.s.w * k);
      s.h = s.w * (g.s.h / g.s.w);
      s.r = snapDeg(g.s.r + (Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(g.b.y - g.a.y, g.b.x - g.a.x)) * 180 / Math.PI);
      const [dx, dy] = pageDelta((a.x + b.x - g.a.x - g.b.x) / 2, (a.y + b.y - g.a.y - g.b.y) / 2);
      s.x += dx; s.y += dy;
    }
    g.cur = s;
    updateStkEl(s);
    positionSel(s);
  });

  const end = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!g) return;
    if (g.kind === 'pinch' && pts.size === 1) {
      const [p] = [...pts.values()];
      g = { id: g.id, kind: 'move', s: { ...(g.cur || g.s) }, sx: p.x, sy: p.y, cur: g.cur };
      return;
    }
    if (pts.size) return;
    E.scroller.classList.remove('locked');
    const cur = g.cur;
    g = null;
    if (cur) setStickers(note.stickers.map(x => (x.id === cur.id ? cur : x)));
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  E.stkBar.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) stickerAction(b.dataset.s); });
}

/* ====================================================================== */
/* drawing                                                                */
/* ====================================================================== */

const ZMIN = () => s0 * 0.3, ZMAX = () => s0 * 14;

function bindDraw() {
  const pts = new Map();
  let g = null;
  let erasing = null;
  let suppress = false;

  const startPinch = () => {
    const [ia, ib] = [...pts.keys()].filter(id => pts.get(id).type === 'touch').slice(0, 2);
    const a = pts.get(ia), b = pts.get(ib);
    g = { kind: 'pinch', ia, ib, v0: { ...view }, a: { ...a }, b: { ...b } };
  };

  const toolSizePage = () => pen.sizes[pen.tool] / view.z;
  const P = (e) => { const [x, y] = Ink.toPage(view, e.clientX, e.clientY); return [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; };
  const pressure = e => (e.pointerType === 'pen' ? clamp(e.pressure || 0.5, 0.05, 1) : 0.5);

  function begin(e) {
    const [x, y] = P(e);
    if (pen.tool === 'serase') {
      erasing = { id: e.pointerId, x, y, removed: false };
      eraseAlong(x, y, x, y);
      ring = { x: e.clientX, y: e.clientY };
      requestRender();
      return;
    }
    live = {
      id: uid(), t: pen.tool, c: pen.tool === 'erase' ? '#000' : pen.colors[pen.tool],
      w: Math.round(toolSizePage() * 1000) / 1000, pz: e.pointerType === 'pen' && pen.tool === 'pen',
      p: [x, y, pressure(e)], pid: e.pointerId, ptype: e.pointerType, t0: performance.now(),
    };
    if (pen.tool === 'erase') ring = { x: e.clientX, y: e.clientY };
    requestRender();
  }

  function extend(e) {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const [x, y] = P(ev);
      if (erasing) { eraseAlong(erasing.x, erasing.y, x, y); erasing.x = x; erasing.y = y; continue; }
      const p = live.p, n = p.length;
      if (Math.hypot(x - p[n - 3], y - p[n - 2]) < 0.7 / view.z) continue;
      p.push(x, y, pressure(ev));
    }
    if (ring) ring = { x: e.clientX, y: e.clientY };
    requestRender();
  }

  function finish(cancel) {
    if (erasing) {
      if (erasing.removed) changed({ measure: true });
      erasing = null;
      ring = null;
      requestRender();
      return;
    }
    if (!live) return;
    const s = { id: live.id, t: live.t, c: live.c, w: live.w, pz: live.pz, p: live.p };
    live = null;
    if (pen.tool === 'erase' && !hover) ring = null;
    if (!cancel) {
      note.strokes = [...note.strokes, s];
      changed({ measure: true });
    }
    requestRender(true);
  }

  function eraseAlong(x0, y0, x1, y1) {
    const r = pen.sizes.serase / 2 / view.z;
    const L = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(L / (r / 2)));
    const kill = new Set();
    for (let k = 0; k <= steps; k++) {
      const x = x0 + (x1 - x0) * (k / steps), y = y0 + (y1 - y0) * (k / steps);
      for (const id of Ink.strokesAt(note.strokes, x, y, r)) kill.add(id);
    }
    if (kill.size) {
      note.strokes = Ink.pruneErasers(note.strokes.filter(s => !kill.has(s.id)));
      erasing.removed = true;
      requestRender(true);
    }
  }

  let hover = false;
  const c = E.ink;

  c.addEventListener('pointerdown', e => {
    if (mode !== 'draw' || animating) return;
    e.preventDefault();
    try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

    if (e.pointerType === 'pen' && pen.fingerDraw && !pen.stylusSeen) {
      pen.stylusSeen = true;
      pen.fingerDraw = false;
      savePen();
      updateDrawUI();
      UI.toast('Stylus detected: fingers now pan & zoom');
    }
    if (e.pointerType === 'mouse' && e.button !== 0) {
      g = { kind: 'pan', id: e.pointerId, v0: { ...view }, sx: e.clientX, sy: e.clientY };
      return;
    }
    if (e.pointerType === 'touch') {
      const touches = [...pts.values()].filter(p => p.type === 'touch').length;
      if (touches >= 2) {
        if (live && live.ptype === 'touch') finish(performance.now() - live.t0 < 300 || live.p.length < 24);
        if (erasing) finish();
        startPinch();
        suppress = true;
        return;
      }
      if (suppress) return;
      if (!pen.fingerDraw) {
        g = { kind: 'pan', id: e.pointerId, v0: { ...view }, sx: e.clientX, sy: e.clientY };
        return;
      }
    }
    if (g || live || erasing) return;
    begin(e);
  });

  c.addEventListener('pointermove', e => {
    if (mode !== 'draw') return;
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (g && g.kind === 'pinch' && (e.pointerId === g.ia || e.pointerId === g.ib)) {
      const a = pts.get(g.ia), b = pts.get(g.ib);
      if (!a || !b) return;
      const d0 = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y), d1 = Math.hypot(b.x - a.x, b.y - a.y);
      const z = clamp(g.v0.z * (d1 / Math.max(1, d0)), ZMIN(), ZMAX());
      let r = g.v0.r;
      if (!pen.rotLock) r = snapRot(g.v0.r + Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(g.b.y - g.a.y, g.b.x - g.a.x));
      const [px, py] = Ink.toPage(g.v0, (g.a.x + g.b.x) / 2, (g.a.y + g.b.y) / 2);
      const cc = Math.cos(r) * z, ss = Math.sin(r) * z;
      view = { z, r, x: (a.x + b.x) / 2 - (cc * px - ss * py), y: (a.y + b.y) / 2 - (ss * px + cc * py) };
      viewChanged();
      return;
    }
    if (g && g.kind === 'pan' && e.pointerId === g.id) {
      view = { ...g.v0, x: g.v0.x + e.clientX - g.sx, y: g.v0.y + e.clientY - g.sy };
      viewChanged();
      return;
    }
    if ((live && live.pid === e.pointerId) || (erasing && erasing.id === e.pointerId)) { extend(e); return; }
    if (e.pointerType !== 'touch' && (pen.tool === 'erase' || pen.tool === 'serase')) {
      hover = true;
      ring = { x: e.clientX, y: e.clientY };
      requestRender();
    }
  });

  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (live && live.pid === e.pointerId) finish(e.type === 'pointercancel' && live.p.length < 4);
    if (erasing && erasing.id === e.pointerId) finish();
    if (g && (g.kind === 'pan' ? g.id === e.pointerId : (e.pointerId === g.ia || e.pointerId === g.ib))) {
      g = null;
      changedViewDone();
    }
    if (![...pts.values()].some(p => p.type === 'touch')) suppress = false;
    if (e.pointerType === 'touch') { ring = null; requestRender(); }
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !pts.size) { hover = false; ring = null; requestRender(); } });

  c.addEventListener('wheel', e => {
    if (mode !== 'draw') return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022));
    else if (e.altKey) rotateAt(e.clientX, e.clientY, (e.deltaY > 0 ? 1 : -1) * Math.PI / 36);
    else { view = { ...view, x: view.x - e.deltaX, y: view.y - e.deltaY }; viewChanged(); }
  }, { passive: false });

  E.hud.addEventListener('click', e => {
    const b = e.target.closest('[data-hud]');
    if (!b) return;
    const a = b.dataset.hud, cx = cw / 2, cy = ch / 2;
    if (a === 'rotl') rotateAt(cx, cy, -Math.PI / 12, true);
    if (a === 'rotr') rotateAt(cx, cy, Math.PI / 12, true);
    if (a === 'rot0') rotateAt(cx, cy, -view.r, true);
    if (a === 'zin') zoomAt(cx, cy, 1.25, true);
    if (a === 'zout') zoomAt(cx, cy, 0.8, true);
    if (a === 'z1') zoomAt(cx, cy, s0 / view.z, true);
    if (a === 'fit') {
      const p = Ink.toPage(view, cx, cy);
      animateView({ z: s0, r: 0, x: offX, y: cy - p[1] * s0 }, 260);
    }
    if (a === 'lock') { pen.rotLock = !pen.rotLock; savePen(); updateDrawUI(); UI.toast(pen.rotLock ? 'Rotation locked: pinch only zooms' : 'Rotation unlocked'); }
    if (a === 'finger') {
      pen.fingerDraw = !pen.fingerDraw;
      savePen();
      updateDrawUI();
      UI.toast(pen.fingerDraw ? 'One finger draws, two fingers zoom & rotate' : 'Fingers pan & zoom, stylus draws');
    }
  });
}

function changedViewDone() { updateSizeLabel(); }

function snapRot(r) {
  const q = Math.PI / 2;
  const n = Math.round(r / q) * q;
  return Math.abs(r - n) < (4 * Math.PI) / 180 ? n : r;
}

function zoomAt(sx, sy, k, anim) {
  const z = clamp(view.z * k, ZMIN(), ZMAX());
  const [px, py] = Ink.toPage(view, sx, sy);
  const c = Math.cos(view.r) * z, s = Math.sin(view.r) * z;
  const to = { z, r: view.r, x: sx - (c * px - s * py), y: sy - (s * px + c * py) };
  if (anim) animateView(to, 200); else { view = to; viewChanged(); }
}

function rotateAt(sx, sy, dr, anim) {
  const r = view.r + dr;
  const [px, py] = Ink.toPage(view, sx, sy);
  const c = Math.cos(r) * view.z, s = Math.sin(r) * view.z;
  const to = { z: view.z, r, x: sx - (c * px - s * py), y: sy - (s * px + c * py) };
  if (anim) animateView(to, 200); else { view = to; viewChanged(); }
}

/* ---------- draw panel ---------- */

let sizeSl;
function buildDrawPanel() {
  sizeSl = UI.slider(E.sizeSl, {
    min: 1, max: 90, log: true, value: pen.sizes[pen.tool],
    onInput: v => { pen.sizes[pen.tool] = Math.round(v * 10) / 10; updateSizeLabel(); },
    onChange: () => savePen(),
  });
  E.penColors.addEventListener('click', e => {
    const b = e.target.closest('[data-pc]');
    if (!b) return;
    if (b.dataset.pc === 'custom') { openColorInput(pen.colors[pen.tool], c => { pen.colors[pen.tool] = c; savePen(); updateDrawUI(); }); return; }
    pen.colors[pen.tool] = b.dataset.pc;
    savePen();
    updateDrawUI();
  });
}

function updateHud() {
  if (mode !== 'draw') return;
  let deg = Math.round((view.r * 180) / Math.PI);
  E.hudRot.textContent = `${deg}°`;
  E.hudZoom.textContent = `${Math.round((view.z / s0) * 100)}%`;
}

function updateSizeLabel() {
  if (!E.sizeLbl) return;
  const px = pen.sizes[pen.tool];
  const pg = px / (mode === 'draw' ? view.z : s0);
  E.sizeLbl.textContent = `${px < 10 ? px.toFixed(1) : Math.round(px)}px`;
  E.sizeLbl.title = `${pg.toFixed(2)} on the page at this zoom`;
  const d = Math.min(px, 34);
  E.sizeDot.style.width = E.sizeDot.style.height = `${Math.max(2, d)}px`;
  const eraser = pen.tool === 'erase' || pen.tool === 'serase';
  E.sizeDot.style.background = eraser ? 'transparent' : pen.colors[pen.tool];
  E.sizeDot.style.border = eraser ? '1.5px dashed #fff' : '0';
  E.sizeDot.style.opacity = pen.tool === 'hl' ? 0.5 : 1;
}

function updateDrawUI() {
  if (!E.penColors) return;
  for (const b of $$('[data-tool]', E.root)) b.classList.toggle('on', b.dataset.tool === pen.tool);
  const eraser = pen.tool === 'erase' || pen.tool === 'serase';
  E.drawPanel.classList.toggle('eraser', eraser);
  const cur = pen.colors[pen.tool];
  const list = PEN_COLORS.includes(cur) || eraser ? PEN_COLORS : [cur, ...PEN_COLORS];
  E.penColors.innerHTML = eraser
    ? `<span class="erase-hint">${pen.tool === 'serase' ? 'Stroke eraser: touch any line to remove the whole stroke' : 'Eraser: rub out exactly where you touch'}</span>`
    : list.map(c => `<button class="sw${c === cur ? ' on' : ''}" data-pc="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('') + `<button class="sw custom" data-pc="custom" aria-label="Custom colour">${ic('plus')}</button>`;
  if (sizeSl) sizeSl.set(pen.sizes[pen.tool]);
  E.hudFinger.classList.toggle('on', !pen.fingerDraw);
  E.hudFinger.setAttribute('aria-pressed', String(!pen.fingerDraw));
  E.hudLock.innerHTML = ic(pen.rotLock ? 'lock' : 'unlock');
  E.hudLock.classList.toggle('on', !!pen.rotLock);
  updateHud();
  updateSizeLabel();
}

function openColorInput(initial, cb) {
  const inp = E.colorIn;
  inp.value = /^#[0-9a-f]{6}$/i.test(initial) ? initial : '#ffffff';
  inp.oninput = () => cb(inp.value);
  inp.onchange = () => cb(inp.value);
  inp.click();
}

/* ====================================================================== */
/* bars                                                                   */
/* ====================================================================== */

function bindBars() {
  E.root.querySelector('.ed-bar').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tool) {
      pen.tool = b.dataset.tool;
      savePen();
      updateDrawUI();
      return;
    }
    if (b.dataset.act) runToolAction(b.dataset.act);
  });

  E.ctSeg.addEventListener('click', e => {
    const b = e.target.closest('[data-ct]');
    if (!b) return;
    colorTarget = b.dataset.ct;
    for (const x of $$('button', E.ctSeg)) x.classList.toggle('on', x === b);
    buildSwatches();
  });
  E.swatches.addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    if (b.dataset.c === 'custom') {
      const r = workRange();
      openColorInput(getComputedStyle(styledElAt(r)).color, c => { if (r) setRange(r); pickColor(c); });
      return;
    }
    pickColor(b.dataset.c);
  });

  E.edBack.addEventListener('click', async () => {
    if (findOpen) await closeFind();
    api.onBack();
  });
  E.edMore.addEventListener('click', moreSheet);
  E.edFind.addEventListener('click', () => (findOpen ? closeFind() : openFind()));

  E.photoIn.addEventListener('change', async () => {
    const f = E.photoIn.files[0];
    E.photoIn.value = '';
    if (!f) return;
    try {
      const { blob, w, h } = await Store.importImage(f);
      const id = await Store.putBlob(blob);
      const k = Math.min(260 / w, 260 / h, 1) || 1;
      const sw = Math.max(80, w * k), sh = sw * (h / w);
      addSticker({ kind: 'img', v: id, w: sw, h: sh, r: (Math.random() - 0.5) * 6 });
    } catch {
      UI.toast('Could not open that image');
    }
  });
  E.bgIn.addEventListener('change', async () => {
    const f = E.bgIn.files[0];
    E.bgIn.value = '';
    if (!f) return;
    try {
      const { blob } = await Store.importImage(f, 2000);
      const id = await Store.putBlob(blob);
      setBg({ id: 'photo', blob: id, dim: 0.3 });
      UI.closeSheet();
    } catch { UI.toast('Could not open that image'); }
  });
}

function onKey(e) {
  if (!note || UI.sheetOpen()) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (mod && e.key.toLowerCase() === 'f') { e.preventDefault(); openFind(); return; }
  if (e.key === 'Escape') {
    if (findOpen) closeFind();
    else if (dwOpen) setDrawerOpen(false);
    else if (panel) closePanels();
    else if (mode !== 'type') setMode('type');
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && mode === 'arrange' && selId) { e.preventDefault(); stickerAction('del'); }
}

/* ====================================================================== */
/* Two-Page Note Theme Sheet (Page 1: Standard · Page 2: Pixel ✨+Photo)*/
/* ====================================================================== */

function setBg(bg) {
  note.bg = bg;
  Store.setKv('lastBg', bg.id === 'photo' ? Store.getKv('lastBg', 'forest-canopy') : bg.id);
  renderBg();
  changed();
}

function bgSheet() {
  const cur = note.bg || {};
  const curDef = bgById(cur.id);
  let page = curDef.pixel || cur.id === 'photo' ? 'pixel' : 'standard';

  const s = UI.openSheet({
    title: 'Note Themes',
    cls: 'tall',
    html: `<div class="seg" id="bgTabs">
        <button data-bgtab="standard" class="${page === 'standard' ? 'on' : ''}">Standard</button>
        <button data-bgtab="pixel" class="${page === 'pixel' ? 'on' : ''}">Pixel ✨${Monetize.hasPaywall() ? ' 🔒' : ''}</button>
      </div>
      <div id="bgPaneRoot"></div>`,
  });

  const root = s.body.querySelector('#bgPaneRoot');

  const render = () => {
    const activeBg = note.bg || {};
    const locked = Monetize.hasPaywall();
    for (const b of $$('[data-bgtab]', s.body)) b.classList.toggle('on', b.dataset.bgtab === page);

    if (page === 'standard') {
      const tiles = BGS.map(b => `
        <button class="bg-tile${activeBg.id === b.id ? ' on' : ''}" data-bg="${b.id}">
          <span class="bg-prev" data-prev="${b.id}"></span>
          <small>${esc(b.name)}</small>
        </button>`).join('');
      root.innerHTML = `<div class="bg-grid" style="margin-top:12px">${tiles}</div>`;
      for (const p of $$('[data-prev]', root)) {
        paintBg(p, { id: p.dataset.prev }, { still: true, withPage: true });
      }
    } else {
      // Page 2: Pixel lit animated themes + Custom Image Import (both behind Pro paywall in Store build)
      const curPx = bgById(activeBg.id).id;   // notes from older versions map to a new wallpaper
      const tiles = PIXEL_BGS.map(b => {
        return `<button class="bg-tile${curPx === b.id ? ' on' : ''}${locked ? ' is-locked' : ''}" data-bg="${b.id}" data-pro="1">
          <span class="bg-prev bg-prev-px">
            ${pixelThumbHtml(b.id)}
            ${locked ? `<i class="pro-lock-chip">${ic('lock')}</i>` : '<i class="px-badge">LIVE</i>'}
          </span>
          <small>${esc(b.name)}</small>
        </button>`;
      }).join('');

      root.innerHTML = `
        <p class="sheet-hint">Hand-made pixel worlds that quietly move behind your note, or use your own photo.</p>
        ${locked ? `<button class="pro-banner" id="bgProBanner"><span>✨ <b>Unlock Pixel &amp; Custom Photos</b><small>One-time Google Play Pro unlock · No account needed</small></span>${ic('lock')}</button>` : ''}
        <div class="bg-grid" style="margin-top:10px">
          <button class="bg-tile photo${activeBg.id === 'photo' ? ' on' : ''}${locked ? ' is-locked' : ''}" data-bg="photo" data-pro="1">
            <span class="bg-prev" data-prev="photo">${ic('image')}${locked ? `<i class="pro-lock-chip">${ic('lock')}</i>` : ''}</span>
            <small>${activeBg.id === 'photo' ? 'Change photo' : 'Import image'}</small>
          </button>
          ${tiles}
        </div>
        ${activeBg.id === 'photo' ? '<div class="flabel">Dim photo</div><div id="dimSl"></div>' : ''}`;

      const photoPrev = root.querySelector('[data-prev="photo"]');
      if (photoPrev && activeBg.id === 'photo' && activeBg.blob) {
        paintBg(photoPrev, activeBg, { still: true, photoUrl: Store.blobUrlSync(activeBg.blob) });
      }
      const dim = root.querySelector('#dimSl');
      if (dim) {
        UI.slider(dim, {
          min: 0, max: 0.8, value: activeBg.dim ?? 0.3,
          onInput: v => { note.bg = { ...note.bg, dim: v }; renderBg(); },
          onChange: () => changed(),
        });
      }
    }
  };

  s.body.addEventListener('click', e => {
    const tab = e.target.closest('[data-bgtab]');
    if (tab) { page = tab.dataset.bgtab; render(); return; }
    if (e.target.closest('#bgProBanner')) {
      Monetize.openPaywallSheet('Pixel Themes & Custom Image Import', () => render());
      return;
    }
    const b = e.target.closest('[data-bg]');
    if (!b) return;
    const id = b.dataset.bg;
    if (b.dataset.pro === '1' && Monetize.hasPaywall()) {
      const label = id === 'photo' ? 'Custom Image Backgrounds' : 'Live Pixel Themes';
      Monetize.openPaywallSheet(label, () => {
        render();
        if (id === 'photo') E.bgIn.click();
        else setBg({ id });
      });
      return;
    }
    if (id === 'photo') { E.bgIn.click(); return; }
    setBg({ id });
    for (const t of $$('.bg-tile', root)) t.classList.toggle('on', t === b);
  });

  render();
}

function stickerSheet() {
  const emo = Object.entries(EMOJI).map(([k, list]) => `<div class="flabel">${esc(k)}</div><div class="emo-grid">${list.map(x => `<button data-emo="${x}">${x}</button>`).join('')}</div>`).join('');
  const s = UI.openSheet({
    title: 'Stickers & photos',
    cls: 'tall',
    html: `<div class="seg" id="stkTabs"><button data-pt="stk" class="on">Stickers</button><button data-pt="emo">Emoji</button><button data-pt="photo">${ic('image')} Photo</button></div>
      <div data-pane="stk" class="stk-grid">${STICKERS.map(x => `<button data-stk="${x.id}" class="${x.ar > 1 ? 'wide' : ''}"><img src="${x.src}" alt="${esc(x.id)}"></button>`).join('')}</div>
      <div data-pane="emo" hidden>${emo}</div>`,
  });
  s.body.addEventListener('click', e => {
    const t = e.target.closest('[data-pt]');
    if (t) {
      if (t.dataset.pt === 'photo') { s.close().then(() => E.photoIn.click()); return; }
      for (const b of $$('[data-pt]', s.body)) b.classList.toggle('on', b === t);
      for (const p of $$('[data-pane]', s.body)) p.hidden = p.dataset.pane !== t.dataset.pt;
      return;
    }
    const st = e.target.closest('[data-stk]');
    if (st) {
      const def = stickerById(st.dataset.stk);
      const w = def.ar > 1 ? 200 : 110;
      s.close().then(() => addSticker({ kind: 'svg', v: def.id, w, h: w / def.ar, r: (Math.random() - 0.5) * 16 }));
      return;
    }
    const em = e.target.closest('[data-emo]');
    if (em) s.close().then(() => addSticker({ kind: 'emoji', v: em.dataset.emo, w: 84, h: 84, r: (Math.random() - 0.5) * 16 }));
  });
}

function dateSheet() {
  blurText();
  let d = note.date ? parseYmd(note.date) : new Date();
  let y = d.getFullYear(), m = d.getMonth();
  const s = UI.openSheet({
    title: 'Link to a calendar date',
    html: `<div class="mini-cal">
        <div class="mc-head"><button class="icon-btn" data-nav="-1" aria-label="Previous month">${ic('chevl')}</button><b id="mcTitle"></b><button class="icon-btn" data-nav="1" aria-label="Next month">${ic('chevr')}</button></div>
        <div class="cal-dow">${dowHtml()}</div><div class="cal-grid small" id="mcGrid"></div></div>
      <div class="dlg-actions"><button class="btn ghost" data-a="none">${note.date ? 'Unlink date' : 'No date'}</button><button class="btn primary" data-a="today">Today</button></div>`,
  });
  const draw = () => {
    s.body.querySelector('#mcTitle').textContent = `${MONTHS[m]} ${y}`;
    s.body.querySelector('#mcGrid').innerHTML = monthGridHtml(y, m, { selected: note.date || '' });
  };
  draw();
  const pick = ds => {
    note.date = ds;
    changed();
    s.close();
    UI.toast(ds ? `Linked to ${fmtShort(ds)}` : 'Date unlinked');
  };
  s.body.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { m += +nav.dataset.nav; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } draw(); return; }
    const c = e.target.closest('[data-date]');
    if (c) return pick(c.dataset.date);
    const a = e.target.closest('[data-a]');
    if (a) pick(a.dataset.a === 'today' ? today() : null);
  });
}

function moreSheet() {
  blurText();
  const dwCfg = Drawer.getDrawerConfig();
  const folder = Store.folderById(note.folderId);
  const locked = Lock.isItemLocked(note);
  const s = UI.openSheet({
    title: '',
    html: `<div class="menu">
      <button data-m="find">${ic('search')}<span>Find in note</span></button>
      <button data-m="details">${ic('file')}<span>Note details (word count &amp; dates)</span></button>
      <button data-m="drawer">${ic('sliders')}<span>Desk drawer &amp; simple mode (${dwCfg.simpleMode ? 'Simple' : 'Drawer'})</span></button>
      <button data-m="lock">${ic(locked ? 'unlock' : 'lock')}<span>${locked ? 'Remove padlock' : 'Lock with a padlock'}</span></button>
      <button data-m="addPage">${ic('pagePlus')}<span>Add extra page (${pages.length} page${pages.length > 1 ? 's' : ''})</span></button>
      <button data-m="folder">${ic('folder')}<span>${folder ? `Group: ${esc(folder.name)}` : 'Move to group / notebook'}</span></button>
      <button data-m="pin">${ic('pin')}<span>${note.pinned ? 'Unpin note' : 'Pin note to top'}</span></button>
      <button data-m="date">${ic('link')}<span>${note.date ? `Linked to ${fmtShort(note.date)}` : 'Link to calendar date'}</span></button>
      <button data-m="dup">${ic('copy')}<span>Duplicate note</span></button>
      <button data-m="copy">${ic('text')}<span>Copy text</span></button>
      <button data-m="clear">${ic('eraser')}<span>Clear page drawing</span></button>
      <button data-m="del" class="danger">${ic('trash')}<span>Delete note</span></button></div>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const m = b.dataset.m;
    await s.close();
    if (m === 'find') openFind();
    if (m === 'details') detailsSheet();
    if (m === 'drawer') Drawer.openDrawerCustomizeSheet(() => mountDrawer());
    if (m === 'lock') toggleNoteLock();
    if (m === 'addPage') addExtraPage();
    if (m === 'folder') api.moveToFolder && api.moveToFolder(note);
    if (m === 'pin') runToolAction('pin');
    if (m === 'date') dateSheet();
    if (m === 'dup') {
      commitTextNow();
      const base = buildSavedNote();
      const copy = { ...base, id: uid(), title: base.title ? `${base.title} (copy)` : '', created: Date.now(), updated: Date.now(), pinned: false, ...Lock.NO_LOCK };
      if (copy.pages) copy.pages = copy.pages.map((p, i) => ({ ...p, id: uid(), title: i === 0 ? copy.title : p.title }));
      await Store.saveNote(copy);
      api.openNote(copy.id);
    }
    if (m === 'copy') {
      commitCurrentPage();
      const text = pages.map(p => [p.title, (p.html || '').replace(/<[^>]+>/g, '\n').replace(/\u200b/g, '').trim()].filter(Boolean).join('\n')).filter(Boolean).join('\n\n---\n\n');
      try { await navigator.clipboard.writeText(text); UI.toast('Copied'); } catch { UI.toast('Copy is not available here'); }
    }
    if (m === 'clear') {
      if (!note.strokes.length) { UI.toast('Nothing drawn on this page'); return; }
      note.strokes = [];
      requestRender(true);
      changed({ measure: true });
      UI.toast('Drawing cleared (undo brings it back)');
    }
    if (m === 'del') {
      if (await UI.confirmDialog('Delete this note?', { detail: 'This cannot be undone.' })) api.deleteNote(note.id);
    }
  });
}
