// How the model grew. One panel over the whole window: a column for every version, what changed in it, and the same day as that version would have drawn it.
import { K, C, LAND, LINE, $, $$, t, lang, hm, bigDate, shortDate, monthName, money, hours, lead, scale, fit, fade, mix, lerp, ease, calm, onChange, FONT, comma } from './core.js?v=5be514df';
import { tip } from './tip.js?v=5be514df';
let box, V = null, DAYS = null, POOL, june, sel = -1, was = null, pick = null, playing = 0, raf = 0, q = 1, before = '', asked = null, want = null;
const TOP = 61, k = () => K.leads[lead.i], named = v => /^v\d/.test(v.id) ? v.id : t('v_' + v.id);
const sp = () => K.sp.filter(s => !s.late), ahead = () => k() === 1 ? t('ahead05') : k() === 2 ? t('ahead1') : t('ahead', { h: hours(k()) });
export const newest = () => K.now;

function load() {
  asked ??= Promise.all(['versions.json', 'versions_days.json'].map(async f => { const r = await fetch(new URL('../data/' + f + new URL(import.meta.url).search, import.meta.url)); if (!r.ok) throw Error(f); return r.json(); })).then(([a, b]) => { june = a.june; V = [{ id: 'june' }, ...a.v]; DAYS = b.days; POOL = b.pool; }).catch(e => { asked = null; throw e; });
  return asked;
}
export async function open(id) {
  want = id || null; if (!box.open) { before = location.hash; box.showModal(); document.body.classList.add('has-story'); history.replaceState(null, '', id ? '#' + id : '#versions'); }
  if (!V) { box.dataset.wait = 1; try { await load(); } catch { $('#st_h').textContent = t('fail'); return; } delete box.dataset.wait; columns(); }
  if (!box.open) return; pick ??= sp().find(s => s.d === '2025-11-26') || sp()[0]; select(Math.max(0, want ? V.findIndex(v => v.id === want) : V.length - 1) || V.length - 1, false); words();
}
export function close() { if (box.open) box.close(); }

// ---- the columns
function columns() {
  $('#st_cols').innerHTML = V.map((v, i) => `<button data-i="${i}" role="tab"><span class="up"><b></b><i></i></span><span class="dn"><i></i><b></b></span><em>${/^v\d/.test(v.id) ? v.id : ''}</em><small></small></button>`).join('');
}
function bars() {
  const A = K.score.test.a, i = lead.i, f = A.false[i]; box.style.setProperty('--as', A.shown[i] / TOP); box.style.setProperty('--af', f / TOP);
  $$('#st_cols button').forEach((b, j) => {
    const v = V[j], s = v.shown?.[i], d = v.false?.[i]; b.setAttribute('aria-selected', String(j === sel)); b.tabIndex = j === sel ? 0 : -1; b.classList.toggle('none', s == null);
    b.style.setProperty('--s', (s ?? 0) / TOP); b.style.setProperty('--f', (d ?? 0) / TOP); $('.up b', b).textContent = s ?? ''; $('.dn b', b).textContent = d ?? '';
    const e = $('em', b); if (!/^v\d/.test(v.id)) e.textContent = v.id === 'june' ? t('v_start') : t(`v_${v.id}_s`); $('small', b).textContent = v.id === 'june' ? t('v_june') : day(v.at);
    b.setAttribute('aria-label', s == null ? `${t('v_june')}. ${t('v_june_h')}` : `${named(v)}${comma()}${s} ${t('st_seen', { n: TOP })}${comma()}${d} ${t('st_false')}`);
  });
  $('#st_as').textContent = t('st_aemo', { a: A.shown[i] }); $('#st_af').textContent = t('st_aemo', { a: f }); $('#st_up').innerHTML = `${t('st_up')} <b>${t('st_aemo', { a: A.shown[i] })}</b>`; $('#st_down').innerHTML = `${t('st_down')} <b>${t('st_aemo', { a: f })}</b>`;
  const o = V[1], n = V.at(-1); $('#st_h').textContent = t('st_h', { n: TOP, a: o.shown[i], b: n.shown[i] }); $('#st_ahead').textContent = ahead(); $('#lead3').value = K.leads.length - 1 - i; $('#lead3').setAttribute('aria-valuetext', ahead());
}
const day = at => shortDate(at).replace(/\s?20\d\d年?/, '');

// ---- one version
export function select(i, move = true) {
  i = Math.min(V.length - 1, Math.max(0, i)); if (i === sel && move) return; was = sel >= 0 ? lineOf(sel) : null; sel = i; bars(); card(); strip(); head();
  const b = $$('#st_cols button')[i], w = $('#st_scroll'); if (w.scrollWidth > w.clientWidth) w.scrollTo({ left: b.offsetLeft - w.clientWidth / 2 + b.offsetWidth / 2, behavior: calm() || !move ? 'auto' : 'smooth' });
  cancelAnimationFrame(raf); if (calm() || !move || !was) { q = 1; draw(); } else { let t0 = null; q = 0; const go = ts => { t0 ??= ts; q = Math.min(1, (ts - t0) / 420); draw(); if (q < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  if (box.open) history.replaceState(null, '', i === V.length - 1 ? '#versions' : '#' + V[i].id);
}
const diff = (a, b) => a === b ? t('st_same') : t('st_diff', { d: (a > b ? '+' : '−') + Math.abs(a - b) });
function card() {
  const v = V[sel], p = V[sel - 1], i = lead.i, r = { r: money(june.real), p0: june.p[0], p1: june.p[1], same: v.same };
  $('#st_id').textContent = named(v); $('#st_at').textContent = v.id === 'june' ? '' : bigDate(v.at); $('#st_what').textContent = t(`v_${v.id}_h`); $('#st_text').textContent = t(`v_${v.id}_p`, r);
  $('#st_nums').innerHTML = v.shown ? `<p class="o"><b>${v.shown[i]}</b><span>${t('st_seen', { n: TOP })}<small>${p?.shown ? diff(v.shown[i], p.shown[i]) : ''}</small></span></p><p><b>${v.false[i]}</b><span>${t('st_false')}<small>${p?.shown ? diff(v.false[i], p.false[i]) : ''}</small></span></p>` : `<p><span>${t('st_nolead')}</span></p>`;
  $('#st_far').textContent = v.week ? t('st_week', { n: v.week.n, o: v.week.o[0], fo: v.week.o[1], a: v.week.a[0], fa: v.week.a[1] }) : v.far ? t('st_far', { n: v.far.n, o: v.far.o[0], fo: v.far.o[1], a: v.far.a[0], fa: v.far.a[1] }) + (p?.far ? (lang === 'zh' ? '' : ' ') + t('st_far_was', { o: p.far.o[0], fo: p.far.o[1] }) : '') : ''; $('#st_try').hidden = !v.far; $('#st_live').hidden = !v.week;
}
// ---- the spikes, and the day of one of them
const has = (v, s) => v?.seen?.[s.i][lead.i] === '1';
function strip() {
  const v = V[sel], p = V[sel - 1];
  $$('#st_sky button').forEach((b, j) => { const s = K.sp[+b.dataset.i], o = has(v, s), a = s.a[k() - 1] === '1'; b.dataset.w = (o ? 'o' : '') + (a ? 'a' : ''); b.classList.toggle('new', o && !!p?.seen && !has(p, s)); b.setAttribute('aria-pressed', String(s === pick)); b.setAttribute('aria-label', `${shortDate(s.d)}${comma()}${hm(s.s)}${comma()}${money(s.p)}. ${t('f_' + (b.dataset.w || 'n'))}`); });
}
const rowOf = (n, i) => { const D = DAYS[pick.d]; return POOL[n === 'a' ? D.a[lead.i] : D.o[i - 1]?.[lead.i]]; };
const lineOf = i => i < 1 || !pick ? null : rowOf('o', i);
function head() {
  const v = V[sel], s = pick, r = lineOf(sel), D = K.byDay.get(s.d), H = R => R ? Math.max(...Array.from({ length: s.n }, (_, j) => { const c = s.s + j - D.s; return R[0][c] > LINE ? R[1].includes(c) ? 1 : 2 : 0; })) : 0, say = x => t(['st_no', 'st_maybe', 'st_yes'][x]);
  $('#st_day').textContent = bigDate(s.d); $('#st_top').textContent = `${t('spike_h', { t: hm(s.s) })} ${t('spike_sub', { p: money(s.p), len: s.n < 3 ? t('len' + s.n) : t('lenn', { h: hours(s.n) }) })}`;
  const o = H(r), a = H(rowOf('a')); $('#st_o').innerHTML = r ? `<small>${named(v)}</small>${say(o)}` : `<small>${t('v_start')}</small>${t('st_nolead')}`; $('#st_a').innerHTML = `<small>AEMO</small>${say(a)}`; $('#st_note').textContent = t('st_line', { h: ahead() }); $('#st_thin').textContent = sel > 1 ? t('st_prev') : '';
}
function draw() {
  if (!V || !pick || !box.open) return; const cv = $('#st_cv'), [g, w, h] = fit(cv); if (w < 40 || h < 40) return;
  const small = w < 620, d = K.byDay.get(pick.d), D = DAYS[pick.d], n = d.n, R = w - (small ? 52 : 60), base = h - 26, H = base - 22, X = j => j / n * R, A = rowOf('a')[0], r = lineOf(sel), p = lineOf(sel - 1), real = Math.max(...D.y.filter(v => v != null));
  const all = [A, ...D.o.map(o => POOL[o[lead.i]][0])].flat(), low = Math.min(0, ...D.y, ...all), S = scale(Math.max(Math.min(Math.max(...all) * 1.05, real * 1.6), real * 1.12, 440), Math.max(low, -120)), y = v => base - Math.min(1.06, Math.max(0, S(v))) * H;
  for (const s of K.sp) if (s.d === pick.d) { g.fillStyle = C.y; g.globalAlpha = s === pick ? 1 : .4; g.fillRect(X(s.s - d.s), 0, X(s.n), base); } g.globalAlpha = 1;
  g.font = `600 ${small ? 11 : 13}px ${FONT()}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const v of S.ticks) { g.strokeStyle = v === LINE ? C.ink : C.line; g.setLineDash(v === LINE ? [2, 4] : []); g.lineWidth = 1; g.beginPath(); g.moveTo(0, Math.round(y(v)) + .5); g.lineTo(R, Math.round(y(v)) + .5); g.stroke(); g.fillStyle = v === LINE ? C.ink : C.mut; g.fillText('$' + v.toLocaleString('en-AU'), R + 6, y(v)); } g.setLineDash([]);
  const path = f => { g.beginPath(); let up = false; for (let j = 0; j < n; j++) { const v = f(j); if (v == null) { up = false; continue; } up ? g.lineTo(X(j), y(v)) : g.moveTo(X(j), y(v)); g.lineTo(X(j + 1), y(v)); up = true; } };
  const spikes = K.sp.filter(s => s.d === pick.d).map(s => [s.s - d.s, Math.min(n, s.s - d.s + s.n)]);
  const zones = f => { for (const on of [false, true]) { g.save(); g.beginPath(); if (on) spikes.forEach(([a, b]) => g.rect(X(a), 0, X(b) - X(a), base)); else { let x = 0; for (const [a, b] of spikes) { g.rect(x, 0, X(a) - x, h); x = X(b); } g.rect(x, 0, w - x, h); } g.clip(); f(on ? '#101114' : C.ink); g.restore(); } };      // on a yellow column black stays black, in the dark theme too
  zones(ink => { g.beginPath(); g.moveTo(0, base); for (let j = 0; j < n; j++) { const v = D.y[j] ?? 0; g.lineTo(X(j), y(v)); g.lineTo(X(j + 1), y(v)); } g.lineTo(R, base); g.fillStyle = fade(ink, LAND[0]); g.fill(); });      // the real price, a solid shape as everywhere
  g.lineJoin = 'miter'; const halo = (f, c, lw) => { path(f); g.strokeStyle = C.bg; g.lineWidth = lw + 2.4; g.stroke(); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  halo(j => A[j], C.a, small ? 4.2 : 6);
  if (p && q === 1) { path(j => p[0][j]); g.strokeStyle = fade(C.o, .6); g.lineWidth = 1.3; g.stroke(); }
  if (r) {
    const o = was && q < 1 ? was[0] : null, e = ease(q), f = j => r[0][j] == null ? null : o && o[j] != null ? lerp(o[j], r[0][j], e) : r[0][j], W = new Set(r[1]), lw = small ? 3.4 : 4.8;
    for (let j = 0; j < n; j++) if (f(j) > LINE && !spikes.some(([a, b]) => j >= a && j < b)) { g.fillStyle = fade(C.o, W.has(j) ? .09 : .18); g.fillRect(X(j), y(f(j)), X(1), y(LINE) - y(f(j))); }
    const P = []; [...W].sort((a, b) => a - b).forEach(j => { P.length && P.at(-1)[1] === j ? P.at(-1)[1]++ : P.push([j, j + 1]); }); const z = lw / 2 + .4, clip = F => { g.save(); g.beginPath(); F(); g.clip(); };
    clip(() => { let x = -9; for (const [a, b] of P) { g.rect(x, -9, X(a) - z - x, h + 9); x = X(b) + z; } g.rect(x, -9, R + 9 - x, h + 9); }); halo(f, C.o, lw); g.restore();
    if (P.length) { clip(() => { for (const [a, b] of P) g.rect(X(a) - z, -9, X(b) - X(a) + 2 * z, h + 9); }); path(f); g.strokeStyle = C.bg; g.lineWidth = lw + 2.4; g.stroke(); g.setLineDash(small ? [5, 4] : [9, 6]); g.strokeStyle = C.o; g.lineWidth = lw; g.stroke(); g.restore(); }
  }
  zones(ink => { path(j => D.y[j]); g.strokeStyle = ink; g.lineWidth = small ? 1.6 : 2.2; g.stroke(); });      // last, so that it shows where a forecast is right
  g.fillStyle = C.mut; g.textAlign = 'center'; for (let j = 0; j < n; j++) { const c = hm(d.s + j); if (c.endsWith(':00') && +c.slice(0, 2) % (small ? 6 : 3) === 0 && j > 1 && j < n - 1) g.fillText(c, X(j), h - 9); }
}
// ---- through the half year by itself
export function play() {
  if (playing) return stop(); if (sel >= V.length - 1) select(0); playing = 1; button(); const next = () => { if (!playing) return; if (sel >= V.length - 1) return stop(); select(sel + 1); playing = setTimeout(next, 1500); }; playing = setTimeout(next, 1100);
}
function stop() { clearTimeout(playing); playing = 0; button(); }
const button = () => { const b = $('#st_play'); b.dataset.on = !!playing; $('span', b).textContent = t(playing ? 'pause' : 'st_play'); };
function words() { if (!V) return; bars(); card(); strip(); head(); button(); draw(); }

export function init() {
  box = $('#story'); $$('.ver_no').forEach(e => { e.textContent = newest(); });
  const hi = Math.log(20000 / 150); $('#st_sky').innerHTML = sp().map(s => `<button data-i="${s.i}"><i style="height:${(Math.log(s.p / 150) / hi * 100).toFixed(1)}%"></i><b class="d o"></b><b class="d a"></b></button>`).join('');
  $$('[data-story]').forEach(b => { b.onclick = () => open(); }); $('#st_x').onclick = close; $('#st_try').onclick = () => { before = '#tomorrow'; close(); $('#tomorrow').scrollIntoView({ behavior: 'instant' }); }; $('#st_play').onclick = play; $('#st_back').onclick = () => { stop(); select(sel - 1); }; $('#st_fwd').onclick = () => { stop(); select(sel + 1); };
  box.addEventListener('close', () => { stop(); document.body.classList.remove('has-story'); history.replaceState(null, '', before && !/^#v/.test(before) ? before : location.pathname + location.search); });
  $('#st_cols').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { stop(); select(+b.dataset.i); } });
  $('#st_sky').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { stop(); pick = K.sp[+b.dataset.i]; was = null; q = 1; strip(); head(); draw(); } });
  tip($('#st_sky'), 'button', b => { const s = K.sp[+b.dataset.i]; return `<b>${shortDate(s.d)}${comma()}${hm(s.s)}</b><br>${money(s.p)}<br>${t('f_' + (b.dataset.w || 'n'))}`; });
  box.addEventListener('keydown', e => { if (e.target.closest('input')) return; const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m && V) { e.preventDefault(); e.stopPropagation(); stop(); select(sel + m); if (e.target.closest('#st_cols')) $$('#st_cols button')[sel].focus({ preventScroll: true }); } else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); play(); } });
  new ResizeObserver(() => { q = 1; draw(); }).observe($('#st_cv')); onChange(w => { was = null; if (box.open) words(); });
  const m = /^#(versions|v\d[\d.]*)$/.exec(location.hash); if (m) open(m[1] === 'versions' ? null : m[1]);
}
export const state = () => ({ sel, V, pick, DAYS, POOL, playing: !!playing });
