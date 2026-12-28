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
    ok_confirm: 'כמעט סיימנו! שלחנו לכם מייל: לחצו על הקישור שבו כדי לאשר את ההרשמה, ואז תקבלו את תוכנית הבנייה.', ok_already: 'הכתובת כבר רשומה אצלנו. תודה!',
    nameLink: 'בשם אי אפשר לכתוב קישור או כתובת אתר.', nameLong: 'השם ארוך מדי (עד 40 תווים).', limit: 'נשלחו יותר מדי פניות בזמן קצר. נסו שוב בעוד שעה, או כתבו לנו בוואטסאפ.', captcha: 'לא הצלחנו לוודא שאתם לא רובוט. רעננו את הדף ונסו שוב.',
    emailChars: 'כתובת אימייל נכתבת באותיות אנגליות, בלי רווחים. למשל name@gmail.com.', emailTypo: 'האם התכוונתם ל-', emailFix: 'כן, לתקן', emailKeep: 'הכתובת נכונה',
    emailNoAt: 'חסר הסימן @ בכתובת.', emailLong: 'כתובת האימייל ארוכה מדי.', emailExample: 'זו כתובת לדוגמה. נא להזין את כתובת האימייל שלכם.', emailTld: 'הסיומת ".{t}" לא קיימת.', emailNoDomain: 'הדומיין "{d}" לא קיים או לא מקבל מיילים. בדקו את מה שכתוב אחרי ה-@.',
    slowOrder: 'עדיין שולחים… אם קיבלתם מייל אישור, ההזמנה התקבלה. אחרת ', slowOrderLink: 'כתבו לנו בוואטסאפ', slowOrderWa: 'שלום, שלחתי הזמנה באתר ולא קיבלתי אישור.', slowOther: 'עדיין שולחים… החיבור איטי, אפשר להמשיך לחכות.',
    fail: 'השליחה לא הצליחה. נסו שוב, או כתבו לנו בוואטסאפ.', notConnected: 'הטופס תקין, אבל עדיין לא מחובר לשירות שליחה (הגדרה ב-site-data.js). לבינתיים אפשר לכתוב לנו בוואטסאפ.'
  } : {
    required: 'This field is required.', num: 'Enter a positive number, or leave it empty.', email: 'Enter a valid email address, like name@example.com.', tel: 'Enter a valid phone number, e.g. 050-123 4567, or from abroad with + and the country code.', telChars: 'A phone number can only contain digits, spaces and dashes.', telShort: 'This phone number is missing digits. Example: 050-123 4567.', telLong: 'This phone number has too many digits. Example: 050-123 4567.',
    consent: 'Please tick the box to agree to receive updates.', fix: 'Please fix the highlighted fields.', sending: 'Sending…', sentTitle: 'Order received!', sentId: 'Order number: ', sentMail: 'We’ve emailed a confirmation with all the details to ', sentNext: 'We’ll review your order and get back to you within one working day with a final confirmation and a payment link. You have not been charged.', sentSpam: 'Can’t see the email? Check your spam folder.', backShop: 'Back to the shop', trackOrder: 'Track my order',
    ok_order: 'Thank you! We got your message and will reply within a working day.', ok_newsletter: 'You’re in! The free plan is on its way to your inbox.',
    ok_confirm: 'Almost done! We emailed you a link: click it to confirm, and the free plan will follow.', ok_already: 'This address is already on our list. Thank you!',
    nameLink: 'The name can’t contain a link or a web address.', nameLong: 'The name is too long (up to 40 characters).', limit: 'Too many requests in a short time. Please try again in an hour, or message us on WhatsApp.', captcha: 'We couldn’t check that you’re not a robot. Please refresh the page and try again.',
    emailChars: 'An email address uses English letters and no spaces, like name@gmail.com.', emailTypo: 'Did you mean ', emailFix: 'Yes, fix it', emailKeep: 'My address is correct',
    emailNoAt: 'The address is missing the @ sign.', emailLong: 'This email address is too long.', emailExample: 'That is an example address. Please enter your own email.', emailTld: 'The ending ".{t}" doesn’t exist.', emailNoDomain: 'The domain "{d}" doesn’t exist or can’t receive email. Check what comes after the @.',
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
      fixBtn.addEventListener('click', function () { f.value = msg.fix; setError(f, check(f)); f.focus(); if (!check(f)) lookupField(f); });
      el.appendChild(fixBtn);
      if (msg.keep) {
        // the address really is like this (e.g. a small company domain that looks like a typo): accept it; the domain lookup still runs
        var keepBtn = document.createElement('button'); keepBtn.type = 'button'; keepBtn.className = 'email-fix email-keep'; keepBtn.textContent = T.emailKeep;
        keepBtn.addEventListener('click', function () { f._emailKeep = f.value.trim(); setError(f, check(f)); f.focus(); lookupField(f); });
        el.appendChild(document.createTextNode(' ')); el.appendChild(keepBtn);
      }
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
  // ---- Email check ----------------------------------------------------------------------------------
  // 1) format (one @, English letters, no spaces, real-looking domain, length limits)
  // 2) the ending must be a real one (.com, .co.il, .net …); a typo like .commm / .con gets 'did you mean'
  // 3) near-misses of big providers (gmial.com, gmail.commm, fdsfdgmail.com, gmail.co.il …) get 'did you mean'
  // 4) on Send (and when leaving the field) the domain is looked up (Google public DNS): no such domain,
  //    or it can't receive email → refused. If the lookup can't be done, the address is accepted.
  var EM_GOOD = ['gmail.com', 'googlemail.com', 'walla.co.il', 'walla.com', 'hotmail.com', 'hotmail.co.il', 'hotmail.co.uk', 'outlook.com', 'outlook.co.il', 'live.com', 'live.co.uk', 'msn.com',
    'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'rocketmail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'protonmail.com', 'proton.me', 'pm.me', 'gmx.com', 'gmx.net', 'gmx.de', 'web.de',
    'mail.com', 'email.com', 'mail.ru', 'yandex.ru', 'yandex.com', 'zoho.com', 'fastmail.com', 'hey.com', 'tutanota.com', 'tuta.io', 'bezeqint.net', 'netvision.net.il', '012.net.il', 'zahav.net.il', 'smile.net.il', 'inter.net.il', 'nana10.co.il', 'post.bgu.ac.il', 'mail.huji.ac.il', 'tauex.tau.ac.il', 'campus.technion.ac.il'];
  var EM_MAIN = ['gmail.com', 'walla.co.il', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'bezeqint.net', 'netvision.net.il', 'zahav.net.il', 'protonmail.com', 'aol.com'];
  // real endings people use (+ every 2-letter country ending below). Anything else is checked by the lookup.
  var EM_TLD = ('com net org edu gov mil int info biz name pro mobi app dev io ai co me tv cc ws xyz online site store shop tech blog art design studio space live life world today news media email '
    + 'cloud digital agency company center group solutions services network systems works zone club family center house home land city global academy school education university college '
    + 'photo photography gallery music video film games fun team social chat link click page website web one top vip win best bio eco green energy farm garden wood furniture build construction '
    + 'consulting marketing finance capital ventures fund money law legal health care clinic dental fitness yoga travel tours hotel restaurant cafe kitchen wine beer fashion style shoes jewelry '
    + 'events wedding love gift gifts toys kids baby pet dog farm codes software tools engineering industries properties realty estate rentals parts supply supplies plus cool ninja guru expert '
    + 'rocks run red blue pink black gold land jobs careers work biz church foundation ngo charity sarl gmbh ltd inc llc srl ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj '
    + 'bm bn bo br bs bt bw by bz ca cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et eu fi fj fk fm fo fr ga gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy '
    + 'hk hm hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc '
    + 'ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv '
    + 'tw tz ua ug uk us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw').split(' ');
  var EM_TLD_COMMON = ['com', 'net', 'org', 'co.il', 'org.il', 'net.il', 'ac.il', 'gov.il', 'muni.il', 'k12.il', 'co.uk', 'io', 'info', 'me', 'biz', 'edu', 'de', 'fr', 'us', 'ca', 'ru', 'il'];
  var EM_PLACEHOLDER = ['example.com', 'example.org', 'example.net', 'example.co.il', 'test.com', 'domain.com', 'email.co.il', 'mail.co.il'];
  function lev(a, b) {           // edit distance, a swap of two letters counts as 1
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function emSplit(dom) {        // 'mail.walla.co.il' → { name: 'walla', tld: 'co.il' }
    var p = dom.split('.'), two = p.slice(-2).join('.');
    var tld = p.length > 2 && /^(co|org|net|ac|gov|muni|k12|com|edu)\.[a-z]{2}$/.test(two) ? two : p[p.length - 1];
    var rest = dom.slice(0, dom.length - tld.length - 1).split('.');
    return { name: rest[rest.length - 1] || '', tld: tld };
  }
  function emTldOk(tld) { return EM_TLD.indexOf(tld.split('.').pop()) >= 0; }
  // the big provider this domain is probably a typo of ('' = none)
  function emNear(dom) {
    if (EM_GOOD.indexOf(dom) >= 0) return '';
    var s = emSplit(dom), best = '', bd = 99;
    EM_MAIN.forEach(function (g) {
      var gs = emSplit(g), dd = lev(dom, g);
      if (dd <= (g.length >= 9 ? 2 : 1) && dd < bd) { best = g; bd = dd; }                              // gmial.com, gmail.commm
      else if (dom.length > g.length && dom.slice(-g.length) === g && dom.slice(-g.length - 1, -g.length) !== '.' && bd > 3) { best = g; bd = 3; }   // fdsfdgmail.com
      else if (s.name === gs.name && bd > 4) { best = g; bd = 4; }                                      // gmail.co.il
      else if (gs.name.length >= 5 && s.name.length >= 4 && lev(s.name, gs.name) <= (gs.name.length >= 7 ? 2 : 1) && bd > 5) { best = g; bd = 5; }   // gmial.co.il, wala.co.il
    });
    return best;
  }
  // '' = OK, else { code, fix? }  codes: chars noat format long tld typo placeholder
  function emailCheck(v) {
    v = String(v || '').trim().replace(/^mailto:/i, '');
    if (!v) return '';
    if (/[^\x21-\x7e]/.test(v)) return { code: 'chars' };
    var at = v.indexOf('@');
    if (at < 0) {
      var low = v.toLowerCase();
      for (var i = 0; i < EM_GOOD.length; i++) { var g = EM_GOOD[i]; if (low.length > g.length && low.slice(-g.length) === g) return { code: 'noat', fix: v.slice(0, -g.length).replace(/[.]$/, '') + '@' + g }; }
      return { code: 'noat' };
    }
    if (v.indexOf('@', at + 1) >= 0) return { code: 'format' };
    var local = v.slice(0, at), dom = v.slice(at + 1).toLowerCase();
    if (/,/.test(dom) && !/,.*,/.test(dom)) { var cfix = local + '@' + dom.replace(',', '.'); if (!emailCheck(cfix) || emailCheck(cfix).code === 'typo') return { code: 'format', fix: cfix }; }
    if (/\.$/.test(dom) && dom.length > 1) return { code: 'format', fix: local + '@' + dom.replace(/\.+$/, '') };
    if (/^www\./.test(dom) && dom.split('.').length > 2) return { code: 'typo', fix: local + '@' + dom.slice(4) };
    if (v.length > 254 || local.length > 64) return { code: 'long' };
    if (!/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(local) || /^\.|\.$|\.\./.test(local)) return { code: 'format' };
    if (dom.indexOf('.') < 0) {
      for (var j = 0; j < EM_MAIN.length; j++) if (lev(dom, emSplit(EM_MAIN[j]).name) <= 1) return { code: 'typo', fix: local + '@' + EM_MAIN[j] };
      return { code: 'format' };
    }
    var labels = dom.split('.');
    if (labels.some(function (l) { return !l || l.length > 63 || !/^[a-z0-9-]+$/.test(l) || /^-|-$/.test(l); })) return { code: 'format' };
    var near = emNear(dom);
    if (near) return { code: 'typo', fix: local + '@' + near };
    var tldLast = labels[labels.length - 1];
    if (!/^[a-z]{2,}$/.test(tldLast) && !/^xn--[a-z0-9-]+$/.test(tldLast)) return { code: 'format' };
    if (EM_PLACEHOLDER.indexOf(dom) >= 0) return { code: 'placeholder' };
    if (!emTldOk(tldLast) && !/^xn--/.test(tldLast)) {
      // unknown ending: a near miss of a common one is a typo (.commm → .com); others are left to the lookup
      var s = emSplit(dom), base = dom.slice(0, dom.length - s.tld.length - 1), bt = '', bd = 99;
      EM_TLD_COMMON.forEach(function (t) { var dd = lev(s.tld, t); if (dd < bd) { bd = dd; bt = t; } });
      if (bd <= 2 && base) return { code: 'tld', fix: local + '@' + base + '.' + bt, tld: s.tld };
      return { code: 'tldcheck', tld: tldLast };
    }
    return '';
  }
  // domain lookup (Google public DNS, CORS-enabled). 'ok' | 'none' (no such domain / can't receive mail) | 'unknown' (couldn't check)
  var DNS = {};
  function dnsAsk(dom, type) {
    var ctl = window.AbortController ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, 4000) : 0;
    return fetch('https://dns.google/resolve?name=' + encodeURIComponent(dom) + '&type=' + type, ctl ? { signal: ctl.signal, headers: { Accept: 'application/dns-json' } } : undefined)
      .then(function (r) { clearTimeout(t); if (!r.ok) throw r; return r.json(); });
  }
  function domainLookup(dom) {
    dom = String(dom || '').toLowerCase();
    if (!dom || EM_GOOD.indexOf(dom) >= 0 || window.SITE_NO_DNS) return Promise.resolve('ok');
    if (DNS[dom] && DNS[dom] !== 'pending') return Promise.resolve(DNS[dom]);
    if (DNS['p:' + dom]) return DNS['p:' + dom];
    var has = function (j, type) { return (j.Answer || []).some(function (a) { return a.type === type; }); };
    var p = dnsAsk(dom, 'MX').then(function (j) {
      if (j.Status === 3) return 'none';                         // no such domain
      if (j.Status !== 0) return 'unknown';
      var mx = (j.Answer || []).filter(function (a) { return a.type === 15; });
      if (mx.length) return mx.every(function (a) { return /^0\s+\.?$/.test(String(a.data).trim()); }) ? 'none' : 'ok';   // '0 .' = refuses all mail
      return dnsAsk(dom, 'A').then(function (k) { return k.Status === 0 && (has(k, 1) || has(k, 5)) ? 'ok' : k.Status === 0 || k.Status === 3 ? 'none' : 'unknown'; });
    }).catch(function () { return 'unknown'; }).then(function (r) { DNS[dom] = r; delete DNS['p:' + dom]; return r; });
    DNS['p:' + dom] = p;
    return p;
  }
  function emailDomain(v) { v = String(v || '').trim().replace(/^mailto:/i, ''); var at = v.lastIndexOf('@'); return at > 0 ? v.slice(at + 1).toLowerCase() : ''; }
  function emailProblem(v, f) {
    var r = emailCheck(v), keep = f && f._emailKeep && f._emailKeep === v.trim();
    if (r && keep && (r.code === 'typo' || r.code === 'tld')) r = '';
    if (!r || r.code === 'tldcheck') {
      // syntax fine: refuse only if the lookup already said the domain doesn't exist
      var dom = emailDomain(v);
      return DNS[dom] === 'none' ? T.emailNoDomain.replace('{d}', dom) : '';
    }
    if (r.code === 'chars') return T.emailChars;
    if (r.code === 'noat') return r.fix ? { text: T.emailNoAt + ' ' + T.emailTypo + r.fix + '?', fix: r.fix } : T.emailNoAt;
    if (r.code === 'long') return T.emailLong;
    if (r.code === 'placeholder') return T.emailExample;
    if (r.code === 'tld') return { text: T.emailTld.replace('{t}', r.tld) + ' ' + T.emailTypo + r.fix + '?', fix: r.fix, keep: true };
    if (r.code === 'typo') return { text: T.emailTypo + r.fix + '?', fix: r.fix, keep: true };
    return r.fix ? { text: T.email + ' ' + T.emailTypo + r.fix + '?', fix: r.fix } : T.email;
  }
  // same rule as the Sheet (nameProblem_ in Code.gs): the name goes into WhatsApp messages and emails
  function nameProblem(v) {
    if (v.length > 40) return 'long';
    return /(https?:|www\.|:\/\/|@|\b[a-z0-9-]+\.(com|net|org|info|biz|io|co|il|ly|me|xyz|top|site|online|link|app|ru|cn)\b)/i.test(v) ? 'link' : '';
  }
  function check(f) {
    var v = (f.value || '').trim();
    if (f.type === 'checkbox') return f.required && !f.checked ? T.consent : '';
    if (f.required && !v) return T.required;
    if (v && f.name === 'name') { var np = nameProblem(v); if (np) return np === 'long' ? T.nameLong : T.nameLink; }
    if (v && f.type === 'email') { var ep = emailProblem(v, f); if (ep) return ep; }
    if (v && f.type === 'tel') { var pp = phoneProblem(v); if (pp) return pp === 'chars' ? T.telChars : pp === 'short' ? T.telShort : pp === 'long' ? T.telLong : T.tel; }
    if (v && f.type === 'number' && !(parseFloat(v) > 0)) return T.num;
    return '';
  }

  // look the domain up when the person leaves the field (and before sending); shows the error if it doesn't exist
  function lookupField(f, show) {
    var v = (f.value || '').trim(), r = emailCheck(v);
    if (!v || (r && r.code !== 'tldcheck' && !(f._emailKeep === v && (r.code === 'typo' || r.code === 'tld')))) return Promise.resolve();
    return domainLookup(emailDomain(v)).then(function () { if (show !== false && (f.value || '').trim() === v) setError(f, check(f)); });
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
      // leaving the email field: look its domain up quietly (no message yet, so nothing moves under the next click); Send shows the result
      if (f.type === 'email') f.addEventListener('change', function () { lookupField(f, !!f.getAttribute('aria-invalid')); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (f) { var m = check(f); setError(f, m); if (m && !first) first = f; });
      if (first) { status.textContent = T.fix; status.dataset.state = 'error'; first.focus(); return; }
      var btn = form.querySelector('[type=submit]');
      fields.forEach(function (f) { if (f.type === 'email') f.value = f.value.trim().replace(/^mailto:/i, ''); });
      // before sending: make sure the email's domain exists (one quick lookup; if it can't be checked, we send anyway)
      var emails = fields.filter(function (f) { return f.type === 'email' && f.value; });
      if (emails.length && !form._lookedUp) {
        if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
        Promise.all(emails.map(function (f) { return lookupField(f, true); })).then(function () {
          if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
          var bad = emails.filter(function (f) { return check(f); })[0];
          if (bad) { status.textContent = T.fix; status.dataset.state = 'error'; bad.focus(); return; }
          form._lookedUp = true;
          try { form.dispatchEvent(new Event('submit', { cancelable: true })); } finally { form._lookedUp = false; }
        });
        return;
      }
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
        status.textContent = (kind === 'newsletter' ? (res && res.already ? T.ok_already : res && res.confirm ? T.ok_confirm : T.ok_newsletter) : T.ok_order) + (kind === 'order' && res && res.id ? (HE ? ' מספר הזמנה: ' : ' Order number: ') + res.id : ''); status.dataset.state = 'ok';
        form.reset();
        document.dispatchEvent(new CustomEvent('form:sent', { detail: { kind: kind } }));
      }).catch(function (err) {
        var em = err && err.field === 'email' && form.querySelector('[type=email]');
        if (em) { setError(em, check(em) || T.email); status.textContent = T.fix; status.dataset.state = 'error'; em.focus(); return; }
        var nm = err && err.field === 'name' && form.querySelector('[name=name]');
        if (nm) { setError(nm, err.reason === 'long' ? T.nameLong : T.nameLink); status.textContent = T.fix; status.dataset.state = 'error'; nm.focus(); return; }
        if (err && (err.limit || err.captcha)) { status.textContent = err.limit ? T.limit : T.captcha; status.dataset.state = 'error'; return; }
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
      }).then(function () { clearTimeout(slowTimer); if (window.CAPTCHA) window.CAPTCHA.reset(form); if (btn) { btn.disabled = false; btn.textContent = btnText; btn.removeAttribute('aria-busy'); } });
    });
  });
})();
