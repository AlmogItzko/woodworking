/* Loads the products from the Google Sheet ("מוצרים" tab), then starts the rest of the site.
   Used when SITE.products.source is 'sheet' and SITE.forms.sheets.url is set.
   Otherwise the example products in site-data.js are used (handy for previews).
   A copy is kept in the browser for 5 minutes, so moving between pages is instant. */
(function () {
  // fonts load without blocking the first paint (the <link> starts as media="print")
  document.querySelectorAll('link[data-fonts]').forEach(function (l) { l.media = 'all'; });
  // keeps the page from jumping while products and page scripts load (CSS: .site-loading); removed when site.js has run
  var html = document.documentElement;
  html.classList.add('site-loading');
  function loaded() { html.classList.remove('site-loading'); }
  setTimeout(loaded, 15000);   // never leave the page held, even if a script fails
  var SITE = window.SITE || {};
  var url = ((SITE.forms || {}).sheets || {}).url || '';
  var useSheet = (SITE.products || {}).source === 'sheet' && /^https:\/\//.test(url);
  var me = document.currentScript, base = me ? me.src.replace(/products\.js(\?.*)?$/, '') : 'assets/';
  var KEY = 'shoresh-products', FRESH = 5 * 60 * 1000;

  function start() {
    var files = ['captcha.js', 'site.js', 'order.js', 'forms.js'];
    if (document.querySelector('[data-reviews]')) files.push('reviews.js');   // only the home page has recommendations
    files.forEach(function (f, i) {
      var s = document.createElement('script'); s.src = base + f; s.async = false;
      if (i === files.length - 1) { s.onload = s.onerror = function () { requestAnimationFrame(loaded); }; }
      document.body.appendChild(s);
    });
  }
  // the "הגדרות" (settings) tab in the Sheet can close ordering; its messages replace the ones in site-data.js
  function applySettings(st) {
    if (!st) return;
    var O = SITE.orders = SITE.orders || {};
    if (st.closedMessage_he) O.closedMessage_he = st.closedMessage_he;
    if (st.closedMessage) O.closedMessage = st.closedMessage;
    // "סרטון אינסטגרם בעמוד הבית": the latest video, shown on the home page
    if (st.instagramVideo) SITE.instagramVideo = st.instagramVideo;
    // approved recommendations from the 'המלצות' tab (home page)
    if (Array.isArray(st.reviews)) SITE.reviews = st.reviews;
    if (st.ordersOpen === false) {
      O.open = false;
      // the Sheet gives the reopening day; site-data's closedUntil is the last closed day
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(st.closedUntil || '');
      if (m) { var d = new Date(+m[1], +m[2] - 1, +m[3] - 1); O.closedUntil = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    }
  }
  function useList(list, settings) { applySettings(settings); window.PRODUCTS = list || []; window.PRODUCTS_FROM_SHEET = true; start(); }
  function readCache() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function writeCache(list, settings) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), list: list, settings: settings })); } catch (e) { /* storage off */ } }

  if (!useSheet) { start(); return; }
  var cached = readCache();
  if (cached && Date.now() - cached.t < FRESH) { useList(cached.list, cached.settings); return; }

  document.documentElement.classList.add('products-loading');
  var done = false;
  function finish(list, settings, failed) {
    if (done) return; done = true;
    // the Sheet didn't answer and there is no saved copy: pages say 'couldn't load, try again', not 'not found'
    if (failed && !(list && list.length)) window.PRODUCTS_FAILED = true;
    document.documentElement.classList.remove('products-loading');
    useList(list, settings);
  }
  var timer = setTimeout(function () { finish(cached ? cached.list : [], cached && cached.settings, true); }, 10000);
  fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=products')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      clearTimeout(timer);
      if (d && d.ok && Array.isArray(d.products)) { writeCache(d.products, d.settings); finish(d.products, d.settings); }
      else finish(cached ? cached.list : [], cached && cached.settings, true);
    })
    .catch(function () { clearTimeout(timer); finish(cached ? cached.list : [], cached && cached.settings, true); });
})();
