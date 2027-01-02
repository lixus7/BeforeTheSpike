import { K, RO, RA, RW, Y, maybe, C, LINE, $, $$, t, hm, shortDate, monthName, money, loadCore, setLang, setTheme, readColours, onChange, lead, setLead, fit, fade, mix, calm, dayOf, loadMonth, comma } from './core.js?v=5be514df';
import * as replay from './replay.js?v=5be514df';
import * as score from './score.js?v=5be514df';
import * as days from './days.js?v=5be514df';
import * as battery from './battery.js?v=5be514df';
import * as tools from './tools.js?v=5be514df';
import * as dock from './dock.js?v=5be514df';
import * as bend from './bend.js?v=5be514df';
import * as story from './story.js?v=5be514df';
import * as tomorrow from './tomorrow.js?v=5be514df';

// a spike opened from a list: stand k half hours before the half hour that shows the difference between the two sides
async function open(sp, k = 32) {
  let cell = sp.s;
  if (!sp.q && sp.n > 1) {
    try { await loadMonth(sp.d); } catch { }
    const on = (S, s) => S.get(s + 1 - k)?.[k - 1] > LINE, A = Array.from({ length: sp.n }, (_, i) => sp.s + i), o = A.some(s => on(RO, s)), a = A.some(s => on(RA, s));
    cell = A.find(s => on(RO, s) === o && on(RA, s) === a) ?? sp.s;
  }
  dock.bring(); replay.show(focusOf(sp), sp.q ? k : Math.min(32, Math.max(sp.s - cell + k, 2 - sp.n)), { still: true });
}
const focusOf = sp => sp.q ? sp : { a: sp.s, n: sp.n, p: sp.p, d: sp.d, q: 0, sp };

// ---- the strip of first cases
const HI = [];
function film() {
  $('#film').innerHTML = K.hi.map((h, i) => `<button class="pick" data-i="${i}" data-a="${h.a}" aria-pressed="false"><canvas></canvas><b></b><span></span></button>`).join('');
  K.hi.forEach((h, i) => { const sp = K.sp.find(s => s.s === h.a), d = dayOf(h.a); HI[i] = sp ? focusOf(sp) : { a: h.a, n: 1, p: K.byDay.get(d).top, q: 1, d }; });
  $('#film').addEventListener('click', e => { const b = e.target.closest('.pick'); if (b) { dock.bring(); replay.show(HI[+b.dataset.i], 32, { play: true }); } });
}
function thumbs() {
  $$('.pick').forEach((b, i) => {
    const h = K.hi[i], f = HI[i], [g, w, H] = fit($('canvas', b)), s0 = h.a - 31, s1 = h.a + h.n + 9, cw = w / (s1 - s0), X = s => (s - s0) * cw, mid = H / 2;
    if (!h.q) { g.fillStyle = C.y; g.fillRect(X(h.a), 0, cw * h.n, H); }
    const top = Math.max(...h.a_.flat().filter(Boolean));
    [[RO, C.o, 0], [RA, C.a, mid + 1]].forEach(([S, col, y]) => { const N = 31 + h.n, th = (mid - 2) / N; for (let r = 0; r < N; r++) { const V = S.get(s0 + r); if (V) V.forEach((v, j) => { const s = s0 + r + j; if (s >= s1) return; g.fillStyle = v > LINE ? (S === RO && maybe(s0 + r, s) ? mix(col, C.bg, .5) : col) : fade(col, .05 + .1 * Math.max(0, Math.min(1, v / LINE)) ** 2); g.fillRect(X(s), y + r * th, cw + .3, th + .3); }); } });
    $('b', b).textContent = `${shortDate(f.d)}${comma()}${h.q ? t('g_calm').replace(/^A c/, 'c') : money(f.p)}`; $('span', b).textContent = t('c' + i, { p: money(top), q: money(f.p) });
  });
}
function words() {
  const [s, a, b] = K.jump; $('#lead_in').textContent = t('lead_in', { jd: new Date(dayOf(s) + 'T12:00Z').toLocaleDateString(document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en-AU', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }), j0: money(a), j1: money(b) });
  $('#pick_more').textContent = t('pick_more', { n: K.sp.length }); $('#ab1').textContent = t('ab1', { med: money(K.med) });
}
const flip = d => { const i = K.sp.findIndex(x => x.s >= replay.state().f.a), n = d > 0 ? (K.sp[i]?.s === replay.state().f.a ? i + 1 : i) : i - 1, L = K.sp.length; replay.show(focusOf(K.sp[((i < 0 ? L - 1 : n) + L) % L]), 32, { still: true }); };

async function boot() {
  const q = new URLSearchParams(location.search); let l = q.get('lang'), th = q.get('theme'); try { l ||= localStorage.getItem('lang'); th ||= localStorage.getItem('theme'); } catch { }
  setTheme(th || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), false);
  $('#lang').onclick = () => setLang(document.documentElement.lang === 'en' ? 'zh' : 'en'); $('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  await Promise.all([loadCore(), document.fonts.load('900 40px Sofia'), document.fonts.load('700 16px Schibsted')]);
  setLang(l === 'zh' ? 'zh' : 'en'); replay.init(); dock.init(); film();
  onChange(w => { if (w !== 'lead') { words(); thumbs(); } }); words(); thumbs();
  $('#prev').onclick = () => flip(-1); $('#next').onclick = () => flip(1);
  $('#share').onclick = async () => { replay.mark(); const b = $('#share'); try { await navigator.clipboard.writeText(location.href); b.textContent = t('copied'); } catch { prompt('', location.href); } setTimeout(() => { b.textContent = t('share'); }, 1600); };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('select, textarea, input[type=text]')) return; if (document.body.classList.contains('has-story') || !dock.inView()) return;
    const onButton = e.target.closest('button, a, summary, input');
    const f = { ArrowLeft: () => replay.stepBy(-1), ArrowRight: () => replay.stepBy(1), ' ': () => $('#play').click(), n: () => flip(1), p: () => flip(-1), 1: () => replay.setView(0), 2: () => replay.setView(1), 3: () => replay.setView(2) }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!f || (e.key === ' ' && onButton) || (e.key.startsWith('Arrow') && e.target.closest('input[type=range]'))) return; e.preventDefault(); f();
  });
  const m = /^#(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d))?(?:\/([\d.]+)h)?$/.exec(location.hash); let done = false;
  if (m && K.byDay.has(m[1])) { const d = K.byDay.get(m[1]), k = Math.max(-11, Math.min(32, Math.round(2 * (m[3] ?? 16)))), sp = d.sp.find(s => hm(s.s) === m[2]) || d.sp[0]; await replay.show(sp ? focusOf(sp) : await days.quietFocus(m[1]), k, { still: true }); done = true; }
  if (!done) replay.show(HI[0], 32, { hash: false });
  document.documentElement.classList.add('ready');
  score.init(open); days.init(open); battery.init(); tools.init(open); bend.init(); story.init(); tomorrow.init(); dock.here(replay.state().f || HI[0]);
  if (!done && !calm() && !document.body.classList.contains('has-story')) setTimeout(() => { const s = replay.state(); if (!s.playing && s.now === s.f.a - 31 && scrollY < 200 && !document.hidden && s.f === HI[0]) replay.play(); }, 1800);
}
window.__demo = { replay, open, get K() { return K; }, setLead, setLang, setTheme, battery, bend, story, tomorrow, Y, RO, RA, RW };
boot().catch(e => { console.error(e); $('#says_o b').textContent = t('fail'); document.documentElement.classList.add('ready'); });
