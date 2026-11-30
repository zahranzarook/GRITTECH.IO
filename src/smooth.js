// Buttery smooth scrolling for the whole site (Lenis). Native scrolling stays in charge on touch screens,
// inside anything that scrolls on its own (modals, cart, code blocks) and for anyone who prefers reduced motion.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // lerp (follow the wheel at a steady rate) feels immediate; a fixed duration made fast scrolling lag and stall.
  const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, anchors: { offset: -84 },
    prevent: node => !!node.closest?.('[data-lenis-prevent], .ui-code, .overflow-auto, .overflow-y-auto, .overflow-x-auto') });
  window.__lenis = lenis;
  const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  // Pause while a modal or the cart is open. Watches only those elements (not the whole page).
  const panels = document.querySelectorAll('.mt-modal, #cart-drawer');
  const sync = () => { [...panels].some(el => !el.classList.contains('hidden')) ? lenis.stop() : lenis.start(); };
  const mo = new MutationObserver(sync);
  panels.forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['class'] }));
}
