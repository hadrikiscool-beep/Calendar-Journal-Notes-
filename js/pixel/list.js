// The live pixel wallpapers: names and colours only, so the app can start without loading any drawing code.
//   ui   'dark' = light text on top, 'light' = dark text on top
//   cal  the menu theme whose calendar, buttons and tab bar go with this wallpaper
//   base shown for the instant before the picture is there

export const PIXEL_SCENES = [
  { id: 'px-city', name: 'Midnight City', cal: 'midnight', ui: 'dark', ink: '#f1f0ff', base: '#10143c', desc: 'Skyline windows flick on and off under a crescent moon' },
  { id: 'px-sunset', name: 'Sunset Hills', cal: 'sakura', ui: 'dark', ink: '#fff4ee', base: '#8a3a78', desc: 'Birds glide past a low sun over violet ridges' },
  { id: 'px-ocean', name: 'Open Ocean', cal: 'ocean', ui: 'dark', ink: '#f3fbff', base: '#2470a8', desc: 'A little sailboat, rolling foam and sun glitter' },
  { id: 'px-misty', name: 'Misty Forest', cal: 'forest', ui: 'dark', ink: '#f6faf4', base: '#6f8580', desc: 'Fog drifts between pines while fireflies wander' },
  { id: 'px-synth', name: 'Synthwave', cal: 'midnight', ui: 'dark', ink: '#fdeaff', base: '#2a0a4c', desc: 'Neon grid racing toward a striped retro sun' },
  { id: 'px-paper', name: 'Paper Cut', cal: 'cafe', ui: 'light', ink: '#3b2415', base: '#e2cda0', desc: 'Layered paper hills, paper clouds and cranes' },
  { id: 'px-roses', name: 'Rose Garden', cal: 'sakura', ui: 'light', ink: '#3f0f25', base: '#dc86a6', desc: 'Climbing roses with petals on the breeze' },
  { id: 'px-mono', name: 'Monochrome', cal: 'midnight', ui: 'dark', ink: '#f2f2f2', base: '#0b0b0c', desc: 'Quiet orbiting dials in black and white' },
  { id: 'px-desert', name: 'Desert Dunes', cal: 'cafe', ui: 'dark', ink: '#fff3e6', base: '#a04c68', desc: 'Camels cross the dunes beneath a huge moon' },
  { id: 'px-aurora', name: 'Northern Lights', cal: 'cabin', ui: 'dark', ink: '#eafbf5', base: '#0a2c38', desc: 'Rippling aurora mirrored in a still lake' },
  { id: 'px-sakura', name: 'Sakura', cal: 'sakura', ui: 'dark', ink: '#fff2f7', base: '#94628f', desc: 'Blossom boughs, a pagoda and a snow-capped peak' },
  { id: 'px-space', name: 'Deep Space', cal: 'midnight', ui: 'dark', ink: '#eef0ff', base: '#0c1030', desc: 'Ringed planet, nebula clouds and shooting stars' },
  { id: 'px-lavender', name: 'Lavender Fields', cal: 'sakura', ui: 'dark', ink: '#f8f0ff', base: '#4a2f5e', desc: 'Swaying rows run to a golden dusk' },
  { id: 'px-beach', name: 'Tropical Beach', cal: 'ocean', ui: 'dark', ink: '#fff4ea', base: '#b0406c', desc: 'Palms rustle as waves lap the evening sand' },
  { id: 'px-snowy', name: 'Snowy Night', cal: 'cabin', ui: 'dark', ink: '#f2f6ff', base: '#1c3566', desc: 'A glowing cabin, chimney smoke and soft snowfall' },
  { id: 'px-rain', name: 'Rainy Window', cal: 'midnight', ui: 'dark', ink: '#eef1fb', base: '#12132a', desc: 'Drops race down the glass beside a sleepy cat' },
  { id: 'px-reef', name: 'Coral Reef', cal: 'ocean', ui: 'dark', ink: '#eefcff', base: '#12588a', desc: 'Fish, bubbles and sunbeams over bright coral' },
  { id: 'px-meadow', name: 'Spring Meadow', cal: 'forest', ui: 'dark', ink: '#f6fff4', base: '#3a6c86', desc: 'Puffy clouds, butterflies and wildflowers' },
];

// Notes made with the earlier pixel themes open with the closest new one.
const OLD = {
  'px-forest': 'px-misty', 'px-fireflies': 'px-misty', 'px-starry': 'px-city', 'px-snow': 'px-snowy',
  'px-cocoa': 'px-rain', 'px-candle': 'px-desert', 'px-dusk': 'px-lavender', 'px-autumn': 'px-sunset',
  'px-library': 'px-space', 'px-bamboo': 'px-meadow', 'px-lake': 'px-sunset', 'px-garden': 'px-roses',
};
const BY_MENU = { forest: 'px-misty', sakura: 'px-sakura', midnight: 'px-city', cabin: 'px-snowy', ocean: 'px-ocean', cafe: 'px-paper' };

export const pixelSceneById = id => {
  const real = OLD[id] || id;
  return PIXEL_SCENES.find(s => s.id === real) || null;
};
export const pixelSceneForMenu = menuId => pixelSceneById(BY_MENU[menuId]) || PIXEL_SCENES[0];
export const pixelThumb = id => `icons/pixel/${pixelSceneById(id).id}.png`;
