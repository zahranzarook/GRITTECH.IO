// Buttery smooth scrolling for the whole site (Lenis). Native scrolling stays in charge on touch screens,
// inside modals/drawers (data-lenis-prevent) and for anyone who prefers reduced motion.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const lenis = new Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4), anchors: { offset: -84 }, smoothWheel: true,
    // anything that scrolls on its own (code blocks, lists, modals) keeps native scrolling
    prevent: node => !!node.closest?.('[data-lenis-prevent], .ui-code, .overflow-auto, .overflow-y-auto, .overflow-x-auto') });
  window.__lenis = lenis;
  const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  // Pause while a modal or the cart is open so the page behind stays put.
  new MutationObserver(() => {
    const open = document.querySelector('.mt-modal:not(.hidden), #cart-drawer:not(.hidden)');
    open ? lenis.stop() : lenis.start();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
