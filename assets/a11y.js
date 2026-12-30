/* Accessibility menu. Settings are saved in this browser only (localStorage). */
(function () {
  'use strict';
  var he = (document.documentElement.lang || '').indexOf('he') === 0;
  var T = he ? {
    open: 'תפריט נגישות', title: 'נגישות', close: 'סגירה', reset: 'איפוס הגדרות', statement: 'הצהרת נגישות',
    text: 'גודל טקסט', bigger: 'הגדלת טקסט', smaller: 'הקטנת טקסט',
    contrast: 'ניגודיות גבוהה', mono: 'גווני אפור', links: 'הדגשת קישורים', font: 'גופן קריא',
    spacing: 'ריווח טקסט', motion: 'עצירת אנימציות', cursor: 'סמן גדול', headings: 'הדגשת כותרות', focus: 'הדגשת מיקוד'
  } : {
    open: 'Accessibility menu', title: 'Accessibility', close: 'Close', reset: 'Reset settings', statement: 'Accessibility statement',
    text: 'Text size', bigger: 'Larger text', smaller: 'Smaller text',
    contrast: 'High contrast', mono: 'Grayscale', links: 'Highlight links', font: 'Readable font',
    spacing: 'Text spacing', motion: 'Stop animations', cursor: 'Large cursor', headings: 'Highlight headings', focus: 'Highlight focus'
  };
  var TOGGLES = ['contrast', 'mono', 'links', 'font', 'spacing', 'motion', 'cursor', 'headings', 'focus'];
  var MIN = -1, MAX = 4;
  var KEY = 'a11y-settings';
  var state = { size: 0 };
  try { state = JSON.parse(localStorage.getItem(KEY)) || state; } catch (e) {}
  var root = document.documentElement;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function apply() {
    // the site's sizes are in px, so changing the root font size did nothing; zoom scales text and layout together
    // and reflows the page like browser zoom (no sideways scrolling)
    var z = state.size ? 1 + state.size * 0.125 : '';
    document.body.style.zoom = z;
    // keep the accessibility button and panel at their normal size so they stay usable
    document.querySelectorAll('.a11y-btn, .a11y-panel').forEach(function (el) { el.style.zoom = z ? 1 / z : ''; });
    TOGGLES.forEach(function (k) { root.classList.toggle('a11y-' + k, !!state[k]); });
    document.querySelectorAll('[data-a11y]').forEach(function (b) {
      b.setAttribute('aria-pressed', state[b.getAttribute('data-a11y')] ? 'true' : 'false');
    });
    var lvl = document.querySelector('.a11y-level');
    if (lvl) lvl.textContent = (100 + state.size * 12.5) + '%';
    // A− / A+ say when they've reached the limit (aria-disabled keeps them focusable)
    document.querySelectorAll('[data-size]').forEach(function (b) {
      var d = Number(b.getAttribute('data-size')), atLimit = d < 0 ? (state.size || 0) <= MIN : (state.size || 0) >= MAX;
      if (atLimit) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    });
  }

  var ICON = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="4" r="1.6" fill="currentColor"/><path d="M5 8l7 1.5L19 8M12 9.5V14m0 0l-3 6m3-6l3 6"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'a11y-btn'; btn.innerHTML = ICON;
  btn.setAttribute('aria-label', T.open); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'a11y-panel');

  var panel = document.createElement('div');
  panel.id = 'a11y-panel'; panel.className = 'a11y-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'a11y-title');
  if (he) panel.setAttribute('dir', 'rtl');
  var statementHref = 'accessibility.html'; // each language has its own statement page
  panel.innerHTML =
    '<div class="a11y-head"><h2 id="a11y-title">' + T.title + '</h2><button type="button" class="a11y-x" aria-label="' + T.close + '">×</button></div>' +
    '<div class="a11y-size" role="group" aria-label="' + T.text + '"><span>' + T.text + '</span>' +
    '<button type="button" data-size="-1" aria-label="' + T.smaller + '">A−</button><span class="a11y-level" aria-live="polite"></span>' +
    '<button type="button" data-size="1" aria-label="' + T.bigger + '">A+</button></div>' +
    '<div class="a11y-grid">' + TOGGLES.map(function (k) { return '<button type="button" data-a11y="' + k + '" aria-pressed="false">' + T[k] + '</button>'; }).join('') + '</div>' +
    '<div class="a11y-foot"><button type="button" class="a11y-reset">' + T.reset + '</button><a href="' + statementHref + '"' + '>' + T.statement + '</a></div>';

  // right after the "skip to content" link, so keyboard users reach the menu early (it is fixed on screen anyway)
  var skip = document.querySelector('body > .skip');
  if (skip) { skip.insertAdjacentElement('afterend', btn); btn.insertAdjacentElement('afterend', panel); }
  else { document.body.insertBefore(panel, document.body.firstChild); document.body.insertBefore(btn, panel); }
  apply();

  function open(v) {
    panel.hidden = !v; btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    if (v) panel.querySelector('button').focus(); else btn.focus();
  }
  btn.addEventListener('click', function () { open(panel.hidden); });
  panel.querySelector('.a11y-x').addEventListener('click', function () { open(false); });
  panel.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { open(false); return; }
    if (e.key !== 'Tab') return;
    // keep Tab inside the open panel: last → first, Shift+Tab on first → last
    var f = [].filter.call(panel.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  panel.querySelectorAll('[data-size]').forEach(function (b) {
    b.addEventListener('click', function () { state.size = Math.max(MIN, Math.min(MAX, (state.size || 0) + Number(b.getAttribute('data-size')))); save(); apply(); });
  });
  panel.querySelectorAll('[data-a11y]').forEach(function (b) {
    b.addEventListener('click', function () { var k = b.getAttribute('data-a11y'); state[k] = !state[k]; save(); apply(); });
  });
  panel.querySelector('.a11y-reset').addEventListener('click', function () { state = { size: 0 }; save(); apply(); });
  apply();
})();
