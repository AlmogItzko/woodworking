/* Cloudflare Turnstile on the site's forms (order, newsletter, recommendation).
   Off until SITE.forms.turnstileSiteKey is set in site-data.js. The Sheet checks the token only when
   Apps Script → Script Properties → TURNSTILE_SECRET is set, so both keys are needed for the check to work.
   The widget adds a hidden field "cf-turnstile-response" inside the form; forms.js sends it with the form,
   reviews.js adds it by hand. A token works once, so CAPTCHA.reset(form) asks for a new one after each send. */
(function () {
  var KEY = ((window.SITE || {}).forms || {}).turnstileSiteKey;
  var widgets = [];
  window.CAPTCHA = { reset: function (form) {
    if (!window.turnstile) return;
    widgets.forEach(function (w) { if (w.form === form) { try { window.turnstile.reset(w.id); } catch (e) { /* gone */ } } });
  } };
  if (!KEY) return;
  var HE = (document.documentElement.lang || 'he') !== 'en';
  window.onTurnstileReady = function () {
    document.querySelectorAll('form[data-form], form[data-review-form]').forEach(function (form) {
      if (form.querySelector('.cf-slot')) return;
      var btn = form.querySelector('[type=submit]');
      var slot = document.createElement('div'); slot.className = 'cf-slot';
      if (btn) btn.parentNode.insertBefore(slot, btn); else form.appendChild(slot);
      try {
        var id = window.turnstile.render(slot, { sitekey: KEY, size: 'flexible', appearance: 'interaction-only', language: HE ? 'he' : 'en' });
        widgets.push({ form: form, id: id });
      } catch (e) { /* the form still works; the Sheet decides */ }
    });
  };
  // load Cloudflare only when a form comes near the screen, or someone starts typing in one (speed check 31/12/2026)
  var asked = false;
  function load() {
    if (asked) return; asked = true;
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileReady';
    s.async = true; s.defer = true;
    document.head.appendChild(s);
  }
  document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('form[data-form], form[data-review-form]')) load(); });
  var forms = document.querySelectorAll('form[data-form], form[data-review-form]');
  if (!('IntersectionObserver' in window)) { load(); return; }
  var io = new IntersectionObserver(function (entries) {
    if (entries.some(function (en) { return en.isIntersecting; })) { io.disconnect(); load(); }
  }, { rootMargin: '400px 0px' });
  forms.forEach(function (f) { io.observe(f); });
})();
