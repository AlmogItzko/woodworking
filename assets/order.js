/* Order options: open/closed state, shipping zones, coupons and the order summary.
   Settings: SITE.orders, SITE.shipping, SITE.coupons in site-data.js. Runs after site.js, before forms.js. */
(function () {
  'use strict';
  var SITE = window.SITE || {}, O = SITE.orders || {}, SH = SITE.shipping || {}, CP = SITE.coupons || {};
  var HE = (document.documentElement.lang || '').indexOf('he') === 0;
  var SYM = ((SITE.payments || {}).physical || {}).symbol || '₪';
  var T = HE ? {
    closedTitle: 'ההזמנות סגורות כרגע', unavailable: 'לא זמין', reopen: 'נחזור לקבל הזמנות ב-', waitlist: 'עדכנו אותי בוואטסאפ',
    zone: 'אזור משלוח', choose: 'בחרו אזור', tbd: 'מחיר יאושר מולכם', free: 'חינם', freeAbove: 'משלוח חינם בהזמנה מעל ',
    coupon: 'קוד קופון', apply: 'בדיקה', checking: 'בודק…', cpNoService: 'לא ניתן לבדוק קופון כרגע. כתבו אותו בהערות ונבדוק ידנית.',
    reasons: { notfound: 'הקוד לא נמצא.', inactive: 'הקופון אינו פעיל.', notyet: 'הקופון עדיין לא בתוקף.', expired: 'תוקף הקופון פג.', used: 'הקופון כבר נוצל עד הסוף.', min: 'הקופון תקף מהזמנה בסך ', notapplicable: 'הקופון לא חל על המוצר הזה.', error: 'לא ניתן לבדוק את הקופון כרגע.' },
    applied: 'הקופון הוחל: ', summary: 'סיכום הזמנה', size: 'מידות', item: 'מחיר', ship: 'משלוח', disc: 'הנחה', total: 'סה"כ', confirm: 'הסכום הסופי יאושר מולכם לפני התשלום.',
    priceTbd: 'לפי הזמנה', manual: 'אחרי שליחת הטופס נבדוק את הפרטים ונשלח אישור במייל עם הסכום הסופי וקישור לתשלום.', removeCp: 'הסרה'
  } : {
    closedTitle: 'Orders are closed right now', unavailable: 'Unavailable', reopen: 'We reopen on ', waitlist: 'Notify me on WhatsApp',
    zone: 'Delivery area', choose: 'Choose an area', tbd: 'price confirmed with you', free: 'free', freeAbove: 'Free delivery on orders over ',
    coupon: 'Coupon code', apply: 'Apply', checking: 'Checking…', cpNoService: 'Coupons can’t be checked right now. Add it to the notes and we’ll apply it by hand.',
    reasons: { notfound: 'Code not found.', inactive: 'This coupon is not active.', notyet: 'This coupon isn’t valid yet.', expired: 'This coupon has expired.', used: 'This coupon has been fully used.', min: 'This coupon needs an order of at least ', notapplicable: 'This coupon doesn’t apply to this item.', error: 'Couldn’t check the coupon right now.' },
    applied: 'Coupon applied: ', summary: 'Order summary', size: 'Size', item: 'Price', ship: 'Delivery', disc: 'Discount', total: 'Total', confirm: 'We confirm the final amount with you before payment.',
    priceTbd: 'on request', manual: 'After you send this, we review the details and email a confirmation with the final amount and a payment link.', removeCp: 'Remove'
  };
  function L(o, k) { return o ? (HE && o[k + '_he'] ? o[k + '_he'] : o[k]) : ''; }
  function money(n) { return SYM + Number(n).toLocaleString(HE ? 'he-IL' : 'en-US'); }
  function day(s) { var d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString(HE ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- open / closed ---------- */
  function closedState() {
    if (O.open === false) return { closed: true, until: O.closedUntil || '' };
    var t = today();
    if (O.closedFrom && O.closedUntil && t >= O.closedFrom && t <= O.closedUntil) return { closed: true, until: O.closedUntil };
    if (O.closedFrom && !O.closedUntil && t >= O.closedFrom) return { closed: true, until: '' };
    return { closed: false };
  }
  var st = closedState();
  window.ORDERS_CLOSED = st.closed;
  var waText = HE ? 'שלום! אשמח לעדכון כשההזמנות נפתחות.' : 'Hi! Please let me know when orders reopen.';
  if (st.closed && O.banner !== false) {
    var bar = document.createElement('div');
    bar.className = 'site-banner'; bar.setAttribute('role', 'status');
    bar.innerHTML = '<div class="wrap">' + esc(L(O, 'closedMessage')) + (st.until ? ' ' + esc(T.reopen + day(addDay(st.until))) + '.' : '') + '</div>';
    document.body.insertBefore(bar, document.querySelector('.site-header'));
    document.body.classList.add('has-banner');
  }
  function addDay(s) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  document.querySelectorAll('form[data-form="order"]').forEach(function (form) {
    if (st.closed) {
      form.setAttribute('data-closed', '');
      var box = document.createElement('div');
      box.className = 'closed-box';
      box.innerHTML = '<p class="closed-title">' + esc(T.closedTitle) + '</p><p>' + esc(L(O, 'closedMessage')) +
        (st.until ? ' ' + esc(T.reopen + day(addDay(st.until))) + '.' : '') + '</p><a class="btn btn-accent" data-wa="' + esc(waText) + '">' + esc(T.waitlist) + '</a>';
      form.hidden = true;
      form.parentNode.insertBefore(box, form);
      var a = box.querySelector('[data-wa]');
      a.href = 'https://wa.me/' + (SITE.whatsapp || '') + '?text=' + encodeURIComponent(waText); a.target = '_blank'; a.rel = 'noopener';
      return;
    }
    buildExtras(form);
  });
  // hide order buttons that lead to a closed form
  if (st.closed) {
    // order buttons stay in place but greyed out and inactive
    document.querySelectorAll('a[href="#order"]').forEach(function (a) {
      a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.setAttribute('role', 'link');
      a.classList.add('is-disabled'); a.textContent = T.unavailable;
    });
    document.querySelectorAll('[data-pay]').forEach(function (a) { a.hidden = true; });
  }

  /* ---------- shipping, coupon, summary ---------- */
  function buildExtras(form) {
    var slot = form.querySelector('[data-order-extras]');
    if (!slot) return;
    var price = parseFloat(form.getAttribute('data-price')); if (!(price > 0)) price = null;
    var html = '';
    if (SH.enabled) {
      var opts = (SH.zones || []).map(function (z) {
        return '<option value="' + esc(z.id) + '">' + esc(L(z, 'name')) + ' · ' + esc(z.price === null || z.price === undefined ? T.tbd : (z.price === 0 ? T.free : money(z.price))) + '</option>';
      });
      if (SH.pickup && SH.pickup.enabled) opts.push('<option value="pickup">' + esc(L(SH.pickup, 'name')) + ' · ' + esc(SH.pickup.price ? money(SH.pickup.price) : T.free) + '</option>');
      var sid = form.querySelector('[name="name"]').id.split('-')[0] + '-zone';
      html += '<div class="field full"><label for="' + sid + '">' + esc(T.zone) + ' <span aria-hidden="true" class="req">*</span></label>' +
        '<select id="' + sid + '" name="shipping_zone" required><option value="">' + esc(T.choose) + '</option>' + opts.join('') + '</select>' +
        (L(SH, 'note') || SH.freeAbove ? '<p class="notice" style="margin:6px 0 0">' + esc([L(SH, 'note'), SH.freeAbove ? T.freeAbove + money(SH.freeAbove) + '.' : ''].filter(Boolean).join(' ')) + '</p>' : '') +
        '</div><input type="hidden" name="shipping_price" value=""><input type="hidden" name="shipping_name" value="">';
    }
    var cpUrl = ((SITE.forms || {}).provider === 'sheets') && (SITE.forms.sheets || {}).url;
    if (CP.enabled && cpUrl) {
      var cid = form.querySelector('[name="name"]').id.split('-')[0] + '-coupon';
      html += '<div class="field full coupon"><label for="' + cid + '">' + esc(T.coupon) + '</label>' +
        '<div class="coupon-row"><input id="' + cid + '" name="coupon" autocomplete="off" dir="ltr" aria-describedby="' + cid + '-msg"><button type="button" class="btn btn-ghost" data-apply>' + esc(T.apply) + '</button></div>' +
        '<p class="coupon-msg" id="' + cid + '-msg" role="status"></p></div>';
    }
    html += '<div class="field full summary" data-summary aria-live="polite"></div>' +
      '<input type="hidden" name="subtotal" value="' + (price || '') + '"><input type="hidden" name="room" value="' + esc(form.getAttribute('data-room') || '') + '">';
    if (O.approval !== 'auto') html += '<p class="notice field full" style="margin:0;display:block">' + esc(T.manual) + '</p>';
    slot.outerHTML = html;

    var zoneSel = form.querySelector('[name="shipping_zone"]'), shipIn = form.querySelector('[name="shipping_price"]');
    var cpIn = form.querySelector('[name="coupon"]'), cpMsg = cpIn && document.getElementById(cpIn.getAttribute('aria-describedby'));
    var applied = null;

    function shipCost() {
      if (!zoneSel || !zoneSel.value) return undefined;
      var z = zoneSel.value === 'pickup' ? SH.pickup : (SH.zones || []).filter(function (x) { return x.id === zoneSel.value; })[0];
      if (!z || z.price === null || z.price === undefined) return null;
      if (SH.freeAbove && price && price >= SH.freeAbove) return 0;
      if (applied && applied.type === 'shipping') return 0;
      return Number(z.price);
    }
    function render() {
      var box = form.querySelector('[data-summary]'), ship = shipCost();
      if (shipIn) shipIn.value = ship === undefined || ship === null ? '' : ship;
      var shipName = form.querySelector('[name="shipping_name"]');
      if (shipName && zoneSel) shipName.value = zoneSel.value ? zoneSel.options[zoneSel.selectedIndex].text : '';
      var disc = 0;
      if (applied && price) disc = applied.type === 'percent' ? Math.round(price * applied.value / 100) : (applied.type === 'amount' ? Math.min(applied.value, price) : 0);
      var rows = [];
      if (form.getAttribute('data-size')) rows.push([T.size, form.getAttribute('data-size')]);
      rows.push([T.item, price ? money(price) : T.priceTbd]);
      if (zoneSel) rows.push([T.ship, ship === undefined ? '—' : ship === null ? T.tbd : (ship === 0 ? T.free : money(ship))]);
      if (applied) rows.push([T.disc, applied.type === 'shipping' ? T.free : (price ? '−' + money(disc) : applied.label)]);
      var known = price && (ship === 0 || ship > 0 || !zoneSel);
      rows.push([T.total, known ? money(price - disc + (ship || 0)) : '—']);
      box.innerHTML = '<p class="summary-title">' + esc(T.summary) + '</p><dl>' + rows.map(function (r, i) {
        return '<div' + (i === rows.length - 1 ? ' class="summary-total"' : '') + '><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
      }).join('') + '</dl><p class="notice" style="margin:6px 0 0">' + esc(T.confirm) + '</p>';
    }
    if (zoneSel) zoneSel.addEventListener('change', render);

    if (cpIn) {
      var btn = form.querySelector('[data-apply]');
      var check = function () {
        var code = cpIn.value.trim().toUpperCase();
        if (!code) { applied = null; cpMsg.textContent = ''; render(); return; }
        cpMsg.textContent = T.checking; cpMsg.dataset.state = '';
        var q = '?action=coupon&code=' + encodeURIComponent(code) + '&product=' + encodeURIComponent(form.getAttribute('data-product') || '') +
          '&room=' + encodeURIComponent(form.getAttribute('data-room') || '') + '&subtotal=' + encodeURIComponent(price || '');
        fetch(cpUrl + q).then(function (r) { return r.json(); }).then(function (j) {
          if (j.ok) {
            applied = { code: code, type: j.type, value: Number(j.value), label: j.label };
            cpMsg.textContent = T.applied + j.label; cpMsg.dataset.state = 'ok'; cpIn.value = code;
          } else {
            applied = null;
            cpMsg.textContent = (T.reasons[j.reason] || T.reasons.error) + (j.reason === 'min' ? money(j.min) + '.' : ''); cpMsg.dataset.state = 'error';
          }
          render();
        }).catch(function () { applied = null; cpMsg.textContent = T.cpNoService; cpMsg.dataset.state = 'error'; render(); });
      };
      btn.addEventListener('click', check);
      cpIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      cpIn.addEventListener('input', function () { if (applied) { applied = null; cpMsg.textContent = ''; render(); } });
    }
    render();
    document.addEventListener('form:sent', function () { applied = null; if (cpMsg) cpMsg.textContent = ''; render(); });
  }
})();
