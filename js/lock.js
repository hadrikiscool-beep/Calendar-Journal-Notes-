// Number padlock security for Notes and Groups/Folders + Universal Recovery PIN.
// PINs are hashed with SHA-256 before storage; unlocked items stay open for the current session.

import { ic } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import { padlockSvg, lockStyleOf, mountDials, stylePicker } from './padlock.js';

const unlocked = new Set(); // session-unlocked note/folder IDs

/* ====================================================================== */
/* Hashing & Universal Recovery PIN                                       */
/* ====================================================================== */

export async function hashPin(pin, salt = 'cozy-notes-v1') {
  const text = `${salt}:${String(pin).trim()}`;
  try {
    if (crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch { /* fallback below */ }
  // Deterministic fallback hash for non-HTTPS local testing
  let h1 = 0xdeadbeef ^ text.length, h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export const hasUniversalPin = () => !!Store.getKv('universalPinHash', '');
export async function setUniversalPin(pin) {
  const h = await hashPin(pin, 'universal');
  await Store.setKv('universalPinHash', h);
  return h;
}
export async function verifyUniversalPin(pin) {
  const saved = Store.getKv('universalPinHash', '');
  if (!saved) return false;
  return (await hashPin(pin, 'universal')) === saved;
}

export const isItemLocked = item => !!(item && item.lockHash);
export const isUnlocked = id => unlocked.has(id);
export const markUnlocked = id => { unlocked.add(id); };
export const lockItemSession = id => { unlocked.delete(id); };
export const lockAll = () => { unlocked.clear(); };
export const isEffectivelyLocked = item => isItemLocked(item) && !isUnlocked(item.id);

// What a note or group stores about its padlock. Spread one of these over the item to save it.
export const NO_LOCK = { lockHash: null, lockLen: null, lockStyle: null };
export const lockArt = (item, cls) => padlockSvg(false, cls, item && item.lockStyle);

/* ====================================================================== */
/* The padlock sheet: swipe the dials to set or enter the numbers         */
/* ====================================================================== */

const MIN = 4, MAX = 6;

// len: how many numbers this lock has, or null when unknown (locks made before dials), which shows - / +.
function openPadlock({ title, subtitle, style = 'brass', len = null, setting = false, pickStyle = false, allowUniversal = false, onSubmit }) {
  return new Promise(resolve => {
    let look = lockStyleOf(style), stage = 'enter';   // 'enter' | 'confirm' | 'universal'
    let first = '', busy = false, settled = false, touched = false;
    const uniLen = Store.getKv('universalPinLen', null);

    const s = UI.openSheet({
      cls: 'padlock-sheet',
      html: `<div class="pl-wrap">
        <h2 class="pl-title"></h2>
        <p class="pl-sub"></p>
        <div class="pl-lock"><div class="pl-art"></div><div class="pl-dials"></div></div>
        <div class="pl-err" role="alert"></div>
        <div class="pl-len"><button type="button" class="icon-btn" data-len="-1" aria-label="Fewer numbers">${ic('minus')}</button><span></span><button type="button" class="icon-btn" data-len="1" aria-label="More numbers">${ic('plus')}</button></div>
        ${pickStyle ? '<div class="pl-pick"></div>' : ''}
        <div class="pl-foot">
          <button type="button" class="btn primary pl-ok"></button>
          ${allowUniversal ? '<button type="button" class="link pl-forgot"></button>' : ''}
        </div>
      </div>`,
      onClose: () => { if (!settled) { settled = true; resolve(null); } },
    });
    const q = c => s.body.querySelector(c);
    const lockEl = q('.pl-lock'), errEl = q('.pl-err'), okBtn = q('.pl-ok'), lenEl = q('.pl-len'), forgot = q('.pl-forgot');

    const dials = mountDials(q('.pl-dials'), len || MIN, () => {
      if (busy) return;
      touched = true; errEl.textContent = ''; okBtn.disabled = false;
    });

    const drawLock = (open = false) => {
      lockEl.dataset.style = look;
      q('.pl-art').innerHTML = padlockSvg(open, 'padlock-art', look, true);
    };
    const drawText = () => {
      const n = dials.count();
      const [t, sub, ok] = stage === 'confirm' ? ['Same numbers again', 'Dial them once more to be sure', 'Save lock']
        : stage === 'universal' ? ['Universal password', 'Dial your universal numbers to open and reset this lock', 'Recover']
          : [title, subtitle, setting ? 'Next' : 'Unlock'];
      q('.pl-title').textContent = t; q('.pl-sub').textContent = sub; okBtn.textContent = ok;
      const known = stage === 'universal' ? uniLen : len;
      lenEl.hidden = stage === 'confirm' || (!setting && !!known);
      lenEl.querySelector('span').textContent = `${n} numbers`;
      lenEl.querySelector('[data-len="-1"]').disabled = n <= MIN;
      lenEl.querySelector('[data-len="1"]').disabled = n >= MAX;
      const pick = q('.pl-pick'); if (pick) pick.hidden = stage === 'confirm';
      okBtn.disabled = setting && !touched;   // 0000 only if someone really dials it
      if (forgot) forgot.textContent = stage === 'universal' ? 'Back to this padlock' : 'Forgot the numbers? Use universal password';
    };
    const go = (next, count = dials.count()) => {
      stage = next; errEl.textContent = '';
      if (count !== dials.count()) dials.set(count); else { dials.reset(); }
      touched = false; drawText();
    };
    const wrong = msg => {
      errEl.textContent = msg;
      lockEl.classList.remove('shake'); void lockEl.offsetWidth; lockEl.classList.add('shake');
    };
    const succeed = async result => {
      q('.padlock-art').classList.add('is-open');
      await new Promise(r => setTimeout(r, 420));
      settled = true;
      await s.close();
      resolve(result);
    };

    const submit = async () => {
      if (busy || okBtn.disabled) return;
      const val = dials.value();
      if (setting && stage === 'enter') { first = val; go('confirm'); okBtn.disabled = false; return; }
      if (setting && val !== first) { go('enter'); wrong('Those were different. Start again.'); return; }
      busy = true;
      const res = await onSubmit(val, setting ? 'set' : stage);
      if (res) { await succeed({ ...(res === true ? {} : res), pin: val, len: val.length, style: look }); return; }
      busy = false;
      wrong(stage === 'universal' ? 'That isn’t your universal password.' : 'It won’t budge. Wrong numbers.');
    };

    okBtn.addEventListener('click', submit);
    lenEl.addEventListener('click', e => {
      const b = e.target.closest('[data-len]');
      if (b) { dials.set(Math.max(MIN, Math.min(MAX, dials.count() + +b.dataset.len))); errEl.textContent = ''; touched = false; drawText(); }
    });
    if (pickStyle) stylePicker(q('.pl-pick'), look, id => { look = id; drawLock(); });
    if (forgot) forgot.addEventListener('click', () => { if (stage === 'universal') go('enter', len || MIN); else go('universal', uniLen || MIN); });

    drawLock(); drawText();
    requestAnimationFrame(dials.redraw);
  });
}

/* ====================================================================== */
/* Public Flows                                                           */
/* ====================================================================== */

export async function promptUniversalPinSetup() {
  const res = await openPadlock({
    title: 'Set universal password',
    subtitle: 'Swipe the dials. These numbers open any lock you forget.',
    style: 'steel',
    setting: true,
    onSubmit: async pin => {
      await setUniversalPin(pin);
      await Store.setKv('universalPinLen', pin.length);
      return true;
    },
  });
  if (res) UI.toast('Universal password saved');
  return !!res;
}

// Guide user to set Universal PIN first if they don't have one, then set item's padlock PIN.
// Returns the padlock fields to save on the item, or null if cancelled.
export async function promptSetItemLock(label = 'this note', style = Store.getKv('lastLockStyle', 'brass')) {
  if (!hasUniversalPin()) {
    const want = await UI.confirmDialog('Set a Universal Password first?', {
      detail: 'Recommended: if you ever forget a note’s padlock numbers, your universal numeric password lets you unlock and reset it.',
      ok: 'Set Universal Password',
      cancel: 'Skip for now',
      danger: false,
    });
    if (want) await promptUniversalPinSetup();
  }
  const res = await openPadlock({
    title: `Lock ${label}`,
    subtitle: 'Swipe the dials to choose your numbers',
    style, setting: true, pickStyle: true,
    onSubmit: async pin => ({ hash: await hashPin(pin, 'item') }),
  });
  if (!res) return null;
  Store.setKv('lastLockStyle', res.style);
  return { lockHash: res.hash, lockLen: res.len, lockStyle: res.style };
}

// Change how an existing padlock looks. Returns the style id, or null if nothing was picked.
export function promptLockStyle(item) {
  return new Promise(resolve => {
    let look = lockStyleOf(item.lockStyle), saved = null;
    const s = UI.openSheet({
      title: 'Padlock style',
      cls: 'padlock-sheet',
      html: '<div class="pl-wrap"><div class="pl-lock"><div class="pl-art"></div></div><div class="pl-pick"></div><div class="pl-foot"><button type="button" class="btn primary pl-ok">Use this padlock</button></div></div>',
      onClose: () => resolve(saved),
    });
    const draw = () => { s.body.querySelector('.pl-art').innerHTML = padlockSvg(false, 'padlock-art', look); };
    stylePicker(s.body.querySelector('.pl-pick'), look, id => { look = id; draw(); });
    s.body.querySelector('.pl-ok').addEventListener('click', () => { saved = look; s.close(); });
    draw();
  });
}

// Prompt user to unlock a locked note or group.
// If unlocked via Universal Password, offers to reset/remove the padlock right away.
// Returns { unlocked: true, patch? } or null if cancelled. patch holds padlock fields to save on the item.
export async function promptUnlockItem(item, label = 'note') {
  if (!isItemLocked(item) || isUnlocked(item.id)) return { unlocked: true };
  const res = await openPadlock({
    title: `Unlock ${item.name || item.title || label}`,
    subtitle: 'Swipe the dials to the right numbers',
    style: item.lockStyle,
    len: item.lockLen || null,
    allowUniversal: hasUniversalPin(),
    onSubmit: async (pin, stage) => {
      if (stage === 'universal') return (await verifyUniversalPin(pin)) && { recovered: true };
      return (await hashPin(pin, 'item')) === item.lockHash;
    },
  });
  if (!res) return null;
  markUnlocked(item.id);
  if (!res.recovered) {
    // Locks made before dials didn't record how many numbers they have. Now we know.
    return item.lockLen ? { unlocked: true } : { unlocked: true, patch: { lockLen: res.len } };
  }
  Store.setKv('universalPinLen', res.len);
  const reset = await UI.confirmDialog('Unlocked with Universal Password', {
    detail: 'Would you like to set new numbers or remove the lock?',
    ok: 'Set new numbers',
    cancel: 'Remove lock',
    danger: false,
  });
  if (!reset) return { unlocked: true, patch: NO_LOCK };
  const fresh = await promptSetItemLock(label, lockStyleOf(item.lockStyle));
  await UI.idle();
  return fresh ? { unlocked: true, patch: fresh } : { unlocked: true };   // backed out: the old lock stays
}

export function openSecuritySheet() {
  const hasUni = hasUniversalPin();
  const s = UI.openSheet({
    title: 'Padlock & Security',
    html: `<div class="menu">
      <button data-sec="uni">${ic('lock')}<span>${hasUni ? 'Change Universal Recovery Password' : 'Set Universal Recovery Password'}</span></button>
      <button data-sec="lockall">${ic('lock')}<span>Re-lock all unlocked notes &amp; groups</span></button>
    </div>
    <p class="sync-note">Your universal numeric password unlocks and resets any note or group padlock if you ever forget its numbers.</p>`,
  });
  s.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-sec]');
    if (!b) return;
    await s.close();
    if (b.dataset.sec === 'uni') await promptUniversalPinSetup();
    if (b.dataset.sec === 'lockall') {
      lockAll();
      UI.toast('All locked notes & groups re-locked');
      location.hash = location.hash;
      window.dispatchEvent(new Event('cozy-relock'));
    }
  });
}
