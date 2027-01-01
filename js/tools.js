// Two small tools: can AEMO's alarm be believed, and is the spike over.
import { K, C, $, $$, t, hm, dayOf, shortDate, money, clamp, fit, lead, hours, onChange, FONT, lang, comma } from './core.js?v=0ef14dc4';
import { place, hide } from './tip.js?v=0ef14dc4';
let open, win = .86, dots = [], over = null; const WIDE = .2;
export function init(onOpen) {
  open = onOpen; const cv = $('#t_cv'), rg = $('#t_range');
  rg.value = win * 100; rg.addEventListener('input', () => { win = rg.value / 100; trust(); });
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, near = ([x, y]) => dots.find(d => Math.hypot(d.x - x, d.y - y) < d.r + 3); let drag = false;
  cv.addEventListener('pointerdown', e => { const p = at(e), d = near(p); if (d && e.pointerType === 'mouse') { hide(); const k = K.leads[lead.i], sp = K.sp.find(s => d.v[4] && s.s < d.v[0] + d.v[1] + 1 && s.s + s.n > d.v[0] - 1); open(sp || { a: d.v[0], n: 1, p: K.byDay.get(dayOf(d.v[0]))?.top ?? d.v[5], q: 1, d: dayOf(d.v[0]) }, sp ? clamp(sp.s - d.v[0] + k, 1, 32) : k); return; } drag = true; cv.setPointerCapture(e.pointerId); slide(p); });
  const slide = ([x]) => { const w = cv.getBoundingClientRect().width; win = clamp((x - PAD) / (w - 2 * PAD), WIDE / 2, 1 - WIDE / 2); rg.value = win * 100; trust(); };
  cv.addEventListener('pointermove', e => { const p = at(e); if (drag) return slide(p); const d = near(p), n = d !== over; over = d; cv.style.cursor = d ? 'pointer' : 'ew-resize'; if (d) { const v = d.v; place(e.clientX, e.clientY - 6, t('tr_dot', { d: shortDate(dayOf(v[0])), t: hm(v[0]), p: money(v[2]), c: Math.round(v[3] / 10), r: t(v[4] ? 'tr_true' : 'tr_false', { p: money(v[5]) }) })); } else hide(); if (n) trust(); });
  for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, () => { drag = false; }); cv.addEventListener('pointerleave', () => { over = null; hide(); trust(); });
  new ResizeObserver(trust).observe(cv);
  // is it over
  const S = new Map(); K.left.forEach(r => { S.has(r[0]) || S.set(r[0], []); S.get(r[0]).push(r); }); runs = [...S.values()].filter(r => r.length >= 3); cur = runs.reduce((a, b) => Math.max(0, K.sp.find(s => s.s === b[0][0]).p) > K.sp.find(s => s.s === a[0][0]).p ? b : a);
  $('#l_pick').addEventListener('change', e => { cur = runs[+e.target.value]; step = 0; left(); }); $('#l_next').onclick = () => { step = step >= cur.length - 1 ? 0 : step + 1; left(); }; $('#l_blocks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { step = +b.dataset.i; left(); } });
  onChange(w => { trust(); if (w !== 'lead' && w !== 'theme') left(); }); left();
}
const PAD = 10;
function trust() {
  const L = K.trust[lead.i], cv = $('#t_cv'), [g, w, h] = fit(cv), W = w - 2 * PAD, base = h - 30, lo = win - WIDE / 2, hi = win + WIDE / 2, fill = n => { const b = Array.from({ length: n }, () => []); L.forEach(v => b[clamp(Math.floor(v[3] / 1000 * n), 0, n - 1)].push(v)); return b; };
  dots = []; if (w < 60 || h < 60) return; let n = 20, r = 0, bins = null;      // the number of columns that leaves the dots largest
  for (let m = 20; m <= 90; m += 2) { const b = fill(m), q = Math.min(W / m * .45, (base - 34) / Math.max(...b.map(x => x.length)) / 2.12); if (q > r) { r = q; n = m; bins = b; } }
  const cw = W / n;
  g.fillStyle = C.soft; g.fillRect(PAD + lo * W, 0, WIDE * W, base + 4); g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(PAD + lo * W + 1, 1, WIDE * W - 2, base + 3);
  { const x = PAD + win * W, y = 0; g.fillStyle = C.ink; g.fillRect(x - 26, y, 52, 24); g.fillStyle = C.bg; g.font = `800 15px ${FONT()}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('←  →', x, y + 12.5); }
  bins.forEach((b, i) => b.sort((x, y) => y[4] - x[4]).forEach((v, j) => { const x = PAD + (i + .5) * cw, y = base - r - 1 - j * r * 2.12; dots.push({ x, y, r, v }); g.beginPath(); g.arc(x, y, r, 0, 7); if (v[4]) { g.fillStyle = C.y; g.fill(); g.strokeStyle = C.dark ? C.y : C.ink; g.lineWidth = .9; g.stroke(); } else { g.strokeStyle = C.mut; g.lineWidth = 1.1; g.stroke(); } if (over && over.v === v) { g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); } }));
  g.fillStyle = C.mut; g.font = `600 13px ${FONT()}`; g.textBaseline = 'middle'; for (const p of [0, .2, .4, .6, .8, 1]) { g.textAlign = p === 0 ? 'left' : p === 1 ? 'right' : 'center'; g.fillText(Math.round(p * 100) + '%', PAD + p * W, h - 10); }
  const I = L.filter(v => v[3] / 1000 >= lo && (v[3] / 1000 < hi || hi > .999)), a = I.filter(v => v[4]).length; $('#t_word').textContent = t(win >= .6 ? 'tr_yes' : win < .2 ? 'tr_no' : 'tr_mid'); $('#t_count').textContent = t('tr_came', { a, b: I.length }); $('#t_bar').style.setProperty('--v', I.length ? a / I.length : 0);
  $('#t_range').setAttribute('aria-valuetext', `${Math.round(lo * 100)}% – ${Math.round(hi * 100)}%. ${$('#t_count').textContent}`);
}
let runs = [], cur = null, step = 0;
function left() {
  $('#l_pick').innerHTML = runs.map((r, i) => { const s = K.sp.find(x => x.s === r[0][0]); return `<option value="${i}"${r === cur ? ' selected' : ''}>${shortDate(s.d)}${comma()}${hm(s.s)}${comma()}${money(s.p)}</option>`; }).join('');
  const v = cur[step], s0 = v[0], end = v[2] === 0, row = (n, k) => { const x = cur[step][k] > 0; return `<span class="${n}"><small>${t(n === 'o' ? 'ours' : 'aemo')}</small><b>${t(x ? 'lf_more' : 'lf_over')}</b><em class="${x === (v[2] > 0) ? 'ok' : 'no'}">${t(x === (v[2] > 0) ? 'lf_right' : 'lf_wrong')}</em></span>`; };
  $('#l_next').textContent = t(step >= cur.length - 1 ? 'lf_first' : 'lf_next'); $('#l_say').innerHTML = row('o', 3) + row('a', 4); $('#l_at').textContent = t('lf_block', { t: hm(s0 + v[1] + 1), i: v[1] + 1 });
  const mark = (r, k) => (r[k] > 0) === (r[2] > 0) ? 'ok' : 'no';
  $('#l_blocks').innerHTML = cur.map((r, i) => `<button data-i="${i}" class="${i < step ? 'past' : i === step ? 'cur' : 'next'}" aria-label="${hm(s0 + r[1])}"${i === step ? ' aria-current="step"' : ''}><i></i><b class="o ${i <= step ? mark(r, 3) : ''}"></b><b class="a ${i <= step ? mark(r, 4) : ''}"></b><em>${i % 2 && cur.length > 7 ? '&nbsp;' : hm(s0 + r[1])}</em></button>`).join('');
  const Q = K.left, ok = k => Q.filter(r => (r[k] > 0) === (r[2] > 0)).length; $('#l_sum').textContent = t('lf_sum', { n: Q.length, o: ok(3), a: ok(4) });
}
