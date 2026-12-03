/* VELO DRIVE - contact page */
(function () {
  'use strict';
  var V = window.Velo, $ = V.$;
  $('#branches').innerHTML = window.VELO_LOCATIONS.map(function (l) { return '<div class="branch"><b>' + l.name + '</b><span>' + l.address + '</span><span>' + l.hours + '</span></div>'; }).join('');
  $('#faqList').innerHTML = V.faqHTML([
    ['How quickly will you reply?', 'Within the hour, day or night. Urgent changes to a live booking are best handled by phone.'],
    ['Do you offer corporate accounts?', 'Yes. Choose "Corporate account" above and we will set up monthly invoicing, named drivers and a dedicated contact.'],
    ['Can I change or extend my rental?', 'Yes, up to the moment of return. Extensions are charged at the original daily rate where the car is free.'],
    ['I left something in the car.', 'Tell us the booking reference and the item. We check every returned car and hold found items for 30 days.']
  ]);
  V.accordion($('#faqList'));
  var f = $('#cform');
  function bad(el, b) { el.closest('.fld').classList.toggle('has-error', b); return b; }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = bad(f.elements.name, f.elements.name.value.trim().length < 2), b = bad(f.elements.email, !/^\S+@\S+\.\S+$/.test(f.elements.email.value)), c = bad(f.elements.msg, f.elements.msg.value.trim().length < 10);
    if (a || b || c) { (f.querySelector('.has-error .inp') || {}).focus && f.querySelector('.has-error .inp').focus(); return; }
    f.reset(); var ok = $('#cok'); ok.classList.add('is-on');
    if (V.hasGsap && !V.reduce) gsap.fromTo(ok, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' });
  });
  V.reveal();
})();
