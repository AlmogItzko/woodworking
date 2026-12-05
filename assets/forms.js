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
    emailChars: 'כתובת אימייל נכתבת באותיות אנגליות, בלי רווחים. למשל name@gmail.com.', emailTypo: 'האם התכוונתם ל-', emailFix: 'כן, לתקן',
    slowOrder: 'עדיין שולחים… אם קיבלתם מייל אישור, ההזמנה התקבלה. אחרת ', slowOrderLink: 'כתבו לנו בוואטסאפ', slowOrderWa: 'שלום, שלחתי הזמנה באתר ולא קיבלתי אישור.', slowOther: 'עדיין שולחים… החיבור איטי, אפשר להמשיך לחכות.',
    fail: 'השליחה לא הצליחה. נסו שוב, או כתבו לנו בוואטסאפ.', notConnected: 'הטופס תקין, אבל עדיין לא מחובר לשירות שליחה (הגדרה ב-site-data.js). לבינתיים אפשר לכתוב לנו בוואטסאפ.'
  } : {
    required: 'This field is required.', num: 'Enter a positive number, or leave it empty.', email: 'Enter a valid email address, like name@example.com.', tel: 'Enter a valid phone number, e.g. 050-123 4567, or from abroad with + and the country code.', telChars: 'A phone number can only contain digits, spaces and dashes.', telShort: 'This phone number is missing digits. Example: 050-123 4567.', telLong: 'This phone number has too many digits. Example: 050-123 4567.',
    consent: 'Please tick the box to agree to receive updates.', fix: 'Please fix the highlighted fields.', sending: 'Sending…', sentTitle: 'Order received!', sentId: 'Order number: ', sentMail: 'We’ve emailed a confirmation with all the details to ', sentNext: 'We’ll review your order and get back to you within one working day with a final confirmation and a payment link. You have not been charged.', sentSpam: 'Can’t see the email? Check your spam folder.', backShop: 'Back to the shop', trackOrder: 'Track my order',
    ok_order: 'Thank you! We got your message and will reply within a working day.', ok_newsletter: 'You’re in! The free plan is on its way to your inbox.',
    emailChars: 'An email address uses English letters and no spaces, like name@gmail.com.', emailTypo: 'Did you mean ', emailFix: 'Yes, fix it',
    slowOrder: 'Still sending… If you got a confirmation email, your order arrived. If not, ', slowOrderLink: 'message us on WhatsApp', slowOrderWa: 'Hello, I sent an order on the website and didn’t get a confirmation.', slowOther: 'Still sending… The connection is slow; you can keep waiting.',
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
    if (msg && typeof msg === 'object') {
      // 'Did you mean …?' + a button that puts the suggested address in the field
      el.textContent = ''; el.appendChild(document.createTextNode(msg.text.slice(0, -msg.fix.length - 1)));
      var b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = msg.fix; el.appendChild(b); el.appendChild(document.createTextNode('? '));
      var fixBtn = document.createElement('button'); fixBtn.type = 'button'; fixBtn.className = 'email-fix'; fixBtn.textContent = T.emailFix;
      fixBtn.addEventListener('click', function () { f.value = msg.fix; setError(f, check(f)); f.focus(); });
      el.appendChild(fixBtn);
    }
    if (msg) { if (typeof msg !== 'object') el.textContent = msg; el.hidden = false; f.setAttribute('aria-invalid', 'true'); desc.push(id); }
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
  // Email: one @, English letters/digits only, a real-looking domain (labels, dot, 2+ letter ending).
  // Common typos of big providers (gmial.com, gmail.co, walla.co.i …) get a 'Did you mean …?' with a fix button.
  var EMAIL_DOMAINS = ['gmail.com', 'walla.co.il', 'walla.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'live.com', 'outlook.co.il', 'hotmail.co.il', 'bezeqint.net', 'netvision.net.il', '012.net.il', 'zahav.net.il', 'me.com', 'msn.com', 'aol.com', 'protonmail.com', 'proton.me'];
  var EMAIL_TYPOS = { 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmail.comm': 'gmail.com', 'gmail.co.il': 'gmail.com', 'gmail.il': 'gmail.com', 'gmai.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmali.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmil.com': 'gmail.com', 'gimail.com': 'gmail.com', 'googlemail.co': 'googlemail.com',
    'walla.co': 'walla.co.il', 'walla.co.i': 'walla.co.il', 'walla.il': 'walla.co.il', 'wala.co.il': 'walla.co.il', 'walla.com.il': 'walla.co.il',
    'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'homail.com': 'hotmail.com', 'hotmal.com': 'hotmail.com',
    'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com', 'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com',
    'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com',
    'icloud.co': 'icloud.com', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com', 'icoud.com': 'icloud.com' };
  function emailSuggest(v) {
    var at = v.lastIndexOf('@'); if (at < 1) return '';
    var dom = v.slice(at + 1).toLowerCase();
    if (EMAIL_DOMAINS.indexOf(dom) >= 0) return '';
    var fix = EMAIL_TYPOS[dom];
    return fix ? v.slice(0, at + 1) + fix : '';
  }
  function emailProblem(v) {
    if (/[^\x21-\x7e]/.test(v)) return T.emailChars;            // Hebrew letters, spaces, other scripts
    var m = /^([A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+)@([A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})$/.exec(v);
    if (!m || /^\.|\.$|\.\./.test(m[1]) || m[2].split('.').some(function (l) { return !l || /^-|-$/.test(l); })) return T.email;
    var sug = emailSuggest(v);
    return sug ? { text: T.emailTypo + sug + '?', fix: sug } : '';
  }
  function check(f) {
    var v = (f.value || '').trim();
    if (f.type === 'checkbox') return f.required && !f.checked ? T.consent : '';
    if (f.required && !v) return T.required;
    if (v && f.type === 'email') { var ep = emailProblem(v); if (ep) return ep; }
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
      fields.forEach(function (f) { if (f.type === 'email') f.value = f.value.trim(); });
      var data = new FormData(form);
      if (data.get('bot-field')) return; // spam
      status.textContent = T.sending; status.dataset.state = 'sending';
      var btnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = T.sending; btn.setAttribute('aria-busy', 'true'); }
      // very slow answer: keep waiting (no double orders), but say what to do after ~40 s
      var slowTimer = setTimeout(function () {
        if (status.dataset.state !== 'sending') return;
        if (kind === 'order') {
          status.textContent = T.slowOrder;
          var a = document.createElement('a'); a.textContent = T.slowOrderLink; a.setAttribute('data-wa', T.slowOrderWa);
          a.href = 'https://wa.me/' + (SITE.whatsapp || '') + '?text=' + encodeURIComponent(T.slowOrderWa + ' ' + location.href); a.target = '_blank'; a.rel = 'noopener';
          status.appendChild(a); status.appendChild(document.createTextNode('.'));
        } else status.textContent = T.slowOther;
      }, form._slowMs || 40000);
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
        var tel = err && err.field === 'phone' && form.querySelector('[type=tel]');
        if (tel) {
          // the Sheet refused the phone (e.g. an old cached page without the check): show it on the phone field
          var r = err.reason;
          setError(tel, r === 'chars' ? T.telChars : r === 'short' ? T.telShort : r === 'long' ? T.telLong : T.tel);
          status.textContent = T.fix; status.dataset.state = 'error'; tel.focus();
          return;
        }
        if (err && err.closed) {
          // ordering was closed in the Sheet after this page loaded
          try { localStorage.removeItem('shoresh-products'); } catch (e) { /* storage off */ }
          var O = (window.SITE || {}).orders || {};
          status.textContent = (document.documentElement.lang === 'he' ? O.closedMessage_he : O.closedMessage) || T.fail;
        } else status.textContent = err === 'nocfg' ? T.notConnected : T.fail;
        status.dataset.state = 'error';
      }).then(function () { clearTimeout(slowTimer); if (btn) { btn.disabled = false; btn.textContent = btnText; btn.removeAttribute('aria-busy'); } });
    });
  });
})();
