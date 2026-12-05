/* Accessible forms with pluggable delivery (Formspree, Web3Forms or Netlify Forms).
   Mark a form with data-form="order" or data-form="newsletter". Settings: SITE.forms in site-data.js. */
(function () {
  'use strict';
  var HE = (document.documentElement.lang || '').indexOf('he') === 0;
  var SITE = window.SITE || {}, CFG = SITE.forms || { provider: 'none' };
  var T = HE ? {
    required: 'זהו שדה חובה.', num: 'נא להזין מספר חיובי, או להשאיר ריק.', email: 'נא להזין כתובת אימייל תקינה, למשל name@example.com.', tel: 'נא להזין מספר טלפון תקין, למשל 050-1234567 (מחו״ל: עם + וקידומת המדינה).', telChars: 'מספר טלפון יכול להכיל רק ספרות, רווחים ומקפים.', telShort: 'חסרות ספרות במספר הטלפון. למשל: 050-1234567.', telLong: 'יש יותר מדי ספרות במספר הטלפון. למשל: 050-1234567.',
    consent: 'כדי להצטרף צריך לאשר קבלת עדכונים.', fix: 'יש לתקן את השדות המסומנים.', sending: 'שולח…', sentTitle: 'ההזמנה התקבלה!', sentId: 'מספר הזמנה: ', sentMail: 'שלחנו אישור עם כל הפרטים לכתובת ', sentNext: 'נבדוק את ההזמנה ונחזור אליכם תוך יום עבודה עם אישור סופי וקישור לתשלום. עדיין לא חויבתם.', sentSpam: 'לא רואים את המייל? כדאי לבדוק בתיקיית הספאם.', backShop: 'חזרה לחנות', trackOrder: 'מה מצב ההזמנה שלי?',
    ok_order: 'תודה! ההודעה התקבלה ונחזור אליכם תוך יום עבודה.', ok_newsletter: 'נרשמתם! תוכנית הבנייה בדרך אליכם במייל.',
    fail: 'השליחה לא הצליחה. נסו שוב, או כתבו לנו בוואטסאפ.', notConnected: 'הטופס תקין, אבל עדיין לא מחובר לשירות שליחה (הגדרה ב-site-data.js). לבינתיים אפשר לכתוב לנו בוואטסאפ.'
  } : {
    required: 'This field is required.', num: 'Enter a positive number, or leave it empty.', email: 'Enter a valid email address, like name@example.com.', tel: 'Enter a valid phone number, e.g. 050-123 4567, or from abroad with + and the country code.', telChars: 'A phone number can only contain digits, spaces and dashes.', telShort: 'This phone number is missing digits. Example: 050-123 4567.', telLong: 'This phone number has too many digits. Example: 050-123 4567.',
    consent: 'Please tick the box to agree to receive updates.', fix: 'Please fix the highlighted fields.', sending: 'Sending…', sentTitle: 'Order received!', sentId: 'Order number: ', sentMail: 'We’ve emailed a confirmation with all the details to ', sentNext: 'We’ll review your order and get back to you within one working day with a final confirmation and a payment link. You have not been charged.', sentSpam: 'Can’t see the email? Check your spam folder.', backShop: 'Back to the shop', trackOrder: 'Track my order',
    ok_order: 'Thank you! We got your message and will reply within a working day.', ok_newsletter: 'You’re in! The free plan is on its way to your inbox.',
    fail: 'Sending failed. Please try again, or message us on WhatsApp.', notConnected: 'The form is valid but not connected to a sending service yet (set it in site-data.js). Meanwhile, message us on WhatsApp.'
  };

  function errId(f) { return (f.id || f.name) + '-err'; }
  function setError(f, msg) {
    var id = errId(f), el = document.getElementById(id);
    if (!el) {
      el = document.createElement('p'); el.id = id; el.className = 'field-error';
      (f.type === 'checkbox' ? f.closest('label') || f : f).insertAdjacentElement('afterend', el);
    }
    var desc = (f.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
    if (msg) { el.textContent = msg; el.hidden = false; f.setAttribute('aria-invalid', 'true'); desc.push(id); }
    else { el.textContent = ''; el.hidden = true; f.removeAttribute('aria-invalid'); }
    if (desc.length) f.setAttribute('aria-describedby', desc.join(' ')); else f.removeAttribute('aria-describedby');
  }
  // Israeli numbers: mobile/VoIP 05X/07X + 7 digits, landline 02/03/04/08/09 + 7 digits; +972 / 00972 / 972 accepted.
  // Other countries: + (or 00) and 8–15 digits. Returns '' when OK, else 'chars' | 'short' | 'long' | 'bad'.
  function phoneProblem(v) {
    v = String(v || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
    if (/[^\d\s()+.\-]/.test(v) || /.\+/.test(v)) return 'chars';
    var d = v.replace(/\D/g, ''), intl = /^(\+|00)/.test(v);
    if (intl && /^00/.test(v)) d = d.slice(2);
    if (intl || /^972/.test(d)) {
      if (/^972/.test(d)) d = '0' + d.slice(3).replace(/^0/, '');
      else return d.length < 8 ? 'short' : d.length > 15 ? 'long' : '';
    }
    if (d.length < 2) return 'short';
    if (d.charAt(0) !== '0') return 'bad';
    var len = /^0[57]/.test(d) ? 10 : /^0[2-489]/.test(d) ? 9 : 0;
    if (!len) return 'bad';
    return d.length < len ? 'short' : d.length > len ? 'long' : '';
  }
  function check(f) {
    var v = (f.value || '').trim();
    if (f.type === 'checkbox') return f.required && !f.checked ? T.consent : '';
    if (f.required && !v) return T.required;
    if (v && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return T.email;
    if (v && f.type === 'tel') { var pp = phoneProblem(v); if (pp) return pp === 'chars' ? T.telChars : pp === 'short' ? T.telShort : pp === 'long' ? T.telLong : T.tel; }
    if (v && f.type === 'number' && !(parseFloat(v) > 0)) return T.num;
    return '';
  }

  function send(form, kind, data) {
    var p = CFG.provider || 'none';
    if (p === 'formspree') {
      var id = (CFG.formspree || {})[kind];
      if (!id) return Promise.reject('nocfg');
      return fetch('https://formspree.io/f/' + id, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw r; });
    }
    if (p === 'web3forms') {
      var key = (CFG.web3forms || {}).accessKey;
      if (!key) return Promise.reject('nocfg');
      var obj = { access_key: key, subject: (SITE.brand || 'Website') + ' — ' + kind, from_name: SITE.brand || 'Website' };
      data.forEach(function (v, k) { if (k !== 'bot-field') obj[k] = v; });
      if (data.get('bot-field')) obj.botcheck = true;
      return fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(obj) })
        .then(function (r) { return r.json(); }).then(function (j) { if (!j.success) throw j; });
    }
    if (p === 'sheets') {
      var url = (CFG.sheets || {}).url;
      if (!url) return Promise.reject('nocfg');
      data.set('form-name', form.getAttribute('name'));
      data.set('page', location.pathname + location.hash);
      return fetch(url, { method: 'POST', body: new URLSearchParams(data) })
        .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw j; return j; });
    }
    if (p === 'netlify') {
      data.set('form-name', form.getAttribute('name'));
      return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() })
        .then(function (r) { if (!r.ok) throw r; });
    }
    return Promise.reject('nocfg');
  }

  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  document.querySelectorAll('form[data-form]').forEach(function (form, formNo) {
    var kind = form.getAttribute('data-form');
    var status = form.querySelector('[data-status]');
    if (!status) { status = document.createElement('p'); status.setAttribute('data-status', ''); form.appendChild(status); }
    status.setAttribute('role', 'status'); status.className = 'form-status';
    var fields = Array.prototype.slice.call(form.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([name="bot-field"]),select,textarea'));
    form.noValidate = true;
    fields.forEach(function (f) {
      // pages with two newsletter forms: give id-less fields (e.g. the consent box) their own id, so each error shows in its own form
      if (!f.id && f.name) f.id = 'f' + formNo + '-' + f.name;
      // re-check while typing (not on blur), so the layout doesn't shift under the user's click on Send
      f.addEventListener(f.type === 'checkbox' || f.tagName === 'SELECT' ? 'change' : 'input', function () { if (f.getAttribute('aria-invalid')) setError(f, check(f)); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (f) { var m = check(f); setError(f, m); if (m && !first) first = f; });
      if (first) { status.textContent = T.fix; status.dataset.state = 'error'; first.focus(); return; }
      var btn = form.querySelector('[type=submit]');
      var data = new FormData(form);
      if (data.get('bot-field')) return; // spam
      status.textContent = T.sending; status.dataset.state = 'sending';
      var btnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = T.sending; btn.setAttribute('aria-busy', 'true'); }
      send(form, kind, data).then(function (res) {
        if (kind === 'order') {
          var email = String(data.get('email') || '').trim();
          var box = document.createElement('div');
          box.className = 'sent-box'; box.setAttribute('role', 'status');
          box.innerHTML = '<p class="sent-check" aria-hidden="true">✓</p><h3 tabindex="-1">' + esc(T.sentTitle) + '</h3>' +
            (res && res.id ? '<p class="sent-id">' + esc(T.sentId) + '<strong dir="ltr">' + esc(res.id) + '</strong></p>' : '') +
            (email ? '<p>' + esc(T.sentMail) + '<strong dir="ltr">' + esc(email) + '</strong>.</p>' : '') +
            '<p>' + esc(T.sentNext) + '</p>' + (email ? '<p class="muted">' + esc(T.sentSpam) + '</p>' : '') +
            '<p class="btn-row"><a class="btn btn-ghost" href="collection.html">' + esc(T.backShop) + '</a>' +
            (res && res.id ? '<a class="btn btn-ghost" href="status.html#' + encodeURIComponent(res.id) + '">' + esc(T.trackOrder) + '</a>' : '') + '</p>';
          form.hidden = true; form.parentNode.insertBefore(box, form);
          box.scrollIntoView({ block: 'center' }); box.querySelector('h3').focus({ preventScroll: true });
          form.reset(); status.textContent = ''; status.dataset.state = '';
          document.dispatchEvent(new CustomEvent('form:sent', { detail: { kind: kind } }));
          return;
        }
        status.textContent = (kind === 'newsletter' ? T.ok_newsletter : T.ok_order) + (kind === 'order' && res && res.id ? (HE ? ' מספר הזמנה: ' : ' Order number: ') + res.id : ''); status.dataset.state = 'ok';
        form.reset();
        document.dispatchEvent(new CustomEvent('form:sent', { detail: { kind: kind } }));
      }).catch(function (err) {
        if (err && err.closed) {
          // ordering was closed in the Sheet after this page loaded
          try { localStorage.removeItem('shoresh-products'); } catch (e) { /* storage off */ }
          var O = (window.SITE || {}).orders || {};
          status.textContent = (document.documentElement.lang === 'he' ? O.closedMessage_he : O.closedMessage) || T.fail;
        } else status.textContent = err === 'nocfg' ? T.notConnected : T.fail;
        status.dataset.state = 'error';
      }).then(function () { if (btn) { btn.disabled = false; btn.textContent = btnText; btn.removeAttribute('aria-busy'); } });
    });
  });
})();
