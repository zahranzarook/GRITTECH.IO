/* Lacquerie: booking widget (front-end demo). Service, stylist, date, time, details. */
(function () {
  var L = window.Lacq, $ = L.$, $$ = L.$$;
  var SERVICES = [
    { id: 'classic', name: 'Classic manicure', price: 38, min: 45 }, { id: 'gel', name: 'Gel manicure', price: 55, min: 60 },
    { id: 'art', name: 'Nail art set', price: 78, min: 90 }, { id: 'ext', name: 'Sculpted extensions', price: 95, min: 120 },
    { id: 'pedi', name: 'Spa pedicure', price: 70, min: 75 }, { id: 'ritual', name: 'The full ritual (mani, pedi, massage)', price: 130, min: 150 },
    { id: 'custom', name: 'My custom set', price: 0, min: 0 }
  ];
  var STYLISTS = ['Any available stylist', 'Amara', 'Lena', 'Marta', 'Noor'];
  var TIMES = ['10:00', '11:00', '12:15', '13:30', '14:30', '15:45', '17:00', '18:15'];
  var st = { service: 'gel', stylist: 0, day: null, time: null };
  L.bookState = st;

  function days() {
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (var i = 1; out.length < 14; i++) { var x = new Date(d); x.setDate(d.getDate() + i); out.push(x); }
    return out;
  }
  var DAYS = days();
  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function open(d) { return d.getDay() !== 0; }
  function free(d, time) { var r = L.rng(d.getDate() * 131 + d.getMonth() * 17 + TIMES.indexOf(time) * 7 + st.stylist * 29 + 5); return r() > .32; }
  function svc() { return SERVICES.filter(function (s) { return s.id === st.service; })[0]; }
  function fmtDay(d) { return d.toLocaleDateString(document.documentElement.lang || 'en', { weekday: 'long', day: 'numeric', month: 'long' }); }

  function ticket() {
    var s = svc(), custom = s.id === 'custom' && L.booking, price = custom ? L.booking.price : s.price, min = custom ? L.booking.minutes : s.min;
    var name = custom ? 'Custom set: ' + L.booking.shape + ', ' + L.booking.length + ', ' + L.booking.finish : s.name;
    if (s.id === 'custom' && !L.booking) { name = 'Custom set (build one above)'; price = 0; min = 0; }
    $('[data-t-service]').textContent = name;
    $('[data-t-stylist]').textContent = STYLISTS[st.stylist];
    $('[data-t-when]').textContent = st.day != null && st.time ? fmtDay(DAYS[st.day]) + ', ' + st.time : 'Choose a day and time';
    $('[data-t-shade]').innerHTML = '<i class="dot-sw"></i>' + L.state.shade.name;
    $('[data-t-time]').textContent = min ? min + ' min' : '-';
    $('[data-t-total]').textContent = price ? L.money(price) : '-';
  }

  function renderDays() {
    $('[data-days]').innerHTML = DAYS.map(function (d, i) {
      var wd = d.toLocaleDateString(document.documentElement.lang || 'en', { weekday: 'short' }), mo = d.toLocaleDateString(document.documentElement.lang || 'en', { month: 'short' });
      return '<button class="day" type="button" data-day="' + i + '" aria-pressed="' + (st.day === i) + '"' + (open(d) ? '' : ' disabled') + ' aria-label="' + fmtDay(d) + (open(d) ? '' : ', closed') + '"><small>' + wd + '</small><b>' + d.getDate() + '</b><small>' + mo + '</small></button>';
    }).join('');
  }
  function renderSlots() {
    var box = $('[data-slots]');
    if (st.day == null) { box.innerHTML = '<p class="muted small">Pick a day to see free times.</p>'; return; }
    var d = DAYS[st.day];
    box.innerHTML = '<div class="slots" role="group" aria-label="Available times">' + TIMES.map(function (t) {
      return '<button class="slot" type="button" data-time="' + t + '" aria-pressed="' + (st.time === t) + '"' + (free(d, t) ? '' : ' disabled') + '>' + t + '</button>';
    }).join('') + '</div>';
  }

  L.initBooking = function () {
    var form = $('[data-book]'); if (!form) return;
    var sSel = $('[name="service"]', form), tSel = $('[name="stylist"]', form);
    sSel.innerHTML = SERVICES.map(function (s) { return '<option value="' + s.id + '">' + s.name + (s.price ? ' (' + L.money(s.price) + ')' : '') + '</option>'; }).join('');
    tSel.innerHTML = STYLISTS.map(function (n, i) { return '<option value="' + i + '">' + n + '</option>'; }).join('');
    sSel.value = st.service;
    sSel.addEventListener('change', function () { st.service = sSel.value; ticket(); });
    tSel.addEventListener('change', function () { st.stylist = +tSel.value; if (st.time && st.day != null && !free(DAYS[st.day], st.time)) st.time = null; renderSlots(); ticket(); });
    $('[data-days]').addEventListener('click', function (e) {
      var b = e.target.closest('.day'); if (!b || b.disabled) return;
      st.day = +b.dataset.day; st.time = null; renderDays(); renderSlots(); ticket(); $('[data-when-err]').hidden = true;
    });
    $('[data-slots]').addEventListener('click', function (e) {
      var b = e.target.closest('.slot'); if (!b || b.disabled) return;
      st.time = b.dataset.time; renderSlots(); ticket(); $('[data-when-err]').hidden = true;
    });
    form._extra = function () {
      if (st.day != null && st.time) return true;
      var e = $('[data-when-err]'); e.hidden = false; e.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false;
    };
    form.addEventListener('lacq:done', function () { var s = $('[data-done-when]'); if (s) s.textContent = $('[data-t-when]').textContent; });
    document.addEventListener('lacq:set', function () { st.service = 'custom'; sSel.value = 'custom'; ticket(); });
    document.addEventListener('lacq:stylist', function (e) { st.stylist = e.detail; tSel.value = e.detail; if (st.time && st.day != null && !free(DAYS[st.day], st.time)) st.time = null; renderSlots(); ticket(); });
    $$('[data-service]').forEach(function (a) { a.addEventListener('click', function () { st.service = a.dataset.service; sSel.value = st.service; ticket(); }); });
    L.on(ticket); renderDays(); renderSlots(); ticket();
  };
})();
