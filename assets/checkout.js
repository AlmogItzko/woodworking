/* Payments connection point. Nothing here takes money yet: it decides what each Buy / Order button does,
   based on SITE.payments in site-data.js. To connect a provider later, change the provider name there and
   fill in each item's `checkout` fields — no page changes needed.
   Every purchase attempt also fires a `checkout:start` event (for analytics later). */
(function () {
  'use strict';
  var SITE = window.SITE || {}, PAY = SITE.payments || {};
  var HE = (document.documentElement.lang || '').indexOf('he') === 0;

  function digitalUrl(item) {
    var p = (PAY.digital || {}).provider || 'none', c = item.checkout || {};
    if (p === 'payhip' && c.payhipId) return 'https://payhip.com/b/' + encodeURIComponent(c.payhipId);
    if ((p === 'link' || p === 'stripe-link' || p === 'lemonsqueezy') && c.url) return c.url;
    return '';
  }
  function physicalUrl(item) {
    var p = (PAY.physical || {}).provider || 'enquiry', c = item.checkout || {};
    return p === 'link' && c.url ? c.url : '';
  }
  function fire(kind, item) {
    document.dispatchEvent(new CustomEvent('checkout:start', { detail: { kind: kind, id: item.id, price: item.price } }));
  }
  function disable(a, label) {
    a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.classList.add('is-disabled');
    a.textContent = label || (HE ? 'בקרוב' : 'Coming soon');
  }

  window.Checkout = {
    /* Plans and bundles (digital). */
    wireDigital: function (a, item) {
      var url = digitalUrl(item);
      if (!url) { disable(a); return false; }
      a.href = url; a.rel = 'noopener';
      a.addEventListener('click', function (e) {
        fire('digital', item);
        if ((PAY.digital || {}).provider === 'lemonsqueezy' && window.LemonSqueezy && window.LemonSqueezy.Url) {
          e.preventDefault(); window.LemonSqueezy.Url.Open(url);
        }
      });
      return true;
    },
    /* Finished pieces: returns 'link' when a payment page is set for the product, else 'enquiry'. */
    physicalMode: function (item) { return physicalUrl(item) ? 'link' : 'enquiry'; },
    wirePhysical: function (a, item) {
      var url = physicalUrl(item);
      if (!url) return false;
      a.href = url; a.rel = 'noopener';
      a.addEventListener('click', function () { fire('physical', item); });
      return true;
    },
    priceText: function (item, kind) {
      var cfg = (kind === 'digital' ? PAY.digital : PAY.physical) || {};
      if (item.price === null || item.price === undefined || item.price === '') return kind === 'digital' ? (HE ? 'מחיר בקרוב' : 'Price soon') : (HE ? 'מחיר לפי הזמנה' : 'Price on request');
      return (cfg.symbol || '') + Number(item.price).toLocaleString(HE ? 'he-IL' : 'en-US');
    }
  };
})();
