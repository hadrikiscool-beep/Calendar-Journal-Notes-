// Customizable Pull-Up Pencil Case (and Simple Mode config) for the Note Editor.
// Illustrated tactile stationery items inside the open case act directly as the editor buttons.

import { $$, esc, ic } from './util.js';
import * as Store from './store.js';
import * as UI from './ui.js';

export const CASE_STYLES = [
  { id: 'zipper', name: 'Zipper Case', desc: 'Classic corduroy zip pouch', emoji: '✏️' },
  { id: 'tote', name: 'Canvas Bag', desc: 'Mini cozy tote with handles', emoji: '👜' },
  { id: 'leather', name: 'Leather Roll', desc: 'Vintage stitched roll pouch', emoji: '🧳' },
  { id: 'woodbox', name: 'Art Box', desc: 'Pinewood painter’s latch box', emoji: '🎨' },
  { id: 'plush', name: 'Plush Pouch', desc: 'Soft cozy bear-ear pouch', emoji: '🧸' },
];

export const CASE_FABRICS = [
  { id: 'moss', name: 'Forest Moss', c1: '#355c3c', c2: '#234029', lining: '#e8e0cc', trim: '#c7a25a' },
  { id: 'terracotta', name: 'Terracotta', c1: '#b35c42', c2: '#853f2b', lining: '#f4e8d8', trim: '#e0b768' },
  { id: 'denim', name: 'Denim Blue', c1: '#3d587c', c2: '#293e5a', lining: '#ebe4d6', trim: '#d6ae66' },
  { id: 'rose', name: 'Dusty Rose', c1: '#a65d73', c2: '#7a3f52', lining: '#fbf0f2', trim: '#e6c380' },
  { id: 'canvas', name: 'Cream Canvas', c1: '#d9c6a5', c2: '#bfa882', lining: '#f8f2e6', trim: '#8c6342' },
  { id: 'velvet', name: 'Charcoal', c1: '#323640', c2: '#1f222a', lining: '#2a2d36', trim: '#e2b74b' },
  { id: 'gingham', name: 'Sage Gingham', c1: '#5c825c', c2: '#426444', lining: '#f2efe2', trim: '#c8a45c', pattern: 'gingham' },
  { id: 'plaid', name: 'Cozy Plaid', c1: '#7d3935', c2: '#4d2324', lining: '#f3e7d3', trim: '#d9b160', pattern: 'plaid' },
];

const DEFAULT_CFG = {
  style: 'zipper',
  fabric: 'moss',
  simpleMode: false,
};

export function getCaseConfig() {
  return { ...DEFAULT_CFG, ...(Store.getKv('pencilCase', {}) || {}) };
}

export async function setCaseConfig(patch) {
  const next = { ...getCaseConfig(), ...patch };
  await Store.setKv('pencilCase', next);
  return next;
}

export function fabricById(id) {
  return CASE_FABRICS.find(f => f.id === id) || CASE_FABRICS[0];
}

/* ====================================================================== */
/* Illustrated SVG Stationery Tool Buttons                                */
/* ====================================================================== */

export const TOOL_SVGS = {
  draw: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <g transform="rotate(-32 32 32)">
      <path d="M24 16 L32 4 L40 16 Z" fill="#e65a4f"/>
      <rect x="23" y="16" width="18" height="38" rx="3" fill="#f06f63"/>
      <rect x="23" y="22" width="18" height="24" fill="#f6c7b6"/>
      <path d="M23 26 H41 M23 30 H41 M23 39 H41 M23 43 H41" stroke="#3b2622" stroke-width="2.2"/>
      <ellipse cx="32" cy="34.5" rx="6" ry="3.2" fill="#3b2622" opacity=".75"/>
      <rect x="25" y="16" width="3.5" height="38" fill="#fff" opacity=".22"/>
    </g>
  </svg>`,

  fmt: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <g transform="rotate(-26 32 32)">
      <path d="M27 42 L32 58 L37 42 Z" fill="#e6be67"/>
      <path d="M32 45 V57" stroke="#6c4d19" stroke-width="1.6"/>
      <circle cx="32" cy="48" r="1.6" fill="#6c4d19"/>
      <rect x="25" y="10" width="14" height="32" rx="4" fill="#2d4c40"/>
      <rect x="25" y="36" width="14" height="5" fill="#e6be67"/>
      <rect x="28" y="12" width="3" height="22" rx="1.5" fill="#fff" opacity=".22"/>
    </g>
    <text x="41" y="54" font-family="Georgia,serif" font-weight="700" font-size="16" fill="currentColor">Aa</text>
  </svg>`,

  color: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <g transform="rotate(-18 32 32)">
      <rect x="25" y="7" width="14" height="8" rx="2" fill="#d9cbb3"/>
      <path d="M21 15 H43 L40 50 Q32 54 24 50 Z" fill="#f7f1e3" stroke="#cbbba0" stroke-width="1.5"/>
      <path class="pc-ink-fill" d="M22.5 23 H41.5 L40 42 H24 Z" fill="var(--cur-color, #e86b5e)"/>
      <rect x="23" y="48" width="18" height="5" rx="1.5" fill="#c7b59a"/>
    </g>
    <circle class="pc-ink-drop" cx="48" cy="48" r="9" fill="var(--cur-color, #e86b5e)" stroke="#fff" stroke-width="2.5"/>
  </svg>`,

  stickers: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="11" y="10" width="42" height="44" rx="7" fill="#fff7e8" stroke="#d9c6a5" stroke-width="2"/>
    <path d="M26 20 L28.2 24.8 L33.4 25.4 L29.5 29 L30.6 34.2 L26 31.6 L21.4 34.2 L22.5 29 L18.6 25.4 L23.8 24.8 Z" fill="#f3be3b"/>
    <path d="M42 29 C39 26 35 28 36 32 C37 35 42 38 42 38 C42 38 47 35 48 32 C49 28 45 26 42 29 Z" fill="#ef7e98"/>
    <circle cx="24" cy="43" r="5" fill="#7ec48c"/>
    <circle cx="42" cy="44" r="4" fill="#7ab2f0"/>
    <path d="M41 10 L53 22 H43 Q41 22 41 20 Z" fill="#ebd9ba"/>
  </svg>`,

  bg: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 10 C17 10 8 21 8 34 C8 46 18 54 31 54 C36 54 39 51 39 47 C39 45 37.5 43.5 37.5 41.5 C37.5 39 39.5 37.5 42 37.5 H46 C53 37.5 56 32 56 27 C56 17 45 10 32 10 Z" fill="#d8ae7e" stroke="#9d7349" stroke-width="2"/>
    <circle cx="21" cy="27" r="4.5" fill="#e6645a"/>
    <circle cx="31" cy="20" r="4.5" fill="#f2c449"/>
    <circle cx="43" cy="23" r="4.5" fill="#6ab578"/>
    <circle cx="20" cy="39" r="4.5" fill="#639ce0"/>
    <circle cx="44" cy="45" r="4" fill="#fff" opacity=".65"/>
  </svg>`,

  pin: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <g transform="rotate(28 32 32)">
      <path d="M32 36 L32 58" stroke="#c8cdd4" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="32" cy="35" rx="13" ry="5" fill="#d94e4e"/>
      <path d="M24 19 L22 34 H42 L40 19 Z" fill="#e8625c"/>
      <ellipse cx="32" cy="18" rx="11" ry="4.5" fill="#f5897e"/>
      <ellipse cx="29" cy="17" rx="4" ry="1.6" fill="#fff" opacity=".4"/>
    </g>
  </svg>`,

  date: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="13" y="17" width="38" height="36" rx="7" fill="#fff9ee" stroke="#bfa782" stroke-width="2"/>
    <path d="M13 24 Q13 17 20 17 H44 Q51 17 51 24 V28 H13 Z" fill="#2e6340"/>
    <rect x="21" y="11" width="4.5" height="10" rx="2.2" fill="#d4ab5c"/>
    <rect x="38.5" y="11" width="4.5" height="10" rx="2.2" fill="#d4ab5c"/>
    <path d="M25 40 a4.5 4.5 0 0 1 0-6.4 l3.5-3.5 a4.5 4.5 0 0 1 6.4 6.4 l-1.5 1.5 M39 36 a4.5 4.5 0 0 1 0 6.4 l-3.5 3.5 a4.5 4.5 0 0 1-6.4-6.4 l1.5-1.5" fill="none" stroke="#8c5f3c" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  addPage: `<svg class="pc-art" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="17" y="13" width="32" height="40" rx="5" fill="#e7dcc4" stroke="#bfa985" stroke-width="1.5"/>
    <rect x="12" y="9" width="32" height="40" rx="5" fill="#fffaf0" stroke="#cbb896" stroke-width="1.8"/>
    <path d="M18 20 H38 M18 27 H36 M18 34 H32" stroke="#c3d2e0" stroke-width="2" stroke-linecap="round"/>
    <circle cx="44" cy="45" r="10.5" fill="#2d663f" stroke="#fff" stroke-width="2"/>
    <path d="M44 40 V50 M39 45 H49" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,
};

export const CASE_TOOLS = [
  { act: 'draw', label: 'Draw', tip: 'Crayon — draw on page' },
  { act: 'fmt', label: 'Font', tip: 'Fountain pen — text & fonts' },
  { act: 'color', label: 'Colour', tip: 'Paint tube — text colour' },
  { act: 'stickers', label: 'Stickers', tip: 'Sticker sheet & photos' },
  { act: 'bg', label: 'Theme', tip: 'Palette — page background' },
  { act: 'pin', label: 'Pin', tip: 'Pushpin — pin note' },
  { act: 'date', label: 'Link date', tip: 'Link note to calendar date' },
  { act: 'addPage', label: '+ Page', tip: 'Add extra page to note' },
];

export function renderPencilCaseHtml(cfg) {
  const fab = fabricById(cfg.fabric);
  const styleVars = `--pc1:${fab.c1};--pc2:${fab.c2};--pcline:${fab.lining};--pctrim:${fab.trim}`;
  return `
  <div class="pc-dock pc-style-${esc(cfg.style)}${fab.pattern ? ` pc-pat-${esc(fab.pattern)}` : ''}" id="pcDock" style="${styleVars}" data-open="0">
    <div class="pc-scrim" id="pcScrim"></div>
    <div class="pc-shell" id="pcShell">
      <div class="pc-handle-zone" id="pcHandle" role="button" tabindex="0" aria-label="Pull up to open pencil case">
        <span class="pc-pull-cue"><i class="pc-chev"></i><span class="pc-cue-lbl">Pull up pencil case</span></span>
        ${cfg.style === 'tote' ? '<span class="pc-tote-handles"><i></i><i></i></span>' : ''}
        ${cfg.style === 'plush' ? '<span class="pc-ears"><i></i><i></i></span>' : ''}
        <div class="pc-lid">
          <span class="pc-zip-track"></span>
          <span class="pc-zip-pull" aria-hidden="true"></span>
          ${cfg.style === 'leather' ? '<span class="pc-strap"></span>' : ''}
          ${cfg.style === 'woodbox' ? '<span class="pc-clasps"><i></i><i></i></span>' : ''}
          ${cfg.style === 'plush' ? '<span class="pc-face"><i></i><b></b><i></i></span>' : ''}
          <span class="pc-tag-label">${esc(CASE_STYLES.find(x => x.id === cfg.style)?.name || 'Pencil Case')}</span>
        </div>
      </div>

      <div class="pc-interior" id="pcInterior">
        <div class="pc-pocket-head">
          <span class="pc-pocket-title">Inside your ${esc((CASE_STYLES.find(x => x.id === cfg.style)?.name || 'pencil case').toLowerCase())}</span>
          <button class="pc-gear-btn" data-act="customizeCase" aria-label="Customize pencil case">${ic('sliders')}<span>Customize</span></button>
        </div>
        <div class="pc-tools" id="pcTools">
          ${CASE_TOOLS.map(t => `
            <button class="pc-tool" data-act="${t.act}" title="${esc(t.tip)}" aria-label="${esc(t.label)}">
              <span class="pc-tool-art">${TOOL_SVGS[t.act]}</span>
              <span class="pc-tool-lbl">${esc(t.label)}</span>
              ${t.act === 'date' ? '<span class="pc-date-badge" id="pcDateBadge" hidden></span>' : ''}
            </button>`).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

export function openCaseCustomizeSheet(onChanged) {
  let cfg = getCaseConfig();
  const s = UI.openSheet({
    title: 'Customize Pencil Case',
    cls: 'tall',
    html: '<div id="caseCustomRoot" class="case-custom"></div>',
  });
  const root = s.body.querySelector('#caseCustomRoot');

  const render = () => {
    const fab = fabricById(cfg.fabric);
    root.innerHTML = `
      <div class="sky-box" style="margin-top:0">
        <div class="sky-box-head">
          <div>
            <b>Simple mode</b>
            <small>Hide the pencil case and place clean tool icons inside the draggable Undo / Redo / Save circle instead.</small>
          </div>
          <label class="toggle">
            <input type="checkbox" id="pcSimpleToggle" ${cfg.simpleMode ? 'checked' : ''}>
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>

      <div class="${cfg.simpleMode ? 'dimmed' : ''}">
        <div class="flabel">Bag / case style</div>
        <div class="fstyle-grid">
          ${CASE_STYLES.map(st => `
            <button type="button" class="fstyle-opt${cfg.style === st.id ? ' on' : ''}" data-cs="${st.id}">
              <span>${st.emoji}</span>
              <b>${esc(st.name)}</b>
              <small>${esc(st.desc)}</small>
            </button>`).join('')}
        </div>

        <div class="flabel">Fabric &amp; colour — <b>${esc(fab.name)}</b></div>
        <div class="swatches" style="flex-wrap:wrap">
          ${CASE_FABRICS.map(f => `
            <button type="button" class="sw${cfg.fabric === f.id ? ' on' : ''}" data-cf="${f.id}"
              style="--c:${f.pattern === 'gingham' ? `repeating-linear-gradient(45deg,${f.c1} 0 6px,${f.c2} 6px 12px)` : f.pattern === 'plaid' ? `repeating-linear-gradient(90deg,${f.c1} 0 7px,${f.c2} 7px 14px)` : `linear-gradient(135deg,${f.c1},${f.c2})`}"
              aria-label="${esc(f.name)}" title="${esc(f.name)}"></button>`).join('')}
        </div>
      </div>
    `;

    root.querySelector('#pcSimpleToggle').addEventListener('change', async e => {
      cfg = await setCaseConfig({ simpleMode: e.target.checked });
      onChanged && onChanged(cfg);
      render();
    });
    for (const b of $$('[data-cs]', root)) {
      b.addEventListener('click', async () => {
        cfg = await setCaseConfig({ style: b.dataset.cs, simpleMode: false });
        onChanged && onChanged(cfg);
        render();
      });
    }
    for (const b of $$('[data-cf]', root)) {
      b.addEventListener('click', async () => {
        cfg = await setCaseConfig({ fabric: b.dataset.cf, simpleMode: false });
        onChanged && onChanged(cfg);
        render();
      });
    }
  };

  render();
  return s;
}
