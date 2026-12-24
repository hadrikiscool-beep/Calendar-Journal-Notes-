// Numeric padlock security for Notes and Groups/Folders + Universal Recovery PIN.
// PINs are hashed with SHA-256 before storage; unlocked items stay open for the current session.

import { $, $$, esc, ic } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';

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

/* ====================================================================== */
/* Illustrated Brass Padlock SVG                                          */
/* ====================================================================== */

export function padlockSvg(open = false, cls = 'padlock-art') {
  return `<svg class="${cls}${open ? ' is-open' : ''}" viewBox="0 0 80 92" aria-hidden="true">
    <g class="pl-shackle">
      <path d="M24 42V26a16 16 0 0132 0v16" fill="none" stroke="#c8ced8" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M24 42V26a16 16 0 0132 0v16" fill="none" stroke="#eef2f7" stroke-width="2.5" stroke-linecap="round" opacity=".65"/>
    </g>
    <rect x="12" y="38" width="56" height="46" rx="12" fill="url(#plGrad)" stroke="#8c6724" stroke-width="2"/>
    <defs>
      <linearGradient id="plGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f3d47c"/>
        <stop offset="52%" stop-color="#d4a442"/>
        <stop offset="100%" stop-color="#9e7222"/>
      </linearGradient>
    </defs>
    <rect x="17" y="43" width="46" height="36" rx="8" fill="none" stroke="#fff6d4" stroke-opacity=".35" stroke-width="1.4"/>
    <circle cx="40" cy="57" r="5.5" fill="#3a2810"/>
    <path d="M37.5 60h5l1.2 11h-7.4z" fill="#3a2810"/>
  </svg>`;
}

/* ====================================================================== */
/* Interactive Numeric Padlock Modal                                      */
/* ====================================================================== */

function openPinPad({ title, subtitle, confirm = false, allowUniversal = false, minLen = 4, maxLen = 6, onSubmit }) {
  return new Promise(resolve => {
    let val = '';
    let firstVal = '';
    let stage = 'enter'; // 'enter' | 'confirm' | 'universal'
    let settled = false;

    const s = UI.openSheet({
      title: '',
      cls: 'padlock-sheet',
      html: `<div class="pl-wrap">
        <div class="pl-icon-box" id="plIconBox">${padlockSvg(false)}</div>
        <h2 class="pl-title" id="plTitle">${esc(title)}</h2>
        <p class="pl-sub" id="plSub">${esc(subtitle || '')}</p>
        <div class="pl-dots" id="plDots"></div>
        <div class="pl-err" id="plErr"></div>
        <div class="pl-pad" id="plPad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}
          <button type="button" class="pl-aux" data-k="clear">Clear</button>
          <button type="button" data-k="0">0</button>
          <button type="button" class="pl-aux" data-k="back">⌫</button>
        </div>
        <div class="pl-foot">
          <button type="button" class="btn primary pl-ok" id="plOk" disabled>Unlock</button>
          ${allowUniversal ? '<button type="button" class="link pl-forgot" id="plForgot">Forgot PIN? Use Universal Password</button>' : ''}
        </div>
      </div>`,
      onClose: () => { if (!settled) { settled = true; resolve(null); } },
    });

    const titleEl = s.body.querySelector('#plTitle');
    const subEl = s.body.querySelector('#plSub');
    const dotsEl = s.body.querySelector('#plDots');
    const errEl = s.body.querySelector('#plErr');
    const okBtn = s.body.querySelector('#plOk');
    const iconBox = s.body.querySelector('#plIconBox');
    const forgotBtn = s.body.querySelector('#plForgot');

    const updateUI = () => {
      const shownSlots = Math.max(minLen, val.length);
      dotsEl.innerHTML = Array.from({ length: Math.min(maxLen, shownSlots) }, (_, i) =>
        `<i class="${i < val.length ? 'filled' : ''}"></i>`
      ).join('');
      okBtn.disabled = val.length < minLen;
      if (stage === 'confirm') {
        titleEl.textContent = 'Confirm PIN';
        subEl.textContent = 'Enter the same numbers again';
        okBtn.textContent = 'Save Lock';
      } else if (stage === 'universal') {
        titleEl.textContent = 'Universal Recovery PIN';
        subEl.textContent = 'Enter your universal numeric password to unlock & reset';
        okBtn.textContent = 'Recover';
      } else {
        titleEl.textContent = title;
        subEl.textContent = subtitle || '';
        okBtn.textContent = confirm ? 'Next' : 'Unlock';
      }
    };

    const shake = msg => {
      errEl.textContent = msg;
      iconBox.classList.remove('shake');
      void iconBox.offsetWidth;
      iconBox.classList.add('shake');
      val = '';
      updateUI();
    };

    const finishSuccess = async result => {
      iconBox.innerHTML = padlockSvg(true);
      await new Promise(r => setTimeout(r, 300));
      settled = true;
      await s.close();
      resolve(result);
    };

    const submit = async () => {
      if (val.length < minLen) return;
      errEl.textContent = '';
      if (confirm && stage === 'enter') {
        firstVal = val;
        val = '';
        stage = 'confirm';
        updateUI();
        return;
      }
      if (confirm && stage === 'confirm') {
        if (val !== firstVal) {
          stage = 'enter';
          firstVal = '';
          shake('PINs did not match. Try again.');
          return;
        }
        const ok = await onSubmit(val, 'set');
        if (ok) await finishSuccess({ pin: val, mode: 'set' });
        else shake('Could not save PIN.');
        return;
      }
      const res = await onSubmit(val, stage);
      if (res === true || (res && res.ok)) {
        await finishSuccess(typeof res === 'object' ? res : { ok: true, mode: stage });
      } else {
        shake((res && res.msg) || (stage === 'universal' ? 'Incorrect universal password.' : 'Wrong padlock numbers.'));
      }
    };

    s.body.querySelector('#plPad').addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      errEl.textContent = '';
      const k = b.dataset.k;
      if (k === 'clear') val = '';
      else if (k === 'back') val = val.slice(0, -1);
      else if (val.length < maxLen) val += k;
      updateUI();
    });

    okBtn.addEventListener('click', submit);
    if (forgotBtn) {
      forgotBtn.addEventListener('click', () => {
        if (!hasUniversalPin()) {
          errEl.textContent = 'No universal recovery PIN was set yet.';
          return;
        }
        stage = stage === 'universal' ? 'enter' : 'universal';
        val = '';
        errEl.textContent = '';
        forgotBtn.textContent = stage === 'universal' ? 'Back to padlock PIN' : 'Forgot PIN? Use Universal Password';
        updateUI();
      });
    }

    updateUI();
  });
}

/* ====================================================================== */
/* Public Flows                                                           */
/* ====================================================================== */

export async function promptUniversalPinSetup() {
  const res = await openPinPad({
    title: 'Set Universal Password',
    subtitle: '4–6 digits used to recover any locked note or group if you forget its padlock PIN.',
    confirm: true,
    onSubmit: async pin => {
      await setUniversalPin(pin);
      return true;
    },
  });
  if (res) UI.toast('Universal password saved');
  return !!res;
}

// Guide user to set Universal PIN first if they don't have one, then set item's padlock PIN.
// Returns the hashed PIN string, or null if cancelled.
export async function promptSetItemLock(label = 'this note') {
  if (!hasUniversalPin()) {
    const want = await UI.confirmDialog('Set a Universal Password first?', {
      detail: 'Recommended: if you ever forget a note’s padlock numbers, your universal numeric password lets you unlock and reset it.',
      ok: 'Set Universal Password',
      cancel: 'Skip for now',
      danger: false,
    });
    if (want) await promptUniversalPinSetup();
  }
  let createdHash = null;
  const res = await openPinPad({
    title: `Lock ${label}`,
    subtitle: 'Choose 4–6 numbers for this padlock',
    confirm: true,
    onSubmit: async pin => {
      createdHash = await hashPin(pin, 'item');
      return true;
    },
  });
  return res ? createdHash : null;
}

// Prompt user to unlock a locked note or group.
// If unlocked via Universal Password, offers to reset/remove the padlock right away.
// Returns { unlocked: true, resetHash?: string|null } or null if cancelled.
export async function promptUnlockItem(item, label = 'note') {
  if (!isItemLocked(item) || isUnlocked(item.id)) return { unlocked: true };
  const res = await openPinPad({
    title: `Unlock ${item.name || item.title || label}`,
    subtitle: 'Enter the padlock numbers to open',
    allowUniversal: hasUniversalPin(),
    onSubmit: async (pin, stage) => {
      if (stage === 'universal') {
        const ok = await verifyUniversalPin(pin);
        return ok ? { ok: true, recovered: true } : { ok: false, msg: 'Incorrect universal password.' };
      }
      const h = await hashPin(pin, 'item');
      return h === item.lockHash ? { ok: true, recovered: false } : { ok: false, msg: 'Wrong padlock numbers.' };
    },
  });
  if (!res || !res.ok) return null;
  markUnlocked(item.id);
  if (res.recovered) {
    const reset = await UI.confirmDialog('Unlocked with Universal Password', {
      detail: 'Would you like to set a new padlock PIN or remove the lock?',
      ok: 'Set new PIN',
      cancel: 'Remove lock',
      danger: false,
    });
    if (reset) {
      const newHash = await promptSetItemLock(label);
      return { unlocked: true, resetHash: newHash || null };
    }
    return { unlocked: true, resetHash: null };
  }
  return { unlocked: true };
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
