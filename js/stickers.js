// Built-in stickers (die-cut SVG) and emoji sets.

const uri = s => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;

// White die-cut outline: a fattened, all-white copy of the art drawn underneath it.
function outline(s) {
  return s
    .replace(/<defs>[\s\S]*?<\/defs>/g, '')
    .replace(/fill="(?!none)[^"]*"/g, 'fill="#fff"')
    .replace(/stroke="(?!none)[^"]*"/g, 'stroke="#fff"')
    .replace(/stroke-width="([\d.]+)"/g, (m, w) => `stroke-width="${+w + 10}"`)
    .replace(/ opacity="[^"]*"/g, '');
}
const die = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-9 -9 118 118"><defs><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.8" flood-color="#000" flood-opacity=".35"/></filter></defs><g filter="url(#sh)" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">${outline(s)}</g>${s}</svg>`;
const flat = (vb, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${s}</svg>`;

const eyes = (x1, x2, y, c = '#5a3a1a') => `<circle cx="${x1}" cy="${y}" r="3.2" fill="${c}"/><circle cx="${x2}" cy="${y}" r="3.2" fill="${c}"/>`;
const blush = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="4.5" ry="2.6" fill="#ff8aa0" opacity=".55"/><ellipse cx="${x2}" cy="${y}" rx="4.5" ry="2.6" fill="#ff8aa0" opacity=".55"/>`;
const STAR = 'M50 8l12.4 26.6 29.2 3.5-21.6 20 5.8 28.9L50 72.6 24.2 87l5.8-28.9-21.6-20 29.2-3.5z';
const washi = (pattern, shape = 'M2 6 L8 2 L14 6 L20 2 L26 6 L174 4 L180 0 L186 4 L192 0 L198 4 L198 44 L192 48 L186 44 L180 48 L174 44 L26 46 L20 50 L14 46 L8 50 L2 46z') =>
  flat('0 0 200 50', `<defs>${pattern}</defs><path d="${shape}" fill="url(#p)" opacity=".88"/>`);

const LIST = [
  ['moon', die(`<path d="M64 10a42 42 0 1 0 28 64A36 36 0 1 1 64 10z" fill="#ffd34d"/><path d="M22 58q4 3 8 0" fill="none" stroke="#8a5a00" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="30" cy="68" rx="4" ry="2.4" fill="#ff9e7a" opacity=".55"/>`)],
  ['star', die(`<path d="${STAR}" fill="#ffcf3f" stroke="#ffcf3f" stroke-width="6" stroke-linejoin="round"/>${eyes(42, 58, 50, '#6b4a00')}<path d="M45 58q5 4 10 0" fill="none" stroke="#6b4a00" stroke-width="2.4" stroke-linecap="round"/>${blush(36, 64, 58)}`)],
  ['sparkle', die('<path d="M44 6C47 36 56 45 86 48 56 51 47 60 44 90 41 60 32 51 2 48 32 45 41 36 44 6z" fill="#ffe680"/><path d="M80 62C81.5 74 85 77 96 78.5 85 80 81.5 84 80 96 78.5 84 75 80 64 78.5 75 77 78.5 74 80 62z" fill="#fff1b3"/>')],
  ['heart', die('<path d="M50 88C20 66 8 50 8 33 8 20 18 10 31 10c8 0 15 4 19 11 4-7 11-11 19-11 13 0 23 10 23 23 0 17-12 33-42 55z" fill="#ff6f91"/><ellipse cx="28" cy="28" rx="7" ry="4.5" fill="#fff" opacity=".55" transform="rotate(-35 28 28)"/>')],
  ['cloud', die(`<path d="M24 76h52a19 19 0 0 0 2-38 25 25 0 0 0-47-5A21 21 0 0 0 24 76z" fill="#eaf3ff"/>${eyes(42, 60, 56, '#47607d')}<path d="M47 63q4 3 8 0" fill="none" stroke="#47607d" stroke-width="2.4" stroke-linecap="round"/>${blush(36, 66, 63)}`)],
  ['sun', die(`<g fill="#ffb020">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="46" y="4" width="8" height="18" rx="4" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="25" fill="#ffd23f"/>${eyes(42, 58, 48, '#8a5200')}<path d="M44 56q6 5 12 0" fill="none" stroke="#8a5200" stroke-width="2.4" stroke-linecap="round"/>`)],
  ['coffee', die('<path d="M34 30c-4-6 4-10 0-16M46 30c-4-6 4-10 0-16M58 30c-4-6 4-10 0-16" fill="none" stroke="#e6ddd5" stroke-width="3.5" stroke-linecap="round"/><path d="M70 48h5a11 11 0 0 1 0 22h-5" fill="none" stroke="#f4e6d4" stroke-width="7"/><rect x="18" y="38" width="54" height="48" rx="11" fill="#f4e6d4"/><ellipse cx="45" cy="40" rx="25" ry="5" fill="#6b4226"/><path d="M45 74c-7-5-10-8-10-12a4.5 4.5 0 0 1 10-2 4.5 4.5 0 0 1 10 2c0 4-3 7-10 12z" fill="#ff8fa3"/>')],
  ['plant', die('<ellipse cx="38" cy="34" rx="10" ry="22" fill="#6cc070" transform="rotate(-30 38 34)"/><ellipse cx="62" cy="34" rx="10" ry="22" fill="#4fa35a" transform="rotate(30 62 34)"/><ellipse cx="50" cy="26" rx="9" ry="22" fill="#7fd181"/><path d="M28 58h44l-6 32H34z" fill="#e2875f"/><rect x="24" y="54" width="52" height="10" rx="4" fill="#cf7550"/>')],
  ['flower', die(`${[0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="27" rx="15" ry="20" fill="#ffb3c7" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="13" fill="#ffd54f"/><circle cx="46" cy="47" r="3" fill="#fff" opacity=".6"/>`)],
  ['cat', die(`<path d="M18 42 L22 12 L40 28 Q50 25 60 28 L78 12 L82 42 Q86 80 50 84 Q14 80 18 42z" fill="#f2a65a"/><path d="M25 20 L28 32 L35 27z M75 20 L72 32 L65 27z" fill="#ffd1b0"/>${eyes(38, 62, 50, '#3a2a1a')}<path d="M47 58h6l-3 3z" fill="#e0607e"/><path d="M50 61q-3 5-7 3M50 61q3 5 7 3" fill="none" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round"/><path d="M30 60h-12M30 64l-11 3M70 60h12M70 64l11 3" stroke="#3a2a1a" stroke-width="1.6" stroke-linecap="round"/>${blush(32, 68, 62)}`)],
  ['rainbow', die('<path d="M10 76a40 40 0 0 1 80 0" fill="none" stroke="#ff6b6b" stroke-width="8"/><path d="M18 76a32 32 0 0 1 64 0" fill="none" stroke="#ffd93d" stroke-width="8"/><path d="M26 76a24 24 0 0 1 48 0" fill="none" stroke="#6bcb77" stroke-width="8"/><path d="M34 76a16 16 0 0 1 32 0" fill="none" stroke="#4d96ff" stroke-width="8"/><ellipse cx="14" cy="78" rx="12" ry="8" fill="#fff"/><ellipse cx="86" cy="78" rx="12" ry="8" fill="#fff"/>')],
  ['mushroom', die('<path d="M38 52h24l-3 34H41z" fill="#f5e6d3"/><path d="M10 56C10 28 30 12 50 12s40 16 40 44z" fill="#ef5350"/><circle cx="34" cy="32" r="6" fill="#fff"/><circle cx="58" cy="24" r="5" fill="#fff"/><circle cx="70" cy="42" r="6" fill="#fff"/><circle cx="46" cy="46" r="4" fill="#fff"/>')],
  ['book', die('<path d="M8 26 Q29 18 50 26 V84 Q29 76 8 84z" fill="#fff8e7"/><path d="M92 26 Q71 18 50 26 V84 Q71 76 92 84z" fill="#fff1d1"/><path d="M16 38q14-5 26 0M16 48q14-5 26 0M16 58q14-5 26 0M58 38q14-5 26 0M58 48q14-5 26 0" fill="none" stroke="#c9b48e" stroke-width="2" stroke-linecap="round"/><path d="M50 26V84" stroke="#b89a6a" stroke-width="2.5"/>')],
  ['camera', die('<rect x="34" y="20" width="26" height="12" rx="4" fill="#3f4a8a"/><rect x="8" y="28" width="84" height="56" rx="12" fill="#5c6bc0"/><circle cx="50" cy="56" r="20" fill="#e8eaf6"/><circle cx="50" cy="56" r="13" fill="#283593"/><circle cx="45" cy="51" r="4" fill="#fff" opacity=".7"/><rect x="72" y="36" width="12" height="7" rx="3" fill="#ffd54f"/>')],
  ['music', die('<path d="M38 70V26l42-9v45" fill="none" stroke="#7e57c2" stroke-width="6" stroke-linejoin="round"/><path d="M38 34l42-9" stroke="#7e57c2" stroke-width="9"/><ellipse cx="29" cy="71" rx="11" ry="9" fill="#7e57c2"/><ellipse cx="71" cy="63" rx="11" ry="9" fill="#7e57c2"/>')],
  ['leaf', die('<path d="M50 8 Q82 30 76 60 Q66 84 50 92 Q34 84 24 60 Q18 30 50 8z" fill="#ff9f43"/><path d="M50 18V92M50 44l-14-8M50 58l16-10M50 72l-14-8" fill="none" stroke="#d9772a" stroke-width="2.5" stroke-linecap="round"/>')],
  ['candle', die('<path d="M50 6C42 16 42 26 50 32 58 26 58 16 50 6z" fill="#ffb020"/><path d="M50 14C46 20 46 26 50 29 54 26 54 20 50 14z" fill="#fff3b0"/><rect x="34" y="36" width="32" height="54" rx="5" fill="#fff1dc"/><path d="M34 44q5 10 9 1 q4 14 9 2 q4 8 9 0 q3 6 5 0 V40H34z" fill="#ffe2bd"/><path d="M50 32v4" stroke="#3a2a1d" stroke-width="2"/>')],
  ['bow', die('<path d="M50 48 C30 24 8 28 12 46 C14 60 32 60 50 50z" fill="#ff8fb1"/><path d="M50 48 C70 24 92 28 88 46 C86 60 68 60 50 50z" fill="#ff8fb1"/><path d="M46 52 L32 88 L42 84 L48 92 L52 56z M54 52 L68 88 L58 84 L52 92 L48 56z" fill="#ff7aa2"/><circle cx="50" cy="49" r="8" fill="#ff6b97"/>')],
  ['planet', die('<circle cx="50" cy="50" r="26" fill="#b39ddb"/><path d="M30 40q20-6 40 0M27 54q23 6 46 0" fill="none" stroke="#9575cd" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="52" rx="46" ry="12" fill="none" stroke="#ffcc80" stroke-width="5" transform="rotate(-18 50 52)"/>')],
  ['strawberry', die('<path d="M50 30C24 30 18 52 30 72 38 86 50 92 50 92s12-6 20-20c12-20 6-42-20-42z" fill="#ff4d6d"/><g fill="#ffe08a"><ellipse cx="38" cy="48" rx="1.6" ry="2.6"/><ellipse cx="52" cy="44" rx="1.6" ry="2.6"/><ellipse cx="64" cy="52" rx="1.6" ry="2.6"/><ellipse cx="44" cy="62" rx="1.6" ry="2.6"/><ellipse cx="58" cy="68" rx="1.6" ry="2.6"/><ellipse cx="50" cy="80" rx="1.6" ry="2.6"/></g><path d="M30 30 Q40 20 50 28 Q60 20 70 30 Q60 36 50 32 Q40 36 30 30z" fill="#4caf50"/><path d="M50 28V14" stroke="#4caf50" stroke-width="4" stroke-linecap="round"/>')],
  ['tape-pink', washi('<pattern id="p" width="16" height="50" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)"><rect width="8" height="50" fill="#ffb8cc"/><rect x="8" width="8" height="50" fill="#ffe1ea"/></pattern>'), 4],
  ['tape-mint', washi('<pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#b8ecd7"/><circle cx="9" cy="9" r="3.4" fill="#fff"/></pattern>'), 4],
  ['tape-gold', washi('<pattern id="p" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#f6d77d"/><path d="M0 0H14M0 0V14" stroke="#e7b93e" stroke-width="2"/></pattern>'), 4],
  ['tape-night', washi('<pattern id="p" width="30" height="50" patternUnits="userSpaceOnUse"><rect width="30" height="50" fill="#2b3a6b"/><path d="M8 12l1.5 3.4 3.6.4-2.7 2.4.8 3.6L8 20l-3.2 1.8.8-3.6-2.7-2.4 3.6-.4z" fill="#ffd34d"/><circle cx="22" cy="34" r="1.6" fill="#fff"/></pattern>'), 4],
];

export const STICKERS = LIST.map(([id, s, ar = 1]) => ({ id, src: uri(s), ar }));
const byId = Object.fromEntries(STICKERS.map(s => [s.id, s]));
export const stickerById = id => byId[id];

export const EMOJI = {
  Cozy: '☕ 🍵 🕯️ 🧸 🧶 📚 🛋️ 🍂 🍁 🌙 ⭐ ✨ 🌧️ ☔ ❄️ ⛄ 🔥 🍪 🥐 🍰 🧁 🍩 🍓 🍒 🍑 🥞 🍜 🎧 🎀 💌'.split(' '),
  Nature: '🌸 🌷 🌹 🌻 🌼 🌿 🍀 🌱 🌵 🍄 🌳 🌲 🌈 ☁️ 🌞 🌕 🌊 🐚 🪐 🌍 ⛰️ 🏕️ 🌅 🌌'.split(' '),
  Critters: '🐱 🐶 🐰 🦊 🐻 🐼 🐨 🐹 🐸 🐥 🦋 🐝 🐞 🐌 🐢 🦔 🐳 🦄'.split(' '),
  Feelings: '😊 🥰 😌 😴 🥲 😭 😤 🤔 🤩 😎 🫶 💖 💜 💙 💚 🤍 🖤 💛 🧡 💔'.split(' '),
  Study: '✏️ 📝 📌 📎 📐 📏 🗓️ ⏰ 💡 🧠 🔬 🧪 🎓 💻 📖 🗂️ ✅ ❗ ❓ ⭐'.split(' '),
  Fun: '🎨 📷 🎞️ 🎬 🎵 🎶 🎸 🎹 🎮 🎁 🎉 🎈 🏆 🚀 ✈️ 🚲 🗺️ 🧳'.split(' '),
};
