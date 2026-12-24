// Backup & restore via local .json files (Google Drive sync removed per user request).
import { esc, ic, today } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import * as Lock from './lock.js';
import * as Monetize from './monetize.js';
import { isNative, shareTextFile } from './native.js';

const S = Store.S;
const APP = 'cozy-notes';

const snapshot = () => ({
  app: APP,
  v: 2,
  saved: Date.now(),
  notes: S.notes,
  calendars: S.calendars,
  folders: S.folders,
  deleted: Store.getDeleted(),
});
const valid = d => d && d.app === APP && Array.isArray(d.notes) && Array.isArray(d.calendars);

async function mergeIn(inc, { restore = false } = {}) {
  const stat = { added: 0, updated: 0, removed: 0 };
  const del = Store.getDeleted();
  if (!restore) for (const [k, v] of Object.entries(inc.deleted || {})) del[k] = Math.max(del[k] || 0, v);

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
      if (d) delete del[id];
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
  return stat;
}

async function fixOrphans() {
  if (!S.calendars.length) {
    await Store.saveCalendar({ id: 'c' + Date.now().toString(36), name: 'Personal', emoji: '🌙', color: '#e8b31a', order: 0, created: Date.now() });
  }
  const ids = new Set(S.calendars.map(c => c.id));
  for (const n of S.notes.filter(n => !ids.has(n.calendarId))) await Store.saveNote({ ...n, calendarId: S.calendars[0].id });
}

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
    try { await Store.putBlobAs(id, await (await fetch(url)).blob()); photos++; } catch { /* skip broken photo */ }
  }
  const stat = await mergeIn(d, { restore: true });
  return { ...stat, photos };
}

function fmtWhen(ts) {
  if (!ts) return '';
  const m = Math.round((Date.now() - ts) / 60e3);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function openSyncSheet(onDataChanged) {
  const s = UI.openSheet({
    title: 'Backup & Security',
    html: `<div class="sync">
      <div class="sync-card">
        <div class="sync-head">
          <span class="sync-ic">${ic('file')}</span>
          <div>
            <b>Backup file</b>
            <small id="bkStatus"></small>
          </div>
        </div>
        <div class="sync-actions">
          <button class="btn primary" id="bkExport">${ic('download')} Save backup</button>
          <button class="btn ghost" id="bkImport">${ic('upload')} Restore</button>
        </div>
        <p class="sync-msg" id="bkMsg" hidden></p>
        <input type="file" id="bkFile" accept="application/json,.json" hidden>
      </div>

      <div class="sync-card">
        <div class="sync-head">
          <span class="sync-ic">${ic('lock')}</span>
          <div>
            <b>Padlock &amp; Universal Password</b>
            <small id="secStatus"></small>
          </div>
        </div>
        <div class="sync-actions">
          <button class="btn ghost" id="secUniBtn">${ic('lock')} ${Lock.hasUniversalPin() ? 'Change universal PIN' : 'Set universal PIN'}</button>
          <button class="btn ghost" id="secRelockBtn">Re-lock all</button>
        </div>
      </div>

      ${Monetize.isStoreBuild() ? `
      <div class="sync-card">
        <div class="sync-head">
          <span class="sync-ic">${ic('sparkles')}</span>
          <div>
            <b>Cozy Notes Pro</b>
            <small>${Monetize.isProUnlocked() ? 'Unlocked — PixelCore animated themes, custom photos &amp; ad-free menu active.' : 'Unlock PixelCore animated themes, custom photo backgrounds &amp; remove menu ads.'}</small>
          </div>
        </div>
        ${Monetize.isProUnlocked() ? '' : `<div class="sync-actions"><button class="btn primary" id="syncProBtn">${ic('sparkles')} View Pro</button></div>`}
      </div>` : ''}
    </div>`,
  });

  const bkStatus = s.body.querySelector('#bkStatus');
  const bkMsg = s.body.querySelector('#bkMsg');
  const bkFile = s.body.querySelector('#bkFile');
  const secStatus = s.body.querySelector('#secStatus');

  const drawStatus = () => {
    const last = Store.getKv('lastBackup', 0);
    bkStatus.textContent = last
      ? `Last saved ${fmtWhen(last)}. Exports every note, page, drawing, folder & photo as one .json file.`
      : 'Save every note, page, drawing, folder & photo into a portable .json file on your device.';
    secStatus.textContent = Lock.hasUniversalPin()
      ? 'Universal recovery password is set. Use it to unlock & reset any forgotten padlock.'
      : 'Set a universal numeric password so you can recover any locked note or group if you forget its PIN.';
  };
  drawStatus();

  s.body.querySelector('#bkExport').addEventListener('click', async () => {
    bkMsg.hidden = true;
    try {
      const r = await exportBackup();
      if (!r) return;
      drawStatus();
      bkMsg.className = 'sync-msg';
      bkMsg.textContent = `Saved ${r.notes} note${r.notes === 1 ? '' : 's'}${r.photos ? ` and ${r.photos} photo${r.photos === 1 ? '' : 's'}` : ''}.`;
      bkMsg.hidden = false;
    } catch (e) {
      bkMsg.className = 'sync-msg err';
      bkMsg.textContent = (e && e.message) || 'Could not save backup file.';
      bkMsg.hidden = false;
    }
  });

  s.body.querySelector('#bkImport').addEventListener('click', () => bkFile.click());
  bkFile.addEventListener('change', async () => {
    const f = bkFile.files[0];
    bkFile.value = '';
    if (!f) return;
    bkMsg.hidden = true;
    try {
      const r = await importBackup(f);
      bkMsg.className = 'sync-msg';
      bkMsg.textContent = `Restored (${r.added} added, ${r.updated} updated${r.photos ? `, ${r.photos} photos` : ''}).`;
      bkMsg.hidden = false;
      onDataChanged && onDataChanged();
    } catch (e) {
      bkMsg.className = 'sync-msg err';
      bkMsg.textContent = (e && e.message) || 'Could not restore that file.';
      bkMsg.hidden = false;
    }
  });

  s.body.querySelector('#secUniBtn').addEventListener('click', async () => {
    await s.close();
    await Lock.promptUniversalPinSetup();
  });
  s.body.querySelector('#secRelockBtn').addEventListener('click', async () => {
    Lock.lockAll();
    await s.close();
    UI.toast('All locked notes & groups re-locked');
    onDataChanged && onDataChanged();
  });
  const proBtn = s.body.querySelector('#syncProBtn');
  if (proBtn) {
    proBtn.addEventListener('click', async () => {
      await s.close();
      Monetize.openPaywallSheet('Cozy Notes Pro', () => onDataChanged && onDataChanged());
    });
  }
}
