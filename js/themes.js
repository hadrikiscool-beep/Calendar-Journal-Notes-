// Menu Themes: Page 1 (Standard crafted themes) & Page 2 (live pixel wallpapers — Pro/Personal).
// Each menu theme also ships its own unique custom-designed physical calendar frame!

import { $, $$, esc, ic } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import * as Monetize from './monetize.js';
import { PIXEL_SCENES, pixelSceneById, pixelSceneForMenu, pixelThumb } from './pixel/list.js';
import { mountPixelScene, unmountPixelScene, pixelThumbHtml } from './pixel/host.js';

const uri = s => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
const svg = (vb, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${extra}>${body}</svg>`;

/* ---------- Standard Menu Backdrop Scenery ---------- */

const FOREST_LEAVES = uri(svg('0 0 320 220', `
<g>
  <path d="M330 -10 C272 28 214 54 148 86 M236 44 C208 26 184 18 158 20 M196 62 C180 94 166 118 136 138" fill="none" stroke="#45672f" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="268" cy="18" rx="28" ry="12" fill="#81b150" transform="rotate(-24 268 18)"/>
  <ellipse cx="226" cy="22" rx="25" ry="11" fill="#a8d16a" transform="rotate(-36 226 22)"/>
  <ellipse cx="180" cy="28" rx="22" ry="10" fill="#92c05c" transform="rotate(-14 180 28)"/>
  <ellipse cx="246" cy="58" rx="26" ry="12" fill="#679641" transform="rotate(15 246 58)"/>
  <ellipse cx="202" cy="64" rx="24" ry="11" fill="#8ebc58" transform="rotate(-18 202 64)"/>
  <ellipse cx="152" cy="84" rx="22" ry="10" fill="#a5ce6c" transform="rotate(-26 152 84)"/>
  <ellipse cx="174" cy="112" rx="21" ry="10" fill="#739e47" transform="rotate(28 174 112)"/>
  <ellipse cx="134" cy="136" rx="20" ry="9" fill="#89b754" transform="rotate(18 134 136)"/>
  <ellipse cx="290" cy="48" rx="24" ry="11" fill="#557e34" transform="rotate(24 290 48)"/>
</g>`));

const FOREST_SIDE_TREES = uri(svg('0 0 400 720', `
<defs><filter id="fb"><feGaussianBlur stdDeviation="5"/></filter></defs>
<g filter="url(#fb)" opacity=".42">
 <rect x="-14" y="0" width="54" height="720" fill="#3a4c28"/>
 <rect x="364" y="0" width="52" height="720" fill="#2e3f21"/>
 <circle cx="48" cy="110" r="95" fill="#6e9b45"/>
 <circle cx="350" cy="150" r="110" fill="#5a8739"/>
 <circle cx="24" cy="420" r="90" fill="#4f7c33"/>
 <circle cx="378" cy="480" r="115" fill="#46702d"/>
 <circle cx="180" cy="40" r="130" fill="#d7e6a8" opacity=".55"/>
</g>`, 'preserveAspectRatio="none"'));

const SAKURA_BOUGH = uri(svg('0 0 300 200', `
<path d="M310 10 C250 32 200 50 130 74 M215 44 C190 24 166 16 144 18 M175 60 C162 88 148 106 120 120" fill="none" stroke="#6f4d45" stroke-width="5.5" stroke-linecap="round"/>
${[[260, 20, 1.3], [218, 22, 1.15], [174, 24, 1.05], [230, 54, 1.2], [186, 62, 1.1], [140, 74, 1.15], [156, 102, 1], [122, 120, .95]].map(([x, y, s]) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-8" rx="5.5" ry="7.8" fill="#ffc5d6" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#ff8fb1"/></g>`
).join('')}`));

const CABIN_RIDGE = uri(svg('0 0 400 180', `
<path d="M0 95 Q85 48 165 78 T340 60 L400 84 V180 H0Z" fill="#293d4a" opacity=".55"/>
<path d="M0 122 Q115 86 220 110 T400 98 V180 H0Z" fill="#1c2d36" opacity=".75"/>
<rect y="146" width="400" height="34" fill="#13222b" opacity=".72"/>`, 'preserveAspectRatio="xMidYMax slice"'));

const OCEAN_HORIZON = uri(svg('0 0 400 180', `
<path d="M0 80 Q60 70 120 80 T240 80 T360 80 T400 80 V180 H0Z" fill="#1a526e" opacity=".48"/>
<path d="M0 110 Q60 100 120 110 T240 110 T360 110 T400 110 V180 H0Z" fill="#123f57" opacity=".62"/>
<path d="M0 142 Q60 134 120 142 T240 142 T360 142 T400 142 V180 H0Z" fill="#0d2f42" opacity=".76"/>`, 'preserveAspectRatio="xMidYMax slice"'));

export const MENU_THEMES = [
  {
    id: 'forest',
    name: 'Sunlit Forest',
    desc: 'Botanical deckled calendar & warm wood',
    ui: 'light',
    swatch: 'linear-gradient(145deg, #c9dea4 0%, #6d9946 48%, #214e2e 100%)',
    themeColor: '#dce6c8',
    backdrop: () => ({
      bg: 'radial-gradient(125% 75% at 18% 8%, #f3f7df 0%, #d5e4be 40%, #a9c48d 78%, #85a46d 100%)',
      html: `<img class="mbg-side" src="${FOREST_SIDE_TREES}" alt=""><img class="mbg-bough" src="${FOREST_LEAVES}" alt="">`,
    }),
  },
  {
    id: 'sakura',
    name: 'Sakura Garden',
    desc: 'Spiral ribbon calendar & cherry blossoms',
    ui: 'light',
    swatch: 'linear-gradient(145deg, #fff0f4 0%, #f7bfd2 55%, #8a4459 100%)',
    themeColor: '#fbe8ee',
    backdrop: () => ({
      bg: 'linear-gradient(180deg, #fff3f6 0%, #fce0e9 52%, #f4c8d8 100%)',
      html: `<img class="mbg-bough" src="${SAKURA_BOUGH}" alt="">`,
    }),
  },
  {
    id: 'midnight',
    name: 'Cozy Midnight',
    desc: 'Gold-foil leather planner & starry hush',
    ui: 'dark',
    swatch: 'linear-gradient(145deg, #2b231e 0%, #151210 62%, #c49a0a 100%)',
    themeColor: '#0e0c0b',
    backdrop: () => ({
      bg: 'radial-gradient(110% 60% at 50% 0%, #241d17 0%, #100e0d 55%, #0b0a09 100%)',
      html: '',
    }),
  },
  {
    id: 'cabin',
    name: 'Lakeside Cabin',
    desc: 'Timber clipboard calendar & cedar warmth',
    ui: 'dark',
    swatch: 'linear-gradient(145deg, #2c435a 0%, #5b6d7c 50%, #9b6b47 100%)',
    themeColor: '#1b2836',
    backdrop: () => ({
      bg: 'linear-gradient(180deg, #1b2c3d 0%, #2b4459 48%, #5b636a 78%, #222e36 100%)',
      html: `<img class="mbg-bottom" src="${CABIN_RIDGE}" alt="">`,
    }),
  },
  {
    id: 'ocean',
    name: 'Seaside Cove',
    desc: 'Driftwood rope-hung linen calendar',
    ui: 'light',
    swatch: 'linear-gradient(145deg, #d7eef8 0%, #6baec8 52%, #194d66 100%)',
    themeColor: '#cde6f2',
    backdrop: () => ({
      bg: 'linear-gradient(180deg, #d9eff9 0%, #a5d3e8 48%, #5d9eb8 84%, #2d6680 100%)',
      html: `<img class="mbg-bottom" src="${OCEAN_HORIZON}" alt="">`,
    }),
  },
  {
    id: 'cafe',
    name: 'Warm Café',
    desc: 'Stitched espresso ledger & brass tabs',
    ui: 'light',
    swatch: 'linear-gradient(145deg, #f6ede0 0%, #d4b898 55%, #5c3d28 100%)',
    themeColor: '#efe4d4',
    backdrop: () => ({
      bg: 'radial-gradient(120% 80% at 50% 0%, #fbf5eb 0%, #ede0cc 60%, #dcc7ab 100%)',
      html: '',
    }),
  },
];

/* ====================================================================== */
/* Unique Custom Physical Calendar Decorations per Menu Theme             */
/* ====================================================================== */

export function calendarDecorHtml(themeId) {
  if (themeId === 'sakura') {
    // Original rose-gold wire coil rings + botanical sakura corner sprays
    return `<div class="cal-deco cal-deco-sakura" aria-hidden="true">
      <div class="cd-coils">${'<i></i>'.repeat(10)}</div>
      <svg class="cd-corner tl" viewBox="0 0 84 84"><path d="M8 74C10 42 22 20 56 12" fill="none" stroke="#8a5a58" stroke-width="2" stroke-linecap="round"/><g fill="#f9bfd0" stroke="#cf7f96" stroke-width="1"><circle cx="24" cy="24" r="7"/><circle cx="38" cy="18" r="5"/><circle cx="15" cy="40" r="4.5"/></g><circle cx="24" cy="24" r="2.2" fill="#d96b8c"/></svg>
      <svg class="cd-corner tr" viewBox="0 0 84 84"><path d="M18 14C42 14 62 24 74 52" fill="none" stroke="#c87a92" stroke-width="2" stroke-linecap="round"/><path d="M46 18c8-7 17-4 14 4-3 6-12 2-14-4zm0 0c-9-5-16 1-11 8 4 5 11-2 11-8z" fill="#f7b3c7" stroke="#b9647e" stroke-width="1.2"/></svg>
      <svg class="cd-corner bl" viewBox="0 0 84 84"><path d="M10 18C12 46 26 68 62 74" fill="none" stroke="#8a5a58" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="22" cy="56" rx="6" ry="3" fill="#9bc28c" transform="rotate(-30 22 56)"/><circle cx="32" cy="66" r="5.5" fill="#f9bfd0" stroke="#cf7f96" stroke-width="1"/></svg>
      <svg class="cd-corner br" viewBox="0 0 84 84"><path d="M74 20C70 48 56 68 22 74" fill="none" stroke="#8a5a58" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="60" cy="56" rx="6" ry="3" fill="#9bc28c" transform="rotate(30 60 56)"/><circle cx="50" cy="66" r="5.5" fill="#f9bfd0" stroke="#cf7f96" stroke-width="1"/></svg>
    </div>`;
  }
  if (themeId === 'forest') {
    // Deckled handmade botanical paper with pressed fern sprigs & wood-pin header
    return `<div class="cal-deco cal-deco-forest" aria-hidden="true">
      <span class="cd-wood-pin"></span>
      <svg class="cd-corner tl" viewBox="0 0 80 80"><path d="M10 64C14 38 28 20 52 12" fill="none" stroke="#5b7844" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="22" cy="36" rx="7" ry="3" fill="#7ba157" opacity=".7" transform="rotate(-35 22 36)"/><ellipse cx="36" cy="22" rx="6.5" ry="2.8" fill="#8fb365" opacity=".7" transform="rotate(-20 36 22)"/></svg>
      <svg class="cd-corner br" viewBox="0 0 80 80"><path d="M70 16C66 42 52 60 28 68" fill="none" stroke="#5b7844" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="58" cy="44" rx="7" ry="3" fill="#7ba157" opacity=".7" transform="rotate(145 58 44)"/><ellipse cx="44" cy="58" rx="6.5" ry="2.8" fill="#8fb365" opacity=".7" transform="rotate(160 44 58)"/></svg>
    </div>`;
  }
  if (themeId === 'midnight') {
    // Stitched dark leather & gold-foil corner brackets + crescent seal
    return `<div class="cal-deco cal-deco-midnight" aria-hidden="true">
      <span class="cd-brass-corner tl"></span><span class="cd-brass-corner tr"></span>
      <span class="cd-brass-corner bl"></span><span class="cd-brass-corner br"></span>
      <svg class="cd-crest" viewBox="0 0 60 20"><path d="M8 10h14M38 10h14" stroke="#d8ad45" stroke-width="1.2" opacity=".6"/><path d="M32 4a6 6 0 100 12 4.5 4.5 0 110-12z" fill="#e6be58"/></svg>
    </div>`;
  }
  if (themeId === 'cabin') {
    // Timber wall clipboard with twin antique brass binder clips & bottom pine border
    return `<div class="cal-deco cal-deco-cabin" aria-hidden="true">
      <div class="cd-clips"><i></i><i></i></div>
      <div class="cd-timber-bar"></div>
    </div>`;
  }
  if (themeId === 'ocean') {
    // Driftwood top dowel hung with braided twine + subtle sea wave rule
    return `<div class="cal-deco cal-deco-ocean" aria-hidden="true">
      <div class="cd-driftwood"><i></i><i></i></div>
      <svg class="cd-wave-foot" viewBox="0 0 320 14" preserveAspectRatio="none"><path d="M0 7Q20 1 40 7T80 7T120 7T160 7T200 7T240 7T280 7T320 7" fill="none" stroke="#4d8da6" stroke-width="1.6" opacity=".42"/></svg>
    </div>`;
  }
  if (themeId === 'cafe') {
    // Stitched vintage café ledger with brass rivets & subtle espresso cup watermark
    return `<div class="cal-deco cal-deco-cafe" aria-hidden="true">
      <span class="cd-rivet tl"></span><span class="cd-rivet tr"></span>
      <span class="cd-rivet bl"></span><span class="cd-rivet br"></span>
      <span class="cd-coffee-ring"></span>
    </div>`;
  }
  return '';
}

/* ====================================================================== */
/* Active Menu Theme Persistence & Application                            */
/* ====================================================================== */

export function getMenuThemeConfig() {
  const saved = Store.getKv('menuTheme', 'forest');
  const mode = Store.getKv('menuThemeMode', 'standard'); // 'standard' | 'pixel'
  const id = MENU_THEMES.some(t => t.id === saved) ? saved : 'forest';
  const pixel = (pixelSceneById(Store.getKv('menuPixel', '')) || pixelSceneForMenu(id)).id;
  return { id, pixel, mode: mode === 'pixel' && Monetize.isProUnlocked() ? 'pixel' : 'standard' };
}

export function getMenuTheme() {
  const { id } = getMenuThemeConfig();
  return MENU_THEMES.find(t => t.id === id) || MENU_THEMES[0];
}

// Standard: id is a menu theme. Pixel: id is a wallpaper, and the matching calendar and buttons come with it.
export async function setMenuTheme(id, mode = 'standard') {
  if (mode === 'pixel') {
    const px = pixelSceneById(id);
    await Store.setKv('menuPixel', px.id);
    id = px.cal;
  }
  await Store.setKv('menuTheme', id);
  await Store.setKv('menuThemeMode', mode);
  applyMenuTheme();
}

export function applyMenuTheme() {
  const { id, pixel, mode } = getMenuThemeConfig();
  const theme = MENU_THEMES.find(t => t.id === id) || MENU_THEMES[0];
  const bgEl = $('#menuBg');
  const pxScene = mode === 'pixel' ? pixelSceneById(pixel) : null;
  const ui = pxScene ? pxScene.ui : theme.ui;

  document.body.dataset.menuTheme = theme.id;
  document.body.dataset.menuUi = ui;
  document.body.dataset.menuMode = mode;
  // index.html reads this before any script loads, so the app opens looking right.
  try { localStorage.setItem('cozy-look', JSON.stringify({ theme: theme.id, ui, mode, base: pxScene ? pxScene.base : '', img: pxScene ? pixelThumb(pxScene.id) : '' })); } catch { /* ignore */ }

  if (bgEl) {
    bgEl.classList.add('bg');
    const look = pxScene ? pxScene.id : `std-${theme.id}`, same = bgEl.dataset.look === look;
    bgEl.dataset.look = look;
    if (pxScene) {
      mountPixelScene(bgEl, pxScene.id, { still: false });
    } else if (!same) {
      unmountPixelScene(bgEl);
      const bd = theme.backdrop();
      bgEl.style.background = bd.bg;
      bgEl.innerHTML = bd.html;
    }
  }

  // Mount unique calendar physical decoration
  const calDeco = $('#calDecor');
  if (calDeco) calDeco.innerHTML = calendarDecorHtml(theme.id);

  if (!document.body.classList.contains('editing')) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = ui === 'dark' ? '#12151c' : theme.themeColor;
  }
}

/* ====================================================================== */
/* Two-Page Menu Theme Picker (Page 1: Standard · Page 2: Pixel ✨)       */
/* ====================================================================== */

export function openThemeSheet(onUpdated) {
  const cur = getMenuThemeConfig();
  let page = cur.mode; // 'standard' | 'pixel'

  const s = UI.openSheet({
    title: 'Menu Themes',
    cls: 'tall',
    html: `<div class="seg" id="mtTabs">
        <button data-mtab="standard" class="${page === 'standard' ? 'on' : ''}">Standard</button>
        <button data-mtab="pixel" class="${page === 'pixel' ? 'on' : ''}">Pixel ✨${Monetize.hasPaywall() ? ' 🔒' : ''}</button>
      </div>
      <div id="themeSheetRoot" class="theme-sheet"></div>`,
  });

  const root = s.body.querySelector('#themeSheetRoot');

  const render = () => {
    const active = getMenuThemeConfig();
    const locked = Monetize.hasPaywall();
    for (const b of $$('[data-mtab]', s.body)) b.classList.toggle('on', b.dataset.mtab === page);

    if (page === 'standard') {
      root.innerHTML = `
        <p class="sheet-hint">Each menu theme also gives your Calendar its own handcrafted physical design.</p>
        <div class="mtheme-grid">
          ${MENU_THEMES.map(t => `
            <button class="mtheme-card${active.id === t.id && active.mode === 'standard' ? ' on' : ''}" data-mt="${t.id}" data-mode="standard">
              <span class="mtheme-sw" style="background:${t.swatch}"></span>
              <b>${esc(t.name)}</b>
              <small>${esc(t.desc)}</small>
            </button>`).join('')}
        </div>`;
    } else {
      root.innerHTML = `
        <p class="sheet-hint">Hand-made pixel worlds that quietly move behind the menu. Each one brings a matching calendar.</p>
        ${locked ? `<button class="pro-banner" id="mtProBanner"><span>✨ <b>Unlock Pixel Menu Themes</b><small>One-time Google Play Pro unlock · No account needed</small></span>${ic('lock')}</button>` : ''}
        <div class="mtheme-grid">
          ${PIXEL_SCENES.map(px => `<button class="mtheme-card${active.pixel === px.id && active.mode === 'pixel' ? ' on' : ''}${locked ? ' is-locked' : ''}" data-mt="${px.id}" data-mode="pixel">
              <span class="mtheme-sw mtheme-px">
                ${pixelThumbHtml(px.id)}
                ${locked ? `<i class="pro-lock-chip">${ic('lock')}</i>` : '<i class="px-badge">LIVE</i>'}
              </span>
              <b>${esc(px.name)}</b>
              <small>${esc(px.desc)}</small>
            </button>`).join('')}
        </div>`;
    }
  };

  s.body.addEventListener('click', async e => {
    const tab = e.target.closest('[data-mtab]');
    if (tab) { page = tab.dataset.mtab; render(); return; }
    if (e.target.closest('#mtProBanner')) {
      Monetize.openPaywallSheet('Live Pixel Themes', () => { render(); onUpdated && onUpdated(); });
      return;
    }
    const card = e.target.closest('[data-mt]');
    if (!card) return;
    const mode = card.dataset.mode;
    if (mode === 'pixel' && Monetize.hasPaywall()) {
      Monetize.openPaywallSheet('Live Pixel Themes', async () => {
        await setMenuTheme(card.dataset.mt, 'pixel');
        render();
        onUpdated && onUpdated();
      });
      return;
    }
    for (const c of $$('[data-mt]', root)) c.classList.toggle('on', c === card);
    await setMenuTheme(card.dataset.mt, mode);
    onUpdated && onUpdated();
  });

  render();
  return s;
}
