/* VELO DRIVE - 404: the car drives away */
(function () {
  'use strict';
  var V = window.Velo, $ = V.$, G = V.hasGsap;
  var car = V.byId('gt') || V.fleet[0], stage = $('#nfStage'), rig = V.buildRig(car, { alt: '' });
  stage.appendChild(rig.el);
  function run() {
    if (!G || V.reduce) { gsap && gsap.set(rig.el, { x: V.dir * window.innerWidth }); return; }
    var W = window.innerWidth, w = rig.el.offsetWidth;
    gsap.killTweensOf(rig.el); gsap.set(rig.el, { x: 0 }); rig.odo = 0;
    /* a short idle, then it pulls away and accelerates off screen */
    gsap.delayedCall(1.1, function () { V.drive(rig, 0, V.dir * (W / 2 + w), { duration: 2.8, ease: 'power3.in' }); });
  }
  (rig.el.querySelector('.rig-img').decode ? rig.el.querySelector('.rig-img').decode() : Promise.resolve()).catch(function () {}).then(function () {
    if (G && !V.reduce) { var W = window.innerWidth, w = rig.el.offsetWidth; V.drive(rig, -V.dir * (W / 2 + w), 0, { duration: 2.2, ease: 'power3.out', settle: true, onDone: function () { gsap.delayedCall(0.9, function () { V.drive(rig, 0, V.dir * (W / 2 + w), { duration: 2.8, ease: 'power3.in' }); }); } }); }
  });
  $('#replay').addEventListener('click', function () {
    if (!G || V.reduce) return;
    var W = window.innerWidth, w = rig.el.offsetWidth;
    gsap.killTweensOf(rig.el);
    V.drive(rig, -V.dir * (W / 2 + w), 0, { duration: 2.2, ease: 'power3.out', settle: true, onDone: function () { gsap.delayedCall(0.9, function () { V.drive(rig, 0, V.dir * (W / 2 + w), { duration: 2.8, ease: 'power3.in' }); }); } });
  });
})();
