// The battery game. You and two autopilots play by the same rules: decide first, then the half hour is priced.
import { K, Y, RO, RA, C, LAND, $, $$, t, hm, shortDate, money, clamp, fit, scale, fade, mix, loadMonth, onChange, FONT, lang, comma } from './core.js?v=5be514df';
const U = .025, CAP = 80, OUT = 20, IN = 17, EFF = .85;          // energy steps of 0.025 MWh: half an hour at 1 MW gives 20 out, or 17 in after losses
const DAYS = [['2025-11-19', 'g_d3'], ['2026-02-06', 'g_d0'], ['2026-01-10', 'g_d2'], ['2025-06-26', 'g_d4'], ['2026-10-12', 'g_d1']];
let D, side = 'o', i = 0, soc = 0, cash = 0, log = [], bots, best, done = false, hold = null, top = 400, day = DAYS[0][0], turn = 0;

// what a plan does in the coming half hour, given a price path until midnight
export function plan(F, soc) {
  let V = new Float64Array(CAP + 1), W = new Float64Array(CAP + 1), act = 0;
  for (let j = F.length - 1; j >= 0; j--) {
    const p = F[j];
    for (let s = 0; s <= CAP; s++) {
      let b = V[s], a = 0;
      if (s > 0) { const k = Math.min(s, OUT), v = k * U * p + V[s - k]; if (v > b + 1e-9) { b = v; a = -1; } }
      if (s < CAP) { const k = Math.min(IN, CAP - s), v = V[s + k] - k * U / EFF * p; if (v > b + 1e-9) { b = v; a = 1; } }
      W[s] = b; if (j === 0 && s === soc) act = a;
    }
    [V, W] = [W, V];
  }
  return act;
}
export function trade(a, soc, y) { if (a < 0) { const k = Math.min(OUT, soc); return [soc - k, k * U * y]; } if (a > 0) { const k = Math.min(IN, CAP - soc); return [soc + k, -k * U / EFF * y]; } return [soc, 0]; }
const see = (S, s, n) => { const r = S.get(s) || []; return Array.from({ length: Math.min(32, n) }, (_, j) => r[j] ?? 60); };
export function whole(d, S) {                    // one autopilot, the whole day; S = null knows the future
  let e = 0, m = 0; for (let q = 0; q < d.n; q++) { const s = d.s + q, y = Y.get(s); if (y == null) continue; const F = S ? see(S, s, d.n - q) : Array.from({ length: d.n - q }, (_, j) => Y.get(s + j) ?? 60); const [e2, c] = trade(plan(F, e), e, y); e = e2; m += c; } return m;
}
async function start(d = day) {
  const my = ++turn; day = d; D = K.byDay.get(d); $('#game').classList.add('wait'); try { await loadMonth(d); } catch { } if (my !== turn) return; $('#game').classList.remove('wait');
  i = 0; soc = 0; cash = 0; log = []; done = false; top = 400; bots = { o: { e: 0, m: 0 }, a: { e: 0, m: 0 } }; best = whole(D, null);
  $('#g_date').textContent = shortDate(d); $$('#g_days button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.d === d))); $('#g_end').hidden = true; $('#g_btns').hidden = false; ui(); draw();
}
function move(a) {
  if (done || !D || $('#game').classList.contains('wait')) return; const s = D.s + i, y = Y.get(s);
  if (y != null) {
    for (const [n, S] of [['o', RO], ['a', RA]]) { const b = bots[n], [e, c] = trade(plan(see(S, s, D.n - i), b.e), b.e, y); b.e = e; b.m += c; }
    const [e, c] = trade(a, soc, y); log.push(e === soc ? 0 : a); soc = e; cash += c;
  } else log.push(0);
  i++; if (i >= D.n) finish(); ui(); draw();
}
function finish() {
  done = true; release(); $('#g_btns').hidden = true; $('#g_end').hidden = false;
}
function ui() {
  if (!D) return;
  $('#g_clock').textContent = i < D.n ? hm(D.s + i) : '24:00'; $('#g_fill').style.setProperty('--v', soc / CAP); $('#g_soc').textContent = (soc * U).toFixed(1) + ' / 2 MWh';
  const R = [['you', cash, 'g_you'], ['a', bots.a.m, 'g_fa'], ['o', bots.o.m, 'g_fo'], ...(done ? [['best', best, 'g_best']] : [])], m = Math.max(100, ...R.map(r => Math.abs(r[1])), done ? best : 0);
  $('#g_race').innerHTML = R.map(([c, v, k]) => `<li class="${c}"><span>${t(k)}</span><b>${money(v)}</b><i class="${v < 0 ? 'neg' : ''}" style="--v:${Math.abs(v) / m}"></i></li>`).join('');
  $('#g_sell').disabled = soc === 0; $('#g_buy').disabled = soc >= CAP; $$('#g_side button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === side)));
  if (done) finish2();
}
const finish2 = () => { const beat = [bots.o.m, bots.a.m].filter(v => cash > v + .5).length; $('#g_said').textContent = t(Math.round(cash) < 0 ? 'g_lost' : 'g_end', { m: money(Math.abs(cash)) }) + (lang === 'zh' ? '' : ' ') + t(['g_lose', 'g_mid', 'g_win'][beat]); };
function draw() {
  if (!D) return; const [g, w, h] = fit($('#g_cv')), small = w < 560, L = 0, R = w - (small ? 44 : 60), base = h - 58, H = base - 14, S = side === 'o' ? RO : RA, r = done ? null : see(S, D.s + i, D.n - i);
  let hi = 400; for (let q = 0; q < i; q++) hi = Math.max(hi, Y.get(D.s + q) ?? 0); (r || []).forEach(v => { hi = Math.max(hi, v); }); top = hi * 1.06; const Yh = scale(top), X = q => L + q / D.n * (R - L), yy = v => base - Yh(Math.max(v, -40)) * H;
  g.font = `600 ${small ? 11 : 13}px ${FONT()}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const p of Yh.ticks) { g.strokeStyle = p === 300 ? C.ink : C.line; g.setLineDash(p === 300 ? [2, 4] : []); g.lineWidth = 1; g.beginPath(); g.moveTo(L, yy(p)); g.lineTo(R, yy(p)); g.stroke(); g.fillStyle = C.mut; g.fillText('$' + p.toLocaleString('en-AU'), R + 6, yy(p)); } g.setLineDash([]);
  for (let q = 0; q < i; q++) { const v = Y.get(D.s + q); if (v != null) { g.fillStyle = v > 300 ? C.y : mix(C.bg, C.ink, LAND[0]); g.fillRect(X(q), yy(v), X(1) + .4, base - yy(v)); } }
  const step = (f, a, b) => { g.beginPath(); let up = false; for (let q = a; q < b; q++) { const v = f(q); if (v == null) { up = false; continue; } up ? g.lineTo(X(q), yy(v)) : g.moveTo(X(q), yy(v)); g.lineTo(X(q + 1), yy(v)); up = true; } g.stroke(); };
  g.lineJoin = 'miter'; if (r) { r.forEach((v, j) => { if (v > 300) { g.fillStyle = fade(C[side], .2); g.fillRect(X(i + j), yy(v), X(1), yy(300) - yy(v)); } }); g.strokeStyle = C[side]; g.lineWidth = small ? 3 : 4; step(q => r[q - i], i, Math.min(D.n, i + 32)); }
  g.strokeStyle = C.ink; g.lineWidth = small ? 3 : 4; step(q => Y.get(D.s + q), 0, i);
  log.forEach((a, q) => { if (!a) return; const x = X(q + .5), y = base + 14; g.fillStyle = C.ink; g.beginPath(); const z = Math.min(6, X(1) / 2 - .5); if (a < 0) { g.moveTo(x, y - 6); g.lineTo(x + z, y + 5); g.lineTo(x - z, y + 5); g.fill(); } else { g.moveTo(x, y + 6); g.lineTo(x + z, y - 5); g.lineTo(x - z, y - 5); g.closePath(); g.lineWidth = 1.4; g.strokeStyle = C.ink; g.stroke(); } });
  g.fillStyle = C.mut; g.textAlign = 'center'; for (let q = 0; q < D.n; q += small ? 12 : 6) if (q) g.fillText(hm(D.s + q), X(q), h - 14);
  if (!done) { g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(X(i), 6); g.lineTo(X(i), base + 26); g.stroke(); }
}
const release = () => { clearTimeout(hold); hold = null; };
export function init() {
  $('#g_days').innerHTML = DAYS.map(([d, k]) => `<button data-d="${d}"><b data-t="${k}"></b><span></span></button>`).join('') + '<button id="g_rand" data-t="g_rand"></button>';
  $('#g_days').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'g_rand') { const L = [...K.byDay.values()].filter(d => d.n === 48 && (d.sp.length || Math.random() < .12)); start(L[Math.floor(Math.random() * L.length)].d); } else start(b.dataset.d); });
  $('#g_side').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { side = b.dataset.s; ui(); draw(); } });
  for (const [id, a] of [['#g_buy', 1], ['#g_wait', 0], ['#g_sell', -1]]) {
    const b = $(id), go = () => { move(a); hold = b.disabled || done ? null : setTimeout(go, 110); };
    b.addEventListener('pointerdown', e => { if (e.button) return; release(); move(a); hold = setTimeout(go, 380); }); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, release); b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { if (e.detail === 0) move(a); });      // keyboard and screen readers
  }
  $('#g_skip').onclick = () => { while (!done) move(0); }; $('#g_new').onclick = () => start(day);
  const dates = () => { $$('#g_days button[data-d]').forEach(b => { $('span', b).textContent = shortDate(b.dataset.d); $('b', b).textContent = t($('b', b).dataset.t); }); $('#g_rand').textContent = t('g_rand'); };
  onChange(w => { if (w === 'lead') return; dates(); account(); if (D) { $('#g_date').textContent = shortDate(day); ui(); draw(); } }); new ResizeObserver(draw).observe($('#g_cv')); dates(); account();
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '600px' }).observe($('#game'));
}
function account() {
  const m = Math.max(...Object.values(K.bat).map(b => b.ours));
  $('#acc').innerHTML = Object.entries(K.bat).map(([k, b]) => `<div><h4>${t('acc_' + k)}</h4><p class="o"><i style="--v:${b.ours / m}"></i><b>${money(b.ours)}</b> <span>${t('ours')}${comma()}${t('acc_more', { p: Math.round((b.ours / b.aemo - 1) * 100) })}</span></p><p class="a"><i style="--v:${b.aemo / m}"></i><b>${money(b.aemo)}</b> <span>${t('aemo')}</span></p></div>`).join('');
}
