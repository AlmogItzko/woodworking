/* Order options: open/closed state, shipping zones, coupons and the order summary.
   Settings: SITE.orders, SITE.shipping, SITE.coupons in site-data.js. Runs after site.js, before forms.js. */
(function () {
  'use strict';
  var SITE = window.SITE || {}, O = SITE.orders || {}, SH = SITE.shipping || {}, CP = SITE.coupons || {}, AS = SITE.assembly || {};
  var HE = (document.documentElement.lang || '').indexOf('he') === 0;
  var SYM = ((SITE.payments || {}).physical || {}).symbol || '₪';
  var T = HE ? {
    closedTitle: 'ההזמנות סגורות כרגע', unavailable: 'לא זמין', reopen: 'נחזור לקבל הזמנות ב-', waitlist: 'עדכנו אותי בוואטסאפ',
    zone: 'אזור משלוח', choose: 'בחרו אזור', qty: 'כמות', qtyPlus: 'הוספת יחידה', qtyMinus: 'הורדת יחידה', qtyMax: 'אפשר להזמין עד {n} יחידות. ליותר כתבו לנו בוואטסאפ.', qtyStock: 'מהמלאי יש יחידה אחת. ליותר בחרו רהיט חדש.', qtyUnits: ' יחידות', qtyEach: ' ליחידה', how: 'איך תרצו לקבל את ההזמנה?', deliver: 'משלוח עד הבית', pickup: 'איסוף עצמי מהסדנה', asm: 'הרכבה אצלכם בבית', asmFree: 'כלולה', asmNoPickup: 'הרכבה זמינה רק עם משלוח.', asmNoZone: 'הרכבה לא זמינה כרגע באזור הזה.', kit: 'מחיר', asmRow: 'הרכבה', finish: 'גימור', layers: 'שכבות', color: 'גוון (קוד או שם מהמניפה)', colorRow: 'גוון', colorHelp: 'לא חובה. אפשר גם לבחור מולנו אחרי ההזמנה. ', colorFan: 'למניפת הגוונים', colorPick: 'גוון', colorHelpReq: 'חובה. כתבו את הקוד או השם של הגוון מהמניפה. ', colorFanBtn: 'מניפת צבעים', colorLater: 'בחר גוון', newTab: ' (נפתח בחלון חדש)', layer1: 'שכבה אחת', layer2: '2 שכבות', plusFin: ' + גימור', incl: 'כלול', layer2Row: 'שכבה שנייה', pickupRow: 'איסוף עצמי', tbd: 'מחיר יאושר מולכם', free: 'חינם', freeAbove: 'משלוח חינם בהזמנה מעל ',
    coupon: 'קוד קופון', apply: 'בדיקה', checking: 'בודק…', cpNoService: 'לא ניתן לבדוק קופון כרגע. כתבו אותו בהערות ונבדוק ידנית.',
    reasons: { notfound: 'הקוד לא נמצא.', inactive: 'הקופון אינו פעיל.', notyet: 'הקופון עדיין לא בתוקף.', expired: 'תוקף הקופון פג.', used: 'אזל מלאי הקופון.', limit: 'יותר מדי ניסיונות. נסו שוב בעוד שעה.', min: 'הקופון תקף מהזמנה בסך ', notapplicable: 'הקופון לא חל על המוצר הזה.', error: 'לא ניתן לבדוק את הקופון כרגע.' },
    applied: 'הקופון הוחל: ', summary: 'סיכום הזמנה', size: 'מידות', item: 'מחיר', ship: 'משלוח', disc: 'הנחה', total: 'סה"כ', confirm: 'הסכום הסופי יאושר מולכם לפני התשלום.',
    priceTbd: 'לפי הזמנה', manual: 'אחרי שליחת הטופס נבדוק את הפרטים ונשלח אישור במייל עם הסכום הסופי וקישור לתשלום.', removeCp: 'הסרה', stockQ: 'איזה רהיט תרצו?', stockYes: 'הרהיט המוכן מהסדנה', stockNew: 'רהיט חדש שנבנה בשבילכם', weeks: ' שבועות', stockRow: 'סוג', stockRowYes: 'מהמלאי', stockRowNew: 'ייצור חדש', onlyFor: 'הוא חל על: '
  } : {
    closedTitle: 'Orders are closed right now', unavailable: 'Unavailable', reopen: 'We reopen on ', waitlist: 'Notify me on WhatsApp',
    zone: 'Delivery area', choose: 'Choose an area', qty: 'Quantity', qtyPlus: 'Add one', qtyMinus: 'Remove one', qtyMax: 'You can order up to {n}. For more, message us on WhatsApp.', qtyStock: 'There is one piece in stock. For more, choose a new one.', qtyUnits: ' items', qtyEach: ' each', how: 'How would you like to get it?', deliver: 'Delivery to your home', pickup: 'Pickup from the workshop', asm: 'Assembly at your home', asmFree: 'included', asmNoPickup: 'Assembly is available with delivery only.', asmNoZone: 'Assembly isn’t available in this area yet.', kit: 'Price', asmRow: 'Assembly', finish: 'Finish', layers: 'Coats', color: 'Colour (code or name from the colour chart)', colorRow: 'Colour', colorHelp: 'Optional. You can also choose with us after ordering. ', colorFan: 'See the colour chart', colorPick: 'Colour', colorHelpReq: 'Required. Type the colour code or name from the colour chart. ', colorFanBtn: 'Colour chart', colorLater: 'Choose a colour', newTab: ' (opens in a new tab)', layer1: 'One coat', layer2: 'Two coats', plusFin: ' + finish', incl: 'included', layer2Row: 'Second coat', pickupRow: 'Pickup', tbd: 'price confirmed with you', free: 'free', freeAbove: 'Free delivery on orders over ',
    coupon: 'Coupon code', apply: 'Apply', checking: 'Checking…', cpNoService: 'Coupons can’t be checked right now. Add it to the notes and we’ll apply it by hand.',
    reasons: { notfound: 'Code not found.', inactive: 'This coupon is not active.', notyet: 'This coupon isn’t valid yet.', expired: 'This coupon has expired.', used: 'This coupon has run out.', limit: 'Too many tries. Please try again in an hour.', min: 'This coupon needs an order of at least ', notapplicable: 'This coupon doesn’t apply to this item.', error: 'Couldn’t check the coupon right now.' },
    applied: 'Coupon applied: ', summary: 'Order summary', size: 'Size', item: 'Price', ship: 'Delivery', disc: 'Discount', total: 'Total', confirm: 'We confirm the final amount with you before payment.',
    priceTbd: 'on request', manual: 'After you send this, we review the details and email a confirmation with the final amount and a payment link.', removeCp: 'Remove', stockQ: 'Which piece would you like?', stockYes: 'The finished piece from the workshop', stockNew: 'A new one built for you', weeks: ' weeks', stockRow: 'Type', stockRowYes: 'from stock', stockRowNew: 'made new', onlyFor: 'It applies to: '
  };
  function L(o, k) { return o ? (HE && o[k + '_he'] ? o[k + '_he'] : o[k]) : ''; }
  // 'outdoor,dining' → 'מרפסת וגינה, פינת אוכל ושבת' (category names from SHOP.rooms in site-data.js, in the page language)
  function roomNames(ids) { return String(ids || '').split(',').map(function (id) { var r = ((window.SHOP || {}).rooms || []).filter(function (x) { return x.id === id.trim(); })[0]; return r ? L(r, 'name') : ''; }).filter(Boolean).join(', '); }
  // colour chart for a finish: SITE.finishFans = [{ match: 'אטום', url: '…', colors: [{ he, en, code }] }] (matched in the Hebrew or English finish name)
  function fanFor(f) {
    var list = SITE.finishFans || [], n = (f.name_he || '') + ' ' + (f.name || '');
    for (var i = 0; i < list.length; i++) if (list[i].match && list[i].url && n.indexOf(list[i].match) !== -1 && /^https:\/\//.test(list[i].url)) return list[i];
    return null;
  }
  // value saved in the Sheet is always Hebrew + code ('אגוז A534'); the option text follows the page language
  function colVal(c) { return (c.he || c.en || '') + (c.code ? ' ' + c.code : ''); }
  function colTxt(c) { return (HE ? c.he || c.en : c.en || c.he) + (c.code ? ' (' + c.code + ')' : ''); }
  function pickupWhere() { var p = window.shoreshPickup ? window.shoreshPickup() : {}; return p.city ? (HE ? ' ב' : ' in ') + p.city : ''; }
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
      a.href = window.shoreshWa ? window.shoreshWa(waText) : 'https://wa.me/' + (SITE.whatsapp || '') + '?text=' + encodeURIComponent(waText); a.target = '_blank'; a.rel = 'noopener';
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
    var idp = form.querySelector('[name="name"]').id.split('-')[0];
    var asmPrice = form.hasAttribute('data-assembly') && AS.enabled !== false ? Number(form.getAttribute('data-assembly')) : null;
    // quantity: − [n] + (1 … SITE.orders.maxQuantity, default 10). Price, assembly and finish are per item; delivery once.
    var maxQ = Math.max(1, Math.floor(Number(O.maxQuantity) || 10));
    html += '<div class="field full qty-field" data-qty-field><label for="' + idp + '-qty">' + esc(T.qty) + '</label>' +
      '<div class="qty-stepper"><button type="button" class="qty-btn" data-qty="-1" aria-label="' + esc(T.qtyMinus) + '" aria-controls="' + idp + '-qty">−</button>' +
      '<input id="' + idp + '-qty" name="quantity" type="number" inputmode="numeric" min="1" max="' + maxQ + '" step="1" value="1" aria-describedby="' + idp + '-qty-msg">' +
      '<button type="button" class="qty-btn" data-qty="1" aria-label="' + esc(T.qtyPlus) + '" aria-controls="' + idp + '-qty">+</button></div>' +
      '<p class="notice" id="' + idp + '-qty-msg" role="status" style="margin:6px 0 0" hidden></p></div>';
    // finish choice: two dropdowns side by side, finish + number of coats (1 or 2)
    var fins = []; try { fins = JSON.parse(form.getAttribute('data-finishes') || '[]') || []; } catch (e) { fins = []; }
    var l2 = form.hasAttribute('data-layer2') ? Number(form.getAttribute('data-layer2')) : null; if (isNaN(l2)) l2 = null;
    var known = function (v) { return v !== null && v !== undefined && v !== '' && !isNaN(Number(v)); };
    var iso = function (t) { return '\u2066' + t + '\u2069'; };   // keeps '+₪150' in order inside Hebrew option text
    var plusTxt = function (v) { return known(v) ? ' · ' + iso(Number(v) ? '+' + money(Number(v)) : T.incl) : ''; };
    var fkey = function (f, i) { return f.key || 'abc'.charAt(i); };
    // perCoat (Sheet: one finish list + 'מחיר לשכבה'): the price sits on the coats choice (1 coat = price, 2 coats = twice), not on each finish
    var perCoat = form.hasAttribute('data-per-coat');
    if (fins.length) html += '<div class="field full finish-row" data-finish-field>' +
      '<div class="finish-col"><label for="' + idp + '-finish">' + esc(T.finish) + '</label><select id="' + idp + '-finish" name="finish">' + fins.map(function (f, i) {
        return '<option value="' + esc(fkey(f, i)) + '">' + esc(L(f, 'name') + (perCoat ? '' : plusTxt(f.price))) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="finish-col"><label for="' + idp + '-layers">' + esc(T.layers) + '</label><select id="' + idp + '-layers" name="layers">' +
      '<option value="1">' + esc(T.layer1 + (perCoat ? plusTxt(l2) : '')) + '</option><option value="2">' + esc(T.layer2 + (l2 === null ? '' : plusTxt(perCoat ? 2 * l2 : l2))) + '</option></select></div>' +
      '</div>' +
      // colour from the maker's colour chart, for finishes that have one (SITE.finishFans: solid / semi-transparent)
      '<div class="field full" data-color-field hidden><label for="' + idp + '-color">' + esc(T.color) + '</label>' +
      '<input id="' + idp + '-color" name="finish_color" type="text" maxlength="60" autocomplete="off" aria-describedby="' + idp + '-color-help" disabled>' +
      '<select id="' + idp + '-colorsel" name="finish_color" aria-describedby="' + idp + '-color-help" hidden disabled></select>' +
      '<p class="notice" id="' + idp + '-color-help" style="margin:6px 0 0"><span data-color-help-text>' + esc(T.colorHelp) + '</span><a data-color-fan href="#" target="_blank" rel="noopener">' + esc(T.colorFan) + '<span class="sr-only">' + esc(T.newTab) + '</span></a></p>' +
      // chart without a dropdown (solid colour): the chart is a button under the box
      '<a class="btn btn-ghost color-fan-btn" data-color-btn href="#" target="_blank" rel="noopener" hidden>' + esc(T.colorFanBtn) + '<span class="sr-only">' + esc(T.newTab) + '</span></a></div>' +
      '<input type="hidden" name="finish_name" value=""><input type="hidden" name="finish_price" value=""><input type="hidden" name="layer_price" value=""><input type="hidden" name="finish_extra" value="">';
    // a piece that is also in stock ('מוכן במלאי'): take the finished one, or have a new one made
    if (form.hasAttribute('data-ready')) {
      var lead = form.getAttribute('data-lead') || '', rn = form.getAttribute('data-ready-note') || '';
      html += '<fieldset class="field full choice" data-stock-field><legend>' + esc(T.stockQ) + '</legend>' +
        '<label><input type="radio" name="stock" value="stock" checked> ' + esc(T.stockYes + (rn ? ' · ' + rn : '')) + '</label>' +
        '<label><input type="radio" name="stock" value="new"> ' + esc(T.stockNew + (lead ? ' · ' + lead + T.weeks : '')) + '</label></fieldset>';
    }
    if (SH.enabled) {
      var pick = SH.pickup && SH.pickup.enabled;
      var opts = (SH.zones || []).map(function (z) {
        return '<option value="' + esc(z.id) + '">' + esc(L(z, 'name')) + ' · ' + esc(z.price === null || z.price === undefined ? T.tbd : (z.price === 0 ? T.free : money(z.price))) + '</option>';
      });
      if (pick) html += '<fieldset class="field full choice"><legend>' + esc(T.how) + '</legend>' +
        '<label><input type="radio" name="delivery" value="delivery" checked> ' + esc(T.deliver) + '</label>' +
        '<label><input type="radio" name="delivery" value="pickup"> ' + esc(T.pickup + pickupWhere()) + ' · ' + esc(SH.pickup.price ? money(SH.pickup.price) : T.free) + '</label></fieldset>';
      else html += '<input type="hidden" name="delivery" value="delivery">';
      html += '<div class="field full" data-zone-field><label for="' + idp + '-zone">' + esc(T.zone) + ' <span aria-hidden="true" class="req">*</span></label>' +
        '<select id="' + idp + '-zone" data-zone required><option value="">' + esc(T.choose) + '</option>' + opts.join('') + '</select>' +
        (L(SH, 'note') || SH.freeAbove ? '<p class="notice" style="margin:6px 0 0">' + esc([L(SH, 'note'), SH.freeAbove ? T.freeAbove + money(SH.freeAbove) + '.' : ''].filter(Boolean).join(' ')) + '</p>' : '') +
        '</div><input type="hidden" name="shipping_zone" value=""><input type="hidden" name="shipping_price" value=""><input type="hidden" name="shipping_name" value="">';
    }
    if (asmPrice !== null && !isNaN(asmPrice)) {
      html += '<div class="field full check-field" data-asm-field><label><input type="checkbox" id="' + idp + '-asm" name="assembly" value="yes" aria-describedby="' + idp + '-asm-msg"> <span>' +
        esc(T.asm) + ' · ' + '<bdi dir="ltr">' + esc(asmPrice ? '+' + money(asmPrice) : T.asmFree) + '</bdi></span></label><p class="notice" id="' + idp + '-asm-msg" style="margin:4px 0 0" hidden></p></div>' +
        '<input type="hidden" name="assembly_price" value="">';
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

    var zoneSel = form.querySelector('[data-zone]'), zoneField = form.querySelector('[data-zone-field]'), zoneIn = form.querySelector('[name="shipping_zone"]');
    var shipIn = form.querySelector('[name="shipping_price"]'), asmBox = form.querySelector('[name="assembly"]'), asmIn = form.querySelector('[name="assembly_price"]');
    var asmMsg = asmBox && document.getElementById(asmBox.getAttribute('aria-describedby'));
    function isPickup() { var r = form.querySelector('[name="delivery"]:checked'); return !!r && r.value === 'pickup'; }
    function zoneId() { return isPickup() ? 'pickup' : (zoneSel ? zoneSel.value : ''); }
    function asmAllowed() {
      if (isPickup()) return T.asmNoPickup;
      var z = AS.zones; if (z && z.length && zoneSel && zoneSel.value && z.indexOf(zoneSel.value) === -1) return T.asmNoZone;
      return '';
    }
    var cpIn = form.querySelector('[name="coupon"]'), cpMsg = cpIn && document.getElementById(cpIn.getAttribute('aria-describedby'));
    var applied = null;

    function shipCost() {
      var id = zoneId();
      if (!id) return undefined;
      var z = id === 'pickup' ? SH.pickup : (SH.zones || []).filter(function (x) { return x.id === id; })[0];
      if (!z || z.price === null || z.price === undefined) return null;
      if (SH.freeAbove && price && price * qty() >= SH.freeAbove) return 0;
      if (applied && applied.type === 'shipping') return 0;
      return Number(z.price);
    }
    var qIn = form.querySelector('[name="quantity"]'), qMsg = qIn && document.getElementById(qIn.getAttribute('aria-describedby'));
    function qtyLimit() { return form.querySelector('[name="stock"][value="stock"]:checked') ? 1 : maxQ; }
    function qtyTooMany(lim) { return lim === 1 && maxQ > 1 ? T.qtyStock : T.qtyMax.replace('{n}', lim); }
    var qNote = '';   // why a typed number was lowered; stays until the quantity is changed again
    // reads the box, keeps it inside 1…limit, updates the buttons and the message
    function qty(msg) {
      if (!qIn) return 1;
      var lim = qtyLimit(), raw = Math.floor(Number(qIn.value)), q = Math.max(1, Math.min(lim, raw || 1));
      if (String(qIn.value) !== String(q) && document.activeElement !== qIn) qIn.value = q;
      qIn.max = lim;
      form.querySelector('[data-qty="-1"]').disabled = q <= 1;
      form.querySelector('[data-qty="1"]').disabled = q >= lim;
      if (raw > lim) qNote = qtyTooMany(lim);   // e.g. 3 typed, then 'from stock' chosen → 1 + why
      var why = msg || qNote;
      if (qMsg) { qMsg.textContent = why; qMsg.hidden = !why; }
      return q;
    }
    function render() {
      var pk = isPickup(), q = qty();
      if (zoneField) { zoneField.hidden = pk; if (pk) zoneSel.removeAttribute('required'); else zoneSel.setAttribute('required', ''); }
      if (zoneIn) zoneIn.value = zoneId();
      var box = form.querySelector('[data-summary]'), ship = shipCost();
      if (shipIn) shipIn.value = ship === undefined || ship === null ? '' : ship;
      var shipName = form.querySelector('[name="shipping_name"]');
      if (shipName) shipName.value = pk ? L(SH.pickup, 'name') : (zoneSel && zoneSel.value ? L((SH.zones || []).filter(function (x) { return x.id === zoneSel.value; })[0], 'name') : '');
      var asm = 0;
      if (asmBox) {
        var why = asmAllowed();
        asmBox.disabled = !!why; if (why) asmBox.checked = false;
        asmMsg.textContent = why; asmMsg.hidden = !why;
        asm = asmBox.checked ? asmPrice * q : 0;
        asmIn.value = asmBox.checked ? asmPrice : '';
      }
      var fin = null, finX = 0, two = false, finTbd = false;
      // the finished piece from stock already has its finish: no finish choice
      var fromStock = !!form.querySelector('[name="stock"][value="stock"]:checked'), ff = form.querySelector('[data-finish-field]');
      if (ff) { ff.hidden = fromStock; ff.querySelectorAll('select').forEach(function (s) { s.disabled = fromStock; }); }
      if (fromStock && fins.length) ['finish_name', 'finish_price', 'layer_price'].forEach(function (n) { var h = form.querySelector('[name="' + n + '"]'); if (h) h.value = ''; });
      if (fins.length && !fromStock) {
        var fsel = form.querySelector('[name="finish"]'), fk = fsel ? fsel.value : '';
        fin = fins.filter(function (f, i) { return fkey(f, i) === fk; })[0] || fins[0];
        if (known(fin.price)) finX += Number(fin.price); else finTbd = true;
        form.querySelector('[name="finish_name"]').value = fin.name_he || fin.name;
        form.querySelector('[name="finish_price"]').value = known(fin.price) ? Number(fin.price) : '';
        var lsel = form.querySelector('[name="layers"]'); two = !!lsel && lsel.value === '2';
        if (two && l2 !== null) finX += l2;
        if (two && l2 === null) finTbd = true;
        form.querySelector('[name="layer_price"]').value = two && l2 !== null ? l2 : '';
      }
      var cf = form.querySelector('[data-color-field]'), fan = fin ? fanFor(fin) : null, colour = '';
      if (cf) {
        var cIn = cf.querySelector('input'), cSel = cf.querySelector('select'), cols = fan && Array.isArray(fan.colors) && fan.colors.length ? fan.colors : null;
        cf.hidden = !fan; cIn.disabled = !fan || !!cols; cIn.hidden = !!cols; cSel.disabled = !cols; cSel.hidden = !cols;
        cf.querySelector('label').htmlFor = cols ? cSel.id : cIn.id;
        var need = !!(fan && !cols && fan.required), lab = cf.querySelector('label');
        lab.textContent = cols ? T.colorPick : T.color;
        if (need) lab.insertAdjacentHTML('beforeend', ' <span aria-hidden="true" class="req">*</span>');
        cIn.required = need;
        cf.querySelector('[data-color-help-text]').textContent = need ? T.colorHelpReq : T.colorHelp;
        // a 'required' error left on the text box when it is switched off: hide it
        if (!need && cIn.getAttribute('aria-invalid')) { cIn.removeAttribute('aria-invalid'); var er = document.getElementById(cIn.id + '-err'); if (er) { er.hidden = true; er.textContent = ''; } cIn.setAttribute('aria-describedby', idp + '-color-help'); }
        if (cols && cSel.getAttribute('data-for') !== fan.match) {   // fill the list once per chart (keeps the choice while other fields change)
          cSel.innerHTML = '<option value="">' + esc(T.colorLater) + '</option>' + cols.map(function (c) { return '<option value="' + esc(colVal(c)) + '">' + esc(colTxt(c)) + '</option>'; }).join('');
          cSel.setAttribute('data-for', fan.match);
        }
        if (fan) {
          cf.querySelector('[data-color-fan]').href = fan.url;
          var cBtn = cf.querySelector('[data-color-btn]'); cBtn.href = fan.url; cBtn.hidden = !!cols;
          cf.querySelector('[data-color-fan]').hidden = !cols;
          if (cols) { var o = cSel.options[cSel.selectedIndex]; colour = cSel.value ? o.textContent : ''; }
          else colour = cIn.value.trim();
        }
      }
      var fx = form.querySelector('[name="finish_extra"]'); if (fx) fx.value = finX;   // per item (the Sheet multiplies by the quantity)
      finX = finX * q;
      var sub = price ? price * q : 0;
      var disc = 0;
      if (applied && price) disc = applied.type === 'percent' ? Math.round(sub * applied.value / 100) : (applied.type === 'amount' ? Math.min(applied.value, sub) : 0);
      var rows = [];
      if (form.getAttribute('data-size')) rows.push([T.size, form.getAttribute('data-size')]);
      var stk = form.querySelector('[name="stock"]:checked'); if (stk) rows.push([T.stockRow, stk.value === 'stock' ? T.stockRowYes : T.stockRowNew]);
      rows.push([(asmBox ? T.kit : T.item) + (q > 1 ? ' · ' + q + T.qtyUnits : ''), price ? money(sub) + (q > 1 ? ' (' + money(price) + T.qtyEach + ')' : '') : T.priceTbd]);
      if (asmBox && asmBox.checked) rows.push([T.asmRow, asm ? money(asm) : T.asmFree]);
      if (fin && perCoat) {
        var nc = two ? 2 : 1, tot = known(fin.price) ? Number(fin.price) * nc * q : null;
        rows.push([T.finish + ': ' + L(fin, 'name') + (colour ? ' · ' + T.colorRow + ' ' + colour : '') + ' · ' + (two ? T.layer2 : T.layer1), tot === null ? T.tbd : tot ? money(tot) : T.incl]);
      } else {
        if (fin) rows.push([T.finish + ': ' + L(fin, 'name') + (colour ? ' · ' + T.colorRow + ' ' + colour : ''), !known(fin.price) ? T.tbd : Number(fin.price) ? money(Number(fin.price) * q) : T.incl]);
        if (two) rows.push([T.layer2Row, l2 === null ? T.tbd : l2 ? money(l2 * q) : T.incl]);
      }
      if (zoneSel) rows.push([pk ? T.pickupRow : T.ship, ship === undefined ? '—' : ship === null ? T.tbd : (ship === 0 ? T.free : money(ship))]);
      if (applied) rows.push([T.disc, applied.type === 'shipping' ? T.free : (price ? '−' + money(disc) : applied.label)]);
      var sure = price && (ship === 0 || ship > 0 || !zoneSel);
      rows.push([T.total, sure ? money(sub - disc + asm + finX + (ship || 0)) + (finTbd ? T.plusFin : '') : '—']);
      box.innerHTML = '<p class="summary-title">' + esc(T.summary) + '</p><dl>' + rows.map(function (r, i) {
        return '<div' + (i === rows.length - 1 ? ' class="summary-total"' : '') + '><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
      }).join('') + '</dl><p class="notice" style="margin:6px 0 0">' + esc(T.confirm) + '</p>';
    }
    if (qIn) {
      form.querySelectorAll('[data-qty]').forEach(function (b) {
        b.addEventListener('click', function () { qNote = ''; qIn.value = Math.max(1, Math.min(qtyLimit(), (Math.floor(Number(qIn.value)) || 1) + Number(b.getAttribute('data-qty')))); render(); });
      });
      qIn.addEventListener('input', function () { qNote = ''; render(); });
      // a number above the limit is lowered, and the message saying why stays visible
      var qFix = function () { var lim = qtyLimit(); qNote = Math.floor(Number(qIn.value)) > lim ? qtyTooMany(lim) : ''; qIn.value = qty(); render(); };
      qIn.addEventListener('change', qFix);
      // Enter in the quantity box only applies the number (it doesn't send the order with a quantity the customer didn't see)
      qIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); qFix(); } });
    }
    if (zoneSel) zoneSel.addEventListener('change', render);
    form.querySelectorAll('[name="delivery"]').forEach(function (r) { r.addEventListener('change', render); });
    if (asmBox) asmBox.addEventListener('change', render);
    form.querySelectorAll('[name="finish_color"]').forEach(function (c) { c.addEventListener(c.tagName === 'SELECT' ? 'change' : 'input', render); });
    form.querySelectorAll('[name="finish"],[name="layers"],[name="stock"]').forEach(function (r) { r.addEventListener('change', function () { if (r.name === 'stock') qNote = ''; render(); }); });

    if (cpIn) {
      var btn = form.querySelector('[data-apply]');
      var check = function () {
        var code = cpIn.value.trim().toUpperCase();
        if (!code) { applied = null; cpMsg.textContent = ''; render(); return; }
        if (btn.getAttribute('aria-busy') === 'true') return;
        cpMsg.textContent = T.checking; cpMsg.dataset.state = 'checking';
        // visible "checking" state: spinner in the button, button locked until the answer (max 20 s)
        btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.textContent = T.checking;
        var done = function () { btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = T.apply; };
        var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
        var q = '?action=coupon&code=' + encodeURIComponent(code) + '&product=' + encodeURIComponent(form.getAttribute('data-product') || '') +
          '&room=' + encodeURIComponent(form.getAttribute('data-room') || '') + '&subtotal=' + encodeURIComponent(price ? price * qty() : '');
        fetch(cpUrl + q, ctl ? { signal: ctl.signal } : undefined).then(function (r) { return r.json(); }).then(function (j) {
          clearTimeout(timer); done();
          if (j.ok) {
            applied = { code: code, type: j.type, value: Number(j.value), label: j.label };
            cpMsg.textContent = T.applied + j.label; cpMsg.dataset.state = 'ok'; cpIn.value = code;
          } else {
            applied = null;
            cpMsg.textContent = (T.reasons[j.reason] || T.reasons.error) + (j.reason === 'min' ? money(j.min) + '.' : '') +
              (j.reason === 'notapplicable' && roomNames(j.scope) ? ' ' + T.onlyFor + roomNames(j.scope) + '.' : ''); cpMsg.dataset.state = 'error';
          }
          render();
        }).catch(function () { clearTimeout(timer); done(); applied = null; cpMsg.textContent = T.cpNoService; cpMsg.dataset.state = 'error'; render(); });
      };
      btn.addEventListener('click', check);
      cpIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      cpIn.addEventListener('input', function () { if (applied) { applied = null; cpMsg.textContent = ''; render(); } });
    }
    render();
    document.addEventListener('form:sent', function () { applied = null; if (cpMsg) cpMsg.textContent = ''; render(); });
  }
})();
