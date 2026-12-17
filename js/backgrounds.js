// Cozy note backgrounds. Each one is a base CSS background plus decorative layers.
// Decor uses container-query units (cqmin/cqw/cqh) so the same markup works full-screen and as a tiny thumbnail.
// Note: Ringed planet ('saturn') has been removed; many themes now optionally follow SkyMood live weather & time.

import { rng } from './util.js';
import * as SkyMood from './skymood.js';

const uri = s => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
const svg = (vb, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${extra}>${body}</svg>`;
const img = (src, style, cls = 'dc') => `<img class="${cls}" alt="" draggable="false" src="${src}" style="${style}">`;
const f2 = n => Math.round(n * 100) / 100;

/* ---------- artwork ---------- */

const STAR = 'M50 6l12.9 27.7 30.3 3.6-22.4 20.8 6 30L50 73.2 23.2 88.1l6-30L6.8 37.3l30.3-3.6z';
const goldStar = uri(svg('0 0 100 100', `<path d="${STAR}" fill="#f5c542" stroke="#f5c542" stroke-width="8" stroke-linejoin="round"/><path d="${STAR}" fill="#ffd968" transform="translate(50 46) scale(.45) translate(-50 -50)" opacity=".55"/>`));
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
const forestSoft = uri(svg('0 0 400 170', `${pines(11, 14, 58, 108, '#2d5736')}${pines(29, 11, 42, 82, '#1d3c25')}<rect y="158" width="400" height="12" fill="#1d3c25"/>`, 'preserveAspectRatio="xMidYMax slice"'));

const leafBough = uri(svg('0 0 260 190', `
<g opacity=".92">
  <path d="M270 -6 C220 26 175 46 116 74 M192 38 C166 24 148 16 126 18 M158 54 C144 82 134 102 108 118" fill="none" stroke="#3c5e2c" stroke-width="4.2" stroke-linecap="round"/>
  <ellipse cx="222" cy="14" rx="22" ry="10" fill="#7aa84d" transform="rotate(-24 222 14)"/>
  <ellipse cx="186" cy="18" rx="20" ry="9" fill="#9bc561" transform="rotate(-38 186 18)"/>
  <ellipse cx="146" cy="24" rx="18" ry="8" fill="#8bb957" transform="rotate(-14 146 24)"/>
  <ellipse cx="204" cy="48" rx="21" ry="9.5" fill="#63903d" transform="rotate(14 204 48)"/>
  <ellipse cx="164" cy="54" rx="19" ry="8.5" fill="#86b353" transform="rotate(-18 164 54)"/>
  <ellipse cx="122" cy="70" rx="18" ry="8" fill="#9cc665" transform="rotate(-26 122 70)"/>
  <ellipse cx="140" cy="92" rx="17" ry="8" fill="#6d9943" transform="rotate(28 140 92)"/>
  <ellipse cx="106" cy="116" rx="16" ry="7.5" fill="#82b04f" transform="rotate(18 106 116)"/>
  <ellipse cx="242" cy="40" rx="19" ry="8.5" fill="#547d33" transform="rotate(24 242 40)"/>
</g>`));

const pressedFern = uri(svg('0 0 240 340', `
<g opacity=".52" fill="#4f6d4a" stroke="#4f6d4a">
  <path d="M120 330 Q114 210 128 32" fill="none" stroke-width="2.4" stroke-linecap="round"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => {
    const y = 290 - i * 26;
    const s = 1 - i * 0.075;
    const w = 44 * s;
    return `<path d="M120 ${y} Q${120 - w * 0.6} ${y - 10} ${120 - w} ${y - 4} Q${120 - w * 0.5} ${y + 6} 120 ${y + 2}Z" stroke="none"/>
            <path d="M122 ${y - 8} Q${122 + w * 0.6} ${y - 18} ${122 + w} ${y - 12} Q${122 + w * 0.5} ${y - 2} 122 ${y - 6}Z" stroke="none"/>`;
  }).join('')}
  <circle cx="52" cy="76" r="14" fill="none" stroke-width="1.2" opacity=".45"/>
  <circle cx="52" cy="76" r="5" fill="#8ea87e" stroke="none" opacity=".5"/>
</g>`));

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

const lakeShore = uri(svg('0 0 400 220', `
<path d="M0 105 Q70 52 145 86 T300 68 Q355 56 400 84 V140 H0Z" fill="#2c4154" opacity=".65"/>
<path d="M0 120 Q90 88 185 112 T400 104 V145 H0Z" fill="#1e3140" opacity=".82"/>
${pines(7, 15, 22, 46, '#14232d', 142)}
<rect y="140" width="400" height="80" fill="#132535" opacity=".62"/>
<path d="M20 158 H110 M150 170 H270 M80 186 H210 M240 198 H360 M40 206 H150" stroke="#ffffff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>`, 'preserveAspectRatio="xMidYMax slice"'));

const cafeWindow = uri(svg('0 0 400 600', `
<defs>
 <linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#3c2618"/><stop offset=".5" stop-color="#523522"/><stop offset="1" stop-color="#2e1c11"/></linearGradient>
</defs>
<path d="M0 0 H400 V600 H0 Z M26 24 V510 H374 V24 Z" fill="url(#wd)" fill-rule="evenodd" opacity=".88"/>
<rect x="195" y="24" width="10" height="486" fill="#3a2417" opacity=".72"/>
<rect x="26" y="274" width="348" height="10" fill="#3a2417" opacity=".72"/>
<rect x="0" y="508" width="400" height="92" fill="#2c1b12" opacity=".92"/>
<rect x="0" y="506" width="400" height="6" fill="#7c553b" opacity=".55"/>`, 'preserveAspectRatio="none"'));

const greenhouseFrame = uri(svg('0 0 400 600', `
<g fill="none" stroke="#e8efe4" stroke-opacity=".42" stroke-width="5">
 <path d="M20 600 V170 Q20 30 200 30 Q380 30 380 170 V600"/>
 <path d="M110 600 V110 M290 600 V110 M20 220 H380 M20 390 H380"/>
</g>
<g opacity=".72">
 <path d="M0 540 Q70 500 130 535 T280 520 T400 545 V600 H0Z" fill="#214029"/>
 <path d="M0 562 Q90 535 190 560 T400 555 V600 H0Z" fill="#172e1d"/>
</g>`, 'preserveAspectRatio="none"'));

const blossom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-7" rx="5.4" ry="7.4" fill="#ffc3d3" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#ff8fb0"/></g>`;
const branch = uri(svg('0 0 220 150', `
<path d="M-10 20 C40 30 70 50 110 58 S170 80 214 96" fill="none" stroke="#6d4c41" stroke-width="7" stroke-linecap="round"/>
<path d="M70 46 C80 30 96 22 112 18 M140 70 C150 92 160 104 178 112 M40 30 C46 50 44 64 36 80" fill="none" stroke="#6d4c41" stroke-width="4" stroke-linecap="round"/>
${blossom(112, 18, 1.3)}${blossom(98, 50, 1)}${blossom(150, 66, 1.2)}${blossom(178, 112, 1.1)}${blossom(205, 92, .9)}${blossom(36, 80, 1.2)}${blossom(56, 36, .9)}${blossom(126, 60, .8)}`));
const petal = uri(svg('0 0 20 20', '<path d="M10 1C16 6 17 13 10 19 3 13 4 6 10 1z" fill="#ffc6d6"/><path d="M10 1l-1.4 3.2L10 3.4l1.4.8z" fill="#ffe2ea"/>'));

const mapleLeaf = (col = '#e06438') => uri(svg('0 0 32 32', `<path d="M16 2 L19 10 L27 8 L22 15 L29 19 L20 21 L22 28 L16 24 L10 28 L12 21 L3 19 L10 15 L5 8 L13 10 Z" fill="${col}"/>`));

const cloud = (o = .9, col = '#ffe9f0') => uri(svg('0 0 200 90', `<defs><filter id="b"><feGaussianBlur stdDeviation="3"/></filter></defs><g filter="url(#b)" fill="${col}" opacity="${o}"><ellipse cx="60" cy="58" rx="46" ry="20"/><circle cx="82" cy="40" r="26"/><circle cx="118" cy="46" r="22"/><ellipse cx="128" cy="60" rx="56" ry="18"/></g>`));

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

const auroraSvg = uri(svg('0 0 400 320', `
<defs>
 <linearGradient id="a1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3cffb5" stop-opacity=".6"/><stop offset=".5" stop-color="#4fd2ff" stop-opacity=".45"/><stop offset="1" stop-color="#a56dff" stop-opacity=".1"/></linearGradient>
 <linearGradient id="a2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ef2a8" stop-opacity=".5"/><stop offset=".6" stop-color="#b47cff" stop-opacity=".42"/><stop offset="1" stop-color="#48b8ff" stop-opacity="0"/></linearGradient>
 <filter id="ab"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<path d="M-20 150 Q80 40 190 120 T420 70 V210 Q290 150 180 200 T-20 240 Z" fill="url(#a1)" filter="url(#ab)"/>
<path d="M-20 90 Q110 180 230 90 T420 140 V250 Q280 210 160 250 T-20 200 Z" fill="url(#a2)" filter="url(#ab)"/>`, 'preserveAspectRatio="none"'));

const bambooSvg = uri(svg('0 0 260 400', `
<g stroke="#5b7c65" stroke-linecap="round" opacity=".32">
 <path d="M210 400 V0" stroke-width="10"/>
 <path d="M202 320 H218 M202 240 H218 M202 160 H218 M202 80 H218" stroke="#3f5b48" stroke-width="2.5"/>
 <path d="M238 400 V40" stroke-width="6"/>
 <path d="M233 290 H243 M233 200 H243 M233 110 H243" stroke="#3f5b48" stroke-width="2"/>
 <g fill="#587a62" stroke="none">
  <ellipse cx="182" cy="145" rx="26" ry="5" transform="rotate(-24 182 145)"/>
  <ellipse cx="176" cy="162" rx="22" ry="4.5" transform="rotate(14 176 162)"/>
  <ellipse cx="192" cy="72" rx="24" ry="4.5" transform="rotate(-32 192 72)"/>
  <ellipse cx="222" cy="222" rx="20" ry="4" transform="rotate(24 222 222)"/>
 </g>
</g>`));

const libraryShelf = uri(svg('0 0 400 130', `
<g opacity=".72">
 <rect y="114" width="400" height="16" fill="#2c1910"/>
 <rect x="14" y="34" width="22" height="80" rx="2" fill="#5e2a24"/>
 <rect x="38" y="46" width="18" height="68" rx="2" fill="#3a4d3b"/>
 <rect x="58" y="28" width="24" height="86" rx="2" fill="#7c5628"/>
 <rect x="84" y="42" width="16" height="72" rx="2" fill="#2d3b52"/>
 <rect x="104" y="54" width="26" height="60" rx="2" fill="#6b3b34" transform="rotate(-8 117 114)"/>
 <rect x="274" y="38" width="20" height="76" rx="2" fill="#4f3728"/>
 <rect x="296" y="26" width="24" height="88" rx="2" fill="#2b453c"/>
 <rect x="322" y="44" width="18" height="70" rx="2" fill="#7d4a2a"/>
 <rect x="342" y="32" width="22" height="82" rx="2" fill="#522630"/>
 <rect x="366" y="48" width="20" height="66" rx="2" fill="#3c3a4f"/>
</g>`, 'preserveAspectRatio="xMidYMax slice"'));

/* ---------- particles ---------- */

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

/* ---------- the list (Ringed planet removed, SkyMood + new cozy themes added!) ---------- */

export const BGS = [
  // SkyMood Live Weather & Time Capable Themes
  {
    id: 'live-forest', name: 'Forest canopy', ui: 'light', ink: '#263322', sky: true,
    base: 'radial-gradient(120% 70% at 22% 8%, #edf4d8 0%, #c8dcb2 45%, #8bb078 100%)',
    html: (sky) => {
      if (sky) {
        return SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) +
          img(leafBough, 'right:-4cqmin;top:-2cqmin;width:66cqmin;opacity:.88') +
          img(sky.isNight ? forest : forestSoft, 'left:0;bottom:0;width:100%;height:30cqh;object-fit:cover;object-position:bottom') +
          (sky.isNight && sky.cond === 'CLEAR' ? fireflies(18, 91) : '');
      }
      return bokeh(12, 81, ['#f7ffd8', '#d9f0a8', '#fff8ce'], { min: 7, max: 18, top: 4, bottom: 55 }) +
        img(leafBough, 'right:-4cqmin;top:-2cqmin;width:66cqmin') +
        img(forestSoft, 'left:0;bottom:0;width:100%;height:28cqh;object-fit:cover;object-position:bottom');
    },
  },
  {
    id: 'live-sky', name: 'Open sky', ui: 'light', ink: '#223044', sky: true,
    base: 'linear-gradient(180deg, #6ba5dc 0%, #9ac7eb 48%, #d9e8f5 84%, #f4e6d2 100%)',
    html: (sky) => {
      if (sky) return SkyMood.buildWeatherOverlayHtml(sky, { dense: true });
      return img(cloud(.88, '#ffffff'), 'left:-8cqmin;top:16cqh;width:68cqmin') +
        img(cloud(.72, '#ffffff'), 'right:-12cqmin;top:36cqh;width:78cqmin') +
        img(cloud(.58, '#fff7ec'), 'left:18cqmin;top:62cqh;width:62cqmin');
    },
  },
  {
    id: 'live-lake', name: 'Lakeside', ui: 'dark', ink: '#eef5fb', sky: true,
    base: 'linear-gradient(180deg, #2b4e73 0%, #5c7fa1 45%, #c59b86 78%, #20374c 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) : dots(24, 62, { min: .18, max: .42, tw: .5, bottom: 40 })) +
      img(lakeShore, 'left:0;bottom:0;width:100%;height:38cqh;object-fit:cover;object-position:bottom'),
  },
  {
    id: 'live-cafe', name: 'Café window', ui: 'dark', ink: '#fff4e6', sky: true,
    base: 'linear-gradient(180deg, #3c5678 0%, #68819e 46%, #d9a77e 82%, #3a2316 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) : bokeh(10, 64, ['#ffcf96', '#ffaa72', '#fff0c8'], { min: 6, max: 14, top: 35, bottom: 78 })) +
      img(cafeWindow, 'inset:0;width:100%;height:100%'),
  },
  {
    id: 'live-garden', name: 'Greenhouse', ui: 'light', ink: '#26392c', sky: true,
    base: 'linear-gradient(180deg, #c6e1d3 0%, #e4f0e2 55%, #b9d3b8 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: false }) : '') +
      img(greenhouseFrame, 'inset:0;width:100%;height:100%') +
      img(leafBough, 'right:-6cqmin;top:-2cqmin;width:54cqmin;opacity:.72'),
  },

  // Classic & New Cozy Themes
  {
    id: 'starry', name: 'Starry night', ui: 'dark', ink: '#f4efe3',
    base: 'radial-gradient(130% 80% at 75% 8%, #243a77 0%, #1a2c60 45%, #142452 100%)',
    html: () => img(crescent, 'right:-6cqmin;top:9cqh;width:52cqmin') +
      sprites(12, 7, goldStar, { min: 3.5, max: 9.5, tw: .8 }) +
      dots(28, 11, { color: '#f7c948', min: .5, max: 1.3, tw: .7, glow: .6 }),
  },
  {
    id: 'botanical', name: 'Pressed botanical', ui: 'light', ink: '#323a2c',
    base: 'radial-gradient(120% 90% at 50% 0%, #faf6ec 0%, #f2ead9 65%, #e7dcc5 100%)',
    html: () => img(pressedFern, 'right:-8cqmin;bottom:-4cqmin;width:56cqmin') +
      img(pressedFern, 'left:-14cqmin;top:6cqh;width:44cqmin;transform:rotate(164deg);opacity:.38'),
  },
  {
    id: 'parchment', name: 'Vintage parchment', ui: 'light', ink: '#3c2d1f',
    base: 'radial-gradient(120% 90% at 50% 45%, #f6ecd7 0%, #ead8b7 72%, #d6be93 100%)',
    page: 'repeating-linear-gradient(180deg, transparent 0 31px, rgba(139,105,64,.16) 31px 32px) 0 6px, radial-gradient(120% 90% at 50% 45%, #f7eedb 0%, #ecdab9 100%)',
    html: () => '',
  },
  {
    id: 'aurora', name: 'Aurora borealis', ui: 'dark', ink: '#eafbf5',
    base: 'linear-gradient(180deg, #060d1c 0%, #0b1c30 48%, #102a38 100%)',
    html: () => dots(65, 73, { min: .15, max: .48, tw: .55, bottom: 60 }) +
      img(auroraSvg, 'left:0;top:2cqh;width:100%;height:56cqh;opacity:.92') +
      img(forest, 'left:0;bottom:0;width:100%;height:28cqh;object-fit:cover;object-position:bottom'),
  },
  {
    id: 'autumn', name: 'Autumn maple', ui: 'dark', ink: '#fff1e4',
    base: 'linear-gradient(180deg, #3c1f1a 0%, #6b3022 48%, #a6522e 82%, #cf7a3e 100%)',
    html: () => bokeh(12, 88, ['#ffba6b', '#ff8e52', '#ffe0a3'], { min: 6, max: 16, top: 20, bottom: 85 }) +
      drift(22, 89, { child: r => `<img src="${mapleLeaf(['#e85a30', '#f08b33', '#c83e28', '#f5b841'][Math.floor(r() * 4)])}" alt="" style="width:1em">`, size: [2.2, 3.8], dur: [11, 19], sway: 3, spin: 260 }),
  },
  {
    id: 'library', name: 'Starlit library', ui: 'dark', ink: '#f8ecdc',
    base: 'radial-gradient(90% 60% at 50% 18%, #5b3b24 0%, #2e1d13 52%, #180f0a 100%)',
    html: () => bokeh(10, 92, ['#ffd58c', '#ffae5c', '#ffe8b8'], { min: 6, max: 16, top: 0, bottom: 45 }) +
      img(libraryShelf, 'left:0;bottom:0;width:100%;height:24cqh;object-fit:cover;object-position:bottom'),
  },
  {
    id: 'matcha', name: 'Matcha cream', ui: 'light', ink: '#2c3d2a',
    base: 'linear-gradient(180deg, #f3f6ea 0%, #e4edd6 58%, #d2e0be 100%)',
    html: () => bokeh(10, 94, ['#ffffff', '#eef6df', '#c6daab'], { min: 10, max: 24, top: 0, bottom: 100 }),
  },
  {
    id: 'washi', name: 'Washi grid', ui: 'light', ink: '#31362e',
    base: 'linear-gradient(#e5e2d5, #d9d5c5)',
    page: 'linear-gradient(rgba(116,134,104,.16) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(90deg, rgba(116,134,104,.16) 1px, transparent 1px) 0 0 / 22px 22px, #f7f4eb',
    html: () => '',
  },
  {
    id: 'bamboo', name: 'Misty bamboo', ui: 'light', ink: '#23362a',
    base: 'linear-gradient(180deg, #eff5f0 0%, #dcebe0 60%, #c4dbc9 100%)',
    html: () => img(bambooSvg, 'right:-4cqmin;bottom:0;height:88cqh;width:auto'),
  },
  {
    id: 'clouds', name: 'Cloud nine', ui: 'light', ink: '#2d3a52',
    base: 'linear-gradient(180deg, #c6def7 0%, #dfecfa 52%, #fae9ee 100%)',
    html: () => img(cloud(.95, '#ffffff'), 'left:-12cqmin;top:14cqh;width:72cqmin') +
      img(cloud(.85, '#fff8fb'), 'right:-14cqmin;top:38cqh;width:82cqmin') +
      img(cloud(.78, '#ffffff'), 'left:12cqmin;bottom:6cqh;width:74cqmin'),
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
    id: 'fireflies', name: 'Firefly forest', ui: 'dark', ink: '#eaf6e6', sky: true,
    base: 'linear-gradient(180deg, #0a1714 0%, #0f2420 50%, #143326 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) : img(fullMoon('#f7f5e6', '#dfe3c4', '#e9f2c8'), 'left:6cqmin;top:7cqh;width:34cqmin;opacity:.9') +
      dots(40, 14, { min: .15, max: .4, tw: .4, bottom: 45 })) +
      img(forest, 'left:0;bottom:0;width:100%;height:34cqh;object-fit:cover;object-position:bottom') +
      fireflies(28, 15),
  },
  {
    id: 'snow', name: 'Snowy cabin', ui: 'dark', ink: '#f2f6ff', sky: true,
    base: 'linear-gradient(180deg, #121a30 0%, #1f2f52 55%, #3a4f78 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) : img(fullMoon(), 'right:4cqmin;top:6cqh;width:36cqmin') + dots(40, 18, { min: .15, max: .45, tw: .5, bottom: 50 })) +
      img(cabin, 'left:0;bottom:0;width:100%;height:30cqh;object-fit:cover;object-position:bottom') +
      (!sky ? drift(60, 19, { child: r => `<i style="width:1em;height:1em;border-radius:50%;background:#fff;opacity:${f2(.5 + r() * .5)}"></i>`, size: [.5, 1.4], dur: [9, 18], sway: 2.5 }) : ''),
  },
  {
    id: 'sakura', name: 'Sakura', ui: 'light', ink: '#4b2a36', sky: true,
    base: 'linear-gradient(180deg, #fff0f3 0%, #fcdbe5 60%, #f8c9d7 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: false }) : '') +
      img(branch, 'left:-4cqmin;top:-2cqmin;width:70cqmin') +
      drift(26, 21, { child: () => `<img src="${petal}" alt="" style="width:1em">`, size: [2, 3.6], dur: [10, 18], sway: 3, spin: 300 }),
  },
  {
    id: 'dusk', name: 'Lavender dusk', ui: 'dark', ink: '#fff3f0', sky: true,
    base: 'linear-gradient(180deg, #1f1538 0%, #3f2657 32%, #7b466f 62%, #d98a78 88%, #f0b28b 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) : dots(30, 31, { min: .2, max: .55, tw: .6, bottom: 35 }) +
      img(cloud(.9), 'left:-10cqmin;top:52cqh;width:70cqmin') + img(cloud(.7), 'right:-14cqmin;top:64cqh;width:80cqmin') + img(cloud(.6), 'left:20cqmin;top:80cqh;width:66cqmin')),
  },
  {
    id: 'ocean', name: 'Moonlit sea', ui: 'dark', ink: '#eaf6ff', sky: true,
    base: 'linear-gradient(180deg, #08162a 0%, #0f2b45 52%, #0e3350 60%, #0a2338 100%)',
    html: (sky) => (sky ? SkyMood.buildWeatherOverlayHtml(sky, { dense: true }) : img(fullMoon('#fffdf0', '#e5e9f0', '#d6e6ff'), 'left:calc(50% - 22cqmin);top:12cqh;width:44cqmin') +
      dots(40, 41, { min: .15, max: .45, tw: .5, bottom: 50 })) +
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

export const bgById = id => {
  if (id === 'photo') return PHOTO;
  if (id === 'saturn') return BGS.find(b => b.id === 'starry') || BGS[0];
  return BGS.find(b => b.id === id) || BGS[0];
};

// Fill element `el` with background `bg` ({ id, blob, dim, live }).
export function paintBg(el, bg, { still = false, photoUrl = '', withPage = false } = {}) {
  const def = bgById(bg && bg.id);
  el.classList.add('bg');
  el.classList.toggle('still', still);
  if (def.id === 'photo') {
    const dim = bg.dim ?? .25;
    el.style.background = photoUrl ? `#000 url("${photoUrl}") center / cover no-repeat` : '#222';
    el.innerHTML = `<span class="dim" style="background:rgba(0,0,0,${dim})"></span>`;
    return def;
  }

  // Optional SkyMood live weather & time mode for weather-capable note themes
  const skyCfg = SkyMood.getConfig();
  const useLive = !!(def.sky && skyCfg.enabled && bg && bg.live !== false);
  const sky = useLive ? SkyMood.getSkyState(skyCfg) : null;

  if (sky) {
    el.style.background = sky.gradient;
    el.innerHTML = def.html(sky) + (withPage && def.page ? `<span class="pg" style="background:${def.page}"></span>` : '');
    const ui = sky.ui;
    const ink = ui === 'light' ? '#1f2b22' : '#f4f6f9';
    return { ...def, ui, ink, liveActive: true };
  }

  el.style.background = def.base;
  el.innerHTML = def.html(null) + (withPage && def.page ? `<span class="pg" style="background:${def.page}"></span>` : '');
  return { ...def, liveActive: false };
}
