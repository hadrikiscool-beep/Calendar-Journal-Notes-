# Cozy Notes — Calendar · Journal · Notes

A notes and journal app for your phone. You can type and draw on the same page, decorate it with stickers and photos, and keep separate calendars for different parts of your life.
It is a plain HTML/CSS/JS web app with no build step and no server. Everything is stored on your device (IndexedDB), and it can be installed as an app on Android.

## Features

- **Cozy backgrounds:** animated scenes (starry night, Saturn, rainy window, candlelight, fireflies, snowy cabin, sakura, dusk, ocean, cocoa), paper and grid pages, plain colours, or your own photo.
- **Live pixel wallpapers:** 18 moving pixel-art scenes for notes and for the menu, such as Midnight City, Northern Lights, Coral Reef and Snowy Night.
- **Draw on the same note you type on:** tap the pen to switch the page into drawing mode.
  - Pinch with two fingers to **zoom and rotate** the page freely. Rotation snaps to straight angles, and the HUD has a lock button.
  - **Brush size follows the zoom.** The size you pick is the size on screen, so zooming in gives a finer line on the page.
  - Pen, marker and highlighter. Stylus pressure is supported, and when a stylus is detected, fingers pan automatically.
  - **Two erasers:** the *pixel eraser* rubs out only what it touches. The *stroke eraser* deletes a whole stroke (everything from touching the screen to lifting off) with a single touch.
  - Undo and redo.
- **Stickers and images:** built-in stickers, washi tape, emoji and your own photos. Drag a sticker or photo anywhere on the page. Use its corner handle (or two fingers) to resize and rotate it. You can also duplicate, flip, change the layer order or put it behind the text.
- **Calendars:** attach any note to a date. Tap a date to see its notes, create a new note for that day, or attach an existing one.
  - Tap **+ New calendar** to make separate calendars (for example Journal, Study notes, Photography) with their own emoji and colour. Tap the pencil on the active calendar to rename or delete it.
- **Sync & backup** (cloud button on the Notes screen):
  - **Google Drive sync:** notes, drawings, stickers, photos and calendars are kept in a hidden app folder in your own Drive.
    - Sync merges both ways: the newer edit of each note wins, and deleted notes are deleted on your other devices too.
    - A gold dot on the cloud button means this device has changes that aren't synced yet.
  - **Backup file:** saves everything, photos included, into one `.json` file. Restoring it on any device adds the notes back.
- **Find in note:** the 🔍 button in a note highlights every match of a word or phrase. ↑ / ↓ scroll to each one, across all of the note's pages.
- **Undo / redo** put the cursor back where the change happened, so you can keep typing.
- **Text styling:** 24 fonts, sizes from 6 to 200 px, and a quick colour strip with recently used colours.
  - Also bold, italic, underline, strikethrough, highlight, alignment and lists.
  - Styles apply to the selected text or to the whole note.

## Running it

It must be served over http(s), because ES modules don't load from `file://`:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

### On an Android phone

1. Host the folder on any static host. The simplest is **GitHub Pages**: Settings → Pages → deploy from this branch.
2. Open the site in Chrome, then use ⋮ → **Add to Home screen / Install app**.

The app then works offline. Your notes are saved on that device. To get them onto another device, use Sync & backup.

## Android app (APK)

The `android/` folder wraps the same web app into a real Android app with [Capacitor](https://capacitorjs.com).
The app's files are packed inside the APK, so it works fully offline.

GitHub builds it for you (`.github/workflows/android.yml`):

1. **One-time setup:** choose a password for the app's signing key and add it as a secret.
   - Go to Settings → Secrets and variables → Actions → **New repository secret**.
   - Name: `KEYSTORE_PASSWORD`. Value: a password of 8+ letters and numbers.
   - Keep the password somewhere safe.
   - The first build on `main` creates the signing key and saves it to `android/keystore.p12.enc`, encrypted with your password. Later builds reuse it, which is what lets updates install over the old app.
2. **Build:** every push to `main` builds a signed APK and publishes it on the **Releases** page as *Cozy Notes 1.0.N*. You can also start a build from Actions → Android APK → **Run workflow**.
3. **Install:** on your phone, open the latest release and tap the `.apk`. Allow Chrome to install unknown apps when Android asks.
   - Later versions install over the old one and keep your notes.

Things to know:

- The Android app keeps its own notes, separate from the website. Move notes between them with **Sync & backup → Save backup / Restore**.
- In the Android app, Save backup opens Android's share menu (Drive, Files, email…).
- Google Drive sign-in only works in the website version for now.

Building it yourself needs Node 24+, JDK 21 and the Android SDK:

```sh
npm ci
npm run sync          # copy the web app into android/
cd android && ./gradlew assembleRelease
```

## Setting up Google Drive sync (one time, about 10 minutes)

Drive sync needs a Google "client ID" that belongs to you. It's free, and the client ID is not a secret, so it is fine to commit it.

1. Put the app online first (for example GitHub Pages, above) and note its address, such as `https://<your-username>.github.io`.
2. Go to <https://console.cloud.google.com>, sign in, and create a new project, for example "Cozy Notes".
3. **APIs & Services → Library:** search for **Google Drive API** and click **Enable**.
4. **OAuth consent screen** (called **Google Auth Platform** in newer consoles):
   - Fill in the app name and your email.
   - Choose **External**.
   - Under **Audience / Test users**, add the Google account(s) you'll sync with.

   Leaving the app in "Testing" is fine for personal use.
5. **Credentials** (or **Clients**) → **Create credentials → OAuth client ID**:
   - Type: **Web application**.
   - Under **Authorized JavaScript origins**, add your site's origin, e.g. `https://<your-username>.github.io`. Add `http://localhost:8000` too if you test locally.
   - No redirect URI is needed.
6. Copy the client ID (it ends in `.apps.googleusercontent.com`) and use it in one of two ways:
   - Paste it into `js/config.js` and commit. Every device then picks it up automatically.
   - Or paste it in the app under **Sync & backup**. You'll need to do that once on each device.
7. In the app, tap the cloud button, then **Connect & sync**, and sign in with Google. Do the same on your other devices.

Sync runs when you tap **Sync now**. Sync before switching devices, and again when you pick up the other one.
Google's sign-in lasts about an hour, so after that a tap may show the Google sign-in again.

The app can only see its own hidden folder in your Drive, not your other files.

## Files

| Path | What it holds |
| --- | --- |
| `index.html`, `css/app.css` | App shell and styles |
| `js/app.js` | Notes list, calendar view, routing |
| `js/editor.js` | Note editor: text, drawing, stickers, sheets |
| `js/ink.js` | Vector stroke rendering, erasers, view transforms |
| `js/store.js`, `js/db.js` | Data model and IndexedDB storage |
| `js/backgrounds.js`, `js/stickers.js`, `js/fonts.js` | Backgrounds, sticker art, fonts and colours |
| `js/pixel/` | Live pixel wallpapers: `list.js` (names, colours), `scenes-a.js` / `scenes-b.js` (the art), `pix.js` (drawing), `host.js` + `worker.js` (runs them off the main thread) |
| `icons/pixel/` | Wallpaper thumbnails. After changing a scene, run `node scripts/make-pixel-thumbs.mjs` |
| `js/sync.js`, `js/config.js` | Google Drive sync, backup files, merge logic; your Google client ID |
| `js/ui.js`, `js/util.js`, `js/calgrid.js` | Sheets, sliders, helpers, month grid |
| `fonts/` | Self-hosted Google Fonts (SIL Open Font License / Apache 2.0) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and install |
| `android/`, `capacitor.config.json`, `package.json`, `scripts/` | Android app (Capacitor) |
