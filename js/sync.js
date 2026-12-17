// Sync & backup: merging copies of the data, Google Drive sync and backup files.
import { esc, ic, today } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import { GOOGLE_CLIENT_ID } from './config.js';
import { isNative, shareTextFile } from './native.js';

const S = Store.S;
const APP = 'cozy-notes';
const DATA_NAME = 'cozy-notes-data.json';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const API = 'https://www.googleapis.com/drive/v3';
const UP = 'https://www.googleapis.com/upload/drive/v3';
const TOKEN_KEY = 'cozy-notes-gtoken';

/* ====================================================================== */
/* merging                                                                */
/* ====================================================================== */

const snapshot = () => ({ app: APP, v: 2, saved: Date.now(), notes: S.notes, calendars: S.calendars, folders: S.folders, deleted: Store.getDeleted() });
const valid = d => d && d.app === APP && Array.isArray(d.notes) && Array.isArray(d.calendars);

// Merge another copy of the data into this device. The newer edit of each note wins and
// deletions spread. restore: everything in `inc` comes back, even if deleted (backup files).
async function mergeIn(inc, { restore = false } = {}) {
  const stat = { added: 0, updated: 0, removed: 0 };
  const del = Store.getDeleted();
  if (!restore) for (const [k, v] of Object.entries(inc.deleted || {})) del[k] = Math.max(del[k] || 0, v);

  // First merge on a fresh device: drop the untouched starter calendars and welcome note.
  if (!Store.getKv('synced') && (inc.notes.length || inc.calendars.length)) {
    const seed = Store.getKv('seedMt', {});
    const incIds = new Set([...inc.calendars, ...inc.notes].map(x => x.id));
    const dropped = S.calendars.filter(c => seed[c.id] === Store.mtOf(c) && !incIds.has(c.id));
    for (const n of S.notes.filter(n => seed[n.id] === Store.mtOf(n) && !incIds.has(n.id))) await Store.deleteNote(n.id, { remote: true });
    for (const c of dropped) {
      await Store.deleteCalendar(c.id, { remote: true });
      const to = inc.calendars.find(x => x.name === c.name) || inc.calendars[0];
      for (const n of S.notes.filter(n => n.calendarId === c.id)) await Store.saveNote({ ...n, calendarId: to && to.id });
    }
  }

  const mergeList = async (local, incoming, save, remove, count) => {
    const loc = new Map(local.map(x => [x.id, x]));
    const rem = new Map(incoming.filter(x => x && x.id).map(x => [x.id, x]));
    for (const id of new Set([...loc.keys(), ...rem.keys()])) {
      const l = loc.get(id);
      let r = rem.get(id);
      if (restore && r && del[id]) { delete del[id]; r = { ...r, mt: Date.now() }; }
      const win = !l ? r : !r ? l : (Store.mtOf(r) > Store.mtOf(l) ? r : l);
      const d = del[id] || 0;
      if (d && d >= Store.mtOf(win)) {
        if (l) { await remove(id); if (count) stat.removed++; }
        continue;
      }
      if (d) delete del[id];   // edited again after it was deleted elsewhere: keep it
      if (win === r && (!l || JSON.stringify(l) !== JSON.stringify(r))) {
        await save(r);
        if (count) { if (l) stat.updated++; else stat.added++; }
      }
    }
  };
  await mergeList(S.calendars, inc.calendars,
    c => Store.saveCalendar(c, { remote: true }), id => Store.deleteCalendar(id, { remote: true }), false);
  if (Array.isArray(inc.folders)) {
    await mergeList(S.folders, inc.folders,
      f => Store.saveFolder(f, { remote: true }), id => Store.deleteFolder(id, { remote: true }), false);
  }
  await mergeList(S.notes, inc.notes,
    n => Store.saveNote(n, { remote: true }), id => Store.deleteNote(id, { remote: true }), true);
  await Store.setDeleted(del);
  await fixOrphans();
  await Store.setKv('synced', true);
  return stat;
}

// Every note needs a calendar that exists.
async function fixOrphans() {
  if (!S.calendars.length) {
    await Store.saveCalendar({ id: 'c' + Date.now().toString(36), name: 'Personal', emoji: '🌙', color: '#e8b31a', order: 0, created: Date.now() });
  }
  const ids = new Set(S.calendars.map(c => c.id));
  for (const n of S.notes.filter(n => !ids.has(n.calendarId))) await Store.saveNote({ ...n, calendarId: S.calendars[0].id });
}

const add = (a, b) => ({ added: a.added + b.added, updated: a.updated + b.updated, removed: a.removed + b.removed });

/* ====================================================================== */
/* backup file                                                            */
/* ====================================================================== */

const toDataUrl = blob => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(fr.result);
  fr.onerror = () => rej(fr.error);
  fr.readAsDataURL(blob);
});

export async function exportBackup() {
  const d = snapshot();
  d.blobs = {};
  for (const id of Store.allBlobIds()) {
    const b = await Store.getBlob(id);
    if (b) d.blobs[id] = await toDataUrl(b);
  }
  const json = JSON.stringify(d);
  const name = `cozy-notes-backup-${today()}.json`;
  if (isNative) {
    // In the Android app: Android's share sheet (Save to Drive, Files, email…).
    if (!(await shareTextFile(name, json))) return null;
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  await Store.setKv('lastBackup', Date.now());
  return { notes: d.notes.length, photos: Object.keys(d.blobs).length };
}

export async function importBackup(file) {
  let d;
  try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (!valid(d)) throw new Error('That file is not a Cozy Notes backup.');
  let photos = 0;
  for (const [id, url] of Object.entries(d.blobs || {})) {
    if (await Store.getBlob(id)) continue;
    try { await Store.putBlobAs(id, await (await fetch(url)).blob()); photos++; } catch { /* skip a broken photo */ }
  }
  const stat = await mergeIn(d, { restore: true });
  return { ...stat, photos };
}

/* ====================================================================== */
/* Google Drive                                                           */
/* ====================================================================== */

export const clientId = () => (GOOGLE_CLIENT_ID || Store.getKv('gClientId', '') || '').trim();

let tok = null;
let tc = null;          // Google token client
let pending = null;
let gisP = null;
let busy = false;

function token() {
  if (!tok) { try { tok = JSON.parse(localStorage.getItem(TOKEN_KEY)); } catch { tok = null; } }
  return tok && tok.exp > Date.now() + 60e3 ? tok.t : null;
}
function setToken(t) {
  tok = t;
  try { if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t)); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

// Load Google's sign-in library ahead of time: the sign-in popup must open right on the tap.
export function prepareGoogle() {
  const id = clientId();
  if (!id) return Promise.reject(new Error('No client ID'));
  if (!gisP) {
    gisP = new Promise((res, rej) => {
      if (window.google && google.accounts && google.accounts.oauth2) return res();
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = res;
      s.onerror = () => { gisP = null; s.remove(); rej(new Error('Could not reach Google. Check your internet connection.')); };
      document.head.append(s);
    });
  }
  return gisP.then(() => {
    if (tc && tc.cid === id) return;
    tc = google.accounts.oauth2.initTokenClient({
      client_id: id,
      scope: SCOPE,
      callback: r => pending && pending.done(r),
      error_callback: e => pending && pending.fail(e),
    });
    tc.cid = id;
  });
}
export const googleReady = () => !!tc;

// Must be called directly from a tap.
function signIn() {
  return new Promise((resolve, reject) => {
    pending = {
      done: r => {
        pending = null;
        if (!r || r.error || !r.access_token) return reject(new Error('Google sign-in did not finish.'));
        setToken({ t: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 });
        resolve(r.access_token);
      },
      fail: e => {
        pending = null;
        reject(new Error(e && e.type === 'popup_failed_to_open' ? 'The Google sign-in window was blocked.' : 'Sign-in was cancelled.'));
      },
    };
    const email = Store.getKv('gEmail', '');
    tc.requestAccessToken(email ? { prompt: '', login_hint: email } : { prompt: 'consent' });
  });
}

async function gfetch(url, opts = {}) {
  const t = token();
  if (!t) throw Object.assign(new Error('Please sign in to Google again.'), { auth: true });
  const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: `Bearer ${t}` } });
  if (res.status === 401) {
    setToken(null);
    throw Object.assign(new Error('Your Google sign-in expired. Tap Sync again.'), { auth: true });
  }
  if (!res.ok) {
    let msg = '';
    try { msg = (await res.json()).error.message; } catch { /* ignore */ }
    throw new Error(`Google Drive said no (${res.status})${msg ? `: ${msg}` : ''}`);
  }
  return res;
}

async function listFiles() {
  const out = [];
  let page = '';
  do {
    const q = new URLSearchParams({ spaces: 'appDataFolder', pageSize: '1000', orderBy: 'modifiedTime desc', fields: 'nextPageToken,files(id,name,modifiedTime)' });
    if (page) q.set('pageToken', page);
    const d = await (await gfetch(`${API}/files?${q}`)).json();
    out.push(...(d.files || []));
    page = d.nextPageToken || '';
  } while (page);
  return out;
}
const download = id => gfetch(`${API}/files/${encodeURIComponent(id)}?alt=media`);
function create(name, blob) {
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify({ name, parents: ['appDataFolder'] })], { type: 'application/json' }));
  fd.append('file', blob);
  return gfetch(`${UP}/files?uploadType=multipart&fields=id`, { method: 'POST', body: fd });
}
const update = (id, blob) => gfetch(`${UP}/files/${encodeURIComponent(id)}?uploadType=media`, { method: 'PATCH', body: blob, headers: { 'Content-Type': blob.type || 'application/octet-stream' } });
const remove = id => gfetch(`${API}/files/${encodeURIComponent(id)}`, { method: 'DELETE' });

async function syncNow(progress) {
  progress('Checking Google Drive…');
  const files = await listFiles();
  const dataFiles = files.filter(f => f.name === DATA_NAME);
  const cloudBlobs = new Map(files.filter(f => f.name.startsWith('blob-')).map(f => [f.name.slice(5), f]));

  // 1. bring in what the other devices saved
  let stat = { added: 0, updated: 0, removed: 0 };
  for (const f of dataFiles) {
    progress('Downloading notes…');
    let d = null;
    try { d = await (await download(f.id)).json(); } catch (e) { if (e.auth) throw e; }
    if (valid(d)) stat = add(stat, await mergeIn(d));
  }

  // 2. photos both ways
  const need = Store.allBlobIds();
  const have = new Set(await Store.blobKeys());
  const down = need.filter(id => !have.has(id) && cloudBlobs.has(id));
  const up = need.filter(id => have.has(id) && !cloudBlobs.has(id));
  for (const [i, id] of down.entries()) {
    progress(`Downloading photos ${i + 1}/${down.length}…`);
    await Store.putBlobAs(id, await (await download(cloudBlobs.get(id).id)).blob());
  }
  for (const [i, id] of up.entries()) {
    progress(`Uploading photos ${i + 1}/${up.length}…`);
    const b = await Store.getBlob(id);
    if (b) await create(`blob-${id}`, b);
  }

  // 3. save the merged notes back
  progress('Uploading notes…');
  const body = new Blob([JSON.stringify(snapshot())], { type: 'application/json' });
  if (dataFiles.length) {
    await update(dataFiles[0].id, body);
    for (const f of dataFiles.slice(1)) await remove(f.id).catch(() => {});
  } else {
    await create(DATA_NAME, body);
  }

  // 4. tidy up photos no note uses any more (leave fresh ones: another device may be mid-sync)
  const used = new Set(need), hourAgo = Date.now() - 36e5;
  for (const [id, f] of cloudBlobs) {
    if (!used.has(id) && Date.parse(f.modifiedTime) < hourAgo) await remove(f.id).catch(() => {});
  }

  const newest = Math.max(0, ...S.notes.map(Store.mtOf), ...S.calendars.map(Store.mtOf), ...Object.values(Store.getDeleted()));
  await Store.setKv('lastSync', Math.max(Date.now(), newest));
  await Store.setKv('synced', true);
  return { ...stat, down: down.length, up: up.length };
}

async function fetchAccount() {
  try {
    const d = await (await gfetch(`${API}/about?fields=user(displayName,emailAddress)`)).json();
    if (d.user) { await Store.setKv('gEmail', d.user.emailAddress || ''); await Store.setKv('gName', d.user.displayName || ''); }
  } catch { /* the email is only for display */ }
}

function disconnect() {
  const t = token();
  try { if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t, () => {}); } catch { /* ignore */ }
  setToken(null);
  Store.setKv('gEmail', '');
  Store.setKv('gName', '');
  Store.setKv('lastSync', 0);
}

// How many changes on this device are not in the cloud yet (null when Drive isn't set up).
export function pendingChanges() {
  const last = Store.getKv('lastSync', 0);
  if (!last || !Store.getKv('gEmail', '')) return null;
  return S.notes.filter(x => Store.mtOf(x) > last).length +
    S.calendars.filter(x => Store.mtOf(x) > last).length +
    Object.values(Store.getDeleted()).filter(t => t > last).length;
}

/* ====================================================================== */
/* the Sync & backup sheet                                                */
/* ====================================================================== */

function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function summary(r) {
  const parts = [];
  if (r.added) parts.push(`${plural(r.added, 'new note')}`);
  if (r.updated) parts.push(`${r.updated} updated`);
  if (r.removed) parts.push(`${r.removed} removed`);
  return parts.length ? parts.join(' · ') : 'Your notes were already up to date';
}

export function openSyncSheet(onChanged) {
  const s = UI.openSheet({
    title: 'Sync & backup',
    html: `<div class="sync">
      <section class="sync-card" data-drive></section>
      <section class="sync-card">
        <div class="sync-head"><span class="sync-ic">${ic('file')}</span><div><b>Backup file</b>
          <small>All notes, drawings, stickers and photos in one file. Keep it somewhere safe, or open it on a new phone.</small></div></div>
        <div class="sync-actions">
          <button class="btn ghost" data-a="export">${ic('download')}Save backup</button>
          <button class="btn ghost" data-a="import">${ic('upload')}Restore</button>
        </div>
        <small class="sync-note" data-bnote></small>
        <input type="file" accept=".json,application/json" hidden data-file>
      </section>
    </div>`,
  });
  const body = s.body;
  const drive = body.querySelector('[data-drive]');
  let working = false;
  let msg = '', msgErr = false;

  const setMsg = (m, err = false) => { msg = m; msgErr = err; draw(); };

  function draw() {
    const id = clientId();
    const email = Store.getKv('gEmail', '');
    const last = Store.getKv('lastSync', 0);
    const lb = Store.getKv('lastBackup', 0);
    body.querySelector('[data-bnote]').textContent = lb ? `Last backup saved ${ago(lb)}.` : '';
    const head = `<div class="sync-head"><span class="sync-ic">${ic('cloud')}</span><div><b>Google Drive</b><small>`;
    if (isNative) {
      drive.innerHTML = `${head}Google sign-in for Drive sync isn’t set up in the Android app yet.</small></div></div>
        <p class="sync-setup">To move notes to another phone, tap <b>Save backup</b> below and choose <b>Drive</b> (or Files) in the share menu. On the other phone, tap <b>Restore</b> and pick that file.</p>`;
      return;
    }
    if (!id) {
      drive.innerHTML = `${head}Keep your notes in your own Google Drive and sync them between devices.</small></div></div>
        <p class="sync-setup">Drive sync needs a one-time setup: create a free Google client ID (steps in the app's README), then paste it here or into <code>js/config.js</code>.</p>
        <label class="field">Google client ID<input data-cid placeholder="1234…apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>
        <div class="sync-actions"><button class="btn primary" data-a="cid">Save client ID</button></div>`;
      return;
    }
    const pend = pendingChanges();
    const status = email
      ? `Connected as ${esc(email)}${last ? ` · synced ${ago(last)}` : ''}${pend ? ` · <em>${plural(pend, 'change')} not synced</em>` : ''}`
      : 'Keep your notes in your own Google Drive and sync them between devices.';
    drive.innerHTML = `${head}${status}</small></div></div>
      ${msg ? `<p class="sync-msg${msgErr ? ' err' : ''}">${esc(msg)}</p>` : ''}
      <div class="sync-actions">
        <button class="btn primary" data-a="sync" ${working ? 'disabled' : ''}>${ic('sync', working ? 'spin' : '')}${working ? 'Syncing…' : email ? 'Sync now' : 'Connect & sync'}</button>
      </div>
      <div class="sync-links">
        ${email ? '<button class="link" data-a="out">Disconnect</button>' : ''}
        ${GOOGLE_CLIENT_ID ? '' : '<button class="link" data-a="cidreset">Change client ID</button>'}
      </div>
      <small class="sync-note">Notes are stored in a hidden app folder in your Drive that only Cozy Notes can see.</small>`;
  }

  const warm = () => prepareGoogle().catch(e => { if (clientId()) setMsg(e.message, true); });
  draw();
  if (clientId() && !isNative) warm();

  body.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a;

    if (a === 'cid') {
      const v = body.querySelector('[data-cid]').value.trim();
      if (!/\.apps\.googleusercontent\.com$/.test(v)) { UI.toast('That doesn’t look like a Google client ID'); return; }
      await Store.setKv('gClientId', v);
      msg = '';
      draw();
      warm();
      return;
    }
    if (a === 'cidreset') { disconnect(); await Store.setKv('gClientId', ''); tc = null; msg = ''; draw(); return; }
    if (a === 'out') { disconnect(); setMsg('Disconnected. Your notes stay on this device and in Drive.'); onChanged(); return; }

    if (a === 'sync') {
      if (working) return;
      if (!tc) { setMsg('Still connecting to Google… try again in a moment.'); warm(); return; }
      const first = !Store.getKv('gEmail', '');
      // Ask for sign-in right on the tap, before anything async, so the popup isn't blocked.
      const auth = token() ? Promise.resolve() : signIn();
      working = true;
      setMsg('Signing in…');
      try {
        await auth;
        if (first || !Store.getKv('gEmail', '')) await fetchAccount();
        const r = await syncNow(m => setMsg(m));
        const photos = r.down + r.up;
        working = false;
        setMsg(`${summary(r)}${photos ? ` · ${plural(photos, 'photo')} moved` : ''}.`);
        UI.toast('Synced with Google Drive');
      } catch (err) {
        working = false;
        setMsg(err.message || 'Sync failed.', true);
      }
      onChanged();
      return;
    }

    if (a === 'export') {
      b.disabled = true;
      try {
        const r = await exportBackup();
        if (r) UI.toast(`Backup saved: ${plural(r.notes, 'note')}${r.photos ? `, ${plural(r.photos, 'photo')}` : ''}`);
      } catch {
        UI.toast('Could not save the backup');
      }
      b.disabled = false;
      draw();
      return;
    }
    if (a === 'import') body.querySelector('[data-file]').click();
  });

  body.querySelector('[data-file]').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const ok = await UI.confirmDialog('Restore this backup?', {
      ok: 'Restore', danger: false,
      detail: 'Notes from the file are added to this device. If a note is in both places, the newer version is kept. Nothing else is deleted.',
    });
    if (!ok) return;
    try {
      const r = await importBackup(f);
      UI.toast(`Restored · ${summary(r)}`);
    } catch (err) {
      UI.toast(err.message || 'Could not read that file');
    }
    onChanged();
    draw();
  });

  return s;
}
