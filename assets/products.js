/* Loads the products from the Google Sheet ("מוצרים" tab), then starts the rest of the site.
   Used when SITE.products.source is 'sheet' and SITE.forms.sheets.url is set.
   Otherwise the example products in site-data.js are used (handy for previews).
   A copy is kept in the browser for 5 minutes, so moving between pages is instant. */
(function () {
  var SITE = window.SITE || {};
  var url = ((SITE.forms || {}).sheets || {}).url || '';
  var useSheet = (SITE.products || {}).source === 'sheet' && /^https:\/\//.test(url);
  var me = document.currentScript, base = me ? me.src.replace(/products\.js(\?.*)?$/, '') : 'assets/';
  var KEY = 'shoresh-products', FRESH = 5 * 60 * 1000;

  function start() {
    ['site.js', 'order.js', 'forms.js'].forEach(function (f) {
      var s = document.createElement('script'); s.src = base + f; s.async = false; document.body.appendChild(s);
    });
  }
  function useList(list) { window.PRODUCTS = list || []; window.PRODUCTS_FROM_SHEET = true; start(); }
  function readCache() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function writeCache(list) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), list: list })); } catch (e) { /* storage off */ } }

  if (!useSheet) { start(); return; }
  var cached = readCache();
  if (cached && Date.now() - cached.t < FRESH) { useList(cached.list); return; }

  document.documentElement.classList.add('products-loading');
  var done = false;
  function finish(list) {
    if (done) return; done = true;
    document.documentElement.classList.remove('products-loading');
    useList(list);
  }
  var timer = setTimeout(function () { finish(cached ? cached.list : []); }, 10000);
  fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=products')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      clearTimeout(timer);
      if (d && d.ok && Array.isArray(d.products)) { writeCache(d.products); finish(d.products); }
      else finish(cached ? cached.list : []);
    })
    .catch(function () { clearTimeout(timer); finish(cached ? cached.list : []); });
})();
