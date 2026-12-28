/* "Where is my order?" page (status.html): order number + phone → the order's step, from the Google Sheet (?action=status). */
(function () {
  'use strict';
  var SITE = window.SITE || {}, HE = (document.documentElement.lang || '').indexOf('he') === 0;
  var form = document.querySelector('[data-status-form]'), out = document.querySelector('[data-status-result]');
  if (!form || !out) return;
  var url = (SITE.forms || {}).provider === 'sheets' && ((SITE.forms || {}).sheets || {}).url;
  var T = HE ? {
    checking: 'בודק…', btn: 'בדיקת מצב ההזמנה', need: 'יש למלא מספר הזמנה וטלפון.', badPhone: 'נא להזין את מספר הטלפון המלא שמסרתם בהזמנה, למשל 050-1234567.', limit: 'בדקתם הרבה פעמים בזמן קצר. נסו שוב בעוד שעה, או כתבו לנו בוואטסאפ.', notfound: 'לא מצאנו הזמנה עם המספר והטלפון האלה. כדאי לבדוק את המספר במייל האישור, או לכתוב לנו בוואטסאפ.',
    error: 'לא ניתן לבדוק כרגע. נסו שוב בעוד רגע, או כתבו לנו בוואטסאפ.', order: 'הזמנה ', ordered: 'הוזמנה ב-', due: 'מועד אספקה משוער: ', duePickup: 'מוכן לאיסוף בערך ב: ', at: ' בשעה ', cancelled: 'ההזמנה בוטלה. לשאלות כתבו לנו בוואטסאפ.', now: 'השלב הנוכחי',
    steps: { 'חדש': ['התקבלה', 'קיבלנו את ההזמנה ובודקים את הפרטים.'], 'אושר': ['אושרה', 'שלחנו אישור עם הסכום הסופי וקישור לתשלום.'], 'שולם': ['שולמה', 'התשלום התקבל. ההזמנה בתור לסדנה.'],
      'בייצור': ['בייצור', 'הרהיט נבנה עכשיו בסדנה.'], 'מוכן למשלוח': ['מוכנה', 'הרהיט מוכן. ניצור קשר לתיאום משלוח.'], 'נמסר': ['נמסרה', 'ההזמנה נמסרה. תיהנו!'] },
    readyPickup: 'הרהיט מוכן. ניצור קשר לתיאום איסוף מהסדנה.'
  } : {
    checking: 'Checking…', btn: 'Check status', need: 'Please enter the order number and phone.', badPhone: 'Please enter the full phone number you gave with the order, e.g. 050-123 4567.', limit: 'Too many checks in a short time. Please try again in an hour, or message us on WhatsApp.', notfound: 'We couldn’t find an order with this number and phone. Check the number in your confirmation email, or message us on WhatsApp.',
    error: 'We can’t check right now. Please try again in a moment, or message us on WhatsApp.', order: 'Order ', ordered: 'Ordered on ', due: 'Estimated delivery: ', duePickup: 'Ready for pickup around: ', at: ' at ', cancelled: 'This order was cancelled. Questions? Message us on WhatsApp.', now: 'current step',
    steps: { 'חדש': ['Received', 'We have your order and are checking the details.'], 'אושר': ['Confirmed', 'We sent a confirmation with the final amount and a payment link.'], 'שולם': ['Paid', 'Payment received. Your order is in the workshop queue.'],
      'בייצור': ['In the workshop', 'Your piece is being built now.'], 'מוכן למשלוח': ['Ready', 'Your piece is ready. We’ll call to arrange delivery.'], 'נמסר': ['Delivered', 'Delivered. Enjoy!'] },
    readyPickup: 'Your piece is ready. We’ll call to arrange pickup from the workshop.'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function day(s) { var d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString(HE ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  var idIn = form.querySelector('[name="id"]'), phIn = form.querySelector('[name="phone"]'), btn = form.querySelector('button'), msg = form.querySelector('[data-status]');
  // status.html#SH-2026-0007 (link from the emails) fills the order number
  var h = decodeURIComponent(location.hash.slice(1) || ''); if (/^SH-/i.test(h)) { idIn.value = h; }
  // 'sh 2026 7', '2026–07', 'SH20260007' → 'SH-2026-0007' (the format in the Sheet); anything else is sent as typed
  function normId(v) {
    var s = String(v || '').trim().toUpperCase().replace(/[‐-―־]/g, '-').replace(/\s+/g, '');
    var m = /^(?:SH)?-?(\d{4})-?(\d{1,4})$/.exec(s);
    return m ? 'SH-' + m[1] + '-' + ('000' + m[2]).slice(-4) : s;
  }
  function done() { btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = T.btn; }
  function show(j) {
    if (j.status === 'בוטל') { out.innerHTML = '<p class="status-head">' + esc(T.order) + '<bdi dir="ltr">' + esc(j.id) + '</bdi></p><p>' + esc(T.cancelled) + '</p>'; }
    else {
      var steps = j.steps || Object.keys(T.steps), cur = steps.indexOf(j.status);
      out.innerHTML = '<p class="status-head">' + esc(T.order) + '<bdi dir="ltr">' + esc(j.id) + '</bdi>' + (j.product ? ' · ' + esc(j.product) : '') + '</p>' +
        (j.date ? '<p class="muted small" style="margin:0">' + esc(T.ordered + day(j.date)) + '</p>' : '') +
        '<ol class="status-steps">' + steps.map(function (s, i) {
          var t = T.steps[s] || [s, ''], state = i < cur ? 'done' : i === cur ? 'now' : 'next';
          var line = s === 'מוכן למשלוח' && j.pickup ? T.readyPickup : t[1];
          return '<li class="is-' + state + '"' + (state === 'now' ? ' aria-current="step"' : '') + '><span class="st-dot" aria-hidden="true">' + (state === 'done' ? '✓' : i + 1) + '</span><span><strong>' + esc(t[0]) + '</strong>' +
            (state === 'now' ? '<span class="sr-only"> (' + esc(T.now) + ')</span><br><span class="muted">' + esc(line) + '</span>' : '') + '</span></li>';
        }).join('') + '</ol>' +
        (j.due && cur < steps.length - 1 ? '<p style="margin:12px 0 0">' + esc((j.pickup ? T.duePickup : T.due) + day(j.due) + (/^\d{1,2}:\d{2}$/.test(j.dueHour || '') ? T.at + j.dueHour : '')) + '</p>' : '');
    }
    out.hidden = false; out.focus({ preventScroll: true }); out.scrollIntoView({ block: 'nearest' });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = normId(idIn.value), ph = phIn.value.trim();
    [idIn, phIn].forEach(function (i) { i.setAttribute('aria-invalid', i.value.trim() ? 'false' : 'true'); });
    if (!id || !ph) { msg.textContent = T.need; msg.dataset.state = 'error'; (id ? phIn : idIn).focus(); return; }
    // a phone with letters or fewer than 9 digits can't match an order: say so instead of 'not found'
    if (/[^\d\s()+.\-\u200e\u200f]/.test(ph) || ph.replace(/\D/g, '').length < 9) { phIn.setAttribute('aria-invalid', 'true'); msg.textContent = T.badPhone; msg.dataset.state = 'error'; phIn.focus(); return; }
    if (!url) { msg.textContent = T.error; msg.dataset.state = 'error'; return; }
    msg.textContent = T.checking; msg.dataset.state = 'sending'; out.hidden = true;
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.textContent = T.checking;
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
    fetch(url + '?action=status&id=' + encodeURIComponent(id) + '&phone=' + encodeURIComponent(ph), ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(timer); done();
        if (j && j.ok) { msg.textContent = ''; msg.dataset.state = ''; show(j); }
        else { msg.textContent = j && j.reason === 'limit' ? T.limit : T.notfound; msg.dataset.state = 'error'; }
      })
      .catch(function () { clearTimeout(timer); done(); msg.textContent = T.error; msg.dataset.state = 'error'; });
  });
})();
