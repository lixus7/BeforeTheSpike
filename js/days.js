// The calendar: every day that can be replayed, coloured by what happened and who said so at the chosen lead.
import { K, Y, RO, RA, LINE, $, $$, t, hm, shortDate, monthName, money, lead, who, falseO, loadMonth, onChange, lang } from './core.js?v=940c7f99';
import { tip } from './tip.js?v=940c7f99';
import { bring } from './dock.js?v=940c7f99';
let open;
const k = () => K.leads[lead.i];
export function init(onOpen) {
  open = onOpen; const box = $('#cal'), M = new Map(); K.byDay.forEach(d => { const m = d.d.slice(0, 7); M.has(m) || M.set(m, []); M.get(m).push(d); });
  box.innerHTML = [...M].map(([m, L]) => `<section><h3 data-m="${m}"></h3><div class="mon">${L.map((d, i) => { const w = (new Date(d.d + 'T12:00Z').getUTCDay() + 6) % 7; return `<button data-d="${d.d}"${i === 0 || new Date(L[i - 1].d + 'T12:00Z').getUTCDate() !== new Date(d.d + 'T12:00Z').getUTCDate() - 1 ? ` style="grid-column:${w + 1}"` : ''} class="${d.sp.length ? 'sp' : ''}"></button>`; }).join('')}</div></section>`).join('');
  box.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) openDay(b.dataset.d); });
  box.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], b = e.target.closest('[data-d]'); if (!s || !b) return; e.preventDefault(); e.stopPropagation(); const A = $$('#cal [data-d]'), n = A[A.indexOf(b) + s]; if (n) { A.forEach(x => { x.tabIndex = -1; }); n.tabIndex = 0; n.focus(); } });
  tip(box, '[data-d]', b => words(K.byDay.get(b.dataset.d)));
  $$('#cal [data-d]').forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
  onChange(update); update();
}
const words = d => `<b>${shortDate(d.d)}</b><br>${d.sp.length ? d.sp.map(s => `${hm(s.s)} ${money(s.p)}${document.documentElement.lang === 'en' ? '. ' : '，'}${t('f_' + (who(s, k()) || 'n'))}`).join('<br>') : t('quiet_sub', { p: money(d.top) }) + (falseO(d)[lead.i] === '1' ? '<br>' + t('lg_fo') : '') + (d.fa[lead.i] === '1' ? '<br>' + t('lg_fa') : '')}`;
function update() {
  $('#days_p').innerHTML = t('days_p', { h: `<b>${$('.lead_now').textContent}</b>` });
  $$('#cal h3').forEach(h => { h.textContent = monthName(h.dataset.m); });
  $$('#cal [data-d]').forEach(b => {
    const d = K.byDay.get(b.dataset.d); let o = '', a = '';
    if (d.sp.length) { const n = s => d.sp.filter(x => who(x, k()).includes(s)).length; o = n('o') === d.sp.length ? 'all' : n('o') ? 'some' : ''; a = n('a') === d.sp.length ? 'all' : n('a') ? 'some' : ''; }
    else { o = falseO(d)[lead.i] === '1' ? 'false' : ''; a = d.fa[lead.i] === '1' ? 'false' : ''; }
    b.dataset.o = o; b.dataset.a = a; b.setAttribute('aria-label', words(d).replace(/<br>/g, '. ').replace(/<[^>]+>/g, ''));
  });
}
// a day without a spike opens at a false alarm if there is one at this lead, otherwise at its highest price
export async function quietFocus(day) {
  const d = K.byDay.get(day), kk = k(); try { await loadMonth(day); } catch { }
  let a = null, best = -1e9;
  for (const S of [RA, RO]) for (let s = d.s; a == null && s < d.s + d.n; s++) if (S.get(s + 1 - kk)?.[kk - 1] > LINE && Y.get(s) < 150) a = s;
  if (a == null) for (let s = d.s; s < d.s + d.n; s++) if (Y.get(s) > best) { best = Y.get(s); a = s; }
  return { a: a ?? d.s + 36, n: 1, p: d.top, q: 1, d: day };
}
export async function openDay(day) {
  const d = K.byDay.get(day); bring();      // the panel comes at once, the day may still have to be fetched
  if (d.sp.length) { const r = s => [{ o: 3, oa: 2, n: 1, a: 0 }[who(s, k()) || 'n'], s.p]; const s = [...d.sp].sort((x, y) => r(y)[0] - r(x)[0] || r(y)[1] - r(x)[1])[0]; open(s, k()); }
  else open(await quietFocus(day), k());
}
