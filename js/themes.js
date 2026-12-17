// Menu themes (Forest, Cozy Midnight, Sakura Garden, Lakeside Cabin, Seaside Cove, Warm Cafe, Sky Mood)
// with optional SkyMood live weather & time integration.

import { $, $$, esc, ic, debounce } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';
import * as SkyMood from './skymood.js';

const uri = s => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
const svg = (vb, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${extra}>${body}</svg>`;

/* ---------- menu scenery SVGs ---------- */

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
<defs>
 <filter id="fb"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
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
    desc: 'Woodland canopy, deckled paper & warm wood',
    ui: 'light',
    sky: true,
    swatch: 'linear-gradient(145deg, #c9dea4 0%, #6d9946 48%, #214e2e 100%)',
    themeColor: '#dce6c8',
    backdrop: (sky) => {
      if (sky) {
        return {
          bg: sky.gradient,
          ui: sky.ui,
          html: SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) +
            `<img class="mbg-side" src="${FOREST_SIDE_TREES}" alt="" style="opacity:${sky.isNight ? '.32' : '.55'}">` +
            `<img class="mbg-bough" src="${FOREST_LEAVES}" alt="" style="filter:${sky.isNight ? 'brightness(.58) saturate(.8)' : 'none'}">`,
        };
      }
      return {
        bg: 'radial-gradient(125% 75% at 18% 8%, #f3f7df 0%, #d5e4be 40%, #a9c48d 78%, #85a46d 100%)',
        ui: 'light',
        html: `<img class="mbg-side" src="${FOREST_SIDE_TREES}" alt=""><img class="mbg-bough" src="${FOREST_LEAVES}" alt="">`,
      };
    },
  },
  {
    id: 'midnight',
    name: 'Cozy Midnight',
    desc: 'Warm dark walnut, amber glow & quiet night',
    ui: 'dark',
    sky: false,
    swatch: 'linear-gradient(145deg, #2b231e 0%, #151210 62%, #c49a0a 100%)',
    themeColor: '#0e0c0b',
    backdrop: () => ({
      bg: 'radial-gradient(110% 60% at 50% 0%, #241d17 0%, #100e0d 55%, #0b0a09 100%)',
      ui: 'dark',
      html: '',
    }),
  },
  {
    id: 'sakura',
    name: 'Sakura Garden',
    desc: 'Cherry blossoms, washi paper & rosewood',
    ui: 'light',
    sky: true,
    swatch: 'linear-gradient(145deg, #fff0f4 0%, #f7bfd2 55%, #8a4459 100%)',
    themeColor: '#fbe8ee',
    backdrop: (sky) => {
      if (sky) {
        return {
          bg: sky.gradient,
          ui: sky.ui,
          html: SkyMood.buildWeatherOverlayHtml(sky, { dense: false }) +
            `<img class="mbg-bough" src="${SAKURA_BOUGH}" alt="" style="filter:${sky.isNight ? 'brightness(.65)' : 'none'}">`,
        };
      }
      return {
        bg: 'linear-gradient(180deg, #fff3f6 0%, #fce0e9 52%, #f4c8d8 100%)',
        ui: 'light',
        html: `<img class="mbg-bough" src="${SAKURA_BOUGH}" alt="">`,
      };
    },
  },
  {
    id: 'cabin',
    name: 'Lakeside Cabin',
    desc: 'Mountain ridge, warm cedar & parchment',
    ui: 'dark',
    sky: true,
    swatch: 'linear-gradient(145deg, #2c435a 0%, #5b6d7c 50%, #9b6b47 100%)',
    themeColor: '#1b2836',
    backdrop: (sky) => {
      if (sky) {
        return {
          bg: sky.gradient,
          ui: sky.ui,
          html: SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) +
            `<img class="mbg-bottom" src="${CABIN_RIDGE}" alt="">`,
        };
      }
      return {
        bg: 'linear-gradient(180deg, #1b2c3d 0%, #2b4459 48%, #5b636a 78%, #222e36 100%)',
        ui: 'dark',
        html: `<img class="mbg-bottom" src="${CABIN_RIDGE}" alt="">`,
      };
    },
  },
  {
    id: 'ocean',
    name: 'Seaside Cove',
    desc: 'Coastal horizon, driftwood & sea-salt linen',
    ui: 'light',
    sky: true,
    swatch: 'linear-gradient(145deg, #d7eef8 0%, #6baec8 52%, #194d66 100%)',
    themeColor: '#cde6f2',
    backdrop: (sky) => {
      if (sky) {
        return {
          bg: sky.gradient,
          ui: sky.ui,
          html: SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) +
            `<img class="mbg-bottom" src="${OCEAN_HORIZON}" alt="">`,
        };
      }
      return {
        bg: 'linear-gradient(180deg, #d9eff9 0%, #a5d3e8 48%, #5d9eb8 84%, #2d6680 100%)',
        ui: 'light',
        html: `<img class="mbg-bottom" src="${OCEAN_HORIZON}" alt="">`,
      };
    },
  },
  {
    id: 'cafe',
    name: 'Warm Café',
    desc: 'Oat parchment, espresso ink & brass trim',
    ui: 'light',
    sky: false,
    swatch: 'linear-gradient(145deg, #f6ede0 0%, #d4b898 55%, #5c3d28 100%)',
    themeColor: '#efe4d4',
    backdrop: () => ({
      bg: 'radial-gradient(120% 80% at 50% 0%, #fbf5eb 0%, #ede0cc 60%, #dcc7ab 100%)',
      ui: 'light',
      html: '',
    }),
  },
  {
    id: 'skymood',
    name: 'Sky Mood',
    desc: 'Living atmospheric sky following weather & time',
    ui: 'dark',
    sky: true,
    swatch: 'linear-gradient(145deg, #3c6fb5 0%, #d89674 58%, #1d2645 100%)',
    themeColor: '#1f365c',
    backdrop: (sky) => {
      const s = sky || SkyMood.getSkyState({ ...SkyMood.getConfig(), enabled: true });
      return {
        bg: s.gradient,
        ui: s.ui,
        html: SkyMood.buildWeatherOverlayHtml(s, { dense: true }),
      };
    },
  },
];

export function getMenuThemeId() {
  return Store.getKv('menuTheme', 'forest');
}

export function getMenuTheme() {
  const id = getMenuThemeId();
  return MENU_THEMES.find(t => t.id === id) || MENU_THEMES[0];
}

export async function setMenuTheme(id) {
  await Store.setKv('menuTheme', id);
  applyMenuTheme();
}

export function applyMenuTheme() {
  const theme = getMenuTheme();
  const skyCfg = SkyMood.getConfig();
  const useLive = !!(theme.sky && (skyCfg.enabled || theme.id === 'skymood'));
  const sky = useLive ? SkyMood.getSkyState(skyCfg) : null;
  const bd = theme.backdrop(sky);

  document.body.dataset.menuTheme = theme.id;
  document.body.dataset.menuUi = bd.ui;
  document.body.classList.toggle('sky-live', !!useLive);

  const bgEl = $('#menuBg');
  if (bgEl) {
    bgEl.classList.add('bg');
    bgEl.style.background = bd.bg;
    bgEl.innerHTML = bd.html;
  }

  // Update theme-color meta when not inside editor
  if (!document.body.classList.contains('editing')) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = bd.ui === 'dark' ? '#12151c' : theme.themeColor;
  }

  // Update subtle SkyMood live weather pill if present
  const pill = $('#skyPill');
  if (pill) {
    if (useLive && sky) {
      const placeLbl = sky.place ? sky.place.name : 'Local sky';
      const tempLbl = sky.tempC !== null ? ` ${sky.tempC}°C` : '';
      pill.hidden = false;
      pill.innerHTML = `<span>${sky.condIcon}</span><b>${esc(placeLbl)}${esc(tempLbl)}</b><small>${esc(sky.condLabel)} · ${esc(sky.timeStr)}</small>`;
    } else {
      pill.hidden = true;
    }
  }
}

/* ====================================================================== */
/* Theme & SkyMood Settings Bottom Sheet                                  */
/* ====================================================================== */

const TIME_OPTS = [
  ['auto', 'Live clock'],
  ['dawn', 'Dawn'],
  ['morning', 'Morning'],
  ['noon', 'Noon'],
  ['golden', 'Golden hr'],
  ['dusk', 'Dusk'],
  ['night', 'Night'],
];

const COND_OPTS = [
  ['auto', 'Live'],
  ['CLEAR', '☀️ Clear'],
  ['PARTLY_CLOUDY', '⛅ Partly'],
  ['CLOUDY', '☁️ Cloudy'],
  ['FOG', '🌫️ Fog'],
  ['DRIZZLE', '🌦️ Drizzle'],
  ['RAIN', '🌧️ Rain'],
  ['SNOW', '❄️ Snow'],
  ['STORM', '⛈️ Storm'],
];

export function openThemeSheet(onUpdated) {
  const s = UI.openSheet({
    title: 'Themes & SkyMood',
    cls: 'tall',
    html: '<div id="themeSheetRoot" class="theme-sheet"></div>',
  });
  const root = s.body.querySelector('#themeSheetRoot');

  const render = () => {
    const curId = getMenuThemeId();
    const cfg = SkyMood.getConfig();
    const sky = SkyMood.getSkyState(cfg);

    root.innerHTML = `
      <div class="flabel">Menu theme</div>
      <div class="mtheme-grid">
        ${MENU_THEMES.map(t => `
          <button class="mtheme-card${t.id === curId ? ' on' : ''}" data-mt="${t.id}">
            <span class="mtheme-sw" style="background:${t.swatch}">
              ${t.sky ? '<i class="mtheme-sky" title="Supports live weather & time">☁️</i>' : ''}
            </span>
            <b>${esc(t.name)}</b>
            <small>${esc(t.desc)}</small>
          </button>`).join('')}
      </div>

      <div class="sky-box">
        <div class="sky-box-head">
          <div>
            <b>${ic('sunCloud')} SkyMood Weather &amp; Time</b>
            <small>Optionally adapt supported menu &amp; note themes to real weather and sun position.</small>
          </div>
          <label class="toggle">
            <input type="checkbox" id="skyToggle" ${cfg.enabled ? 'checked' : ''}>
            <span class="toggle-track"></span>
          </label>
        </div>

        <div class="sky-controls${cfg.enabled ? '' : ' dimmed'}">
          <div class="sky-place-row">
            <div class="sky-place-info">
              ${cfg.place
                ? `<b>${ic('pinLoc')} ${esc(cfg.place.display || cfg.place.name)}</b>
                   <small>${sky.condIcon} ${sky.tempC !== null ? `${sky.tempC}°C · ` : ''}${esc(sky.condLabel)} · ${esc(sky.phaseLabel)} (${esc(sky.timeStr)})</small>`
                : `<b>${ic('pinLoc')} No place set yet</b><small>Search a city below to follow its live weather &amp; local time.</small>`}
            </div>
            ${cfg.place ? `<button class="icon-btn" id="skyRefresh" aria-label="Refresh weather">${ic('sync')}</button>` : ''}
          </div>

          <div class="sky-search">
            <input type="search" id="skySearchIn" placeholder="Search city (e.g. Manila, Tokyo)…" autocomplete="off">
            <button class="btn ghost small-btn" id="skySearchBtn">Find</button>
          </div>
          <div id="skyResults" class="sky-results"></div>

          <details class="sky-preview-acc"${sky.previewActive ? ' open' : ''}>
            <summary>Try time &amp; weather preview ${sky.previewActive ? '(Active)' : '(Optional)'}</summary>
            <div class="flabel">Time of day</div>
            <div class="pill-wrap">
              ${TIME_OPTS.map(([k, lbl]) => `<button class="mini-pill${cfg.previewTime === k ? ' on' : ''}" data-pt="${k}">${esc(lbl)}</button>`).join('')}
            </div>
            <div class="flabel">Weather mood</div>
            <div class="pill-wrap">
              ${COND_OPTS.map(([k, lbl]) => `<button class="mini-pill${cfg.previewCond === k ? ' on' : ''}" data-pc="${k}">${esc(lbl)}</button>`).join('')}
            </div>
          </details>
        </div>
      </div>
    `;

    bindSheetEvents();
  };

  const doSearch = async () => {
    const inp = root.querySelector('#skySearchIn');
    const out = root.querySelector('#skyResults');
    const q = inp.value.trim();
    if (!q) { out.innerHTML = ''; return; }
    out.innerHTML = '<div class="sky-res-msg">Searching places…</div>';
    try {
      const list = await SkyMood.searchPlaces(q);
      if (!list.length) {
        out.innerHTML = '<div class="sky-res-msg">No matching places found.</div>';
        return;
      }
      out.innerHTML = list.map((p, i) => `
        <button class="sky-res-item" data-pi="${i}">
          <b>${esc(p.name)}</b>
          <small>${esc([p.admin, p.country].filter(Boolean).join(', '))}</small>
        </button>`).join('');
      out._list = list;
    } catch {
      out.innerHTML = '<div class="sky-res-msg">Could not reach Open-Meteo right now.</div>';
    }
  };

  const bindSheetEvents = () => {
    for (const b of $$('[data-mt]', root)) {
      b.addEventListener('click', async () => {
        await setMenuTheme(b.dataset.mt);
        onUpdated && onUpdated();
        render();
      });
    }
    const tog = root.querySelector('#skyToggle');
    if (tog) {
      tog.addEventListener('change', async () => {
        await SkyMood.setConfig({ enabled: tog.checked });
        if (tog.checked && SkyMood.getConfig().place) await SkyMood.refreshWeather(false);
        applyMenuTheme();
        onUpdated && onUpdated();
        render();
      });
    }
    const ref = root.querySelector('#skyRefresh');
    if (ref) {
      ref.addEventListener('click', async () => {
        ref.classList.add('spin');
        await SkyMood.refreshWeather(true);
        ref.classList.remove('spin');
        applyMenuTheme();
        onUpdated && onUpdated();
        UI.toast('Weather updated');
        render();
      });
    }
    const sBtn = root.querySelector('#skySearchBtn');
    const sIn = root.querySelector('#skySearchIn');
    if (sBtn) sBtn.addEventListener('click', doSearch);
    if (sIn) {
      sIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
    }
    const resBox = root.querySelector('#skyResults');
    if (resBox) {
      resBox.addEventListener('click', async e => {
        const b = e.target.closest('[data-pi]');
        if (!b || !resBox._list) return;
        const p = resBox._list[+b.dataset.pi];
        UI.toast(`Setting location to ${p.name}…`);
        await SkyMood.setPlace(p);
        applyMenuTheme();
        onUpdated && onUpdated();
        UI.toast(`SkyMood set to ${p.name}`);
        render();
      });
    }
    for (const b of $$('[data-pt]', root)) {
      b.addEventListener('click', async () => {
        await SkyMood.setConfig({ enabled: true, previewTime: b.dataset.pt });
        applyMenuTheme();
        onUpdated && onUpdated();
        render();
      });
    }
    for (const b of $$('[data-pc]', root)) {
      b.addEventListener('click', async () => {
        await SkyMood.setConfig({ enabled: true, previewCond: b.dataset.pc });
        applyMenuTheme();
        onUpdated && onUpdated();
        render();
      });
    }
  };

  render();
  return s;
}
