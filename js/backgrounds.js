// Cozy backgrounds. Each one is a base CSS background plus decorative layers.
// Decor uses container-query units (cqmin/cqw/cqh) so the same markup works full-screen and as a tiny thumbnail.

import { rng } from './util.js';

const uri = s => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
const svg = (vb, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${extra}>${body}</svg>`;
const img = (src, style) => `<img class="dc" alt="" draggable="false" src="${src}" style="${style}">`;
const f2 = n => Math.round(n * 100) / 100;

/* ---------- artwork ---------- */

const STAR = 'M50 6l12.9 27.7 30.3 3.6-22.4 20.8 6 30L50 73.2 23.2 88.1l6-30L6.8 37.3l30.3-3.6z';
const goldStar = uri(svg('0 0 100 100', `<path d="${STAR}" fill="#f5c542" stroke="#f5c542" stroke-width="8" stroke-linejoin="round"/><path d="${STAR}" fill="#ffd968" transform="translate(50 46) scale(.45) translate(-50 -50)" opacity=".55"/>`));
const paleStar = uri(svg('0 0 100 100', `<path d="${STAR}" fill="#fff1c2" stroke="#fff1c2" stroke-width="8" stroke-linejoin="round"/>`));
const sparkle = uri(svg('0 0 100 100', '<path d="M50 4C53 38 62 47 96 50 62 53 53 62 50 96 47 62 38 53 4 50 38 47 47 38 50 4z" fill="#fff3c4"/>'));

const crescent = uri(svg('0 0 200 200', `
<defs>
 <radialGradient id="g"><stop offset=".45" stop-color="#ffd54a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd54a" stop-opacity="0"/></radialGradient>
 <radialGradient id="f" cx=".7" cy=".7" r=".8"><stop offset="0" stop-color="#ffe27c"/><stop offset="1" stop-color="#f2b52a"/></radialGradient>
 <mask id="m"><rect width="200" height="200" fill="#fff"/><circle cx="76" cy="78" r="60" fill="#000"/></mask>
</defs>
<circle cx="110" cy="110" r="90" fill="url(#g)" mask="url(#m)"/>
<circle cx="108" cy="108" r="64" fill="url(#f)" mask="url(#m)"/>`));

const fullMoon = (c1 = '#fff6d8', c2 = '#f1d98f', glow = '#fff1b0') => uri(svg('0 0 200 200', `
<defs>
 <radialGradient id="g"><stop offset=".3" stop-color="${glow}" stop-opacity=".45"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
 <radialGradient id="f" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
</defs>
<circle cx="100" cy="100" r="100" fill="url(#g)"/>
<circle cx="100" cy="100" r="42" fill="url(#f)"/>
<circle cx="86" cy="90" r="8" fill="#000" opacity=".06"/><circle cx="112" cy="112" r="11" fill="#000" opacity=".05"/><circle cx="110" cy="84" r="5" fill="#000" opacity=".06"/>`));

const ringPlanet = uri(svg('0 0 300 300', `
<defs>
 <linearGradient id="p" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#f7ead0"/><stop offset=".22" stop-color="#ead6ad"/><stop offset=".34" stop-color="#f4e3c2"/>
  <stop offset=".48" stop-color="#d7bd92"/><stop offset=".6" stop-color="#eedcb7"/><stop offset=".78" stop-color="#c9ad80"/><stop offset="1" stop-color="#a88c63"/>
 </linearGradient>
 <radialGradient id="s" cx=".3" cy=".28" r=".95"><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity=".82"/></radialGradient>
 <clipPath id="back"><rect x="-50" y="-50" width="400" height="200"/></clipPath>
 <clipPath id="front"><rect x="-50" y="150" width="400" height="200"/></clipPath>
 <g id="rings" fill="none">
  <ellipse cx="150" cy="150" rx="146" ry="36" stroke="#8a7656" stroke-width="3" opacity=".7"/>
  <ellipse cx="150" cy="150" rx="136" ry="33" stroke="#cdb68f" stroke-width="12" opacity=".85"/>
  <ellipse cx="150" cy="150" rx="124" ry="30" stroke="#e7c873" stroke-width="2" opacity=".9"/>
  <ellipse cx="150" cy="150" rx="114" ry="27.5" stroke="#b39b75" stroke-width="9" opacity=".75"/>
  <ellipse cx="150" cy="150" rx="102" ry="25" stroke="#6f5d45" stroke-width="5" opacity=".6"/>
 </g>
</defs>
<g transform="rotate(-32 150 150)">
 <use href="#rings" clip-path="url(#back)"/>
 <circle cx="150" cy="150" r="72" fill="url(#p)"/>
</g>
<circle cx="150" cy="150" r="72" fill="url(#s)"/>
<g transform="rotate(-32 150 150)"><use href="#rings" clip-path="url(#front)"/></g>`));

function pines(seed, n, hmin, hmax, color, H = 160) {
  const r = rng(seed);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (400 / n) + (r() - 0.5) * 14, h = hmin + r() * (hmax - hmin), w = h * 0.42, b = H;
    const pt = (fx, fy) => `${f2(x + w * fx)} ${f2(b - h * fy)}`;
    d += `M${pt(0, 1)}L${pt(.22, .7)}L${pt(.12, .7)}L${pt(.36, .42)}L${pt(.22, .42)}L${pt(.5, .1)}L${pt(.06, .1)}L${pt(.06, 0)}L${pt(-.06, 0)}L${pt(-.06, .1)}L${pt(-.5, .1)}L${pt(-.22, .42)}L${pt(-.36, .42)}L${pt(-.12, .7)}L${pt(-.22, .7)}Z`;
  }
  return `<path d="${d}" fill="${color}"/>`;
}
const forest = uri(svg('0 0 400 160', `${pines(3, 13, 60, 110, '#10261f')}${pines(9, 10, 40, 80, '#08140f')}<rect y="150" width="400" height="10" fill="#08140f"/>`, 'preserveAspectRatio="xMidYMax slice"'));

const cabin = uri(svg('0 0 400 200', `
<defs><radialGradient id="w"><stop offset="0" stop-color="#ffd27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
<path d="M0 120 Q100 80 210 112 T400 96 V200 H0z" fill="#c4d3e8"/>
${pines(21, 7, 34, 60, '#1b2a3f', 128).replace('<path', '<path opacity=".9"')}
<path d="M0 150 Q120 118 250 140 T400 132 V200 H0z" fill="#e8eff8"/>
<g transform="translate(-86 0)"><circle cx="292" cy="128" r="34" fill="url(#w)"/>
<rect x="262" y="112" width="58" height="36" fill="#5d3b2a"/>
<path d="M254 114 L291 86 L328 114z" fill="#3b2419"/><path d="M254 114 L291 86 L328 114 L320 114 L291 93 L262 114z" fill="#f4f8ff"/>
<rect x="306" y="88" width="8" height="16" fill="#4a2e20"/><rect x="304" y="86" width="12" height="4" fill="#f4f8ff"/>
<rect x="272" y="122" width="14" height="12" fill="#ffd27a"/><path d="M279 122v12M272 128h14" stroke="#5d3b2a" stroke-width="1.5"/>
<rect x="296" y="126" width="12" height="22" fill="#3b2419"/>
<g fill="#e3ebf5" opacity=".6"><circle cx="312" cy="78" r="4"><animate attributeName="cy" values="80;60" dur="4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="4s" repeatCount="indefinite"/></circle>
<circle cx="316" cy="70" r="5"><animate attributeName="cy" values="74;50" dur="4s" begin="-2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="4s" begin="-2s" repeatCount="indefinite"/></circle></g>
</g>
<path d="M0 172 Q140 150 260 168 T400 160 V200 H0z" fill="#ffffff"/>`, 'preserveAspectRatio="xMidYMax slice"'));

const blossom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-7" rx="5.4" ry="7.4" fill="#ffc3d3" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#ff8fb0"/></g>`;
const branch = uri(svg('0 0 220 150', `
<path d="M-10 20 C40 30 70 50 110 58 S170 80 214 96" fill="none" stroke="#6d4c41" stroke-width="7" stroke-linecap="round"/>
<path d="M70 46 C80 30 96 22 112 18 M140 70 C150 92 160 104 178 112 M40 30 C46 50 44 64 36 80" fill="none" stroke="#6d4c41" stroke-width="4" stroke-linecap="round"/>
${blossom(112, 18, 1.3)}${blossom(98, 50, 1)}${blossom(150, 66, 1.2)}${blossom(178, 112, 1.1)}${blossom(205, 92, .9)}${blossom(36, 80, 1.2)}${blossom(56, 36, .9)}${blossom(126, 60, .8)}`));
const petal = uri(svg('0 0 20 20', '<path d="M10 1C16 6 17 13 10 19 3 13 4 6 10 1z" fill="#ffc6d6"/><path d="M10 1l-1.4 3.2L10 3.4l1.4.8z" fill="#ffe2ea"/>'));

const cloud = (o = .9) => uri(svg('0 0 200 90', `<defs><filter id="b"><feGaussianBlur stdDeviation="3"/></filter></defs><g filter="url(#b)" fill="#ffe9f0" opacity="${o}"><ellipse cx="60" cy="58" rx="46" ry="20"/><circle cx="82" cy="40" r="26"/><circle cx="118" cy="46" r="22"/><ellipse cx="128" cy="60" rx="56" ry="18"/></g>`));

const waves = uri(svg('0 0 400 120', `
<path d="M0 40 Q50 30 100 40 T200 40 T300 40 T400 40 V120 H0z" fill="#0d3049"/>
<path d="M0 66 Q50 56 100 66 T200 66 T300 66 T400 66 V120 H0z" fill="#0a2539"/>
<path d="M0 92 Q50 84 100 92 T200 92 T300 92 T400 92 V120 H0z" fill="#071a2a"/>`, 'preserveAspectRatio="none"'));

const candle = uri(svg('0 0 120 240', `
<defs>
 <radialGradient id="g"><stop offset="0" stop-color="#ffcf73" stop-opacity=".55"/><stop offset="1" stop-color="#ff9d3b" stop-opacity="0"/></radialGradient>
 <linearGradient id="fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff8a1e"/><stop offset=".5" stop-color="#ffd35c"/><stop offset="1" stop-color="#fff6d0"/></linearGradient>
 <linearGradient id="wax" x1="0" x2="1"><stop offset="0" stop-color="#e9d5b2"/><stop offset=".5" stop-color="#fbf0db"/><stop offset="1" stop-color="#d8bf96"/></linearGradient>
</defs>
<circle cx="60" cy="70" r="58" fill="url(#g)"><animate attributeName="r" values="56;60;55;58;56" dur="3s" repeatCount="indefinite"/></circle>
<rect x="38" y="92" width="44" height="150" rx="6" fill="url(#wax)"/>
<path d="M38 100 q6 14 10 2 q4 22 10 4 q6 12 12 0 q4 10 12 -2 v-8 H38z" fill="#fbf0db"/>
<path d="M60 92 v-10" stroke="#3a2a1d" stroke-width="2.4" stroke-linecap="round"/>
<g transform="translate(60 84)"><path d="M0 0 C-9 -8 -8 -24 0 -40 C8 -24 9 -8 0 0z" fill="url(#fl)">
 <animateTransform attributeName="transform" type="scale" values="1 1;0.92 1.06;1.04 .96;0.97 1.03;1 1" dur="1.6s" repeatCount="indefinite"/></path></g>`));

const mug = uri(svg('0 0 200 230', `
<defs><linearGradient id="m" x1="0" x2="1"><stop offset="0" stop-color="#f3e2cf"/><stop offset=".55" stop-color="#fff5ea"/><stop offset="1" stop-color="#dcc5ac"/></linearGradient></defs>
<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55">
 <path d="M70 80 c-12 -16 12 -24 0 -42"><animate attributeName="opacity" values="0;.8;0" dur="4s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 8;0 -10" dur="4s" repeatCount="indefinite"/></path>
 <path d="M100 76 c-12 -16 12 -24 0 -42"><animate attributeName="opacity" values="0;.8;0" dur="4s" begin="-1.3s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 8;0 -10" dur="4s" begin="-1.3s" repeatCount="indefinite"/></path>
 <path d="M130 80 c-12 -16 12 -24 0 -42"><animate attributeName="opacity" values="0;.8;0" dur="4s" begin="-2.6s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 8;0 -10" dur="4s" begin="-2.6s" repeatCount="indefinite"/></path>
</g>
<path d="M156 120 h10 a26 26 0 0 1 0 52 h-14" fill="none" stroke="#efdcc6" stroke-width="12"/>
<path d="M40 100 h120 v86 a26 26 0 0 1 -26 26 h-68 a26 26 0 0 1 -26 -26z" fill="url(#m)"/>
<ellipse cx="100" cy="100" rx="60" ry="10" fill="#6b3f26"/>
<circle cx="84" cy="98" r="7" fill="#fff"/><circle cx="104" cy="101" r="6" fill="#fff4f6"/><circle cx="118" cy="96" r="6" fill="#fff"/>
<path d="M100 170 c-14 -10 -20 -16 -20 -24 a9 9 0 0 1 20 -4 a9 9 0 0 1 20 4 c0 8 -6 14 -20 24z" fill="#e8798f"/>
<ellipse cx="100" cy="222" rx="80" ry="7" fill="#000" opacity=".25"/>`));

/* ---------- particles ---------- */

// Static or twinkling dots/stars.
function dots(n, seed, o = {}) {
  const r = rng(seed);
  const { color = '#fff', min = .25, max = .7, tw = .5, glow = 0, top = 0, bottom = 100 } = o;
  let h = '';
  for (let i = 0; i < n; i++) {
    const s = min + r() * (max - min), twk = r() < tw;
    const style = `left:${f2(r() * 100)}%;top:${f2(top + r() * (bottom - top))}%;width:${f2(s)}cqmin;height:${f2(s)}cqmin;background:${color};opacity:${f2(.35 + r() * .65)};${glow ? `box-shadow:0 0 ${glow}cqmin ${color};` : ''}--d:${f2(1.6 + r() * 3)}s;--dl:-${f2(r() * 4)}s`;
    h += `<span class="pt${twk ? ' tw' : ''}" style="${style}"></span>`;
  }
  return h;
}

// Image sprites scattered (stars, sparkles).
function sprites(n, seed, src, o = {}) {
  const r = rng(seed);
  const { min = 3, max = 9, tw = 1, top = 0, bottom = 100, left = 0, right = 100 } = o;
  let h = '';
  for (let i = 0; i < n; i++) {
    const s = min + r() * (max - min);
    const style = `left:${f2(left + r() * (right - left))}%;top:${f2(top + r() * (bottom - top))}%;width:${f2(s)}cqmin;rotate:${f2(r() * 50 - 25)}deg;opacity:${f2(.6 + r() * .4)};--d:${f2(2 + r() * 3)}s;--dl:-${f2(r() * 4)}s`;
    h += `<img class="dc${r() < tw ? ' tw' : ''}" alt="" draggable="false" src="${src}" style="${style}">`;
  }
  return h;
}

// Falling / rising particles. Each is a full-height column whose child sits at its top.
function drift(n, seed, o) {
  const r = rng(seed);
  const { child, dir = 'fall', size = [1, 2], dur = [8, 14], sway = 1.5, spin = 0 } = o;
  let h = '';
  for (let i = 0; i < n; i++) {
    const s = size[0] + r() * (size[1] - size[0]), d = dur[0] + r() * (dur[1] - dur[0]);
    const r0 = spin ? f2(r() * 360) : 0, r1 = spin ? f2(r0 + (r() < .5 ? -1 : 1) * spin) : 0;
    h += `<div class="${dir}" style="left:${f2(r() * 100)}%;font-size:${f2(s)}cqmin;--d:${f2(d)}s;--dl:-${f2(r() * d)}s;transform:translateY(${f2(r() * 100)}%)"><div class="sy" style="--sx:${f2(sway * (r() < .5 ? -1 : 1))};--sd:${f2(2 + r() * 3)}s;--r0:${r0}deg;--r1:${r1}deg">${child(r)}</div></div>`;
  }
  return h;
}

function fireflies(n, seed, color = '#e4ff8a') {
  const r = rng(seed);
  let h = '';
  for (let i = 0; i < n; i++) {
    h += `<span class="pt fly" style="left:${f2(r() * 100)}%;top:${f2(25 + r() * 70)}%;width:1em;height:1em;font-size:${f2(.6 + r() * .7)}cqmin;background:${color};box-shadow:0 0 1em .4em ${color}88;--fx:${f2((r() - .5) * 14)}em;--fy:${f2((r() - .5) * 12)}em;--d:${f2(4 + r() * 5)}s;--dl:-${f2(r() * 8)}s"></span>`;
  }
  return h;
}

function bokeh(n, seed, colors, o = {}) {
  const r = rng(seed);
  const { min = 4, max = 14, top = 0, bottom = 100 } = o;
  let h = '';
  for (let i = 0; i < n; i++) {
    const s = min + r() * (max - min), c = colors[Math.floor(r() * colors.length)];
    h += `<span class="pt tw" style="left:${f2(r() * 100 - s / 4)}%;top:${f2(top + r() * (bottom - top))}%;width:${f2(s)}cqmin;height:${f2(s)}cqmin;background:radial-gradient(circle,${c} 0,${c}aa 45%,transparent 70%);--o1:.25;--o2:.75;--d:${f2(3 + r() * 4)}s;--dl:-${f2(r() * 5)}s"></span>`;
  }
  return h;
}

/* ---------- the list ---------- */

export const BGS = [
  {
    id: 'starry', name: 'Starry night', ui: 'dark', ink: '#f4efe3',
    base: 'radial-gradient(130% 80% at 75% 8%, #243a77 0%, #1a2c60 45%, #142452 100%)',
    html: () => img(crescent, 'right:-6cqmin;top:9cqh;width:52cqmin') +
      sprites(12, 7, goldStar, { min: 3.5, max: 9.5, tw: .8 }) +
      dots(28, 11, { color: '#f7c948', min: .5, max: 1.3, tw: .7, glow: .6 }),
  },
  {
    id: 'saturn', name: 'Ringed planet', ui: 'dark', ink: '#f1ede6',
    base: 'radial-gradient(120% 80% at 85% 100%, #1b1610 0%, #060606 55%, #000 100%)',
    html: () => dots(150, 5, { min: .15, max: .5, tw: .3 }) + dots(8, 6, { min: .6, max: .9, tw: 1, glow: .8 }) +
      img(ringPlanet, 'right:-30cqmin;bottom:-12cqmin;width:115cqmin'),
  },
  {
    id: 'rain', name: 'Rainy window', ui: 'dark', ink: '#eef3f8',
    base: 'linear-gradient(180deg, #2a3646 0%, #1e2834 55%, #151c26 100%)',
    html: () => bokeh(16, 3, ['#ffb86b', '#ff8f70', '#ffd98e', '#8fb8ff', '#ffcf9e'], { min: 6, max: 18, top: 40 }) +
      drift(55, 4, { child: () => '<i style="width:.12em;height:4em;background:linear-gradient(transparent,#c8dcff88)"></i>', size: [1.2, 2], dur: [.7, 1.3], sway: 0 }) +
      dots(26, 8, { color: 'radial-gradient(circle at 35% 30%, #ffffffcc, #9fb7d433 60%, transparent 70%)', min: .8, max: 2.4, tw: 0 }),
  },
  {
    id: 'candle', name: 'Candlelight', ui: 'dark', ink: '#fff1df',
    base: 'radial-gradient(90% 65% at 50% 100%, #6e3c18 0%, #3b2011 45%, #1b0f09 100%)',
    html: () => drift(22, 12, { dir: 'rise', child: r => { const c = ['#ffc46b', '#ff9e57', '#ffe3a1'][Math.floor(r() * 3)]; return `<i style="width:1em;height:1em;border-radius:50%;background:radial-gradient(circle,${c} 0,${c}55 50%,transparent 70%);opacity:${f2(.35 + r() * .5)}"></i>`; }, size: [2, 9], dur: [14, 26], sway: 1.2 }) +
      img(candle, 'left:6cqmin;bottom:-2cqmin;width:24cqmin'),
  },
  {
    id: 'fireflies', name: 'Firefly forest', ui: 'dark', ink: '#eaf6e6',
    base: 'linear-gradient(180deg, #0a1714 0%, #0f2420 50%, #143326 100%)',
    html: () => img(fullMoon('#f7f5e6', '#dfe3c4', '#e9f2c8'), 'left:6cqmin;top:7cqh;width:34cqmin;opacity:.9') +
      dots(40, 14, { min: .15, max: .4, tw: .4, bottom: 45 }) +
      img(forest, 'left:0;bottom:0;width:100%;height:34cqh;object-fit:cover;object-position:bottom') +
      fireflies(28, 15),
  },
  {
    id: 'snow', name: 'Snowy cabin', ui: 'dark', ink: '#f2f6ff',
    base: 'linear-gradient(180deg, #121a30 0%, #1f2f52 55%, #3a4f78 100%)',
    html: () => img(fullMoon(), 'right:4cqmin;top:6cqh;width:36cqmin') + dots(40, 18, { min: .15, max: .45, tw: .5, bottom: 50 }) +
      img(cabin, 'left:0;bottom:0;width:100%;height:30cqh;object-fit:cover;object-position:bottom') +
      drift(60, 19, { child: r => `<i style="width:1em;height:1em;border-radius:50%;background:#fff;opacity:${f2(.5 + r() * .5)}"></i>`, size: [.5, 1.4], dur: [9, 18], sway: 2.5 }),
  },
  {
    id: 'sakura', name: 'Sakura', ui: 'light', ink: '#4b2a36',
    base: 'linear-gradient(180deg, #fff0f3 0%, #fcdbe5 60%, #f8c9d7 100%)',
    html: () => img(branch, 'left:-4cqmin;top:-2cqmin;width:70cqmin') +
      drift(26, 21, { child: () => `<img src="${petal}" alt="" style="width:1em">`, size: [2, 3.6], dur: [10, 18], sway: 3, spin: 300 }),
  },
  {
    id: 'dusk', name: 'Lavender dusk', ui: 'dark', ink: '#fff3f0',
    base: 'linear-gradient(180deg, #1f1538 0%, #3f2657 32%, #7b466f 62%, #d98a78 88%, #f0b28b 100%)',
    html: () => dots(30, 31, { min: .2, max: .55, tw: .6, bottom: 35 }) +
      img(cloud(.9), 'left:-10cqmin;top:52cqh;width:70cqmin') + img(cloud(.7), 'right:-14cqmin;top:64cqh;width:80cqmin') + img(cloud(.6), 'left:20cqmin;top:80cqh;width:66cqmin'),
  },
  {
    id: 'ocean', name: 'Moonlit sea', ui: 'dark', ink: '#eaf6ff',
    base: 'linear-gradient(180deg, #08162a 0%, #0f2b45 52%, #0e3350 60%, #0a2338 100%)',
    html: () => img(fullMoon('#fffdf0', '#e5e9f0', '#d6e6ff'), 'left:calc(50% - 22cqmin);top:12cqh;width:44cqmin') +
      dots(40, 41, { min: .15, max: .45, tw: .5, bottom: 50 }) +
      img(waves, 'left:0;bottom:0;width:100%;height:42cqh') +
      (() => { const r = rng(42); let h = ''; for (let i = 0; i < 22; i++) { const w = 3 + r() * 10; h += `<span class="pt tw" style="border-radius:2px;left:calc(50% + ${f2((r() - .5) * 26 - w / 2)}cqmin);top:${f2(60 + r() * 36)}%;width:${f2(w)}cqmin;height:.45cqmin;background:#fff6d6;--d:${f2(1 + r() * 2)}s;--dl:-${f2(r() * 3)}s"></span>`; } return h; })(),
  },
  {
    id: 'cocoa', name: 'Hot cocoa', ui: 'dark', ink: '#fff2e6',
    base: 'radial-gradient(100% 70% at 70% 100%, #8a5a3b 0%, #4a2c1d 50%, #2a1810 100%)',
    html: () => bokeh(10, 51, ['#ffcf9e', '#ffb07a', '#ffe7c4'], { min: 5, max: 14, top: 0, bottom: 60 }) +
      sprites(8, 52, sparkle, { min: 2.5, max: 5, top: 5, bottom: 70 }) +
      img(mug, 'right:4cqmin;bottom:3cqh;width:44cqmin'),
  },
  {
    id: 'paper', name: 'Lined paper', ui: 'light', ink: '#3b3127',
    base: 'linear-gradient(#e6dcc8, #ddd0b8)',
    page: 'linear-gradient(90deg, transparent 34px, #e5a3a3 34px, #e5a3a3 35.5px, transparent 35.5px), repeating-linear-gradient(180deg, transparent 0 31px, #cad7e8 31px 32px) 0 6px, #fbf6ea',
    html: () => '',
  },
  {
    id: 'grid', name: 'Dot grid', ui: 'light', ink: '#25272b',
    base: 'linear-gradient(#e4e4df, #d9d9d3)',
    page: 'radial-gradient(circle, #b5b9c2 1.1px, transparent 1.4px) 0 0 / 20px 20px, #f9f9f6',
    html: () => '',
  },
  { id: 'midnight', name: 'Midnight', ui: 'dark', ink: '#efebe4', base: '#141312', html: () => '' },
  { id: 'navy', name: 'Ink blue', ui: 'dark', ink: '#eef1fb', base: 'linear-gradient(#1a2546, #121a33)', html: () => '' },
  { id: 'moss', name: 'Moss', ui: 'dark', ink: '#eef3e8', base: 'linear-gradient(#20342a, #16241d)', html: () => '' },
  { id: 'cream', name: 'Cream', ui: 'light', ink: '#3a322a', base: '#f5eee1', html: () => '' },
  { id: 'blush', name: 'Blush', ui: 'light', ink: '#4a2c35', base: 'linear-gradient(#fbe7ea, #f5d6dc)', html: () => '' },
];

export const PHOTO = { id: 'photo', name: 'Your photo', ui: 'dark', ink: '#ffffff' };

export const bgById = id => (id === 'photo' ? PHOTO : BGS.find(b => b.id === id) || BGS[0]);

// Fill element `el` with background `bg` ({ id, blob, dim }). photoUrl is the resolved blob URL for photo backgrounds.
export function paintBg(el, bg, { still = false, photoUrl = '', withPage = false } = {}) {
  const def = bgById(bg && bg.id);
  el.classList.add('bg');
  el.classList.toggle('still', still);
  if (def.id === 'photo') {
    const dim = bg.dim ?? .25;
    el.style.background = photoUrl ? `#000 url("${photoUrl}") center / cover no-repeat` : '#222';
    el.innerHTML = `<span class="dim" style="background:rgba(0,0,0,${dim})"></span>`;
  } else {
    el.style.background = def.base;
    el.innerHTML = def.html() + (withPage && def.page ? `<span class="pg" style="background:${def.page}"></span>` : '');
  }
  return def;
}
