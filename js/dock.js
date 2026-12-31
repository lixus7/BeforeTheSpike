// The player comes to the visitor. A day picked further down the page opens in a panel at the bottom of the window, so nobody is thrown back to the top.
// There is one player: it moves from its place on the first screen into the panel, and back when the first screen is in view again.
import { $, $$, calm, onChange, t } from './core.js?v=6e43b49a';
import * as replay from './replay.js?v=6e43b49a';
let slot, dock, player, open = false, last = null, clicked = null;
export const docked = () => open;
const seen = () => { const r = slot.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 56); };
export const inView = () => open || seen() > innerHeight * .35;

// called before a day is shown
export function bring() {
  last = clicked;
  if (!open && seen() > Math.min(slot.offsetHeight, innerHeight - 56) * .6) return;
  if (!open) {
    open = true; slot.style.height = slot.offsetHeight + 'px'; $('#dock_in').append(player); player.classList.add('docked'); dock.hidden = false;
    if (!calm()) dock.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    document.body.style.paddingBottom = dock.offsetHeight + 'px'; document.body.classList.add('has-dock'); replay.redraw();
  }
  const r = last?.closest?.('main') ? last.getBoundingClientRect() : null, floor = innerHeight - dock.offsetHeight - 24;      // what was clicked stays in sight above the panel
  if (r && r.bottom > floor) scrollBy({ top: r.bottom - floor + 40, behavior: calm() ? 'auto' : 'smooth' });
}
export function close(focus = true) {
  if (!open) return; open = false; const back = () => { dock.hidden = true; slot.append(player); player.classList.remove('docked'); slot.style.height = ''; document.body.style.paddingBottom = ''; document.body.classList.remove('has-dock'); replay.redraw(); if (focus && last?.isConnected) last.focus({ preventScroll: true }); };
  if (focus && !calm()) dock.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 180, easing: 'ease-in' }).finished.then(back, back); else back();
}
export function init() {
  addEventListener('click', e => { const b = e.target.closest('button, canvas, a'); if (b && !player.contains(b) && !dock.contains(b)) clicked = b; }, true);
  slot = $('#slot'); dock = $('#dock'); player = $('#player');
  $('#dock_x').onclick = () => close(); $('#dock_up').onclick = () => { close(false); slot.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) close(); });
  addEventListener('scroll', () => { if (open && seen() > innerHeight * .45) close(false); }, { passive: true });
  addEventListener('resize', () => { if (open) document.body.style.paddingBottom = dock.offsetHeight + 'px'; });
  // where we are: the same day is marked in the calendar and among the bars
  addEventListener('focus-changed', e => here(e.detail)); onChange(w => { if (w === 'lang' && replay.state().f) here(replay.state().f); });
}
export function here(f) {
  $$('.here').forEach(x => x.classList.remove('here')); $(`#cal [data-d="${f.d}"]`)?.classList.add('here'); if (f.sp) $(`#sky .bar[data-i="${f.sp.i}"]`)?.classList.add('here');
}
