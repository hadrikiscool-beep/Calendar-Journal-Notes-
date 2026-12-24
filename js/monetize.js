// Monetization: Menu-only AdMob banner ads + Google Play Billing one-time Pro unlock.
// Completely disabled in the `personal` APK flavor (ADS_ENABLED=false, PAYWALL_ENABLED=false).

import { $, esc, ic } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import { FLAVOR, ADS_ENABLED, PAYWALL_ENABLED } from './flavor.js';
import { ADMOB_BANNER_ID, ADMOB_TESTING, PLAY_PRO_SKU, PRO_PRICE_LABEL } from './config.js';
import { isNative } from './native.js';

let adInitialized = false;
let adShown = false;

// Allow runtime preview of store flavor in web testing via ?flavor=store
const urlStorePreview = typeof location !== 'undefined' && new URLSearchParams(location.search).get('flavor') === 'store';

export const isStoreBuild = () => FLAVOR === 'store' || urlStorePreview;
export const hasPaywall = () => (PAYWALL_ENABLED || urlStorePreview) && !Store.getKv('proUnlocked', false);
export const isProUnlocked = () => !hasPaywall();
export const shouldShowMenuAds = () => (ADS_ENABLED || urlStorePreview) && !isProUnlocked();

const admobPlugin = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null;
const billingPlugin = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PlayBilling) || null;

/* ====================================================================== */
/* Menu-only Banner Ad (NEVER shown inside Note Editor!)                  */
/* ====================================================================== */

export async function initAds() {
  if (!shouldShowMenuAds()) return;
  const AdMob = admobPlugin();
  if (isNative && AdMob && !adInitialized) {
    try {
      await AdMob.initialize({ initializeForTesting: ADMOB_TESTING });
      adInitialized = true;
    } catch (e) {
      console.warn('AdMob init failed', e);
    }
  }
}

export async function setMenuAdVisible(visible) {
  const show = !!(visible && shouldShowMenuAds());
  const slot = $('#adBanner');
  document.body.classList.toggle('has-ad', show);

  const AdMob = admobPlugin();
  if (isNative && AdMob) {
    if (slot) slot.hidden = true;
    try {
      if (show && !adShown) {
        if (!adInitialized) await initAds();
        await AdMob.showBanner({
          adId: ADMOB_BANNER_ID,
          adSize: 'BANNER',
          position: 'BOTTOM_CENTER',
          margin: 68, // sits cleanly just above the bottom tabbar, never in notes
          isTesting: ADMOB_TESTING,
        });
        adShown = true;
      } else if (!show && adShown) {
        await AdMob.hideBanner();
        adShown = false;
      }
    } catch (e) {
      console.warn('AdMob banner toggle failed', e);
    }
    return;
  }

  // In web / preview of the Store flavor, render the compact non-intrusive menu banner slot
  if (slot) {
    slot.hidden = !show;
    if (show) {
      slot.innerHTML = `<span class="ad-tag">Ad</span><span class="ad-copy">Cozy Notes · Free Menu Banner</span><button class="ad-noads" id="adRemoveBtn">Remove</button>`;
      const btn = slot.querySelector('#adRemoveBtn');
      if (btn) btn.onclick = () => openPaywallSheet('Remove banner ads');
    }
  }
}

/* ====================================================================== */
/* Google Play Billing — One-Time Pro Unlock Sheet                        */
/* ====================================================================== */

export function openPaywallSheet(featureName = 'PixelCore Animated Themes & Custom Photos', onUnlocked) {
  if (isProUnlocked()) {
    onUnlocked && onUnlocked();
    return null;
  }
  const s = UI.openSheet({
    title: 'Cozy Notes Pro',
    html: `<div class="pro-sheet">
      <div class="pro-hero">
        <span class="pro-badge">✨ One-Time Unlock · No Account Needed</span>
        <h3>Unlock ${esc(featureName)}</h3>
        <p>Support Cozy Notes with a single Google Play purchase. Pay with GCash, Maya, or card at Play Store checkout—restored automatically by Google Play.</p>
      </div>
      <ul class="pro-perks">
        <li><b>16 Animated PixelCore Themes</b> — lit 2D pixel worlds with rustling leaves, blooming sakura fields, snowfall &amp; glow</li>
        <li><b>PixelCore Menu Themes</b> — living animated backdrops with unique custom calendar designs</li>
        <li><b>Custom Image Backgrounds</b> — import your own photos onto any note page</li>
        <li><b>Ad-Free Menu</b> — permanently removes menu banner ads</li>
      </ul>
      <div class="pro-actions">
        <button class="btn primary" id="proBuyBtn">${ic('sparkles')} Unlock Pro (${esc(PRO_PRICE_LABEL)})</button>
        <button class="btn ghost" id="proRestoreBtn">Restore Play Store Purchase</button>
      </div>
      <p class="pro-fine">Handled securely by Google Play Billing (<code>${esc(PLAY_PRO_SKU)}</code>). No Cozy Notes account or login required.</p>
    </div>`,
  });

  const completeUnlock = async () => {
    await Store.setKv('proUnlocked', true);
    await setMenuAdVisible(false);
    await s.close();
    UI.toast('Cozy Notes Pro unlocked! ✨');
    onUnlocked && onUnlocked();
  };

  s.body.querySelector('#proBuyBtn').addEventListener('click', async () => {
    const Billing = billingPlugin();
    if (isNative && Billing) {
      try {
        const res = await Billing.purchase({ productId: PLAY_PRO_SKU });
        if (res && res.purchased) await completeUnlock();
      } catch (e) {
        UI.toast((e && e.message) || 'Purchase cancelled');
      }
      return;
    }
    // Pre-Play-Console testing mode (before the app is uploaded to Play Console)
    const ok = await UI.confirmDialog('Google Play Billing Preview', {
      detail: `When uploaded to Google Play Console with product "${PLAY_PRO_SKU}", this opens the native Play Store checkout (with GCash & cards). Simulate Pro unlock now for testing?`,
      ok: 'Simulate Unlock',
      cancel: 'Cancel',
      danger: false,
    });
    if (ok) await completeUnlock();
  });

  s.body.querySelector('#proRestoreBtn').addEventListener('click', async () => {
    const Billing = billingPlugin();
    if (isNative && Billing) {
      try {
        const res = await Billing.restore();
        if (res && res.proUnlocked) { await completeUnlock(); return; }
        UI.toast('No previous Pro purchase found on this Google account');
      } catch {
        UI.toast('Could not contact Google Play');
      }
      return;
    }
    UI.toast('Restores automatically from Google Play once published');
  });

  return s;
}
