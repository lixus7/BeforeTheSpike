// Bend a day until it spikes: four things a visitor can change, and a small set of rules that answers at once. The rules are in toy.js.
import { K, C, $, $$, t, hm, dayOf, shortDate, money, clamp, fit, calm, onChange, FONT } from './core.js?v=39244ea3';
import { run } from './toy.js?v=39244ea3';
let cases = null, i = 0, turn = zero(), base = null, now = null, shown = [], truth = false, raf = 0, num = 0;
function zero() { return { demand: 0, vic: 0, plant: 0, qld: 0 }; }
const QLD = [0, 400, 1500, 12000];
const peak = r => r.chance.indexOf(Math.max(...r.chance)), pc = v => Math.round(100 * v), slot = k => cases[i].slot + k;

async function load() {
  try { const r = await fetch(new URL('../data/toy.json' + new URL(import.meta.url).search, import.meta.url)); if (!r.ok) throw Error('toy'); cases = (await r.json()).cases; } catch { return; }
  i = cases.findIndex(c => c.first); names(); pick(i);
}
function names() {
  if (!cases) return; const opt = (c, n) => `<option value="${n}"${n === i ? ' selected' : ''}>${t('bd_seen', { d: shortDate(dayOf(c.slot)), t: hm(c.slot) })}</option>`;
  $('#bd_day').innerHTML = [[0, 'bd_calm'], [1, 'bd_spiky']].map(([s, k]) => `<optgroup label="${t(k)}">${cases.map((c, n) => c.spike === s ? opt(c, n) : '').join('')}</optgroup>`).join('');
}
function pick(n) { i = n; turn = zero(); truth = false; base = run(cases[i]); shown = base.chance.slice(); num = pc(Math.max(...base.chance)); update(); }
function set(k, v) { turn[k] = v; update(); }
const points = k => { const m = Math.max(...run(cases[i], { ...turn, [k]: 0 }).chance); return pc(Math.max(...now.chance)) - pc(m); };
function update() {
  if (!cases) return; now = run(cases[i], turn); const c = cases[i], j = peak(now), top = pc(now.chance[j]), was = pc(Math.max(...base.chance)), left = now.left[j], moved = Object.values(turn).some(Boolean);
  $('#bd_demand').value = turn.demand; $('#bd_vic').value = turn.vic; $('#bd_plant').setAttribute('aria-pressed', String(turn.plant > 0)); $('#bd_plant span').textContent = t(turn.plant ? 'bd_off' : 'bd_on');
  $$('#bd_qld button').forEach((b, q) => { b.setAttribute('aria-pressed', String(QLD[q] === turn.qld)); b.textContent = q ? money(QLD[q]) : t('bd_asis'); });
  $('#bd_v_demand').textContent = turn.demand ? t('bd_more', { v: turn.demand.toLocaleString('en-AU') }) : t('bd_asis'); $('#bd_v_vic').textContent = turn.vic ? t('bd_less', { v: turn.vic.toLocaleString('en-AU') }) : t('bd_asis');
  for (const k of ['demand', 'vic', 'plant', 'qld']) { const p = turn[k] ? points(k) : 0; $(`#bd_p_${k}`).textContent = p > 0 ? t('bd_pts', { v: p }) : ''; }
  $('#bd_when').textContent = t('bd_chance', { t: hm(slot(j)) }); $('#bd_was').textContent = moved ? t('bd_from', { p: was }) : t(c.spike ? 'bd_try' : was >= 50 ? 'bd_try' : 'bd_goal');
  $('#bd_said').textContent = !c.spike && was < 50 && top >= 50 ? t('bd_done') : ''; $('#bd_mw').textContent = left >= 0 ? t('bd_left', { v: left.toLocaleString('en-AU') }) : t('bd_gone', { v: Math.abs(left).toLocaleString('en-AU') }); $('#bd_tank').style.setProperty('--v', clamp(left / Math.max(base.left[j], 1), 0, 1));
  $('#bd_truth').setAttribute('aria-pressed', String(truth)); $('#bd_real').textContent = truth ? t(c.spike ? 'bd_t_spike' : 'bd_t_calm', { p: money(Math.max(...c.real.filter(v => v != null))) }) : ''; $('#bd_reset').disabled = !moved;
  $('#bd_cv').setAttribute('aria-label', `${top}%. ${$('#bd_when').textContent}`); glide(top);
}
function glide(top) {                              // bars and the number run after the sliders
  cancelAnimationFrame(raf); const step = () => { let far = 0; shown = shown.map((v, k) => { const d = now.chance[k] - v; far = Math.max(far, Math.abs(d)); return v + d * (calm() ? 1 : .28); }); num += (top - num) * (calm() ? 1 : .28); if (far < .002) { shown = now.chance.slice(); num = top; } $('#bd_num').textContent = Math.round(num) + '%'; draw(); if (far >= .002) raf = requestAnimationFrame(step); }; step();
}
function draw() {
  if (!cases || !now) return; const [g, w, h] = fit($('#bd_cv')); if (w < 60) return; const small = w < 560, R = w - 44, bw = R / 32, B = h - 30, H = B - 12, c = cases[i], j = peak(now), y = v => B - v * H;
  if (truth) c.real.forEach((v, k) => { if (v > 300) { g.fillStyle = C.y; g.fillRect(k * bw, 0, bw + .5, B); } });
  g.font = `600 ${small ? 11 : 13}px ${FONT()}`; g.textBaseline = 'middle'; for (const v of [0, .5, 1]) { g.strokeStyle = v === .5 ? C.ink : C.line; g.setLineDash(v === .5 ? [2, 4] : []); g.lineWidth = 1; g.beginPath(); g.moveTo(0, Math.round(y(v)) + .5); g.lineTo(R, Math.round(y(v)) + .5); g.stroke(); g.fillStyle = C.mut; g.textAlign = 'left'; g.fillText(v * 100 + '%', R + 7, y(v)); } g.setLineDash([]);
  shown.forEach((v, k) => { g.fillStyle = C.ink; g.globalAlpha = k === j ? 1 : .62; g.fillRect(k * bw + 1.5, y(v), bw - 3, B - y(v)); g.globalAlpha = 1; });
  base.chance.forEach((v, k) => { if (v < .004) return; g.strokeStyle = truth && c.real[k] > 300 && !C.dark ? C.ink : C.mut; g.lineWidth = 2; g.beginPath(); g.moveTo(k * bw + 1.5, y(v)); g.lineTo((k + 1) * bw - 1.5, y(v)); g.stroke(); });      // where it stood before
  g.fillStyle = C.mut; g.textAlign = 'center'; for (let k = 0; k < 32; k++) { const [hh, mm] = hm(slot(k)).split(':'); if (mm === '00' && +hh % (small ? 6 : 3) === 0 && k * bw > 14) g.fillText(hm(slot(k)), k * bw, h - 11); }
}
export function init() {
  $('#bd_day').addEventListener('change', e => pick(+e.target.value)); for (const k of ['demand', 'vic']) $('#bd_' + k).addEventListener('input', e => set(k, +e.target.value));
  $('#bd_plant').onclick = () => set('plant', turn.plant ? 0 : 700); $('#bd_qld').addEventListener('click', e => { const b = e.target.closest('button'); if (b) set('qld', QLD[$$('#bd_qld button').indexOf(b)]); });
  $('#bd_reset').onclick = () => { turn = zero(); update(); }; $('#bd_truth').onclick = () => { truth = !truth; update(); };
  new ResizeObserver(draw).observe($('#bd_cv')); onChange(w => { if (w === 'lead') return; if (cases) { names(); update(); } });
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '700px' }).observe($('#bend'));
}
export const state = () => ({ i, turn, base, now, cases });
