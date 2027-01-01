// The main picture. One scene of all forecasts made before a spike, seen from the side (curves), at an angle (mountains) or from above (map).
import { K, Y, RO, RA, RW, C, LAND, LINE, $, $$, t, hm, bigDate, weekday, money, hours, dayOf, clamp, lerp, ease, calm, fit, scale, stretches, maybe, mix, fade, loadMonth, onChange, FONT, lang } from './core.js?v=f9625490';
import * as signs from './signs.js?v=f9625490';

const BEFORE = 31, AFTER = 9;
let f = null;                 // what is in focus: a first slot, n half hours, p top price, q quiet day, sp the spike
let now = 0, tilt = 0, view = 0, playing = false, raf = 0, tween = null, hover = null, dragging = false, top = 1000, Yh, rows = 32, seen = { o: [], a: [] }, busy = 0;
let cv, box, range, hint = true;
const first = () => f.a - BEFORE, last = () => f.a + f.n - 1;
const s0 = () => f.a - BEFORE - 2, s1 = () => f.a + f.n + AFTER;

export function state() { return { f, now, view, playing, seen }; }

// ---- choose what to look at
export async function show(focus, k = 32, o = {}) {
  const my = ++busy, need = [focus.a - BEFORE, focus.a + focus.n - 1].some(s => !RO.has(s));
  if (need) {
    $('#stage').classList.add('wait');
    try { await loadMonth(focus.d); } catch { if (my === busy) { $('#stage').classList.remove('wait'); $('#says_o b').textContent = t('fail'); $('#says_a b').textContent = ''; } return; }
    if (my !== busy) return;
    $('#stage').classList.remove('wait');
  }
  stop(); f = focus; rows = BEFORE + f.n;
  if (f.q) f.n = 1;
  // the scale follows the real price; a forecast far above it runs out of the picture and its price is written there
  let real = 300, all = 300, low = 0;
  for (let s = s0(); s < s1(); s++) { real = Math.max(real, Y.get(s) ?? 0); low = Math.min(low, Y.get(s) ?? 0); }
  for (let r = first(); r <= last(); r++) for (const S of [RO, RA]) (S.get(r) || []).forEach((v, j) => { if (r + j < s1()) { all = Math.max(all, v); low = Math.min(low, v); } });
  top = f.q ? all * 1.1 : Math.max(Math.min(all * 1.04, real * 1.45), real * 1.1, 440); Yh = scale(top, Math.max(low, -120));
  // did the forecast made at slot r show the spike (or, on a quiet day, any spike on that day)?
  const day = K.byDay.get(f.d);
  const has = (S, r) => { const v = S.get(r); if (!v) return null; let g = 0; v.forEach((p, j) => { if (p > LINE && (f.q ? r + j >= day.s && r + j < day.s + day.n : r + j >= f.a && r + j < f.a + f.n)) g = Math.max(g, S === RO && maybe(r, r + j) ? 1 : 2); }); return g; };      // 2 yes, 1 only as possible, 0 no
  seen = { o: [], a: [] };
  for (let r = first(); r <= last(); r++) { seen.o.push(has(RO, r)); seen.a.push(has(RA, r)); }
  range.max = rows - 1; now = clamp(f.a + 1 - k, first(), last());
  head(); say(); draw(); $$('.pick').forEach(e => e.setAttribute('aria-pressed', String(+e.dataset.a === f.a)));
  if (o.play && !calm()) play(); else if (view > 0 && !o.still) sweep();
  if (o.hash !== false) mark();
  dispatchEvent(new CustomEvent('focus-changed', { detail: f }));
}
export function mark() { history.replaceState(null, '', `#${f.d}${f.q ? '' : 'T' + hm(f.a)}/${hours(leadNow())}h`); }
const leadNow = () => f.a + 1 - Math.round(now);

// ---- words
function head() {
  $('#day').textContent = bigDate(f.d); $('#what').textContent = f.q ? t('quiet_h') : t('spike_h', { t: hm(f.a) });
  $('#what_sub').textContent = f.q ? t('quiet_sub', { p: money(f.p) }) : t('spike_sub', { p: money(f.p), len: f.n < 3 ? t('len' + f.n) : t('lenn', { h: hours(f.n) }) });
  $('#lane_q').textContent = t(f.q ? 'lane_q' : 'lane'); $('#view_note').textContent = t(`v${view}_note`);
}
const aheadText = k => k <= 0 ? t('during') : k === 1 ? t('ahead05') : k === 2 ? t('ahead1') : t('ahead', { h: hours(k) });
const span = ([a, b]) => a === b ? hm(a) : `${hm(a)}–${hm(b + 1)}`;
function say() {
  const r = Math.round(now), k = f.a + 1 - r;
  $('#clock').textContent = dayOf(r) < f.d ? t('eve', { t: hm(r) }) : `${weekday(f.d)} ${hm(r)}`; $('#ahead').textContent = f.q ? '' : aheadText(k);
  const words = [];
  for (const [n, S] of [['o', RO], ['a', RA]]) {
    const V = S.get(r), L = stretches(r, V), e = $('#says_' + n), soft = q => n === 'o' && maybe(r, q), on = x => !f.q && x[0] <= f.a + f.n - 1 && x[1] >= f.a;
    const A = stretches(r, V && V.map((p, j) => soft(r + j) ? 0 : p)), B = stretches(r, V && V.map((p, j) => soft(r + j) ? p : 0)), meet = A.find(on) || B.find(on), x = meet || A[0] || B[0], pale = B.includes(x);
    const w = x ? t(pale ? 'says_maybe' : 'says_at', { t: span(x) }) : t('says_none');
    $('b', e).textContent = w; e.classList.toggle('long', pale); e.dataset.on = x ? (meet ? 'hit' : 'near') : 'no';
    $('i', e).textContent = !S.get(r) ? t('nodata') : !x ? '' : (meet ? '✓ ' + t('hit') : '✗ ' + t(f.q ? 'never' : 'near')) + (L.length > 1 ? (lang === 'zh' ? '，' : ', ') + t('says_more', { n: L.length - 1 }) : '');
    words.push(`${t(n === 'o' ? 'ours' : 'aemo')}: ${w}`);
  }
  range.value = r - first(); range.setAttribute('aria-valuetext', `${hm(r)}, ${aheadText(k)}. ${words.join('. ')}`);
  readout(); signs.draw(f, r);
}
function readout() {
  const s = hover ?? null, r = Math.round(now), v = (S, q) => q == null ? null : S.get(r)?.[q - r];
  const put = (id, p) => { $(id).textContent = p == null ? '' : money(p); };
  put('#v_real', s == null ? null : s < r || !dragging ? Y.get(s) : null); put('#v_o', v(RO, s)); put('#v_a', v(RA, s)); $('#v_t').textContent = s == null ? '' : `${hm(s)}–${hm(s + 1)}`;
}

// ---- drawing
export const redraw = () => { if (f) { cancelAnimationFrame(raf); paint(); } };
function draw() { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
function geometry(w, h) {
  const b = box.getBoundingClientRect(), c = cv.getBoundingClientRect(), y0 = b.top - c.top, y1 = b.bottom - c.top;
  const small = w <= 860, x0 = b.left - c.left, L = x0 + (small ? 12 : x0 > 40 ? 0 : 40), R = b.right - c.left - (small ? 12 : b.right < c.right - 40 ? 0 : 40);
  const E = R - (small ? 38 : 50);      // the curves end here, the prices of the scale stand to the right
  return { w, h, y0, y1, L, R, small, X: s => L + (s - s0()) / (s1() - s0()) * (E - L) };
}
export let G = null;
const FAT = () => G.small ? 3 : 4.5, WIDE = n => G.small ? (n === 'a' ? 4.4 : 3.6) : n === 'a' ? 6.4 : 5.2;      // where lines meet, all stay visible: black inside orange inside blue
function paint() {
  if (!f) return;
  const [g, w, h] = fit(cv), clear = $('#saybox').getBoundingClientRect().right - cv.getBoundingClientRect().left + 10; G = geometry(w, h);
  const { X, y0, y1, L, R, small } = G, th = tilt * Math.PI / 2, sn = Math.sin(th), cs = Math.cos(th), q = clamp(tilt * 2.8, 0, 1), H = y1 - y0, r = Math.floor(now + 1e-6), fr = ease(clamp((now - r - .45) / .55, 0, 1));
  const cw = X(1) - X(0), F = `600 ${small ? 11 : 13}px ${FONT()}`;
  // the yellow column: this is when it really happened
  if (!f.q) { g.fillStyle = C.y; g.globalAlpha = lerp(1, small ? .25 : .16, q); const yt = small || X(f.a) < clear || cv.closest('.docked') ? y0 - 16 : 0; g.fillRect(X(f.a), yt, cw * f.n, y1 - yt); g.globalAlpha = 1; }
  if (q < 1) {                                     // price lines
    g.font = F; g.textBaseline = 'alphabetic'; g.globalAlpha = 1 - q;
    for (const p of Yh.ticks) {
      const y = y1 - Yh(p) * H, hot = p === LINE; g.strokeStyle = hot ? C.ink : C.line; g.lineWidth = 1; g.setLineDash(hot ? [2, 4] : []); g.beginPath(); g.moveTo(L, Math.round(y) + .5); g.lineTo(R, Math.round(y) + .5); g.stroke(); g.setLineDash([]);
    }
    g.globalAlpha = 1;
  }
  const numbers = () => {
    g.font = F; g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = C.bg;
    for (const p of Yh.ticks) { const y = y1 - Yh(p) * H - 5, w = p === LINE && !small && free(g, y, R) ? t('line300') : '$' + p.toLocaleString('en-AU'); g.strokeText(w, R, y); g.fillStyle = p === LINE ? C.ink : C.mut; g.fillText(w, R, y); }
  };
  const gap = lerp(0, small ? 26 : 34, q), hh = lerp(H, (H - gap) / 2, q);
  if (q < 1) land(g, y0, y1, H, 1 - q);
  g.save(); if (q === 0) { g.beginPath(); g.rect(0, y0 - (small ? 8 : 14), w, H + 60); g.clip(); }
  field(g, 'a', RA, y0 + lerp(0, hh + gap, q), hh); field(g, 'o', RO, y0, hh); g.restore();
  if (q < 1) {                                     // the side view: real price, then the two newest forecasts
    g.globalAlpha = 1 - q;
    g.save(); g.beginPath(); g.rect(0, y0 - (small ? 8 : 14), w, H + (small ? 10 : 17)); g.clip();
    const P = [['a', RA], ['o', RO]].map(([n, S]) => [n, line(g, S, C[n], r, fr, y1, H)]).filter(x => x[1]);
    for (const [w1, col] of [[small ? 2 : 3, C.bg], [0]]) for (const [n, val] of P) { g.strokeStyle = col || C[n]; g.lineWidth = WIDE(n) + w1; split(g, n, fr > .5 ? Math.min(r + 1, last()) : r, () => { path(g, val, r, s1(), y1, H); g.stroke(); }, !col); }
    rim(g, y1, H);
    path(g, s => Y.get(s), s0(), r, y1, H, now); g.strokeStyle = C.ink; g.lineWidth = FAT(); g.lineJoin = 'miter'; g.stroke();
    if (!f.q && C.dark) { g.save(); g.beginPath(); g.rect(X(f.a), 0, cw * f.n, y1); g.clip(); g.strokeStyle = '#0e0f12'; path(g, s => Y.get(s), s0(), r, y1, H, now); g.stroke(); g.restore(); }
    g.restore(); numbers(); over(g, r, y0, F); g.globalAlpha = 1;
  }
  axis(g, r, F);
  // the playhead
  const x = X(now), yb = y1 + (small ? 14 : 18); g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y0 - (small ? 4 : 10)); g.lineTo(x, yb + (small ? 44 : 54)); g.stroke();
  if (q < 1) { g.globalAlpha = 1 - q; tag(g, y0, y1, H); g.globalAlpha = 1; }
  if (hover != null && !dragging && q < 1) { g.strokeStyle = C.mut; g.lineWidth = 1; g.beginPath(); g.moveTo(X(hover + .5), y0); g.lineTo(X(hover + .5), y1); g.stroke(); }
}
// the name of the $300 line is written out only where no curve of this replay ever passes; otherwise the number alone, beside the picture
let room = {};
function free(g, y, R) {
  const { X, y1, w, h } = G, H = y1 - G.y0, word = t('line300'), key = [f.a, f.d, w, h, G.y0, word].join(); if (room.key === key) return room.ok;
  const x = R - g.measureText(word).width - 6, hit = (s, p) => { if (X(s + 1) < x) return false; const q = y1 - Yh(p) * H; return q < y + 8; }; let ok = true;
  for (let s = s0(); ok && s < s1(); s++) if (Y.get(s) != null && hit(s, Y.get(s))) ok = false;
  for (let r = first(); ok && r <= last(); r++) for (const S of [RO, RA]) if ((S.get(r) || []).some((p, j) => r + j < s1() && hit(r + j, p))) ok = false;
  room = { key, ok }; return ok;
}
// forecasts that leave the picture at the top
function over(g, r, y0, F) {
  let used = -1e9; g.font = F; g.textBaseline = 'alphabetic';
  for (const [n, S] of [['a', RA], ['o', RO]]) for (const [a, b, p] of stretches(r, S.get(r))) {
    if (p <= Yh.top || a >= s1()) continue; const V = S.get(r), j = V.indexOf(p), x = G.X(Math.min(r + j + .5, s1() - .5)); if (Math.abs(x - used) < 70) continue; used = x;
    g.fillStyle = C[n]; g.textAlign = x > G.R - 40 ? 'right' : 'center'; g.fillText('↑ ' + money(p), x, y0 - (G.small ? 11 : 17));
  }
}
// the real price, a solid shape: darker up to the clock, paler for what came next. Forecasts are lines, so the two never look alike
function land(g, y0, y1, H, op) {
  const { X, w } = G, x = X(now), real = s => Y.get(s), sp = !f.q, ys = [X(f.a), X(f.a + f.n) - X(f.a)];
  const inside = on => { g.beginPath(); if (on) g.rect(ys[0], 0, ys[1], y1); else { g.rect(0, 0, ys[0], y1); g.rect(ys[0] + ys[1], 0, w, y1); } g.clip(); };
  g.save(); g.globalAlpha = op; g.beginPath(); g.rect(0, y0 - 14, w, y1 - y0 + 14); g.clip();
  for (const on of sp ? [false, true] : [false]) {      // on the yellow column the shape is dark in both themes
    const ink = on ? '#101114' : C.ink; g.save(); if (sp) inside(on);
    for (const [a, b, k] of [[0, x, LAND[0]], [x, w, LAND[1]]]) { g.save(); g.beginPath(); g.rect(a, 0, b - a, y1); g.clip(); shape(g, real, y1, H); g.fillStyle = fade(ink, on ? k * .7 : k); g.fill(); g.restore(); }
    g.restore();
  }
  g.restore();
}
// its upper edge after the clock, drawn last: a thin black line that stays visible where a forecast gets the price right
function rim(g, y1, H) {
  const { X, small, w } = G, x = X(now), a = X(f.a), b = X(f.a + f.n);
  for (const on of f.q ? [false] : [false, true]) {
    g.save(); g.beginPath(); g.rect(x, -50, w - x, y1 + 50); g.clip(); g.beginPath(); if (on) g.rect(a + 1.2, -50, b - a - 2.4, y1 + 50); else if (f.q) g.rect(0, -50, w, y1 + 50); else { g.rect(0, -50, a + 1.2, y1 + 50); g.rect(b - 1.2, -50, w, y1 + 50); } g.clip();
    path(g, s => Y.get(s), s0(), s1(), y1, H); g.strokeStyle = on ? '#101114' : C.ink; g.lineWidth = small ? 1.6 : 2.2; g.stroke(); g.restore();
  }
}
// what the price really did at the spike, as a label. It keeps one place for the whole replay: the one that the forecasts cross least
let spot = {};
function tag(g, y0, y1, H) {
  const { X, small, L, R, w, h } = G, peak = Array.from({ length: f.n }, (_, i) => f.a + i).reduce((p, s) => (Y.get(s) ?? -1e9) > (Y.get(p) ?? -1e9) ? s : p), v = Y.get(peak); if (v == null) return;
  const word = t('really', { p: money(v) }); g.font = `800 ${small ? 11 : 14}px ${FONT()}`;
  const tw = g.measureText(word).width + (small ? 10 : 16), th = small ? 18 : 24, ty = y1 - Yh(v) * H, xm = X(peak + .5), key = [f.a, f.d, w, h, y0, tw].join();
  if (spot.key !== key) {
    const gap = small ? 7 : 10, P = [], lid = y0 - (small ? 20 : 27), xl = X(f.a) - tw - gap, xr = X(f.a + f.n) + gap;      // above it, or beside the yellow column
    for (let d = gap; d < 400 && ty - d - th >= lid; d += 14) P.push([xm - tw / 2, ty - d - th, d / 14]); for (const k of [.5, .95, .05]) for (const x of [xl, xr]) P.push([x, Math.max(ty - th * k, lid), 2]);
    let best = 1e9; spot = { key };
    P.forEach(([x, y, n]) => {
      if (x !== xl && x !== xr) x = Math.min(Math.max(x, L), R - tw); else if (x < L || x > R - tw) return; const hit = (s, p) => { const q = y1 - Yh(p) * H, u = y1 - Yh(300) * H; return X(s + 1) > x && X(s) < x + tw && ((q > y - 5 && q < y + th + 5) || (p > LINE && Math.min(q, u) < y + th && Math.max(q, u) > y) || (p > Yh.top && y < y0)); };
      for (let s = s0(); s < s1(); s++) if ((s < f.a || s >= f.a + f.n) && Y.get(s) != null && hit(s, Y.get(s))) n += 8;
      for (let r = first(); r <= last(); r++) for (const S of [RO, RA]) if ((S.get(r) || []).some((p, j) => r + j < s1() && hit(r + j, p))) n++;
      if (n < best) { best = n; Object.assign(spot, { x, y, n }); }
    });
    if (spot.x == null) Object.assign(spot, { x: Math.min(Math.max(xm - tw / 2, L), R - tw), y: lid, n: 99 });
  }
  const { x, y } = spot; g.strokeStyle = !f.q || !C.dark ? '#101114' : C.ink; g.lineWidth = small ? 1.6 : 2.2; g.beginPath();
  if (y + th < ty) { g.moveTo(xm, y + th); g.lineTo(xm, ty); } else { g.moveTo(x < X(f.a) ? x + tw : x, ty); g.lineTo(x < X(f.a) ? X(f.a) : X(f.a + f.n), ty); } g.stroke();
  g.fillStyle = C.ink; g.fillRect(x, y, tw, th); g.fillStyle = C.bg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, x + tw / 2, y + th / 2 + 1);
}
export const label = () => spot;
export const yOf = p => G.y1 - Yh(p) * (G.y1 - G.y0);
function shape(g, val, base, H) {
  const { X } = G; let up = false; g.beginPath();
  for (let s = s0(); s < s1(); s++) { const v = val(s); if (v == null) { if (up) g.lineTo(X(s), base); up = false; continue; } const y = base - Yh(v) * H; if (!up) g.moveTo(X(s), base); g.lineTo(X(s), y); g.lineTo(X(s + 1), y); up = true; }
  if (up) g.lineTo(X(s1()), base);
}
// one step line; the last half hour can be cut at `cut`
function path(g, val, a, b, base, H, cut = Infinity) {
  const { X } = G; let up = false; g.beginPath();
  for (let s = Math.max(a, s0()); s < Math.min(b, s1()); s++) {
    const v = val(s); if (v == null) { up = false; continue; }
    const y = base - Yh(v) * H; up ? g.lineTo(X(s), y) : g.moveTo(X(s), y); g.lineTo(X(Math.min(s + 1, cut)), y); up = true;
  }
}
// our line is broken where a spike is only possible. paint() draws the whole line, here it is let through solid outside these half hours and broken inside them
function split(g, n, r, paint, show) {
  const { X, w, h } = G, W = n === 'o' && RW.get(r), e = G.small ? 1.8 : 2.6; if (!W) return paint(); const P = [];
  for (let j = 0; j < 32; j++) if (W >>> j & 1) P.length && P.at(-1)[1] === r + j ? P.at(-1)[1]++ : P.push([r + j, r + j + 1]);
  g.save(); g.beginPath(); let x = 0; for (const [a, b] of P) { g.rect(x, -60, X(a) - e - x, h + 60); x = X(b) + e; } g.rect(x, -60, w - x + 60, h + 60); g.clip(); paint(); g.restore();
  g.save(); g.beginPath(); for (const [a, b] of P) g.rect(X(a) - e, -60, X(b) - X(a) + 2 * e, h + 60); g.clip(); if (show) { g.setLineDash(G.small ? [5, 4] : [9, 6]); } paint(); g.restore();
}
function line(g, S, col, r, fr, base, H) {
  const A = S.get(r), B = S.get(Math.min(r + 1, last())), { X, small } = G; if (!A) return;
  const val = s => { const u = A[s - r], v = B && r + 1 <= last() ? B[s - r - 1] : null; return u == null ? (fr > .5 ? v : null) : v == null || !fr ? u : u + (v - u) * fr; };
  g.lineJoin = 'miter'; g.lineCap = 'butt';
  // filled where it says spike
  const yl = base - Yh(LINE) * H; g.fillStyle = fade(col, C.dark ? .24 : .16);
  for (let s = r; s < s1(); s++) { const v = val(s); if (v > LINE && (f.q || s < f.a || s >= f.a + f.n)) { const y = base - Yh(v) * H; const al = g.globalAlpha; if (S === RO && maybe(fr > .5 ? r + 1 : r, s)) g.globalAlpha = al * .5; g.fillRect(X(s), y, X(s + 1) - X(s), yl - y); g.globalAlpha = al; } }
  return val;
}
const up0 = v => clamp((Yh(Math.max(v, 0)) - Yh.zero) / (1 - Yh.zero), 0, 1) ** 1.5;      // the mountains are steeper than the curves
// the stack of forecasts of one side. y: top of its lane, h: height of its lane
function field(g, n, S, y, h) {
  const { X, small, L, R } = G, th = tilt * Math.PI / 2, sn = Math.sin(th), cs = Math.cos(th), q = clamp(tilt * 2.8, 0, 1), col = C[n], cw = X(1) - X(0), rn = Math.floor(now + 1e-6), base = y + h, N = rows + 1;
  const Dp = h * sn / (sn + cs), Hp = h * cs / (sn + cs) * (tilt > 0 && tilt < 1 ? lerp(1, .92, q) : 1), thick = Dp / N, bend = .16 * Math.sin(2 * th), xc = lerp(L, R, .5);
  const xr = i => { const z = (N - 1 - i) / N, c = 1 - bend * z; return s => xc + (X(s) - xc) * c; };
  if (q === 0) {                                   // ghosts of the last few forecasts
    for (let i = Math.max(first(), rn - 4); i < rn; i++) { path(g, s => S.get(i)?.[s - i], rn, s1(), base, h); g.strokeStyle = fade(col, .12 + .07 * (i - rn + 4)); g.lineWidth = 1; g.stroke(); }
    return;
  }
  // floor
  const fl = [xr(0), xr(N - 1)]; g.globalAlpha = q; g.fillStyle = C.soft; g.beginPath(); g.moveTo(fl[0](s0()), base - Dp); g.lineTo(fl[0](s1()), base - Dp); g.lineTo(fl[1](s1()), base); g.lineTo(fl[1](s0()), base); g.fill();
  if (!f.q) { g.fillStyle = C.y; g.beginPath(); g.moveTo(fl[0](f.a), base - Dp); g.lineTo(fl[0](f.a + f.n), base - Dp); g.lineTo(fl[1](f.a + f.n), base); g.lineTo(fl[1](f.a), base); g.fill(); }
  const cap = Math.max(.6, thick - (thick > 4 ? 1 : 0));
  for (let i = 0; i < rows; i++) {
    const run = first() + i; if (run > rn) break;
    const V = S.get(run); if (!V) continue;
    const Xi = xr(i), yb = base - thick * (N - 1 - i), z = (rows - i) / rows, cur = run === rn, wc = Xi(1) - Xi(0);
    for (let j = 0; j < 32; j++) {
      const s = run + j; if (s >= s1()) break; const v = V[j]; if (v == null) continue;
      const ph = up0(v) * Hp, x = Xi(s), hot = v > LINE;
      if (hot) {
        const pl = n === 'o' && maybe(run, s) ? .48 : 0; g.fillStyle = mix(col, C.bg, Math.max(pl, .10 + .32 * z * cs)); if (ph > .5) g.fillRect(x, yb - ph, wc + .4, ph + (cs > .02 ? thick : 0));
        g.fillStyle = mix(col, C.bg, pl || (C.dark ? .04 : .02)); g.fillRect(x, yb - ph - thick, wc - (thick > 4 ? 1 : 0) + .2, cap);
      } else {
        if (cs > .05) { g.fillStyle = C.bg; g.fillRect(x, yb - ph, wc + .4, ph); }
        if (!f.q && s >= f.a && s < f.a + f.n) continue;
        const k = clamp(v / LINE, 0, 1) ** 2.2; g.fillStyle = mix(C.soft, col, .05 + .24 * k); g.globalAlpha = q * lerp(.0, 1, sn ** 1.5); g.fillRect(x, yb - ph - thick, wc - (thick > 4 ? 1 : 0) + .2, cap); g.globalAlpha = q;
      }
    }
    if (cs > .05) {                                // the ridge line
      g.beginPath(); let up = false; for (let j = 0; j < 32; j++) { const s = run + j, v = V[j]; if (s >= s1() || v == null) break; const yy = yb - up0(v) * Hp; up ? g.lineTo(Xi(s), yy) : g.moveTo(Xi(s), yy); g.lineTo(Xi(s + 1), yy); up = true; }
      g.strokeStyle = cur ? col : mix(col, C.bg, .15 + .5 * z); g.lineWidth = cur ? 2.6 : 1; g.globalAlpha = q * cs ** .5; g.stroke(); g.globalAlpha = q;
    }
  }
  // the real price as the front wall
  const X1 = xr(N - 1), upto = f.a + f.n <= rn + 1 ? s1() : rn;
  if (cs > .05) {
    for (let s = s0(); s < s1(); s++) { const v = Y.get(s); if (v == null) continue; const ph = up0(v) * Hp; g.fillStyle = v > LINE && !f.q && s >= f.a && s < f.a + f.n ? C.y : mix(C.bg, C.ink, LAND[0]); g.globalAlpha = q * (s < rn || v > LINE ? 1 : .55); g.fillRect(X1(s), base - ph, X1(1) - X1(0) + .4, ph); }
    g.globalAlpha = q * cs ** .3; g.beginPath(); let up = false; for (let s = s0(); s < s1(); s++) { const v = Y.get(s); if (v == null) { up = false; continue; } const yy = base - up0(v) * Hp; up ? g.lineTo(X1(s), yy) : g.moveTo(X1(s), yy); g.lineTo(X1(s + 1), yy); up = true; }
    g.strokeStyle = C.ink; g.lineWidth = small ? 2 : 3; g.stroke();
  }
  g.globalAlpha = q; g.fillStyle = col; g.font = `900 ${small ? 24 : 34}px ${lang === 'zh' ? 'Heavy,' : ''}Sofia,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(t(n === 'o' ? 'ours' : 'aemo'), L + 4, lerp(y + (small ? 24 : 34), y + h - 12, clamp(tilt * 2 - 1, 0, 1))); g.globalAlpha = 1;
}
// clock times, the two rows of lamps, hours ahead
function axis(g, r, F) {
  const { X, y1, small, L, R, w } = G, cw = X(1) - X(0), a = y1 + (small ? 14 : 18), lh = small ? 14 : 18, gap = small ? 3 : 4;
  const bold = `800 ${small ? 11 : 14}px ${FONT()}`, count = n => seen[n].filter((v, i) => v && first() + i <= r).length, m = r - first() + 1, words = n => `${t(n === 'o' ? 'ours' : 'aemo')}  ${t(f.q ? 'lane_nq' : 'lane_n', { n: count(n), m })}`; g.font = bold; const roomy = !small && ['o', 'a'].every(n => X(last() + 1) + 8 + g.measureText(words(n)).width < R + 34);
  g.font = F; g.textBaseline = 'middle';
  ['o', 'a'].forEach((n, k) => {
    const y = a + k * (lh + gap);
    seen[n].forEach((v, i) => {
      const s = first() + i, x = X(s) + 1, ww = cw - 2, past = s <= r;
      if (v == null) return;
      if (past && v) { g.fillStyle = v === 1 ? mix(C[n], C.bg, .55) : C[n]; g.fillRect(x, y, ww, lh); } else { g.strokeStyle = past ? fade(C[n], .55) : C.line; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, ww - 1, lh - 1); }
    });
    const x = X(last() + 1) + 8; g.fillStyle = C[n]; g.textAlign = 'left';
    g.font = bold; g.fillText(roomy ? words(n) : `${t(n === 'o' ? 'ours' : 'aemo')} ${count(n)}/${m}`, x, y + lh / 2 + 1);
  });
  g.font = F; g.textAlign = 'center'; const y = a + 2 * lh + gap + (small ? 34 : 40), step = cw * 6 > (small ? 40 : 56) ? 6 : 12;
  for (let s = s0(); s < s1(); s++) { const [hh, mm] = hm(s).split(':'); if (mm === '00' && +hh % (step / 2) === 0) { const x = X(s); if (x < L + 14 || x > R - 14 || Math.abs(x - X(now)) < (small ? 40 : 60) || (hint && leadNow() > 20 && x > X(now) && x < X(now) + (small ? 120 : 150))) continue; g.fillStyle = C.mut; g.fillText(hm(s), x, y); } }
  const x = X(now), word = hm(r); g.font = `800 ${small ? 14 : 17}px ${FONT()}`; const tw = g.measureText(word).width + (small ? 18 : 24), hx = clamp(x, L + tw / 2, R - tw / 2), hh = small ? 26 : 32;
  g.fillStyle = C.ink; g.fillRect(hx - tw / 2, y - hh / 2, tw, hh); g.fillStyle = C.bg; g.fillText(word, hx, y + 1);
  if (hint && f && leadNow() > 20) { g.fillStyle = C.ink; g.font = `700 ${small ? 12 : 14}px ${FONT()}`; g.textAlign = 'left'; g.fillText('→  ' + t('drag'), hx + tw / 2 + 8, y + 1); }
}

// ---- moving
export function stop() { playing = false; cancelAnimationFrame(tween); tween = null; button(); }
function button() { const b = $('#play'); if (!b) return; b.dataset.on = playing; $('span', b).textContent = playing ? t('pause') : f && Math.round(now) >= last() ? t('again') : t('play'); }
export function play() {
  if (now >= last() - .01) now = first();
  playing = true; hint = false; button(); let t0 = null, said = null; const from = now, speed = 1000 / 330;          // half hours per second
  const go = ts => {
    if (!playing) return; t0 ??= ts; const v = Math.min(from + (ts - t0) / 1000 * speed, last()); now = v;
    if (Math.round(v) !== said) { said = Math.round(v); say(); }
    paint(); if (v >= last()) { stop(); say(); mark(); return; } tween = requestAnimationFrame(go);
  };
  tween = requestAnimationFrame(go);
}
const touch = () => $('#player').classList.add('touched');      // from now on the facts take the place of the instructions
export function goTo(v, smooth = false) {
  touch();
  stop(); v = clamp(v, first(), last()); hint = false;
  if (!smooth || calm()) { now = v; say(); draw(); mark(); button(); return; }
  const from = now; let t0 = null; const go = ts => { t0 ??= ts; const q = clamp((ts - t0) / 260, 0, 1); now = lerp(from, v, q); paint(); if (q < 1) tween = requestAnimationFrame(go); else { now = v; say(); mark(); button(); } }; tween = requestAnimationFrame(go);
}
export const stepBy = d => goTo(Math.round(now) + d, true);
function sweep() { if (calm()) { now = last(); say(); draw(); return; } const from = first(), to = last(); let t0 = null; stop(); const go = ts => { t0 ??= ts; const q = clamp((ts - t0) / 1500, 0, 1); now = lerp(from, to, q); paint(); if (q < 1) tween = requestAnimationFrame(go); else { now = to; say(); mark(); button(); } }; tween = requestAnimationFrame(go); }
export function setView(v) {
  view = v; $$('#views button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === v))); $('#view_note').textContent = t(`v${v}_note`); hint = false;
  const from = tilt, to = [0, .4, 1][v], fromN = now, toN = v > 0 && now < last() ? last() : now; stop();
  if (calm()) { tilt = to; now = toN; say(); button(); draw(); return; }
  let t0 = null; const go = ts => { t0 ??= ts; const q = clamp((ts - t0) / 1100, 0, 1); tilt = lerp(from, to, ease(q)); now = lerp(fromN, toN, clamp((ts - t0) / 1700, 0, 1)); paint(); if (ts - t0 < 1700) tween = requestAnimationFrame(go); else { tilt = to; now = toN; say(); draw(); mark(); button(); } }; tween = requestAnimationFrame(go);
}

export function init() {
  cv = $('#scene'); box = $('#chart'); range = $('#range');
  const at = e => { const c = cv.getBoundingClientRect(), { X } = G; return s0() + (e.clientX - c.left - X(s0())) / (X(1) - X(0)); };
  const hit = $('#hit');
  hit.addEventListener('pointerdown', e => { if (e.button) return; touch(); stop(); dragging = true; hint = false; hit.setPointerCapture(e.pointerId); now = clamp(at(e), first(), last()); hover = null; say(); draw(); });
  hit.addEventListener('pointermove', e => { const s = at(e); if (dragging) { now = clamp(s, first(), last()); say(); draw(); } else if (e.pointerType === 'mouse') { hover = clamp(Math.floor(s), s0(), s1() - 1); readout(); draw(); } });
  const up = () => { if (!dragging) return; dragging = false; goTo(Math.round(now), true); };
  hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up); hit.addEventListener('pointerleave', () => { hover = null; readout(); draw(); });
  range.addEventListener('input', () => goTo(first() + +range.value));
  $('#play').onclick = () => { touch(); return playing ? (stop(), goTo(Math.round(now), true)) : play(); };
  $('#back').onclick = () => stepBy(-1); $('#fwd').onclick = () => stepBy(1);
  $$('#views button').forEach((b, i) => b.onclick = () => setView(i));
  const home = () => (innerWidth <= 860 ? $('.ctl') : $('#stage')).append($('#signs')); home(); addEventListener('resize', home); setTimeout(signs.load, 1200);
  new ResizeObserver(draw).observe(box); addEventListener('resize', draw);
  onChange(w => { if (!f || w === 'lead') return; head(); say(); button(); draw(); });
}
