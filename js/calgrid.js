// Month grid (Monday first), shared by the calendar view and the date picker.
import { ymd, today, MON, esc } from './util.js';

export const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// marks: Map(dateString -> array of colours)
export function monthGridHtml(year, month, { selected = '', marks = new Map() } = {}) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const t = today();
  let h = '';
  for (let i = 0; i < lead; i++) h += '<span class="cd empty"></span>';
  for (let d = 1; d <= days; d++) {
    const ds = ymd(new Date(year, month, d));
    const m = marks.get(ds) || [];
    const cls = ['cd', ds === t ? 'today' : '', ds === selected ? 'sel' : '', m.length ? 'has' : ''].join(' ');
    const dotsHtml = m.length ? `<i class="dots">${m.slice(0, 3).map(c => `<b style="background:${esc(c)}"></b>`).join('')}</i>` : '';
    h += `<button class="${cls}" data-date="${ds}" aria-label="${MON[month]} ${d}${m.length ? `, ${m.length} note${m.length > 1 ? 's' : ''}` : ''}"><span>${d}</span>${dotsHtml}</button>`;
  }
  return h;
}

export const dowHtml = () => DOW.map(d => `<span>${d}</span>`).join('');
