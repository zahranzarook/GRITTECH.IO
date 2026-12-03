/* Haven Estates: mortgage calculator with a live, animated monthly payment. */
(function () {
  var H = window.Haven;
  H.initMortgage = function (defaults) {
    H.$$('[data-mortgage]').forEach(function (root) {
      var f = {}, out = {}, shown = 0, anim = null;
      ['price', 'deposit', 'term', 'rate'].forEach(function (n) { f[n] = H.$('[name="' + n + '"]', root); out[n] = H.$('[data-out="' + n + '"]', root); });
      if (defaults && defaults.price) {
        var max = +f.price.max; f.price.value = Math.min(max, Math.max(+f.price.min, Math.round(defaults.price / +f.price.step) * +f.price.step));
      }
      var payEl = H.$('[data-pay]', root), live = H.$('[data-live]', root), b1 = H.$('.b1', root), b2 = H.$('.b2', root);

      function calc() {
        var price = +f.price.value, dep = +f.deposit.value / 100, years = +f.term.value, rate = +f.rate.value / 100;
        var loan = price * (1 - dep), n = years * 12, r = rate / 12;
        var m = r === 0 ? loan / n : loan * r / (1 - Math.pow(1 + r, -n));
        return { price: price, dep: price * dep, loan: loan, m: m, total: m * n, interest: m * n - loan };
      }
      function update(announce) {
        var c = calc();
        out.price.textContent = H.money(c.price);
        out.deposit.textContent = f.deposit.value + '% (' + H.money(c.dep) + ')';
        out.term.textContent = f.term.value + ' years';
        out.rate.textContent = (+f.rate.value).toFixed(1) + '%';
        ['price', 'deposit', 'term', 'rate'].forEach(function (n) { H.setRange(f[n]); });
        if (anim) anim.cancel();
        anim = H.tween(shown, c.m, 650, function (v) { shown = v; payEl.firstChild.nodeValue = H.money(v); });
        b1.style.inlineSize = (c.loan / c.total * 100) + '%'; b2.style.inlineSize = (c.interest / c.total * 100) + '%';
        H.$('[data-loan]', root).textContent = H.money(c.loan);
        H.$('[data-interest]', root).textContent = H.money(c.interest);
        H.$('[data-total]', root).textContent = H.money(c.total);
        if (announce) live.textContent = 'Estimated monthly payment ' + H.money(c.m);
      }
      Object.keys(f).forEach(function (k) {
        f[k].addEventListener('input', function () { update(false); });
        f[k].addEventListener('change', function () { update(true); });
      });
      update(false);
    });
  };
})();
