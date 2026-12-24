// 20 handcrafted custom vector emblems for grouped notes / notebooks / folders.
// Replaces plain emojis with crisp, cohesive, theme-friendly illustrations.

import { esc } from './util.js';

export const EMBLEMS = [
  {
    id: 'leaf', name: 'Botanical Leaf',
    svg: '<path d="M18 4C11 4.5 6 9.5 6 17c0 1.4.2 2.4.5 3 .6.3 1.6.5 3 .5 7.5 0 12.5-5 13-12 0-1.5-.3-3-.8-4.2C20.5 4.1 19.3 4 18 4z" fill="currentColor" opacity=".2"/><path d="M18.5 5.5C11.5 6 6.5 11 6.5 18c7 0 12-5 12-12.5z M6.5 18L15 9.5 M10.5 14v-3.5 M13.5 11h-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'moon', name: 'Crescent Moon',
    svg: '<path d="M16.8 14.8A6.8 6.8 0 019.2 7.2a7 7 0 107.6 7.6z" fill="currentColor" opacity=".22"/><path d="M16.8 14.8A6.8 6.8 0 019.2 7.2a7 7 0 107.6 7.6z M16 5v2.4M14.8 6.2h2.4 M19 9v1.8M18.1 9.9h1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'book', name: 'Open Journal',
    svg: '<path d="M3.5 6.5C6.5 5.5 9.8 6 12 8c2.2-2 5.5-2.5 8.5-1.5v11.5c-3-1-6.3-.5-8.5 1.5-2.2-2-5.5-2.5-8.5-1.5V6.5z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 8v11.5 M6.5 10h2.8 M6.5 13h2.8 M14.7 10h2.8 M14.7 13h2.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'quill', name: 'Feather Quill',
    svg: '<path d="M19.5 4.5C14 5 9 9.5 7 15.5l2.5 2.5C15.5 16 20 11 19.5 4.5z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M4.5 20L15 9.5 M11.5 13H8.5 M14 10.5h-2.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  },
  {
    id: 'sakura', name: 'Sakura Blossom',
    svg: '<g fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.4"><ellipse cx="12" cy="7" rx="2.7" ry="4"/><ellipse cx="12" cy="7" rx="2.7" ry="4" transform="rotate(72 12 12)"/><ellipse cx="12" cy="7" rx="2.7" ry="4" transform="rotate(144 12 12)"/><ellipse cx="12" cy="7" rx="2.7" ry="4" transform="rotate(216 12 12)"/><ellipse cx="12" cy="7" rx="2.7" ry="4" transform="rotate(288 12 12)"/></g><circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
  },
  {
    id: 'teacup', name: 'Warm Teacup',
    svg: '<path d="M4.5 10h11.5v4.5a5 5 0 01-5 5H9.5a5 5 0 01-5-5V10z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M16 11.5h2a2.2 2.2 0 010 4.4h-2 M8 6.8c0-1 .8-1.4.8-2.3 M12 6.8c0-1 .8-1.4.8-2.3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  },
  {
    id: 'mountain', name: 'Alpine Peaks',
    svg: '<path d="M3 18.5L9.5 7.5l4.2 6.5 2.6-3.8L21 18.5H3z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.3 11.3l2.2 1.4 2.2-1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'compass', name: 'Compass Rose',
    svg: '<circle cx="12" cy="12" r="8.5" fill="currentColor" opacity=".14" stroke="currentColor" stroke-width="1.75"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3 5.3-2.3z" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  },
  {
    id: 'heart', name: 'Wax Heart',
    svg: '<path d="M12 19.5s-7-4.4-7-9.6A4.2 4.2 0 0112 7a4.2 4.2 0 017 2.9c0 5.2-7 9.6-7 9.6z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 9.5a1.8 1.8 0 011.8-1.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'camera', name: 'Vintage Camera',
    svg: '<path d="M4 8.5A1.5 1.5 0 015.5 7h2.3l1.3-2h5.8l1.3 2h2.3A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5v-9z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="17" cy="10" r=".9" fill="currentColor"/>',
  },
  {
    id: 'star', name: 'North Star',
    svg: '<path d="M12 3.5l2.1 5.9 5.9 2.1-5.9 2.1-2.1 5.9-2.1-5.9-5.9-2.1 5.9-2.1z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="18.2" cy="6.2" r="1.1" fill="currentColor"/>',
  },
  {
    id: 'mushroom', name: 'Woodland Cap',
    svg: '<path d="M4.5 13.5C4.5 8.5 7.8 5 12 5s7.5 3.5 7.5 8.5H4.5z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M9.5 13.5v4.3a2.5 2.5 0 005 0v-4.3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><circle cx="9.2" cy="9.5" r="1" fill="currentColor"/><circle cx="14.5" cy="10.2" r="1.2" fill="currentColor"/>',
  },
  {
    id: 'butterfly', name: 'Meadow Wing',
    svg: '<path d="M12 12C9.5 7 5 5.5 4.5 9c-.4 2.8 2.2 4.3 4.8 4.3-2.2.8-3.8 2.6-2.8 4.7 1.2 2.2 4.2.5 5.5-2.5 1.3 3 4.3 4.7 5.5 2.5 1-2.1-.6-3.9-2.8-4.7 2.6 0 5.2-1.5 4.8-4.3-.5-3.5-5-2-7.5 3z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="M12 8.5v9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'plane', name: 'Paper Plane',
    svg: '<path d="M20 4.5L3.8 11l6.4 2.4L12.6 20 20 4.5z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M10.2 13.4L20 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  {
    id: 'lantern', name: 'Cozy Lantern',
    svg: '<path d="M9 5h6 M8 8h8v9a2 2 0 01-2 2h-4a2 2 0 01-2-2V8z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M9.5 8V6.8a2.5 2.5 0 015 0V8 M12 11.5v3 M10.5 13h3 M7 19h10" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>',
  },
  {
    id: 'music', name: 'Melody Note',
    svg: '<path d="M9 17V6.5l10-2V15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="2.4" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="1.7"/><circle cx="17" cy="15.5" r="2.4" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="1.7"/>',
  },
  {
    id: 'wave', name: 'Coastal Wave',
    svg: '<path d="M3.5 13.5c2.2-2.2 4.2-2.2 6.4 0s4.2 2.2 6.4 0 3.2-1.4 4.2-.6 M3.5 17.5c2.2-2.2 4.2-2.2 6.4 0s4.2 2.2 6.4 0 3.2-1.4 4.2-.6 M7.5 9.2a4.5 4.5 0 018.2-1" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>',
  },
  {
    id: 'cabin', name: 'Timber Cabin',
    svg: '<path d="M4 11.5L12 5l8 6.5 M6 10.5V19h12v-8.5" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.2 19v-4.5h3.6V19 M15.5 6.8V5h2v3.3" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'fern', name: 'Potted Plant',
    svg: '<path d="M8 14h8l-1.2 5.5H9.2L8 14z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 14V7 M12 11c-2.8 0-4.5-1.8-4.5-4 2.4 0 4.5 1.5 4.5 4z M12 9.5c2.8 0 4.5-1.8 4.5-4-2.4 0-4.5 1.5-4.5 4z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'gem', name: 'Crystal Gem',
    svg: '<path d="M7.5 5.5h9l3.5 5-8 9-8-9 3.5-5z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M4 10.5h16 M12 19.5l-2.8-9 2.8-5 2.8 5-2.8 9z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  },
];

export function emblemById(id) {
  return EMBLEMS.find(e => e.id === id) || null;
}

// Render either a custom vector emblem (preferred) or gracefully fall back to a legacy emoji string.
export function renderEmblem(idOrEmoji, cls = 'emblem-svg') {
  const def = emblemById(idOrEmoji);
  if (def) {
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${def.svg}</svg>`;
  }
  if (idOrEmoji && idOrEmoji.length <= 4 && !/^[a-z0-9-]+$/i.test(idOrEmoji)) {
    return `<span class="emblem-legacy">${esc(idOrEmoji)}</span>`;
  }
  const fallback = EMBLEMS[0];
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${fallback.svg}</svg>`;
}
