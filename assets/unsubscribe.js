/* Unsubscribe page (unsubscribe.html?e=<email>&t=<token>): the link in every newsletter email.
   The person presses the button (so email link scanners can't unsubscribe by just opening the link),
   then the Google Sheet marks them removed (?action=unsubscribe&format=json). */
(function () {
  'use strict';
  var SITE = window.SITE || {}, HE = (document.documentElement.lang || '').indexOf('he') === 0;
  var box = document.querySelector('[data-unsub]');
  if (!box) return;
  var btn = box.querySelector('[data-unsub-btn]'), msg = box.querySelector('[data-status]'), text = box.querySelector('[data-unsub-text]');
  var url = (SITE.forms || {}).provider === 'sheets' && ((SITE.forms || {}).sheets || {}).url;
  var q = new URLSearchParams(location.search), email = (q.get('e') || '').trim(), token = (q.get('t') || '').trim();
  var T = HE ? {
    btn: 'הסירו אותי מהרשימה', working: 'מסיר…', done: 'הכתובת הוסרה מרשימת התפוצה. לא יישלחו אליה עוד מיילים.',
    bad: 'הקישור לא תקין או חסר. אפשר להשיב לכל מייל שלנו או לכתוב לנו בוואטסאפ ונסיר אותך ידנית.',
    error: 'לא ניתן להסיר כרגע. נסו שוב בעוד רגע, או השיבו לכל מייל שלנו ונסיר אותך ידנית.', who: 'הכתובת: '
  } : {
    btn: 'Unsubscribe me', working: 'Removing…', done: 'You’re off the list. You won’t get more emails from us.',
    bad: 'This link is broken or incomplete. Reply to any of our emails or message us on WhatsApp and we’ll remove you.',
    error: 'We can’t remove you right now. Please try again in a moment, or reply to any of our emails and we’ll do it by hand.', who: 'Address: '
  };
  function say(t, state) { msg.textContent = t; msg.dataset.state = state || ''; }
  // The button disappears when the request ends: move focus to the result so screen readers read it.
  function finish(t) { btn.hidden = true; text.textContent = t; say(''); text.tabIndex = -1; text.focus(); }
  if (!email || !token) { btn.hidden = true; text.textContent = T.bad; return; }
  var who = document.createElement('p'); who.className = 'muted small'; who.style.margin = '-16px 0 20px';
  who.appendChild(document.createTextNode(T.who)); var b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = email; who.appendChild(b);
  text.after(who);
  btn.addEventListener('click', function () {
    if (!url) { say(T.error, 'error'); return; }
    btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = T.working; say(T.working, 'sending');
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
    fetch(url + '?action=unsubscribe&format=json&e=' + encodeURIComponent(email) + '&t=' + encodeURIComponent(token), ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(timer); btn.removeAttribute('aria-busy');
        finish(j && j.ok ? T.done : T.bad);
      })
      .catch(function () { clearTimeout(timer); btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = T.btn; say(T.error, 'error'); });
  });
})();
