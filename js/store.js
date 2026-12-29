// App data: notes, calendars, image blobs and small settings.
import { db, requestPersist } from './db.js';
import { uid, today } from './util.js';

export const S = { notes: [], calendars: [], folders: [], kv: {} };
const urls = new Map();
const sigs = new Map();      // note id -> content signature, so unchanged saves keep their sync time

// Sync time of a note or calendar: when its content last changed on any device.
export const mtOf = x => (x && (x.mt || x.updated || x.created)) || 0;
const sigOf = n => JSON.stringify({ ...n, mt: 0 });

// Call before editing a note in place, so a save can tell whether anything really changed.
export function keepSig(id) {
  const n = noteById(id);
  if (n && !sigs.has(id)) sigs.set(id, sigOf(n));
}

export async function init() {
  requestPersist();
  const [notes, cals, folders, kv] = await Promise.all([db.all('notes'), db.all('calendars'), db.all('folders'), db.all('kv')]);
  S.notes = notes || [];
  S.calendars = (cals || []).sort((a, b) => a.order - b.order);
  S.folders = (folders || []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  S.kv = Object.fromEntries((kv || []).map(r => [r.id, r.v]));
  if (!S.calendars.length) await seed();
  pruneDeleted();
}

export const getKv = (k, d) => (k in S.kv ? S.kv[k] : d);
export function setKv(k, v) { S.kv[k] = v; return db.put('kv', { id: k, v }).catch(() => {}); }

export const calById = id => S.calendars.find(c => c.id === id) || S.calendars[0];
export const noteById = id => S.notes.find(n => n.id === id);
export const folderById = id => (id ? S.folders.find(f => f.id === id) || null : null);

// Normalize any note into an array of pages (always >= 1). Page 0 mirrors top-level fields for compatibility.
export function notePages(n) {
  if (!n) return [];
  if (Array.isArray(n.pages) && n.pages.length) {
    return n.pages.map((p, i) => ({
      id: p.id || `p${i}_${n.id}`,
      title: p.title ?? (i === 0 ? n.title || '' : ''),
      html: p.html ?? (i === 0 ? n.html || '' : ''),
      strokes: Array.isArray(p.strokes) ? p.strokes : (i === 0 ? (n.strokes || []) : []),
      stickers: Array.isArray(p.stickers) ? p.stickers : (i === 0 ? (n.stickers || []) : []),
      bg: p.bg || n.bg || { id: 'starry' },
      style: p.style ? { ...p.style } : { ...(n.style || {}) },
    }));
  }
  return [{
    id: `p0_${n.id}`,
    title: n.title || '',
    html: n.html || '',
    strokes: n.strokes || [],
    stickers: n.stickers || [],
    bg: n.bg || { id: 'starry' },
    style: { ...(n.style || {}) },
  }];
}

export function syncNotePages(n, pages) {
  const list = pages && pages.length ? pages : notePages(n);
  const p0 = list[0];
  n.title = p0.title || '';
  n.html = p0.html || '';
  n.strokes = p0.strokes || [];
  n.stickers = p0.stickers || [];
  n.bg = p0.bg || n.bg || { id: 'starry' };
  n.style = p0.style || {};
  n.pages = list.length > 1 ? list : undefined;
  return n;
}

export function newNote(fields = {}) {
  const now = Date.now();
  const lastBg = getKv('lastBg', 'starry');
  return {
    id: uid(), title: '', html: '', strokes: [], stickers: [],
    bg: { id: lastBg === 'saturn' ? 'starry' : lastBg }, style: {},
    calendarId: S.calendars[0] && S.calendars[0].id, folderId: null, date: null, pinned: false,
    created: now, updated: now, ...fields,
  };
}

// opts.remote: the note came from sync or a backup, so keep its own sync time.
export async function saveNote(n, { remote = false } = {}) {
  const copy = { ...n };
  const i = S.notes.findIndex(x => x.id === n.id);
  const prev = i >= 0 ? S.notes[i] : null;
  if (!remote) {
    if (prev && prev !== n) keepSig(n.id);
    const sig = sigOf(copy);
    copy.mt = prev && sigs.get(n.id) === sig ? mtOf(prev) : Date.now();
  }
  sigs.set(copy.id, sigOf(copy));
  if (i >= 0) S.notes[i] = copy; else S.notes.push(copy);
  try { await db.put('notes', copy); } catch (e) { console.warn('save failed', e); }
  return copy;
}

export async function deleteNote(id, { remote = false } = {}) {
  S.notes = S.notes.filter(n => n.id !== id);
  sigs.delete(id);
  if (!remote) markDeleted(id);
  await db.del('notes', id).catch(() => {});
}

export async function saveCalendar(c, { remote = false } = {}) {
  const copy = remote ? { ...c } : { ...c, mt: Date.now() };
  const i = S.calendars.findIndex(x => x.id === c.id);
  if (i >= 0) S.calendars[i] = copy; else S.calendars.push(copy);
  if (remote) S.calendars.sort((a, b) => a.order - b.order);
  await db.put('calendars', copy).catch(() => {});
  return copy;
}

export async function deleteCalendar(id, { remote = false } = {}) {
  if (!remote && S.calendars.length <= 1) return false;
  S.calendars = S.calendars.filter(c => c.id !== id);
  if (!remote) markDeleted(id);
  await db.del('calendars', id).catch(() => {});
  if (remote || !S.calendars.length) return true;
  const to = S.calendars[0].id;
  for (const n of S.notes.filter(n => n.calendarId === id)) await saveNote({ ...n, calendarId: to });
  return true;
}

export async function saveFolder(f, { remote = false } = {}) {
  const copy = remote ? { ...f } : { ...f, mt: Date.now() };
  const i = S.folders.findIndex(x => x.id === f.id);
  if (i >= 0) S.folders[i] = copy; else S.folders.push(copy);
  S.folders.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  await db.put('folders', copy).catch(() => {});
  return copy;
}

export async function deleteFolder(id, { remote = false, deleteNotes = false } = {}) {
  S.folders = S.folders.filter(f => f.id !== id);
  if (!remote) markDeleted(id);
  await db.del('folders', id).catch(() => {});
  if (remote) return;
  for (const n of S.notes.filter(x => x.folderId === id)) {
    if (deleteNotes) await deleteNote(n.id);
    else await saveNote({ ...n, folderId: null });
  }
}

/* ---------- deletions (so a sync removes them on other devices too) ---------- */
export const getDeleted = () => ({ ...getKv('deleted', {}) });
export const setDeleted = d => setKv('deleted', d);
function markDeleted(id) { setDeleted({ ...getDeleted(), [id]: Date.now() }); }
function pruneDeleted() {
  const d = getDeleted(), old = Date.now() - 400 * 864e5;
  let changed = false;
  for (const k in d) if (d[k] < old) { delete d[k]; changed = true; }
  if (changed) setDeleted(d);
}

/* ---------- blobs (photos) ---------- */
const added = new Set();     // photos saved since start-up: their note may not be saved yet
export async function putBlob(blob) {
  const id = 'b' + uid();
  added.add(id);
  await db.put('blobs', { id, blob });
  urls.set(id, URL.createObjectURL(blob));
  return id;
}
export async function blobUrl(id) {
  if (!id) return '';
  if (urls.has(id)) return urls.get(id);
  const r = await db.get('blobs', id).catch(() => null);
  if (!r) return '';
  const u = URL.createObjectURL(r.blob);
  urls.set(id, u);
  return u;
}
export const blobUrlSync = id => urls.get(id) || '';
export const getBlob = async id => { const r = await db.get('blobs', id).catch(() => null); return r ? r.blob : null; };
export async function putBlobAs(id, blob) { added.add(id); await db.put('blobs', { id, blob }); }
export const blobKeys = () => db.keys('blobs').catch(() => []);
export const allBlobIds = () => [...new Set(S.notes.flatMap(blobIdsOf))];
export function blobIdsOf(n) {
  const ids = [];
  const collect = p => {
    for (const s of (p.stickers || [])) if (s.kind === 'img' && s.v) ids.push(s.v);
    if (p.bg && p.bg.id === 'photo' && p.bg.blob) ids.push(p.bg.blob);
  };
  collect(n);
  if (Array.isArray(n.pages)) for (const p of n.pages) collect(p);
  return [...new Set(ids)];
}
export const preloadBlobs = n => Promise.all(blobIdsOf(n).map(blobUrl));

// Drop photos no note uses any more. Runs once, when the app has gone quiet after opening.
export async function gcBlobs() {
  try {
    const keys = await db.keys('blobs');
    if (!keys.length) return;
    const used = new Set(S.notes.flatMap(blobIdsOf));
    for (const k of keys) if (!used.has(k) && !added.has(k)) await db.del('blobs', k);
  } catch { /* ignore */ }
}

// Downscale an image file to a reasonably sized blob.
export async function importImage(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const alpha = /png|webp|gif|svg/.test(file.type);
  const blob = await new Promise(res => c.toBlob(res, alpha ? 'image/webp' : 'image/jpeg', 0.88));
  return { blob: blob || file, w, h };
}

/* ---------- first run ---------- */
async function seed() {
  const cals = [
    { name: 'Personal', emoji: '🌙', color: '#e8b31a' },
    { name: 'Journal', emoji: '📔', color: '#ff9f6e' },
    { name: 'Study notes', emoji: '📚', color: '#6ea8fe' },
    { name: 'Photography', emoji: '📷', color: '#f78fb3' },
  ].map((c, i) => ({ id: uid(), order: i, created: Date.now(), ...c }));
  for (const c of cals) await saveCalendar(c);

  // A doodled heart and a wavy underline for the welcome note.
  const heart = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    heart.push(+(318 + 1.3 * 16 * Math.sin(t) ** 3).toFixed(2), +(152 - 1.3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))).toFixed(2), 0.5);
  }
  const wave = [];
  for (let i = 0; i <= 30; i++) wave.push(196 + i * 3.6, +(250 + Math.sin(i / 1.8) * 2.5).toFixed(2), 0.5);

  const n = newNote({
    calendarId: cals[1].id, date: today(), bg: { id: 'forest-canopy' },
    title: 'Welcome to Cozy Notes',
    html: `<div>A little notebook for <span style="font-family:'Caveat', cursive; font-size:30px; color:#2b4a2f">cozy days &amp; nights</span> ✨</div>
<div><br></div>
<div>• Pull up the <b>desk drawer</b> at the bottom and tap any stationery item inside to draw, style text, pick themes, pin, link dates, or view details.</div>
<div>• Drag the <b>Undo / Redo / Save oval</b> anywhere on the screen.</div>
<div>• Tap <b>+ Page</b> to add extra pages inside any note.</div>
<div>• Group notes into customizable <b>Notebooks &amp; Folders</b> with custom emblems and optional <b>numeric padlocks</b>.</div>
<div>• Try Page 2 in Themes for <b>live pixel wallpapers</b>.</div>`,
    strokes: [
      { id: uid(), t: 'pen', c: '#d96b8a', w: 4, pz: false, p: heart },
      { id: uid(), t: 'marker', c: '#d49a1a', w: 3, pz: false, p: wave },
    ],
    stickers: [
      { id: uid(), kind: 'svg', v: 'moon', x: 318, y: 640, w: 96, h: 96, r: -12, z: 1 },
      { id: uid(), kind: 'emoji', v: '🌿', x: 96, y: 644, w: 72, h: 72, r: 10, z: 2 },
      { id: uid(), kind: 'svg', v: 'tape-pink', x: 206, y: 652, w: 150, h: 37.5, r: -4, z: 3 },
    ],
  });
  const saved = await saveNote(n);
  // Remember the starter content so a first sync on a new device can drop it if untouched.
  await setKv('seedMt', Object.fromEntries([...cals.map(c => [c.id, mtOf(S.calendars.find(x => x.id === c.id))]), [saved.id, saved.mt]]));
}
