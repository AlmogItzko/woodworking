/* Home page recommendations ("ממליצים עלינו").
   Shows the approved recommendations the Sheet sends with the products (settings.reviews → SITE.reviews):
   stars, text, first name, month, optional photo. The form sends one new recommendation to the Sheet
   (form-name=review); it appears on the site only after the owner sets 'לפרסם' = כן in the 'המלצות' tab.
   The photo is shrunk in the browser to 1600 px JPEG (also turns phone photos upright) before sending. */
(function () {
  var SITE = window.SITE || {};
  var box = document.querySelector('[data-reviews]');
  var form = document.querySelector('[data-review-form]');
  if (!box && !form) return;
  var HE = (document.documentElement.lang || 'he') !== 'en';
  var T = HE ? {
    of: ' מתוך 5', count: function (n) { return n === 1 ? 'המלצה אחת' : n + ' המלצות'; },
    photoOf: function (n) { return 'תמונה מ' + n; },
    months: ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'],
    name: 'נא לכתוב שם.', stars: 'נא לבחור דירוג, מ-1 עד 5 כוכבים.', text: 'נא לכתוב לפחות 10 תווים.', consent: 'נא לסמן את ההסכמה.',
    photoBad: 'לא הצלחתי לקרוא את התמונה. נסו תמונה בפורמט JPG או PNG.', sending: 'שולחים…', slow: 'עדיין שולחים… החיבור איטי, אפשר להמשיך לחכות.',
    ok: 'תודה! ההמלצה התקבלה ותופיע באתר אחרי שנאשר אותה.', fail: 'השליחה לא הצליחה. נסו שוב בעוד רגע.', nocfg: 'השליחה לא זמינה כרגע.',
    nameBad: 'בשם אי אפשר לכתוב קישור או כתובת אתר.', limit: 'התקבלו הרבה המלצות בזמן קצר. נסו שוב מאוחר יותר.', captcha: 'לא הצלחנו לוודא שאתם לא רובוט. רעננו את הדף ונסו שוב.'
  } : {
    of: ' out of 5', count: function (n) { return n === 1 ? '1 recommendation' : n + ' recommendations'; },
    photoOf: function (n) { return 'Photo from ' + n; },
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    name: 'Please write your name.', stars: 'Please choose a rating, 1 to 5 stars.', text: 'Please write at least 10 characters.', consent: 'Please tick the consent box.',
    photoBad: 'Could not read the photo. Please try a JPG or PNG photo.', sending: 'Sending…', slow: 'Still sending… The connection is slow; you can keep waiting.',
    ok: 'Thank you! We got your recommendation. It will appear on the site after we approve it.', fail: 'Sending failed. Please try again in a moment.', nocfg: 'Sending is not available right now.',
    nameBad: 'The name can’t contain a link or a web address.', limit: 'We got many recommendations in a short time. Please try again later.', captcha: 'We couldn’t check that you’re not a robot. Please refresh the page and try again.'
  };
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function starsText(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
  function month(d) { var m = /^(\d{4})-(\d{2})$/.exec(d || ''); return m ? T.months[+m[2] - 1] + ' ' + m[1] : ''; }

  // ---- list ----
  if (box) {
    var list = (SITE.reviews || []).filter(function (r) { return r && r.text && r.stars >= 1 && r.stars <= 5; });
    list.forEach(function (r) {
      var n = Math.round(r.stars);
      var photo = /^https:\/\//.test(r.photo || '') ? '<img class="rev-photo" src="' + esc(r.photo) + '" alt="' + esc(T.photoOf(r.name)) + '" loading="lazy">' : '';
      var a = document.createElement('article');
      a.className = 'rev-card';
      a.innerHTML = photo + '<p class="rev-stars" role="img" aria-label="' + n + T.of + '">' + starsText(n) + '</p>' +
        '<p class="rev-text" dir="auto">' + esc(r.text) + '</p><p class="rev-meta"><bdi>' + esc(r.name) + '</bdi>' + (month(r.date) ? ' · ' + esc(month(r.date)) : '') + '</p>';
      box.appendChild(a);
    });
    var empty = document.querySelector('[data-rev-empty]'); if (empty) empty.hidden = !!list.length;
    var sum = document.querySelector('[data-rev-summary]');
    if (sum && list.length) {
      var avg = list.reduce(function (t, r) { return t + Math.round(r.stars); }, 0) / list.length;
      sum.innerHTML = '<span class="rev-stars" aria-hidden="true">★</span> ' + avg.toFixed(1).replace(/\.0$/, '') + T.of + ' · ' + T.count(list.length);
      sum.hidden = false;
    }
  }
  if (!form) return;

  // ---- form ----
  var status = form.querySelector('[data-status]'), count = form.querySelector('[data-rev-count]');
  var fileIn = form.querySelector('#rev-photo'), preview = form.querySelector('[data-rev-preview]');
  var text = form.elements.text, photoData = '', photoWait = null;
  function err(id, msg) {
    var p = form.querySelector('#' + id); if (!p) return; p.textContent = msg || ''; p.hidden = !msg;
    // mark the field (or each radio in the group) as invalid so screen readers say so
    form.querySelectorAll('[aria-describedby~="' + id + '"]').forEach(function (f) {
      (f.tagName === 'FIELDSET' ? f.querySelectorAll('input') : [f]).forEach(function (x) {
        if (msg) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid');
      });
    });
  }
  function paintStars() {
    var v = +(form.querySelector('input[name="stars"]:checked') || {}).value || 0;
    form.querySelectorAll('[data-star]').forEach(function (l) { l.classList.toggle('on', +l.getAttribute('data-star') <= v); });
  }
  form.querySelectorAll('input[name="stars"]').forEach(function (r) { r.addEventListener('change', function () { paintStars(); err('rev-stars-err'); }); });
  text.addEventListener('input', function () { count.textContent = text.value.length + '/600'; if (text.value.trim().length >= 10) err('rev-text-err'); });
  form.elements.name.addEventListener('input', function () { if (form.elements.name.value.trim()) err('rev-name-err'); });

  // photo → JPEG, longest side 1600 px (the browser applies the phone's rotation when drawing)
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var q = 0.85, d = c.toDataURL('image/jpeg', q);
        while (d.length > 4 * 1024 * 1024 && q > 0.4) { q -= 0.15; d = c.toDataURL('image/jpeg', q); }
        ok(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(); };
      img.src = url;
    });
  }
  fileIn.addEventListener('change', function () {
    photoData = ''; photoWait = null; preview.hidden = true; err('rev-photo-err');
    var f = fileIn.files && fileIn.files[0]; if (!f) return;
    var job = photoWait = shrink(f).then(function (d) { if (job === photoWait) { photoData = d; preview.src = d; preview.hidden = false; } })
      .catch(function () { if (job === photoWait) { fileIn.value = ''; err('rev-photo-err', T.photoBad); } });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim(), stars = (form.querySelector('input[name="stars"]:checked') || {}).value, t = text.value.trim();
    var consent = form.elements.consent.checked, first = null;
    function need(ok, id, msg, el) { err(id, ok ? '' : msg); if (!ok && !first) first = el; }
    need(!!name, 'rev-name-err', T.name, form.elements.name);
    need(!!stars, 'rev-stars-err', T.stars, form.querySelector('#rev-s5'));
    need(t.length >= 10, 'rev-text-err', T.text, text);
    need(consent, 'rev-consent-err', T.consent, form.elements.consent);
    if (first) { first.focus(); return; }
    var CFG = SITE.forms || {}, url = (CFG.sheets || {}).url;
    if (CFG.provider !== 'sheets' || !url) { status.dataset.state = 'error'; status.textContent = T.nocfg; return; }
    var data = new URLSearchParams();
    data.set('form-name', 'review'); data.set('name', name); data.set('stars', stars); data.set('text', t);
    data.set('consent', 'yes'); data.set('language', HE ? 'he' : 'en'); data.set('bot-field', form.elements['bot-field'].value);
    var btn = form.querySelector('button[type="submit"]'); btn.disabled = true;
    status.dataset.state = 'sending'; status.textContent = T.sending;
    // very slow answer: keep waiting, but say so after ~40 s (like the other forms)
    var slowTimer = setTimeout(function () { if (status.dataset.state === 'sending') status.textContent = T.slow; }, form._slowMs || 40000);
    // a photo still being prepared (big phone photo) is waited for, so it isn't left out
    Promise.resolve(photoWait).then(function () {
      if (photoData) data.set('photo', photoData);
      var tk = form.querySelector('[name="cf-turnstile-response"]'); if (tk && tk.value) data.set('cf-turnstile-response', tk.value);
      return fetch(url, { method: 'POST', body: data });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw j;
      status.dataset.state = 'ok'; status.textContent = T.ok;
      form.reset(); photoData = ''; photoWait = null; preview.hidden = true; paintStars(); count.textContent = '0/600';
    }).catch(function (j) {
      if (j && j.field === 'name') { err('rev-name-err', T.nameBad); form.elements.name.focus(); status.dataset.state = ''; status.textContent = ''; return; }
      status.dataset.state = 'error'; status.textContent = j && j.limit ? T.limit : j && j.captcha ? T.captcha : T.fail;
    }).then(function () { clearTimeout(slowTimer); btn.disabled = false; if (window.CAPTCHA) window.CAPTCHA.reset(form); });
  });
})();
