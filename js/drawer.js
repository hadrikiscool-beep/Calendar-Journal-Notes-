// Top-Down Wooden Desk Drawer for the Note Editor.
// Closed by default at the bottom edge; pulling it up opens the full wooden organizer drawer,
// displaying illustrated stationery resting directly inside compartments (clickable art, not boxed buttons).

import { $$, esc, ic } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';

export const DRAWER_FINISHES = [
  { id: 'oak', name: 'Honey Oak', wood1: '#b8834f', wood2: '#8f5e32', well: '#6c4523', rim: '#cfa06d', brass: '#e3be68' },
  { id: 'walnut', name: 'Dark Walnut', wood1: '#5c3c28', wood2: '#3f2719', well: '#2a190f', rim: '#785239', brass: '#dfb862' },
  { id: 'sage', name: 'Forest Sage', wood1: '#4d6b50', wood2: '#354d38', well: '#263828', rim: '#6c8c6f', brass: '#e0c072' },
  { id: 'sakura', name: 'Blush Wood', wood1: '#d9a5b3', wood2: '#b37a8b', well: '#8f5d6d', rim: '#edc0cc', brass: '#f2d594' },
  { id: 'cream', name: 'Cream Desk', wood1: '#dfd2bc', wood2: '#bfb096', well: '#9e8f77', rim: '#efe4d2', brass: '#c99c4a' },
];

const DEFAULT_CFG = {
  finish: 'oak',
  simpleMode: false,
};

export function getDrawerConfig() {
  return { ...DEFAULT_CFG, ...(Store.getKv('deskDrawer', {}) || {}) };
}

export async function setDrawerConfig(patch) {
  const next = { ...getDrawerConfig(), ...patch };
  await Store.setKv('deskDrawer', next);
  return next;
}

export function finishById(id) {
  return DRAWER_FINISHES.find(f => f.id === id) || DRAWER_FINISHES[0];
}

/* ====================================================================== */
/* Original Top-Down Illustrated Wooden Desk Drawer SVG + Direct Hit Items*/
/* ====================================================================== */

export function renderDrawerHtml(cfg) {
  const fin = finishById(cfg.finish);
  const vars = `--dw1:${fin.wood1};--dw2:${fin.wood2};--dww:${fin.well};--dwr:${fin.rim};--dwb:${fin.brass}`;

  return `
  <div class="dw-dock dw-fin-${esc(fin.id)}" id="dwDock" style="${vars}" data-open="0">
    <div class="dw-scrim" id="dwScrim"></div>
    <div class="dw-body" id="dwBody">
      <!-- Closed drawer front lip + antique brass pull handle -->
      <div class="dw-front" id="dwHandle" role="button" tabindex="0" aria-label="Pull up wooden stationery drawer">
        <span class="dw-lip-grain"></span>
        <span class="dw-pull-wrap">
          <span class="dw-handle-mount"><i></i><i></i></span>
          <span class="dw-handle-bar"></span>
        </span>
        <span class="dw-hint-lbl" id="dwHintLbl">Pull up drawer</span>
      </div>

      <!-- Open top-down wooden organizer interior: drawn stationery items resting in trays -->
      <div class="dw-tray" id="dwTray">
        <div class="dw-tray-inner">

          <!-- Compartment 1 (Left tall): Writing & Drawing Instruments -->
          <div class="dw-comp dw-comp-pens">
            <button class="dw-item dw-crayons" data-act="draw" aria-label="Draw" title="Crayons & pencils — Draw">
              <svg viewBox="0 0 88 118" aria-hidden="true">
                <!-- Coral crayon -->
                <g transform="translate(8 6) rotate(-5 12 50)">
                  <path d="M6 18 L12 2 L18 18 Z" fill="#e65c4f"/>
                  <rect x="5" y="18" width="14" height="84" rx="2.5" fill="#f07264"/>
                  <rect x="5" y="30" width="14" height="52" fill="#f7c8b8"/>
                  <path d="M5 36h14M5 41h14M5 72h14M5 77h14" stroke="#3d2420" stroke-width="2"/>
                  <ellipse cx="12" cy="56" rx="4.5" ry="9" fill="#3d2420" opacity=".75"/>
                </g>
                <!-- Ochre wooden pencil -->
                <g transform="translate(32 4) rotate(2 10 52)">
                  <path d="M5 17 L10 2 L15 17 Z" fill="#f0d5a8"/>
                  <path d="M8 7 L10 2 L12 7 Z" fill="#2e2926"/>
                  <rect x="5" y="17" width="10" height="72" fill="#e8b643"/>
                  <rect x="8.5" y="17" width="3" height="72" fill="#f6d272" opacity=".6"/>
                  <rect x="5" y="89" width="10" height="6" fill="#c9ccd1"/>
                  <rect x="5" y="95" width="10" height="9" rx="2" fill="#e88d9c"/>
                </g>
                <!-- Teal marker / colored pencil -->
                <g transform="translate(55 10) rotate(6 10 50)">
                  <path d="M5 16 L10 2 L15 16 Z" fill="#4f998c"/>
                  <rect x="4.5" y="16" width="11" height="82" rx="2" fill="#3d7e73"/>
                  <rect x="4.5" y="30" width="11" height="10" fill="#d9efe9" opacity=".7"/>
                  <rect x="7.5" y="16" width="2.5" height="82" fill="#fff" opacity=".18"/>
                </g>
              </svg>
              <span class="dw-cap">Draw</span>
            </button>

            <button class="dw-item dw-fountain" data-act="fmt" aria-label="Text style and fonts" title="Fountain pen — Fonts & style">
              <svg viewBox="0 0 56 118" aria-hidden="true">
                <g transform="rotate(-4 28 58)">
                  <path d="M23 24 L28 4 L33 24 Z" fill="#e8c36c"/>
                  <path d="M28 6 V22" stroke="#6b4b14" stroke-width="1.5"/>
                  <circle cx="28" cy="14" r="1.7" fill="#6b4b14"/>
                  <rect x="21" y="24" width="14" height="7" rx="1.5" fill="#d4ab4e"/>
                  <rect x="20" y="31" width="16" height="66" rx="6" fill="#223e36"/>
                  <rect x="23" y="33" width="3.5" height="58" rx="1.5" fill="#fff" opacity=".2"/>
                  <rect x="20" y="86" width="16" height="5" fill="#e8c36c"/>
                  <rect x="22" y="97" width="12" height="9" rx="4" fill="#182e28"/>
                </g>
              </svg>
              <span class="dw-cap">Fonts</span>
            </button>

            <button class="dw-item dw-tube" data-act="color" aria-label="Text colour" title="Paint tube — Text colour & highlight">
              <svg viewBox="0 0 60 112" aria-hidden="true">
                <g transform="rotate(6 30 56)">
                  <rect x="23" y="8" width="14" height="11" rx="2" fill="#e0d3be"/>
                  <path d="M18 19 H42 L39 86 Q30 92 21 86 Z" fill="#f7f1e5" stroke="#c8b79b" stroke-width="1.5"/>
                  <path d="M19.5 34 H40.5 L39 68 H21 Z" fill="var(--cur-color, #e06558)"/>
                  <rect x="19" y="85" width="22" height="9" rx="2" fill="#cfc0a7"/>
                  <circle cx="30" cy="51" r="6" fill="#fff" opacity=".22"/>
                </g>
              </svg>
              <span class="dw-cap">Colour</span>
            </button>
          </div>

          <!-- Compartment 2 (Top-right): Painter's Palette, Sticker Sheet, Extra Note Page -->
          <div class="dw-comp dw-comp-art">
            <button class="dw-item dw-palette" data-act="bg" aria-label="Background and PixelCore themes" title="Palette — Note themes & PixelCore">
              <svg viewBox="0 0 92 74" aria-hidden="true">
                <path d="M44 7 C20 7 6 22 6 39 C6 55 20 67 42 67 C51 67 56 62 56 56 C56 52 53 50 53 47 C53 43 57 41 62 41 H70 C81 41 86 34 86 27 C86 15 68 7 44 7 Z" fill="#d9ae7a" stroke="#966a3c" stroke-width="2"/>
                <circle cx="24" cy="30" r="6.2" fill="#e05c52"/>
                <circle cx="39" cy="19" r="6.2" fill="#f2c449"/>
                <circle cx="57" cy="21" r="6.2" fill="#63b072"/>
                <circle cx="24" cy="48" r="6.2" fill="#5c95dc"/>
                <circle cx="42" cy="53" r="5.5" fill="#b47cd9"/>
                <ellipse cx="70" cy="29" rx="6" ry="4.5" fill="var(--dww, #5c3a1d)"/>
              </svg>
              <span class="dw-cap">Themes</span>
            </button>

            <button class="dw-item dw-stickers" data-act="stickers" aria-label="Stickers and photos" title="Sticker sheet — Stickers & photos">
              <svg viewBox="0 0 74 74" aria-hidden="true">
                <g transform="rotate(-5 37 37)">
                  <rect x="9" y="7" width="54" height="58" rx="6" fill="#fff9ee" stroke="#d5c4a3" stroke-width="1.8"/>
                  <path d="M48 7 L63 22 H51 Q48 22 48 19 Z" fill="#ead9ba"/>
                  <path d="M27 20 L29.6 25.4 L35.6 26.2 L31.2 30.2 L32.4 36 L27 33.1 L21.6 36 L22.8 30.2 L18.4 26.2 L24.4 25.4 Z" fill="#f3be3b"/>
                  <path d="M46 31 C42.5 27.5 38 29.8 39.2 34.4 C40.4 38 46 41.5 46 41.5 C46 41.5 51.6 38 52.8 34.4 C54 29.8 49.5 27.5 46 31 Z" fill="#ed7894"/>
                  <circle cx="25" cy="50" r="6" fill="#7ec28b"/>
                  <circle cx="45" cy="52" r="5" fill="#77b0ee"/>
                </g>
              </svg>
              <span class="dw-cap">Stickers</span>
            </button>

            <button class="dw-item dw-sheet" data-act="addPage" aria-label="Add extra page" title="Loose-leaf sheet — Add extra page">
              <svg viewBox="0 0 72 74" aria-hidden="true">
                <g transform="rotate(4 36 37)">
                  <rect x="16" y="10" width="44" height="54" rx="4" fill="#e9dec6" stroke="#c3ae8a" stroke-width="1.4"/>
                  <rect x="10" y="6" width="44" height="54" rx="4" fill="#fffbf2" stroke="#cbb896" stroke-width="1.6"/>
                  <path d="M17 19 H47 M17 27 H45 M17 35 H40 M17 43 H34" stroke="#bdcde0" stroke-width="2" stroke-linecap="round"/>
                  <circle cx="48" cy="50" r="11" fill="#235c36" stroke="#fff" stroke-width="2"/>
                  <path d="M48 45 V55 M43 50 H53" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
                </g>
              </svg>
              <span class="dw-cap">+ Page</span>
            </button>
          </div>

          <!-- Compartment 3 (Bottom-right): Small Desk Trinkets (Pin, Date Tag, Padlock, Details Ruler) -->
          <div class="dw-comp dw-comp-bits">
            <button class="dw-item dw-bit dw-pin" data-act="pin" aria-label="Pin note" title="Brass pushpin — Pin note">
              <svg viewBox="0 0 54 54" aria-hidden="true">
                <g transform="rotate(26 27 27)">
                  <path d="M27 30 V48" stroke="#d0d5dd" stroke-width="3" stroke-linecap="round"/>
                  <ellipse cx="27" cy="29" rx="11" ry="4.4" fill="#c94141"/>
                  <path d="M20 15 L18 28 H36 L34 15 Z" fill="#e05650"/>
                  <ellipse cx="27" cy="14" rx="9.5" ry="3.8" fill="#f38278"/>
                </g>
              </svg>
              <span class="dw-cap" id="dwPinLbl">Pin</span>
            </button>

            <button class="dw-item dw-bit dw-date" data-act="date" aria-label="Link calendar date" title="Calendar tag — Link to date">
              <svg viewBox="0 0 58 54" aria-hidden="true">
                <g transform="rotate(-6 29 27)">
                  <rect x="8" y="13" width="42" height="33" rx="6" fill="#fffaf0" stroke="#bfa782" stroke-width="1.8"/>
                  <path d="M8 19 Q8 13 14 13 H44 Q50 13 50 19 V23 H8 Z" fill="#295d3c"/>
                  <rect x="17" y="8" width="4" height="9" rx="2" fill="#d9b25e"/>
                  <rect x="37" y="8" width="4" height="9" rx="2" fill="#d9b25e"/>
                  <path d="M21 36 a4 4 0 0 1 0-5.6 l3-3 a4 4 0 0 1 5.6 5.6 l-1.2 1.2 M36 33 a4 4 0 0 1 0 5.6 l-3 3 a4 4 0 0 1-5.6-5.6 l1.2-1.2" fill="none" stroke="#855a37" stroke-width="2.2" stroke-linecap="round"/>
                </g>
              </svg>
              <span class="dw-cap" id="dwDateLbl">Link</span>
            </button>

            <button class="dw-item dw-bit dw-lock" data-act="lock" aria-label="Lock note with padlock" title="Brass padlock — Lock note">
              <svg viewBox="0 0 54 54" aria-hidden="true">
                <path d="M18 24 V17 a9 9 0 0 1 18 0 v7" fill="none" stroke="#d0d6df" stroke-width="4" stroke-linecap="round"/>
                <rect x="12" y="23" width="30" height="24" rx="6" fill="#dfb353" stroke="#966e22" stroke-width="1.8"/>
                <circle cx="27" cy="33" r="3" fill="#3a2810"/>
                <path d="M25.6 35 h2.8 l.7 6 h-4.2 Z" fill="#3a2810"/>
              </svg>
              <span class="dw-cap" id="dwLockLbl">Lock</span>
            </button>

            <button class="dw-item dw-bit dw-details" data-act="details" aria-label="Note details" title="Info card — Word count & details">
              <svg viewBox="0 0 56 54" aria-hidden="true">
                <g transform="rotate(5 28 27)">
                  <rect x="8" y="10" width="40" height="34" rx="5" fill="#f7eedb" stroke="#bda57f" stroke-width="1.8"/>
                  <circle cx="17" cy="21" r="2.5" fill="#7c5634"/>
                  <path d="M23 21 H42 M15 29 H42 M15 35 H35" stroke="#856b50" stroke-width="2.2" stroke-linecap="round"/>
                </g>
              </svg>
              <span class="dw-cap">Details</span>
            </button>
          </div>
        </div>

        <!-- Subtle wood-rim footer with Customize & Close -->
        <div class="dw-rim-bar">
          <button class="dw-rim-btn" data-act="customizeDrawer">${ic('sliders')}<span>Drawer finish &amp; Simple mode</span></button>
          <button class="dw-rim-btn" id="dwCloseBtn" aria-label="Close drawer">${ic('chevd')}<span>Close</span></button>
        </div>
      </div>
    </div>
  </div>`;
}

export function openDrawerCustomizeSheet(onChanged) {
  let cfg = getDrawerConfig();
  const s = UI.openSheet({
    title: 'Desk Drawer & Simple Mode',
    html: '<div id="dwCustomRoot"></div>',
  });
  const root = s.body.querySelector('#dwCustomRoot');

  const render = () => {
    const fin = finishById(cfg.finish);
    root.innerHTML = `
      <div class="sky-box" style="margin-top:0">
        <div class="sky-box-head">
          <div>
            <b>Simple mode</b>
            <small>Hide the wooden drawer and put compact tool icons directly inside the draggable Undo / Redo / Save oval instead.</small>
          </div>
          <label class="toggle">
            <input type="checkbox" id="dwSimpleToggle" ${cfg.simpleMode ? 'checked' : ''}>
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>

      <div class="${cfg.simpleMode ? 'dimmed' : ''}">
        <div class="flabel">Drawer wood finish — <b>${esc(fin.name)}</b></div>
        <div class="swatches" style="flex-wrap:wrap">
          ${DRAWER_FINISHES.map(f => `
            <button type="button" class="sw${cfg.finish === f.id ? ' on' : ''}" data-df="${f.id}"
              style="--c:linear-gradient(135deg,${f.wood1},${f.wood2})"
              aria-label="${esc(f.name)}" title="${esc(f.name)}"></button>`).join('')}
        </div>
      </div>`;

    root.querySelector('#dwSimpleToggle').addEventListener('change', async e => {
      cfg = await setDrawerConfig({ simpleMode: e.target.checked });
      onChanged && onChanged(cfg);
      render();
    });
    for (const b of $$('[data-df]', root)) {
      b.addEventListener('click', async () => {
        cfg = await setDrawerConfig({ finish: b.dataset.df, simpleMode: false });
        onChanged && onChanged(cfg);
        render();
      });
    }
  };

  render();
  return s;
}
