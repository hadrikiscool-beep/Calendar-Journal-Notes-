// Helpers for the Android app (built with Capacitor). In a browser they stay unused.
const C = window.Capacitor;
export const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
const plugin = name => (C && C.Plugins && C.Plugins[name]) || null;

// Write a text file and open Android's share sheet, so it can go to Drive, Files, email…
// Resolves false if the person closed the share sheet without picking anything.
export async function shareTextFile(name, text) {
  const FS = plugin('Filesystem'), Share = plugin('Share');
  if (!FS || !Share) throw new Error('Sharing is not available');
  const { uri } = await FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
  try {
    await Share.share({ title: name, files: [uri], dialogTitle: 'Save your Cozy Notes backup' });
    return true;
  } catch (e) {
    if (/cancel/i.test(String(e && e.message))) return false;
    throw e;
  }
}
