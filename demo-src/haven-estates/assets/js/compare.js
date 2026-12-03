/* Haven Estates: before/after (day/night) image compare slider. Drag, tap or use arrow keys. */
(function () {
  var H = window.Haven;
  H.initCompare = function () {
    H.$$('.compare').forEach(function (box) {
      if (box._ready) return; box._ready = true;
      var handle = H.$('.compare__handle', box), pos = 50, dragging = false, touched = false;
      function set(p) {
        pos = Math.max(0, Math.min(100, p));
        box.style.setProperty('--pos', pos + '%');
        handle.setAttribute('aria-valuenow', Math.round(pos));
      }
      function fromEvent(e) { var r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }
      box.addEventListener('pointerdown', function (e) { dragging = touched = true; box.setPointerCapture(e.pointerId); fromEvent(e); handle.focus({ preventScroll: true }); });
      box.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
      ['pointerup', 'pointercancel'].forEach(function (t) { box.addEventListener(t, function () { dragging = false; }); });
      handle.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 10 : 3;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(pos - step); touched = true; }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(pos + step); touched = true; }
        else if (e.key === 'Home') { e.preventDefault(); set(0); } else if (e.key === 'End') { e.preventDefault(); set(100); }
      });
      set(50);
      /* One gentle hint the first time it scrolls into view */
      if (!H.reduced && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (en) {
          if (!en[0].isIntersecting) return; io.disconnect();
          H.tween(50, 28, 900, function (v) { if (!touched) set(v); });
          setTimeout(function () { H.tween(28, 50, 1100, function (v) { if (!touched) set(v); }); }, 1100);
        }, { threshold: .6 });
        io.observe(box);
      }
    });
  };
})();
