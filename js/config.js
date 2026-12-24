// Monetization configuration for the Play Store build flavor (`store`).
// The `personal` build ignores these completely (no ads, no paywall).

// Google AdMob Banner Ad Unit ID.
// Currently set to Google's official Android test Banner ID (safe for development & testing).
// Before publishing on Google Play, replace with your real AdMob Banner Unit ID from admob.google.com
// AND update the AdMob Application ID in android/app/src/store/AndroidManifest.xml.
export const ADMOB_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';
export const ADMOB_TESTING = true;

// Google Play Billing one-time In-App Product ID (create this in Google Play Console → Monetize → Products).
export const PLAY_PRO_SKU = 'cozy_notes_pro';
export const PRO_PRICE_LABEL = '₱99 · One-time';
