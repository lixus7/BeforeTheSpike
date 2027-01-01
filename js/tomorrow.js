// Will tomorrow spike? It is the afternoon before. Both sides have drawn tomorrow, the visitor marks the hours that look dangerous, then the real price is shown.
import { C, LAND, LINE, $, $$, t, lang, hm, dayOf, bigDate, weekday, money, scale, fit, fade, ease, calm, onChange, FONT, comma } from './core.js?v=0ef14dc4';
import { openDay } from './days.js?v=0ef14dc4';
const FIRST = '2025-11-26', EDGE = [12, 15, 18, 21, 24];
let D = null, r = null, pick = new Set(), open = 0, raf = 0, past = [], deck = [], blocks = [];

async function load() {
  try { const q = await fetch(new URL('../data/tomorrow.json' + new URL(import.meta.url).search, import.meta.url)); if (!q.ok) throw Error('tomorrow'); D = await q.json(); } catch { $('#tm_ask').textContent = t('fail'); return; }
  sums(); deal(D.days.find(x => x.d === FIRST));
}
// a spike came, somebody cried wolf, or nothing at all: the three kinds take turns at random, no day comes twice before all of its kind have been seen
const bag = [[], [], []];
function draw1() {
  const k = Math.random() < .5 ? 0 : Math.random() < .5 ? 1 : 2; if (!bag[k].length) bag[k] = D.days.filter(x => x.k === k && x !== r).sort(() => Math.random() - .5); return bag[k].pop();
}
export function deal(day) {
  r = day; for (const b of bag) { const i = b.indexOf(r); if (i >= 0) b.splice(i, 1); } pick = new Set(); open = 0; cancelAnimationFrame(raf);
  blocks = []; r.y.forEach((_, j) => { const h = +hm(r.s + j).slice(0, 2), b = EDGE.findIndex(e => h < e); (blocks[b] ??= { a: j, n: 0 }).n++; }); blocks = blocks.filter(Boolean);
  $('#tm_hours').style.gridTemplateColumns = blocks.map(b => `minmax(0,${b.n}fr)`).join(' '); $('#tm_hours').innerHTML = blocks.map((b, i) => `<button data-i="${i}" aria-pressed="false">${+hm(r.s + b.a).slice(0, 2)}–${EDGE[EDGE.length - blocks.length + i]}</button>`).join('');
  words(); draw();
}
// ---- who was right. hours: half hours that a side called
const H = { o: () => new Set(r.w), a: () => new Set(r.a.flatMap((v, j) => v > LINE ? [j] : [])), you: () => new Set([...pick].flatMap(i => Array.from({ length: blocks[i].n }, (_, j) => blocks[i].a + j))) };
// 2 right, 1 close (the price was high there, but not a spike), 0 wrong. The same rule as for a false alarm day on the rest of the page
export function verdict(who) {
  const S = H[who](), hot = r.y.some(v => v > LINE); if (hot) return [...S].some(j => r.y[j] > LINE) ? [2, 'tm_hit'] : [0, S.size ? 'tm_else' : 'tm_miss']; return !S.size ? [2, 'tm_quiet'] : [...S].some(j => r.y[j] < 150) ? [0, 'tm_false'] : [1, 'tm_close'];
}
function reveal() {
  if (open || !r) return; past.push({ you: verdict('you')[0], o: verdict('o')[0], a: verdict('a')[0] }); let t0 = null; if (calm()) open = 1; else { open = .001; const go = ts => { t0 ??= ts; open = Math.min(1, .001 + (ts - t0) / 1100); draw(); if (open < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  words(); draw();
}
const list = S => { const P = []; [...S].sort((a, b) => a - b).forEach(j => { P.length && P.at(-1)[1] === j ? P.at(-1)[1]++ : P.push([j, j + 1]); }); return P; };
const span = ([a, b]) => `${hm(r.s + a)}–${b === r.y.length ? '24:00' : hm(r.s + b)}`;
function words() {
  if (!r) return; const done = open > 0, eve = r.s - 32;
  $('#tm_now').textContent = t('tm_now', { d: bigDate(dayOf(eve)), t: hm(eve) }); $('#tm_day').textContent = bigDate(r.d); $('#tm_wd').textContent = weekday(r.d); $('#tm_last').textContent = t('tm_last', { p: money(r.h) });
  $('#tm_ask').textContent = t(done ? 'tm_told' : 'tm_ask'); $$('#tm_hours button').forEach((b, i) => { b.setAttribute('aria-pressed', String(pick.has(i))); b.disabled = done; b.setAttribute('aria-label', span([blocks[i].a, blocks[i].a + blocks[i].n])); });
  $('#tm_go').hidden = done; $('#tm_next').hidden = !done; $('#tm_see').hidden = !done; $('#tm_go').textContent = t(pick.size ? 'tm_go' : 'tm_go0');
  const top = Math.max(...r.y.filter(v => v != null)), hot = list(r.y.flatMap((v, j) => v > LINE ? [j] : [])); $('#tm_real').textContent = !done ? '' : hot.length ? t('tm_came', { t: hot.map(span).join(comma()), p: money(top) }) : t('tm_calm', { p: money(top) });
  for (const w of ['you', 'o', 'a']) {
    const e = $(`#tm_${w}`), P = list(H[w]()), said = P.length ? t(w === 'o' ? 'tm_maybe' : 'tm_says', { t: P.map(span).join(comma()) }) : t('tm_none'), v = done ? verdict(w) : null; $('b', e).textContent = said; e.dataset.v = v ? v[0] : ''; $('i', e).textContent = v ? ['✗ ', '≈ ', '✓ '][v[0]] + t(v[1]) : '';
    $('span', e).innerHTML = past.slice(-12).map(x => `<u data-v="${x[w]}"></u>`).join(''); $('em', e).textContent = past.length ? t('tm_tally', { a: past.filter(x => x[w] === 2).length, n: past.length }) : '';
  }
}
function draw() {
  if (!r) return; const [g, w, h] = fit($('#tm_cv')); if (w < 60) return;
  const small = w < 620, R = w - AXIS(), n = r.y.length, base = h - 26, H_ = base - 22, X = j => j / n * R, q = ease(Math.min(1, open * 1.6)), real = Math.max(...r.y.filter(v => v != null)), said = Math.max(...r.a, ...r.o), low = Math.min(0, ...r.a, ...r.o, ...(open ? r.y.filter(v => v != null) : []));
  const t0 = Math.max(Math.min(said * 1.08, 24000), 440), t1 = Math.max(Math.min(said * 1.08, real * 1.7), real * 1.12, 440), S = scale(t0 * (t1 / t0) ** q, Math.max(low, -120)), y = v => base - Math.min(1.07, Math.max(0, S(v))) * H_;      // before the answer the scale knows only the forecasts
  const hot = list(r.y.flatMap((v, j) => v > LINE ? [j] : [])), upto = open * n;
  g.save(); g.beginPath(); g.rect(0, 0, X(upto), h); g.clip(); g.fillStyle = C.y; hot.forEach(([a, b]) => g.fillRect(X(a), 0, X(b) - X(a), base)); g.restore();
  for (const i of pick) { const b = blocks[i]; g.fillStyle = C.ink; g.fillRect(X(b.a) + 1, base + 1, X(b.n) - 2, 5); if (!open) { g.fillStyle = fade(C.ink, .07); g.fillRect(X(b.a), 0, X(b.n), base); } }
  g.font = `600 ${small ? 11 : 13}px ${FONT()}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const v of S.ticks) { g.strokeStyle = v === LINE ? C.ink : C.line; g.setLineDash(v === LINE ? [2, 4] : []); g.lineWidth = 1; g.beginPath(); g.moveTo(0, Math.round(y(v)) + .5); g.lineTo(R, Math.round(y(v)) + .5); g.stroke(); g.fillStyle = v === LINE ? C.ink : C.mut; g.fillText('$' + v.toLocaleString('en-AU'), R + 6, y(v)); } g.setLineDash([]);
  const path = (V, a = 0, b = n) => { g.beginPath(); let up = false; for (let j = a; j < b; j++) { const v = V[j]; if (v == null) { up = false; continue; } up ? g.lineTo(X(j), y(v)) : g.moveTo(X(j), y(v)); g.lineTo(X(j + 1), y(v)); up = true; } };
  const zones = f => { for (const on of [false, true]) { g.save(); g.beginPath(); if (on) hot.forEach(([a, b]) => g.rect(X(a), 0, X(b) - X(a), base)); else { let x = 0; for (const [a, b] of hot) { g.rect(x, 0, X(a) - x, h); x = X(b); } g.rect(x, 0, w - x, h); } g.clip(); g.beginPath(); g.rect(0, 0, X(upto), h); g.clip(); f(on ? '#101114' : C.ink); g.restore(); } };
  if (open) zones(ink => { g.beginPath(); g.moveTo(0, base); r.y.forEach((v, j) => { g.lineTo(X(j), y(v ?? 0)); g.lineTo(X(j + 1), y(v ?? 0)); }); g.lineTo(R, base); g.fillStyle = fade(ink, LAND[0]); g.fill(); });
  g.lineJoin = 'miter'; const halo = (V, c, lw) => { path(V); g.strokeStyle = C.bg; g.lineWidth = lw + 2.4; g.stroke(); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); }; halo(r.a, C.a, small ? 4.2 : 6);
  const lw = small ? 3.4 : 4.8, z = lw / 2 + .4, P = list(new Set(r.w)), clip = f => { g.save(); g.beginPath(); f(); g.clip(); }; for (const j of r.w) { g.fillStyle = fade(C.o, .1); g.fillRect(X(j), y(r.o[j]), X(1), y(LINE) - y(r.o[j])); }
  clip(() => { let x = -9; for (const [a, b] of P) { g.rect(x, -9, X(a) - z - x, h + 9); x = X(b) + z; } g.rect(x, -9, R + 9 - x, h + 9); }); halo(r.o, C.o, lw); g.restore();
  if (P.length) { clip(() => { for (const [a, b] of P) g.rect(X(a) - z, -9, X(b) - X(a) + 2 * z, h + 9); }); path(r.o); g.strokeStyle = C.bg; g.lineWidth = lw + 2.4; g.stroke(); g.setLineDash(small ? [5, 4] : [9, 6]); g.strokeStyle = C.o; g.lineWidth = lw; g.stroke(); g.restore(); }
  if (open) zones(ink => { path(r.y); g.strokeStyle = ink; g.lineWidth = small ? 1.6 : 2.2; g.stroke(); });      // last, so that it shows where a forecast is right
  g.fillStyle = C.mut; g.textAlign = 'center'; for (let j = 1; j < n; j++) { const c = hm(r.s + j); if (c.endsWith(':00') && +c.slice(0, 2) % 3 === 0) g.fillText(c, X(j), h - 9); }
}
export const AXIS = () => ($('#tm_cv').clientWidth < 620 ? 52 : 60);
function sums() {
  const S = D.sum, row = (c, v, m, k) => `<p class="${c}"><i style="--v:${v / m}"></i><b>${v}</b> <span>${t(k)}</span></p>`; $('#tm_sum').innerHTML = `<div><h4>${t('tm_s1', { n: S.n })}</h4>${row('o', S.o, S.n, 'ours')}${row('a', S.a, S.n, 'aemo')}</div><div><h4>${t('tm_s2')}</h4>${row('o', S.fo, S.n, 'ours')}${row('a', S.fa, S.n, 'aemo')}</div>`;
}
export function init() {
  $('#tm_hours').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || open) return; const i = +b.dataset.i; pick.has(i) ? pick.delete(i) : pick.add(i); words(); draw(); });
  $('#tm_cv').addEventListener('click', e => { if (open || !r) return; const c = $('#tm_cv').getBoundingClientRect(), j = (e.clientX - c.left) / (c.width - AXIS()) * r.y.length, i = blocks.findIndex(b => j >= b.a && j < b.a + b.n); if (i >= 0) { pick.has(i) ? pick.delete(i) : pick.add(i); words(); draw(); } });
  $('#tm_go').onclick = () => { reveal(); $('#tm_next').focus({ preventScroll: true }); }; $('#tm_next').onclick = () => { deal(draw1()); $('#tm_go').focus({ preventScroll: true }); }; $('#tm_see').onclick = () => openDay(r.d);
  new ResizeObserver(draw).observe($('#tm_cv')); onChange(w => { if (w === 'lead' || !D) return; sums(); words(); draw(); });
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '900px' }).observe($('#tomorrow'));
}
export const state = () => ({ D, r, pick, open, past, blocks });
