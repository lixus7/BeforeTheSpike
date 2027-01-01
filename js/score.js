// How early do you want to know: all spikes as a skyline, counts at the chosen lead, two small charts, the list.
import { K, C, $, $$, t, hm, shortDate, monthName, money, hours, lead, setLead, bold, setBold, who, onChange, lang, comma } from './core.js?v=940c7f99';
import { tip } from './tip.js?v=940c7f99';
let open, filter = 'all';
const k = () => K.leads[lead.i], ORDER = () => K.leads.map((_, i) => K.leads.length - 1 - i);   // left is early, right is late, as in the replay
const mean = v => (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1);
const kind = sp => who(sp, k()) || 'n';
export const spikeName = sp => `${shortDate(sp.d)}${comma()}${hm(sp.s)}`;

export function init(onOpen) {
  open = onOpen;
  const sky = $('#sky'), hi = Math.log(20000 / 150); let month = '', put = -9;
  sky.innerHTML = K.sp.map(sp => {
    const m = sp.d.slice(0, 7), lab = m !== month && (sp.i - put > 2 || put < 0 || K.sp[sp.i - 1].late !== sp.late) ? m : ''; month = m; if (lab) put = sp.i; const h = Math.log(sp.p / 150) / hi * 100, gap = K.sp[sp.i - 1] && K.sp[sp.i - 1].late !== sp.late;
    return `<button class="bar${gap ? ' gap' : ''}${sp.late ? ' late' : ''}" data-i="${sp.i}"><span class="col"><i style="height:${h.toFixed(1)}%"></i></span><b class="d o"></b><b class="d a"></b><em data-m="${lab}"></em></button>`;
  }).join('');
  $('#sky_y').innerHTML = [300, 1000, 3000, 10000].map(v => `<span style="bottom:${(Math.log(v / 150) / hi * 100).toFixed(1)}%">$${v.toLocaleString('en-AU')}</span>`).join('');
  sky.addEventListener('click', e => { const b = e.target.closest('.bar'); if (b) open(K.sp[+b.dataset.i], k()); });
  tip(sky, '.bar', b => { const sp = K.sp[+b.dataset.i], w = kind(sp); return `<b>${spikeName(sp)}</b><br>${money(sp.p)}<br>${t('f_' + w)}`; });
  $('#lead').addEventListener('input', e => setLead(K.leads.length - 1 - e.target.value));
  $('#bold').addEventListener('input', e => setBold(+e.target.value)); $('#ticks_b').innerHTML = K.dial.levels.map((_, i) => `<button data-b="${i}" tabindex="-1">${i + 1}</button>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) setBold(+b.dataset.b); });
  $('#lead2').addEventListener('input', e => setLead(K.leads.length - 1 - e.target.value));
  $('#lead3').addEventListener('input', e => setLead(K.leads.length - 1 - e.target.value));
  for (const id of ['#ticks', '#ticks2', '#ticks3', '#ticks4']) $(id).innerHTML = ORDER().map(i => `<button data-i="${i}" tabindex="-1">${hours(K.leads[i])}${id === '#ticks3' && i === K.leads.length - 1 ? ' h' : ''}</button>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('.ticks button[data-i], .pt[data-i]'); if (b) setLead(+b.dataset.i); });
  $('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; filter = filter === b.dataset.f ? 'all' : b.dataset.f; update(); });
  $('#rows').addEventListener('click', e => { const r = e.target.closest('button'); if (r) open(K.sp[+r.dataset.i], k()); });
  $$('#list th[data-s]').forEach(h => h.querySelector('button').onclick = () => { sort = [h.dataset.s, sort[0] === h.dataset.s ? -sort[1] : h.dataset.s === 's' ? 1 : -1]; list(); });
  onChange(w => { if (w === 'lang') list(); update(); }); list(); update();
}
export const currentFilter = () => filter;
let sort = ['s', 1];
function list() {
  const n = v => [...v].filter(c => c === '1').length, L = [...K.sp].sort((a, b) => ((sort[0] === 'o' ? n(a.o) - n(b.o) : sort[0] === 'a' ? n(a.a) - n(b.a) : a[sort[0]] - b[sort[0]]) || a.s - b.s) * sort[1]);
  $('#rows').innerHTML = L.map(sp => `<tr><td><button data-i="${sp.i}">${spikeName(sp)}</button></td><td>${money(sp.p)}</td><td>${hours(sp.n)} h</td><td><i class="m o" style="--v:${n(sp.o) / 32}"></i>${n(sp.o)}</td><td><i class="m a" style="--v:${n(sp.a) / 32}"></i>${n(sp.a)}</td></tr>`).join('');
  $$('#list th[data-s]').forEach(h => h.setAttribute('aria-sort', h.dataset.s === sort[0] ? (sort[1] > 0 ? 'ascending' : 'descending') : 'none'));
}
function update() {
  const lv = K.dial.levels[bold.i], live = bold.i === K.dial.live, S = { n: K.score.test.n, a: K.score.test.a, o: live ? K.score.test.o : { shown: lv.shown, false: lv.falsed } }, i = lead.i, T = K.sp.filter(x => !x.late), n = S.n, count = f => f === 'all' ? T.length : T.filter(x => kind(x) === f).length;
  $('#lead').value = $('#lead2').value = K.leads.length - 1 - i; const h = k() === 1 ? t('ahead05') : k() === 2 ? t('ahead1') : t('ahead', { h: hours(k()) });
  $$('.lead_now').forEach(e => { e.textContent = h; }); $('#lead').setAttribute('aria-valuetext', h); $('#lead2').setAttribute('aria-valuetext', h);
  $$('.ticks button').forEach(b => b.classList.toggle('on', b.dataset.b ? +b.dataset.b === bold.i : +b.dataset.i === i));
  $('#bold').value = bold.i; $('#bold_now').textContent = t(live ? 'bold_live' : lv.v ? 'bold_was' : 'bold_other', { i: bold.i + 1, v: lv.v }); $('#bold').setAttribute('aria-valuetext', $('#bold_now').textContent); $('#sky').classList.toggle('other', !live);
  for (const s of ['o', 'a']) { $(`#n_${s}`).textContent = S[s].shown[i]; $(`#f_${s}`).textContent = S[s].false[i]; $(`#n_${s}l`).textContent = t('caught', { n }); $(`#f_${s}l`).textContent = t('falsed'); }
  $('#avg').textContent = t('avg_p', { n, o: mean(S.o.shown), a: mean(S.a.shown), fo: mean(S.o.false), fa: mean(S.a.false) });
  $('#score_p').textContent = t('score_p', { n });
  $('#filters').innerHTML = ['all', 'o', 'oa', 'a', 'n'].map(f => `<button data-f="${f}" class="f_${f}" aria-pressed="${filter === f}"><i></i>${t(f === 'all' ? 'f_all' : 'f_' + f)} <b>${count(f)}</b></button>`).join('');
  $$('#sky .bar').forEach(b => { const sp = K.sp[+b.dataset.i], w = kind(sp); b.dataset.w = w; b.classList.toggle('dim', filter !== 'all' && w !== filter); b.setAttribute('aria-label', `${spikeName(sp)}${comma()}${money(sp.p)}. ${t('f_' + w)}`); const e = $('em', b); if (e.dataset.m) { const y = e.dataset.m.endsWith('-01') || +b.dataset.i === 0; e.textContent = lang === 'zh' ? (y ? `${e.dataset.m.slice(0, 4)}年` : '') + `${+e.dataset.m.slice(5)}月` : monthName(e.dataset.m, false) + (y ? ` ’${e.dataset.m.slice(2, 4)}` : ''); } });
  trade(); $('#trade_say').textContent = t('trade_say', { o: mean(K.dial.levels[0].shown), fo: mean(K.dial.levels[0].falsed), a: mean(S.a.shown), fa: mean(S.a.false), o4: mean(K.dial.levels[3].shown) });
  chart('#c_seen', S.o.shown, S.a.shown, n, [0, 20, 40, 60]); chart('#c_false', S.o.false, S.a.false, 62, [0, 20, 40, 60]);
}
function chart(id, o, a, top, ticks) {
  const W = 420, H = 230, L = 34, R = 64, Tp = 12, B = 34, n = K.leads.length, x = i => L + (n - 1 - i) / (n - 1) * (W - L - R), y = v => H - B - v / top * (H - B - Tp);
  const path = v => v.map((q, i) => [x(i), y(q)]).reverse().map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  let ly = [y(o[0]), y(a[0])]; if (Math.abs(ly[0] - ly[1]) < 17) { const m = (ly[0] + ly[1]) / 2, s = ly[0] <= ly[1] ? -1 : 1; ly = [m + s * 8.5, m - s * 8.5]; }
  const dots = (v, c) => v.map((q, i) => `<circle class="${c}${i === lead.i ? ' on' : ''}" cx="${x(i).toFixed(1)}" cy="${y(q).toFixed(1)}" r="${i === lead.i ? 7 : 4}"/>`).join('');
  $(id).innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t(id === '#c_seen' ? 'curve_h' : 'curve_f')}">${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<line class="cur" x1="${x(lead.i)}" x2="${x(lead.i)}" y1="${Tp}" y2="${H - B}"/><path class="a" d="${path(a)}"/><path class="o" d="${path(o)}"/>${dots(a, 'a')}${dots(o, 'o')}<text class="to" x="${W - R + 13}" y="${ly[0] + 5}">${t('ours')}</text><text class="ta" x="${W - R + 13}" y="${ly[1] + 5}">${t('aemo')}</text>${K.leads.map((k, i) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" class="${i === lead.i ? 'cx' : ''}">${hours(k)}${i === n - 1 ? ' h' : ''}</text><rect class="pt" data-i="${i}" x="${x(i) - 22}" y="0" width="44" height="${H}"/>`).join('')}</svg>`;
}
// more spikes or fewer false alarms: the six settings and AEMO, averaged over the ten lead times
function trade() {
  const W = 420, H = 230, L = 34, R = 20, Tp = 12, B = 34, av = v => v.reduce((a, b) => a + b, 0) / v.length, x = v => L + v / 42 * (W - L - R), y = v => H - B - (v - 30) / 24 * (H - B - Tp), P = K.dial.levels.map(l => [av(l.falsed), av(l.shown)]), a = [av(K.score.test.a.false), av(K.score.test.a.shown)], n = P.length;
  $('#c_trade').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('trade_h')}">${[30, 40, 50].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${[0, 10, 20, 30, 40].map(v => `<text x="${x(v)}" y="${H - 10}" text-anchor="middle">${v}</text>`).join('')}<path class="gd" d="M${x(0)} ${y(a[1])}H${x(a[0])}V${y(54)}"/><path class="o" d="M${P.map(p => x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('L')}"/>${P.map((p, i) => `<circle class="o${i === bold.i ? ' on' : ''}" cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="${i === bold.i ? 8 : 5}"/>`).join('')}<circle class="a" cx="${x(a[0])}" cy="${y(a[1])}" r="8"/><text class="ta" x="${x(a[0]) + 14}" y="${y(a[1]) + 5}">${t('aemo')}</text><text class="to" x="${x(P[n - 1][0]) - 4}" y="${y(P[n - 1][1]) + 24}" text-anchor="end">${t('ours')}</text>${P.map((p, i) => `<circle class="pt" data-b="${i}" cx="${x(p[0])}" cy="${y(p[1])}" r="16"/>`).join('')}</svg>`;
}
