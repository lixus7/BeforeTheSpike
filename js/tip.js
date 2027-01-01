// One small label that follows the pointer or the keyboard focus.
const el = document.createElement('div'); el.className = 'tip'; el.hidden = true; document.body.append(el);
export function place(x, y, html) { const host = document.querySelector('dialog[open]') || document.body; if (el.parentNode !== host) host.append(el); el.innerHTML = html; el.hidden = false; const r = el.getBoundingClientRect(); el.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; el.style.top = (y - r.height - 12 < 8 ? y + 18 : y - r.height - 12) + 'px'; }
export const hide = () => { el.hidden = true; };
export function tip(root, sel, html) {
  const on = e => { const b = e.target.closest(sel); if (!b || !root.contains(b)) return hide(); const r = b.getBoundingClientRect(); place(r.left + r.width / 2, r.top, html(b)); };
  root.addEventListener('pointerover', e => e.pointerType === 'mouse' && on(e)); root.addEventListener('focusin', e => e.target.matches(':focus-visible') && on(e)); root.addEventListener('pointerleave', hide); root.addEventListener('focusout', hide);
}
addEventListener('scroll', hide, { passive: true, capture: true });
