// What could be seen in the market data at that moment: up to three facts about the half hour of the spike. Facts of a separate set of rules, not the inside of our model.
import { K, $, t, hm, money } from './core.js?v=47438064';
let data = null, asked = false, wait = null;
export function load() {
  if (asked) return; asked = true;
  fetch(new URL('../data/signs.json' + new URL(import.meta.url).search, import.meta.url)).then(r => { if (!r.ok) throw Error('signs'); return r.json(); }).then(j => { data = j; if (wait) draw(...wait); }).catch(() => { asked = false; });
}
const mw = v => Math.abs(v).toLocaleString('en-AU');
function words(c, v) {
  if (c === 6 && v < 0) return t('sign_6b', { v: mw(v) }); if (c === 2 && v === 0) return t('sign_2b'); if (c === 12 && v >= 7) return t('sign_12b');
  return t('sign_' + c, { v: [0, 3, 4, 10, 11, 13].includes(c) ? money(v) : mw(v) });
}
// f: what is in focus, r: slot of the forecast on screen. The facts are on file for ten lead times, so the latest of them that is not in the future is shown.
export function find(f, r) {
  if (!data) return null;
  for (let c = f.a; c < f.a + f.n; c++) {
    const k = K.leads.find(q => q >= Math.max(1, c + 1 - r)); if (!k) continue; const d = K.byDay.get(f.d), next = d && c >= d.s + d.n ? null : d, L = next && data.days[f.d]?.[k]?.[c - d.s]; if (L) return { c, at: c + 1 - k, L };
  }
  return null;
}
export function draw(f, r) {
  wait = [f, r]; const e = $('#signs'); if (!e) return; const s = find(f, r); e.dataset.has = s ? 1 : 0; if (!s) { e.innerHTML = ''; return; }
  const rows = []; for (let i = 0; i < s.L.length; i += 2) rows.push(`<li class="${data.says[s.L[i]] > 0 ? 'for' : 'not'}">${words(s.L[i], s.L[i + 1])}</li>`);
  e.innerHTML = `<h3>${t('signs_h', { t: hm(s.at) })}</h3><p>${t('signs_for', { t: hm(s.c) })}</p><ul>${rows.join('')}</ul><p class="key"><i class="for"></i>${t('signs_up')} <i class="not"></i>${t('signs_down')}</p>`;
}
