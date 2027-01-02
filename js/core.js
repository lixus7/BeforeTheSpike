// Shared state: data files, time, language, colours.
// A "slot" is one half hour, named by its start: minutes since 1970 (UTC) divided by 30.
import { TEXT } from './i18n.js?v=5be514df';

export const Y = new Map(), RO = new Map(), RA = new Map(), RW = new Map();   // real price, our forecasts, AEMO's forecasts, and which half hours of ours are only a possible spike (one bit each), by slot
export const LINE = 300;                                      // a spike is a half hour above this
export let K = null;
const months = new Map();
const root = new URL('../data/', import.meta.url), ver = new URL(import.meta.url).search;      // the version of this program goes to the data as well

function put(m, a) {
  m.y.forEach((v, i) => { if (v != null) Y.set(m.s + i, v); });
  m.o.forEach((v, i) => { if (v) RO.set(m.s + i, v); });
  a.forEach((v, i) => { if (v) RA.set(m.s + i, v); }); m.w.forEach((v, i) => { if (v) RW.set(m.s + i, v); });
}
export async function loadCore() {
  const [core, dial] = await Promise.all(['core.json', 'dial.json'].map(async f => (await fetch(new URL(f + ver, root))).json())); K = core; K.dial = dial; bold.i = dial.live; K.now = dial.now;
  K.hi.forEach(h => put(h, h.a_));
  K.sp = K.spikes.map(([s, n, p, o, a, late], i) => ({ i, s, n, p, o, a, late, d: dayOf(s) }));
  K.byDay = new Map(K.days.map(([d, s, n, top, fo, fa]) => [d, { d, s, n, top, fo, fa, sp: K.sp.filter(x => x.s >= s && x.s < s + n) }]));
  return K;
}
export function loadMonth(d) {
  const m = d.slice(0, 7);
  if (!months.has(m)) months.set(m, fetch(new URL(`m/${m}.json${ver}`, root)).then(r => { if (!r.ok) throw Error(m); return r.json(); }).then(j => put(j, j.a)).catch(e => { months.delete(m); throw e; }));
  return months.get(m);
}

// ---- time, always Sydney wall clock
const part = new Intl.DateTimeFormat('en-GB', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const memo = new Map();
function parts(s) {
  let p = memo.get(s);
  if (!p) { p = {}; for (const x of part.formatToParts(s * 18e5)) p[x.type] = x.value; memo.set(s, p); }
  return p;
}
export const hm = s => { const p = parts(s); return p.hour + ':' + p.minute; };
export const dayOf = s => { const p = parts(s); return `${p.year}-${p.month}-${p.day}`; };
export const bigDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-AU', { timeZone: 'UTC', day: 'numeric', month: lang === 'zh' ? 'long' : 'short', year: 'numeric' });
export const comma = () => (lang === 'zh' ? '，' : ', ');
export const weekday = d => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-AU', { timeZone: 'UTC', weekday: 'short' });
export const shortDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-AU', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
export const monthName = (m, y = true) => new Date(m + '-15T12:00:00Z').toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-AU', { timeZone: 'UTC', month: lang === 'zh' ? 'long' : 'short', ...(y ? { year: 'numeric' } : {}) });
export const money = v => (v < 0 ? '−' : '') + '$' + Math.abs(Math.round(v)).toLocaleString('en-AU');
export const hours = k => { const h = k / 2; return Number.isInteger(h) ? String(h) : h.toFixed(1); };

// ---- language and theme
export let lang = 'en';
export function t(key, v = {}) {
  let s = TEXT[lang][key] ?? TEXT.en[key];
  if (s == null) { console.error('no text', key); return key; }
  return s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
}
const listeners = new Set();
export const onChange = f => listeners.add(f);
export const changed = what => listeners.forEach(f => f(what));
const LIVE = 'https://lixus7.github.io/SpikeLive/';      // the same model at work now, a page of its own
export function setLang(l) {
  lang = l; document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-t]').forEach(e => { e.innerHTML = t(e.dataset.t); }); document.querySelectorAll('[data-live]').forEach(e => { e.href = LIVE + '?lang=' + l + e.dataset.live; });
  document.querySelectorAll('[data-ta]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.ta)); });
  document.title = t('title');
  try { localStorage.setItem('lang', l); } catch { }
  changed('lang');
}
export const C = {};
export function readColours() {
  const s = getComputedStyle(document.documentElement);
  for (const k of ['bg', 'ink', 'mut', 'line', 'soft', 'o', 'a', 'y', 'oni']) C[k] = s.getPropertyValue('--' + k).trim();
  C.dark = document.documentElement.dataset.theme === 'dark';
}
export const LAND = [.26, .15];      // the real price is a solid grey shape: how dark it is up to the clock and after it
export function setTheme(v, store = true) {
  document.documentElement.dataset.theme = v;
  if (store) try { localStorage.setItem('theme', v); } catch { }
  readColours(); changed('theme');
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, q) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * q)).join()})`; };
export const fade = (a, q) => `rgba(${rgb(a).join()},${q})`;

// ---- small helpers
export const $ = (q, e = document) => e.querySelector(q);
export const $$ = (q, e = document) => [...e.querySelectorAll(q)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, q) => a + (b - a) * q;
export const ease = q => q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function fit(canvas) {                      // canvas at the resolution of the screen
  const r = canvas.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width), h = Math.round(r.height);
  if (canvas.width !== w * q || canvas.height !== h * q) { canvas.width = w * q; canvas.height = h * q; }
  const g = canvas.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w, h];
}
export const FONT = () => lang === 'zh' ? 'Schibsted,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif' : 'Schibsted,sans-serif';
// price scale: close to linear on quiet days, more and more like a logarithm when the top is high
export function scale(top, low = 0) {
  const c = top < 700 ? 300 : top < 2500 ? 120 : 60, f = p => Math.asinh(p / c), z = f(Math.min(low, 0)), m = f(top) - z;
  return Object.assign(p => (f(p) - z) / m, { ticks: [0, 100, 300, 1000, 3000, 10000, 20000].filter(v => v <= top), top, zero: -z / m });
}
// a half hour that our forecast made at slot r marks only as possible: drawn with a broken line
export const maybe = (r, s) => s >= r && s < r + 32 && (RW.get(r) >>> (s - r) & 1) === 1;
// unbroken stretches above the spike line in one forecast: [first slot, last slot, highest]
export function stretches(run, r) {
  const out = []; let e = null;
  (r || []).forEach((v, j) => { if (v > LINE) { if (e && e[1] === run + j - 1) { e[1]++; e[2] = Math.max(e[2], v); } else out.push(e = [run + j, run + j, v]); } });
  return out;
}
// leads of the ten check points, in half hours
export const lead = { i: 5 };
export function setLead(i) { lead.i = clamp(i, 0, K.leads.length - 1); changed('lead'); }
// how bold our marks are, six settings; the one that runs is K.dial.live. The other five are on file for June 2025 to August 2026
export const bold = { i: 3 };
export function setBold(i) { bold.i = clamp(i, 0, K.dial.levels.length - 1); changed('lead'); }
const other = () => bold.i !== K.dial.live;
export const falseO = d => other() && d.d <= '2026-08-09' ? K.dial.levels[bold.i].false[d.d] || '0000000000' : d.fo;
export const who = (sp, k) => ((other() && !sp.late ? K.dial.levels[bold.i].seen[sp.i][K.leads.indexOf(k)] : sp.o[k - 1]) === '1' ? 'o' : '') + (sp.a[k - 1] === '1' ? 'a' : '');
