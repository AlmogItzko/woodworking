/* Page wiring for both languages: menu, shop, plans, product and plan pages. */
(function () {
  'use strict';
  // a photo that fails to load is removed (was an inline onerror=, which the Content-Security-Policy blocks)
  document.addEventListener('error', function (e) { var el = e.target; if (el && el.tagName === 'IMG' && el.hasAttribute('data-drop-broken')) el.remove(); }, true);
  var SITE = window.SITE || {}, PLANS = window.PLANS || [], PRODUCTS = window.PRODUCTS || [], SHOP = window.SHOP || { rooms: [] };
  var STR = window.SHOP_THE_ROOM, CARE = window.CARE || {}, CO = window.Checkout;
  // products from the Sheet have no ready "meta" line: build it from wood and size
  PRODUCTS.forEach(function (p) {
    p.photos = p.photos || [];
    var sz = (p.size || []).filter(function (n) { return n !== null && n !== undefined && n !== ''; }).join(' × ');
    if (!p.meta) p.meta = [p.wood, sz ? sz + ' cm' : ''].filter(Boolean).join(' · ');
    if (!p.meta_he) p.meta_he = [p.wood_he || p.wood, sz ? sz + ' ס"מ' : ''].filter(Boolean).join(' · ');
  });
  var HE = (document.documentElement.lang || '').indexOf('he') === 0;
  var ROOT = document.documentElement.getAttribute('data-root') || '';

  var T = HE ? {
    order: 'להזמנה', orderWa: 'הזמנה בוואטסאפ', payNow: 'לתשלום', buyPlan: 'לקניית התוכנית', getPlan: 'לבנות לבד? לתוכנית הבנייה',
    everything: 'חנות', allChip: 'הכול', allLine: 'כל הרהיטים נבנים לפי הזמנה בסדנה שלנו, מגיעים כקיט קל להרכבה עם הוראות מלאות, ונשלחים לכל הארץ. אפשר להוסיף הרכבה בתשלום.', roomLine: '. נבנה לפי הזמנה ומסופק בכל הארץ.',
    pieces: function (n) { return n === 1 ? 'פריט אחד' : n + ' פריטים'; }, plansN: function (n) { return n === 1 ? 'תוכנית אחת' : n + ' תוכניות'; },
    waOrder: 'שלום! אני מעוניין/ת להזמין: ', waAbout: 'לגבי: ', photo: 'תמונה: ', photoOf: 'תמונה ', of: ' מתוך ', weeks: ' שבועות', view: 'לפרטים', noProduct: 'המוצר לא נמצא', noPlan: 'התוכנית לא נמצאה', noPlanLine: 'ייתכן שהקישור ישן או שגוי.', allPlans: 'לכל תוכניות הבנייה', carousel: 'גלריה', slide: 'תמונה', photosOf: 'תמונות של ', prevPhoto: 'התמונה הקודמת', nextPhoto: 'התמונה הבאה', finishPick: 'לבחירה בהזמנה: ', coat2: 'שכבה שנייה', coats: '1 או 2 שכבות', perCoat: 'לשכבה', inclP: 'כלול', kitNote: 'המחיר לקיט להרכבה עצמית, עם הוראות מלאות. אפשר להוסיף הרכבה בהזמנה.', asmFree: 'הרכבה אצלכם בבית כלולה במחיר', asmOptional: 'הרכבה אצלכם בבית בתשלום', deliveryLine: 'לכל הארץ, או איסוף עצמי מהסדנה', shipFrom: 'מ-', shipFree: 'חינם', pickupFree: ' ללא עלות', pickupIn: 'ב', mapLink: 'מפה', backShop: 'חזרה לחנות', noItems: 'אין כרגע מוצרים להצגה.', loadFail: 'לא הצלחנו לטעון את המוצרים כרגע. בדקו את החיבור לאינטרנט ונסו שוב.', loadFailTitle: 'המוצר לא נטען', retry: 'נסו שוב',
    level: { beginner: 'מתחילים', intermediate: 'מתקדמים' }, time: { afternoon: 'אחר צהריים אחד', weekend: 'סוף שבוע', longer: 'פרויקט ארוך' },
    tools: { drill: 'מקדחה בלבד', power: 'כלים חשמליים בסיסיים' }, category: { balcony: 'מרפסת', garden: 'גינה', indoor: 'בית' },
    instaTitle: 'סרטון מהסדנה באינסטגרם', instaOpen: 'לצפייה באינסטגרם', newTab: ' (נפתח בחלון חדש)',
    notFound: 'המוצר לא נמצא', deal: 'מבצע', deals: 'מבצעים', dealsLine: 'רהיטים במחיר מופחת, לזמן מוגבל.', wasPrice: 'מחיר קודם: ', nowPrice: 'מחיר במבצע: ', noDeals: 'אין מבצעים כרגע. כדאי להצטרף לעדכונים במייל כדי לשמוע ראשונים.', ready: 'מוכן עכשיו', readyTitle: 'מוכן עכשיו', readyLine: 'רהיטים גמורים שכבר נמצאים בסדנה. יחידה אחת מכל אחד.', readyLead: 'מוכן עכשיו בסדנה', orNew: '. או רהיט חדש: '
  } : {
    order: 'Order', orderWa: 'Order on WhatsApp', payNow: 'Pay now', buyPlan: 'Buy plan', getPlan: 'Build it yourself: get the plan',
    everything: 'Shop', allChip: 'All', allLine: 'Every piece is built to order in our workshop, comes as an easy-to-assemble kit with full instructions, and is delivered anywhere in Israel. Paid assembly can be added.', roomLine: '. Built to order and delivered in Israel.',
    pieces: function (n) { return n + (n === 1 ? ' piece' : ' pieces'); }, plansN: function (n) { return n + (n === 1 ? ' plan' : ' plans'); },
    waOrder: 'Hi! I\'d like to order: ', waAbout: 'About: ', photo: 'Photo: ', photoOf: 'Photo ', of: ' of ', weeks: ' weeks', view: 'View', noProduct: 'Product not found', noPlan: 'Plan not found', noPlanLine: 'The link may be old or wrong.', allPlans: 'See all build plans', carousel: 'gallery', slide: 'photo', photosOf: 'Photos of ', prevPhoto: 'Previous photo', nextPhoto: 'Next photo', finishPick: 'Choose when you order: ', coat2: 'second coat', coats: '1 or 2 coats', perCoat: 'per coat', inclP: 'included', kitNote: 'Price for a self-assembly kit with full instructions. You can add assembly when you order.', asmFree: 'Assembly at your home included', asmOptional: 'Assembly at your home, paid', deliveryLine: 'anywhere in Israel, or pickup from the workshop', shipFrom: 'from ', shipFree: 'Free', pickupFree: ' (free)', pickupIn: ' in ', mapLink: 'map', backShop: 'Back to the shop', noItems: 'No products to show right now.', loadFail: 'We couldn’t load the products right now. Check your internet connection and try again.', loadFailTitle: 'The product didn’t load', retry: 'Try again',
    level: { beginner: 'Beginner', intermediate: 'Intermediate' }, time: { afternoon: 'One afternoon', weekend: 'A weekend', longer: 'Longer project' },
    tools: { drill: 'Drill only', power: 'Basic power tools' }, category: { balcony: 'Balcony', garden: 'Garden', indoor: 'Indoor' },
    instaTitle: 'Workshop video on Instagram', instaOpen: 'Watch on Instagram', newTab: ' (opens in a new tab)',
    notFound: 'Product not found', deal: 'Sale', deals: 'Deals', dealsLine: 'Pieces at a lower price, for a limited time.', wasPrice: 'Was ', nowPrice: 'Sale price: ', noDeals: 'No deals right now. Join the email updates to hear first.', ready: 'Ready now', readyTitle: 'Ready now', readyLine: 'Finished pieces already in the workshop. One of each.', readyLead: 'Ready now in the workshop', orNew: '. Or a new one: '
  };
  var TONES = { bedroom: '#55606A', outdoor: '#4E5A52', kitchen: '#5B5F66', living: '#4A5560', dining: '#3F4A44', gifts: '#606A62' };
  var CARD_SCALE = { bench: 0.48, table: 0.6, planter: 0.62, pergola: 0.55, stool: 0.8, shelf: 0.72, bed: 0.42, nightstand: 0.95, screen: 0.5, coffee: 0.6, dining: 0.42, board: 0.7 };
  var SIM_SCALE = { stool: 1.6, shelf: 1.4, bed: 0.95, nightstand: 1.6, screen: 1.0, coffee: 1.2, dining: 0.95, board: 1.35 };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function L(o, k) { return o ? (HE && o[k + '_he'] ? o[k + '_he'] : o[k]) : ''; }
  // brand name in the page language, taken from the page's own <title> (e.g. 'מוצר | שורש'), so Hebrew tabs say שורש
  var TITLE_BRAND = (document.title.split(' | ')[1] || SITE.brand || '').trim();
  // on a product or plan page, every WhatsApp message also carries the item name and its link, so the owner sees what it is about
  var WA_ITEM = null;
  function itemUrl(id) { return location.href.split('#')[0].split('?')[0] + '#' + encodeURIComponent(id); }
  function wa(text) {
    if (WA_ITEM) text += (text.indexOf(WA_ITEM.name) === -1 ? '\n' + T.waAbout + WA_ITEM.name : '') + '\n' + WA_ITEM.url;
    return 'https://wa.me/' + (SITE.whatsapp || '') + '?text=' + encodeURIComponent(text);
  }
  function waDefault(a) { return wa(a.getAttribute('data-wa') || (HE ? 'שלום! יש לי שאלה.' : 'Hi! I have a question.')); }
  function setWaItem(name, id) { WA_ITEM = { name: name, url: itemUrl(id) }; $$('[data-wa]').forEach(function (a) { a.href = waDefault(a); }); }
  window.shoreshWa = wa;
  // the address bar encodes Hebrew and spaces (%D7%9E…), so decode before comparing ids
  function hashId() { var h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { /* keep raw */ } return h.trim(); }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function room(id) { return byId(SHOP.rooms, id) || {}; }
  /* shop categories (a product can be in more than one). Override with SHOP.categories in site-data.js if needed.
     rooms: product rooms that belong; match: words in the product id/name; not: words that keep a product out. */
  var CATS = SHOP.categories || [
    { id: 'home', name: 'Home furniture', name_he: 'רהיטים לבית', line: 'Beds, nightstands, shelves and tables for inside the home.', line_he: 'מיטות, שידות, מדפים ושולחנות לתוך הבית.', rooms: ['bedroom', 'living', 'dining', 'kitchen'], notCare: ['board'] },
    { id: 'outdoor', name: 'Balcony and garden', name_he: 'מרפסת וגינה', line: 'Benches, tables, planters and pergolas that live outside.', line_he: 'ספסלים, שולחנות, אדניות ופרגולות שחיים בחוץ.', rooms: ['outdoor'] },
    { id: 'tables', name: 'Tables and benches', name_he: 'שולחנות וספסלים', line: 'Dining, coffee and balcony tables, and benches.', line_he: 'שולחנות אוכל, קפה ומרפסת, וספסלים.', match: ['table', 'bench', 'שולחן', 'ספסל'] },
    { id: 'small', name: 'Small items and gifts', name_he: 'פריטים קטנים ומתנות', line: 'Boards, stools and small pieces, good as gifts.', line_he: 'קרשים, שרפרפים ופריטים קטנים, מתאימים גם למתנה.', rooms: ['gifts'], care: ['board'], match: ['stool', 'שרפרף'] }
  ];
  function inCat(p, c) {
    var txt = [p.id, p.name, p.name_he].join(' ').toLowerCase();
    if (c.notCare && c.notCare.indexOf(p.care) > -1) return false;
    return (c.rooms || []).indexOf(p.room) > -1 || (c.care || []).indexOf(p.care) > -1 ||
      (c.match || []).some(function (w) { return txt.indexOf(w) > -1; });
  }
  function src(p) { return /^(https?:)?\/\//.test(p) ? p : ROOT + p; }

  /* photo block: real <img> when a photo exists, labelled placeholder otherwise; falls back if the file is missing */
  // small WebP copies made by dev/optimize_photos.py (listed in photo-sizes.js); the original JPG stays as the fallback
  var CARD_SIZES = '(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 300px';
  function srcset(p, sizes) {
    var w = (window.PHOTO_SIZES || {})[p];
    if (!w || /^(https?:)?\/\//.test(p)) return '';
    var base = 'photos/_opt/' + p.replace(/^photos\//, '').replace(/\.[a-z]+$/i, '');
    return ' srcset="' + w.map(function (x) { return esc(src(base + '-' + x + '.webp')) + ' ' + x + 'w'; }).join(', ') + '" sizes="' + (sizes || CARD_SIZES) + '"';
  }
  function photoHTML(photo, tone, note, eager, sizes) {
    var inner = '<span class="ph-note">' + esc(T.photo + note) + '</span>';
    if (photo && photo.src) {
      inner = '<img src="' + esc(src(photo.src)) + '"' + srcset(photo.src, sizes) + ' alt="' + esc(L(photo, 'alt')) + '"' + (eager === true ? ' fetchpriority="high"' : eager ? '' : ' loading="lazy"') + ' decoding="async" data-drop-broken>' + inner.replace('ph-note', 'ph-note ph-fallback');
    }
    return '<div class="ph" style="background:' + tone + '">' + inner + '</div>';
  }

  /* ---------- global ---------- */
  // preview mode for the owner: ?preview in the address shows the 'Photo: …' notes on empty photo boxes (kept while browsing)
  try {
    if (/[?&]preview\b/.test(location.search)) sessionStorage.setItem('shoresh-preview', '1');
    if (sessionStorage.getItem('shoresh-preview')) document.documentElement.classList.add('show-ph-notes');
  } catch (e) { if (/[?&]preview\b/.test(location.search)) document.documentElement.classList.add('show-ph-notes'); }
  var tog = $('.menu-toggle'), nav = $('.nav');
  if (tog && nav) {
    var setNav = function (o) { nav.classList.toggle('open', o); tog.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    tog.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
    // close the phone menu after a link is chosen (a same-page link like 'צור קשר' left it open over the content),
    // with Esc (focus back on the menu button), or with a tap outside it
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); tog.focus(); } });
    document.addEventListener('click', function (e) { if (nav.classList.contains('open') && !nav.contains(e.target) && !tog.contains(e.target)) setNav(false); });
    // Tab past the last link closes the menu instead of leaving it open over the page
    nav.addEventListener('focusout', function (e) { var t = e.relatedTarget; if (nav.classList.contains('open') && t && !nav.contains(t) && !tog.contains(t)) setNav(false); });
  }
  $$('[data-wa]').forEach(function (a) { a.href = waDefault(a); a.target = '_blank'; a.rel = 'noopener'; });
  // links added later (e.g. the 'orders closed' box) get the item link too
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-wa]'); if (a) a.href = waDefault(a); }, true);
  $$('[data-email]').forEach(function (a) { a.href = 'mailto:' + SITE.email; a.textContent = SITE.email; });
  $$('[data-phone]').forEach(function (a) { a.href = 'tel:' + String(SITE.phone).replace(/[^\d+]/g, ''); a.textContent = SITE.phone; });
  $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });
  // keep the language switch on the same item (product.html#id → ../en/product.html#id)
  $$('[data-lang-switch]').forEach(function (a) { a.addEventListener('click', function () { if (location.hash) a.href = a.getAttribute('href').split('#')[0] + location.hash; }); });

  // site-wide photos (hero, maker, studio) from SITE.photos
  $$('[data-photo]').forEach(function (box) {
    var ph = (SITE.photos || {})[box.getAttribute('data-photo')];
    var have = box.querySelector('img');
    // the hero photo is already in the HTML (built from site-data.js), so it starts loading at once; replace it only if site-data changed
    if (have && ph && ph.src && have.getAttribute('src') === src(ph.src)) return;
    if (have) have.remove();
    if (ph && ph.src) box.insertAdjacentHTML('afterbegin', '<img src="' + esc(src(ph.src)) + '"' + srcset(ph.src, '100vw') + ' alt="' + esc(L(ph, 'alt')) + '" decoding="async" data-drop-broken>');
  });
  $$('[data-photo] .ph-note').forEach(function (n) { n.classList.add('ph-fallback'); });

  /* ---------- cards ---------- */
  /* deals: wasPrice (Sheet 'מחיר לפני הנחה') above the price → old price struck through */
  function isDeal(p) { return Number(p.wasPrice) > 0 && Number(p.price) > 0 && Number(p.wasPrice) > Number(p.price); }
  function priceHTML(p) {
    var now = esc(CO.priceText(p, 'physical'));
    if (!isDeal(p)) return now;
    return '<span class="sr-only">' + esc(T.nowPrice) + '</span>' + now + ' <del class="was-price"><span class="sr-only">' + esc(T.wasPrice) + '</span>' + esc(CO.priceText({ price: p.wasPrice }, 'physical')) + '</del>';
  }
  function productCard(p) {
    var d = document.createElement('article');
    d.className = 'product'; d.setAttribute('data-room', p.room);
    d.innerHTML = photoHTML(p.photos[0], TONES[p.room] || '#55606A', L(p, 'name')) +
      (p.ready ? '<span class="ready-badge">' + esc(T.ready) + '</span>' : isDeal(p) ? '<span class="ready-badge deal-badge">' + esc(T.deal) + '</span>' : '') +
      '<h3 class="p-name"><a href="product.html#' + esc(p.id) + '">' + esc(L(p, 'name')) + '</a></h3>' +
      '<p class="p-meta">' + esc(L(p, 'meta')) + '</p>' +
      (p.ready && L(p, 'readyNote') ? '<p class="p-ready">' + esc(L(p, 'readyNote')) + '</p>' : '') +
      '<p class="p-price">' + priceHTML(p) + '</p>' +
      (isDeal(p) && L(p, 'dealNote') ? '<p class="p-ready">' + esc(L(p, 'dealNote')) + '</p>' : '') +
      (p.plan && byId(PLANS, p.plan) ? '<a class="plan-link" href="plan.html#' + esc(p.plan) + '">' + esc(T.getPlan) + '</a>' : '');
    return d;
  }
  function planCard(p) {
    var art = document.createElement('article');
    art.className = 'card';
    art.innerHTML =
      '<div class="stage"><span class="level">' + esc(T.level[p.level]) + '</span></div>' +
      '<div class="card-body">' +
      '<h3><a href="plan.html#' + encodeURIComponent(p.id) + '">' + esc(L(p, 'name')) + '</a></h3>' +
      '<p class="card-meta">' + esc(p.size.split(' ')[0]) + (HE ? ' מ״מ · ' : ' mm · ') + esc(T.time[p.time]) + ' · ' + esc(T.tools[p.tools]) + '</p>' +
      '<div class="card-foot"><span class="price">' + esc(CO.priceText(p, 'digital')) + '</span>' +
      '<a class="btn btn-accent" data-buy>' + esc(T.buyPlan) + '</a></div></div>';
    Model3D.mount($('.stage', art), p.model, { mode: 'static', rig: 'rig-card', scale: CARD_SCALE[p.model] || 0.6 });
    $('.stage', art).removeAttribute('aria-hidden');
    $('.stage .origin', art).setAttribute('aria-hidden', 'true');
    var buy = $('[data-buy]', art);
    if (CO.wireDigital(buy, p)) buy.setAttribute('aria-label', T.buyPlan + ': ' + L(p, 'name'));
    return art;
  }

  // empty list: either there really are no products, or the Sheet didn't answer (then offer 'try again')
  var emptyNote = function () {
    if (!window.PRODUCTS_FAILED) return '<p class="muted">' + esc(T.noItems) + '</p>';
    return '<p class="muted load-fail" role="status">' + esc(T.loadFail) + ' <a href="" data-retry>' + esc(T.retry) + '</a></p>';
  };
  document.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) { e.preventDefault(); location.reload(); } });

  /* ---------- home ---------- */
  var all = $('[data-all]');
  if (all) {
    PRODUCTS.forEach(function (p) { all.appendChild(productCard(p)); });
    if (!PRODUCTS.length) all.insertAdjacentHTML('afterend', emptyNote());
  }
  // "Ready now": finished pieces already in the workshop ("מוכן במלאי" = כן in the Sheet); hidden when there are none
  var readyBox = $('[data-ready]');
  if (readyBox) {
    var readyList = PRODUCTS.filter(function (p) { return p.ready; });
    readyList.slice(0, 4).forEach(function (p) { readyBox.appendChild(productCard(p)); });
    var readySec = readyBox.closest('section'); if (readySec) readySec.hidden = !readyList.length;
  }
  var fresh = $('[data-new]');
  if (fresh) {
    // only products marked 'חדש' = כן; none → the whole section is hidden (owner, 2026-12-20)
    var newList = PRODUCTS.filter(function (p) { return p.isNew; });
    newList.slice(0, 4).forEach(function (p) { fresh.appendChild(productCard(p)); });
    var newSec = fresh.closest('section');
    if (!PRODUCTS.length) fresh.insertAdjacentHTML('afterend', emptyNote());   // the Sheet didn't load: say so
    else if (newSec) newSec.hidden = !newList.length;
  }
  var catBox = $('[data-cats]');
  if (catBox) CATS.forEach(function (c) {
    var list = PRODUCTS.filter(function (p) { return inCat(p, c); });
    if (!list.length) return;
    var ph = (list.filter(function (p) { return p.photos && p.photos[0]; })[0] || {}).photos;
    var a = document.createElement('a');
    a.className = 'cat'; a.href = 'collection.html#' + c.id;
    a.innerHTML = photoHTML(ph && ph[0], TONES[(list[0] || {}).room] || '#55606A', L(c, 'name')).replace(/<span class="ph-note[^"]*">[^<]*<\/span>/, '').replace(/ alt="[^"]*"/, ' alt=""') +
      '<span class="cat-name">' + esc(L(c, 'name')) + '</span>';   // no item count (owner, 2026-12-11)
    catBox.appendChild(a);
  });

  // Latest Instagram video (Sheet הגדרות 'סרטון אינסטגרם בעמוד הבית'); hidden when there is no link
  var insta = $('[data-insta]');
  if (insta) {
    var im = /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i.exec(SITE.instagramVideo || '');
    if (im) {
      var kind = /^p$/i.test(im[1]) ? 'p' : /^tv$/i.test(im[1]) ? 'tv' : 'reel', postUrl = 'https://www.instagram.com/' + kind + '/' + im[2] + '/';
      $('[data-insta-box]', insta).innerHTML = '<iframe src="' + postUrl + 'embed/" title="' + esc(T.instaTitle) + '" loading="lazy" allowfullscreen></iframe>' +
        '<p class="small"><a href="' + postUrl + '" target="_blank" rel="noopener">' + esc(T.instaOpen) + '<span class="sr-only">' + esc(T.newTab) + '</span></a></p>';
      insta.hidden = false;
    }
  }

  var strRoot = $('[data-str]');
  if (strRoot && STR) {
    var photo = $('[data-str-photo]', strRoot), card = $('[data-str-card]', strRoot);
    photo.insertAdjacentHTML('afterbegin', photoHTML(STR.photo ? { src: STR.photo, alt: STR.alt, alt_he: STR.alt_he } : null, '#4E5A52', L(STR, 'note'), 'eager', '(max-width: 900px) 100vw, 50vw'));
    var btns = STR.spots.map(function (s, i) {
      var p = byId(PRODUCTS, s.product); if (!p) return null;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'spot'; b.style.left = s.x + '%'; b.style.top = s.y + '%';
      b.setAttribute('aria-label', L(p, 'name')); b.innerHTML = '<span></span>';
      b.addEventListener('click', function () { show(i); });
      photo.appendChild(b); return b;
    });
    var show = function (i) {
      var p = byId(PRODUCTS, STR.spots[i].product); if (!p) return;
      btns.forEach(function (b, j) { if (b) b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      card.innerHTML = photoHTML(p.photos[0], TONES[p.room], '').replace(/<span class="ph-note[^"]*">[^<]*<\/span>/, '') +
        '<div style="min-width:0"><p style="font-weight:700;font-size:19px">' + esc(L(p, 'name')) + '</p><p class="muted" style="font-size:15px;margin-bottom:6px">' + esc(L(p, 'meta')) + '</p>' +
        '<a href="product.html#' + esc(p.id) + '">' + esc(CO.priceText(p, 'physical')) + ' · ' + esc(T.view) + '</a></div>';
    };
    var first = btns.findIndex(function (b) { return b; });
    if (first === -1) strRoot.hidden = true; else show(first);
  }

  /* ---------- collection ---------- */
  var coll = $('[data-collection]');
  if (coll) {
    var items = PRODUCTS.map(function (p) { var el = productCard(p); coll.appendChild(el); return { p: p, el: el }; });
    var chips = $('[data-cat-chips]');
    if (chips) chips.innerHTML = [{ id: 'all', name: T.allChip, name_he: T.allChip }].concat(CATS.filter(function (c) { return PRODUCTS.some(function (p) { return inCat(p, c); }); }))
      .concat(PRODUCTS.some(function (p) { return p.ready; }) ? [{ id: 'ready', name: T.readyTitle, name_he: T.readyTitle }] : [])
      .concat(PRODUCTS.some(isDeal) ? [{ id: 'deals', name: T.deals, name_he: T.deals }] : [])
      .map(function (c) { return '<a class="chip" data-cat="' + c.id + '" href="collection.html' + (c.id === 'all' ? '' : '#' + c.id) + '">' + esc(L(c, 'name')) + '</a>'; }).join('');
    // the 'all' chip has no hash: clicking it from a filtered view must re-filter
    if (chips) chips.addEventListener('click', function (e) { var a = e.target.closest('a[data-cat="all"]'); if (a && location.hash) { e.preventDefault(); history.pushState(null, '', 'collection.html'); apply(); } });
    if (!PRODUCTS.length) coll.insertAdjacentHTML('afterend', emptyNote());
    var apply = function () {
      var cur = hashId(), cat = byId(CATS, cur);
      if (!cat && !room(cur).id && cur !== 'ready' && cur !== 'deals') cur = 'all';
      // old links (#gifts, #bedroom …) still work as room filters
      var r = cur === 'ready' ? { name: T.readyTitle, name_he: T.readyTitle, line: T.readyLine, line_he: T.readyLine } : cur === 'deals' ? { name: T.deals, name_he: T.deals } : cat || room(cur), n = 0;
      items.forEach(function (it) { var ok = cur === 'all' || (cur === 'ready' ? it.p.ready : cur === 'deals' ? isDeal(it.p) : cat ? inCat(it.p, cat) : it.p.room === cur); it.el.hidden = !ok; if (ok) n++; });
      var none = $('[data-coll-none]'); if (none) none.remove();
      if (cur === 'deals' && !n) coll.insertAdjacentHTML('afterend', '<p class="muted" data-coll-none>' + esc(T.noDeals) + ' <a href="newsletter.html">' + esc(HE ? 'לעדכונים במייל' : 'Email updates') + '</a></p>');
      $$('[data-cat-chips] a').forEach(function (a) { var on = a.getAttribute('data-cat') === cur; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      // all products: the title is just 'Shop' (no 'All' heading); a filtered view shows 'Shop' above the filter name
      var eb = $('[data-coll-eyebrow]'); if (eb) eb.hidden = cur === 'all';
      $('[data-coll-title]').textContent = cur === 'all' ? T.everything : L(r, 'name');
      $('[data-coll-line]').textContent = cur === 'all' ? T.allLine : cur === 'ready' ? T.readyLine : cur === 'deals' ? T.dealsLine : cat ? L(cat, 'line') : L(r, 'line') + T.roomLine;
      // no item count on the shop page (owner, 2026-12-11); the empty line keeps the spacing above the products
    };
    window.addEventListener('hashchange', apply);
    apply();
  }

  /* pickup place: SITE.shipping.pickup.city (+ address → map link). Without them: just 'pickup from the workshop'. */
  function pickupPlace() {
    var pk = (SITE.shipping || {}).pickup || {}, city = L(pk, 'city'), addr = L(pk, 'address');
    var map = pk.mapUrl || (addr || city ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([pk.address_he || pk.address, pk.city_he || pk.city].filter(Boolean).join(', ')) : '');
    return { city: city, addr: addr, map: map };
  }
  window.shoreshPickup = pickupPlace;
  function deliveryHTML() {
    var pp0 = pickupPlace(), place = pp0.addr ? pp0.addr + (pp0.city && pp0.addr.indexOf(pp0.city) === -1 ? ', ' + pp0.city : '') : pp0.city;
    // delivery price from SITE.shipping.zones: all the same → '₪49 לכל הארץ'; different → 'מ-₪39 לכל הארץ'; any unknown → no price
    var zs = ((SITE.shipping || {}).zones || []).map(function (z) { return z.price; });
    var known = zs.length && zs.every(function (v) { return typeof v === 'number' && isFinite(v); });
    var lo = known ? Math.min.apply(null, zs) : null, same = known && zs.every(function (v) { return v === lo; });
    var pre = !known ? '' : lo === 0 && same ? T.shipFree + ' ' : (same ? '' : T.shipFrom) + CO.priceText({ price: lo }, 'physical') + ' ';
    return esc(pre + T.deliveryLine + (place ? (HE ? ' ' + T.pickupIn + place : T.pickupIn + place) : '') + (known && (((SITE.shipping || {}).pickup || {}).price || 0) === 0 ? T.pickupFree : '') + '.') +
      (pp0.map ? ' <a href="' + esc(pp0.map) + '" target="_blank" rel="noopener">' + esc(T.mapLink) + '<span class="sr-only">' + esc(HE ? ' (נפתח בחלון חדש)' : ' (opens in a new tab)') + '</span></a>' : '');
  }

  /* fixed product size: [length, depth, height] in cm → "120 × 45 × 46 cm" */
  function sizeText(p) {
    var parts = (p.size || []).filter(function (n) { return n !== null && n !== undefined && n !== ''; });
    var t = parts.length ? parts.join(' × ') + (HE ? ' ס"מ' : ' cm') : '';
    var note = L(p, 'sizeNote');
    return t + (note ? (t ? ' · ' : '') + note : '');
  }
  window.sizeText = sizeText;

  /* "Will it fit?": top-view drawing + space needed around big pieces (dining table, bed, coffee table) */
  function fitKind(p) {
    var pl = p.plan && byId(PLANS, p.plan), m = pl && pl.model;
    if (m === 'dining' || m === 'bed' || m === 'coffee') return m;
    var s = [p.id, p.name, p.name_he].join(' ').toLowerCase();
    if (/dining|שולחן אוכל|פינת אוכל/.test(s)) return 'dining';
    if (/coffee|שולחן קפה|שולחן סלון/.test(s)) return 'coffee';
    if (/\bbed\b|מיטה/.test(s)) return 'bed';
    return '';
  }
  function fitHTML(p) {
    var k = fitKind(p), sz = p.size || [], l = Number(sz[0]), w = Number(sz[1]);
    if (!k || !(l > 0) || !(w > 0)) return '';
    var cm = HE ? ' ס"מ' : ' cm', x = ' × ';
    // margins around the piece: [top, end, bottom, start] in cm (drawing: length across)
    var m, txt, seats = 0;
    if (k === 'dining') {
      m = [90, 90, 90, 90]; seats = 2 * Math.floor(l / 60) + (w >= 85 ? 2 : 0);
      txt = HE ? 'עד ' + seats + ' סועדים. כדאי להשאיר כ-90 ס"מ פנויים מכל צד, לכיסאות ולמעבר: מקום של לפחות ' + (l + 180) + x + (w + 180) + cm + '.'
        : 'Seats up to ' + seats + '. Leave about 90 cm free on every side for chairs and walking: a space of at least ' + (l + 180) + x + (w + 180) + cm + '.';
    } else if (k === 'bed') {
      m = [60, 60, 60, 0];
      txt = HE ? 'ראש המיטה צמוד לקיר. כדאי להשאיר כ-60 ס"מ בשני הצדדים ובצד הרגליים: מקום של כ-' + (l + 60) + x + (w + 120) + cm + '.'
        : 'Headboard against the wall. Leave about 60 cm on both sides and at the foot: a space of about ' + (l + 60) + x + (w + 120) + cm + '.';
    } else {
      m = [60, 60, 45, 60];
      txt = HE ? 'כדאי להשאיר כ-45 ס"מ בין השולחן לספה, וכ-60 ס"מ למעבר מסביב: מקום של כ-' + (l + 120) + x + (w + 105) + cm + '.'
        : 'Keep about 45 cm between the table and the sofa, and about 60 cm to walk around it: a space of about ' + (l + 120) + x + (w + 105) + cm + '.';
    }
    var W = m[3] + l + m[1], H = m[0] + w + m[2], f = Math.max(W, H) / 16, pad = f * 0.6, s = '';
    var X = function (v) { return HE ? W - v : v; };            // mirror for RTL so "start" is on the right
    var rect = function (x0, y0, rw, rh, a) { var xa = HE ? W - x0 - rw : x0; return '<rect x="' + xa + '" y="' + y0 + '" width="' + rw + '" height="' + rh + '" ' + a + '/>'; };
    var t = function (tx, ty, v, a) { return '<text x="' + X(tx) + '" y="' + ty + '" text-anchor="middle" dominant-baseline="middle" font-size="' + (a && a.indexOf('weight') > 0 ? f : f * 0.85) + '"' + (a || '') + '>' + v + '</text>'; };
    s += rect(0, 0, W, H, 'fill="none" stroke="currentColor" stroke-opacity=".55" stroke-dasharray="' + f / 2 + ' ' + f / 3 + '" stroke-width="' + f / 10 + '"');
    if (k === 'bed') s += rect(0, 0, f / 2.5, H, 'fill="currentColor" fill-opacity=".55"');
    if (k === 'coffee') s += rect(m[3] - 10, H - f * 0.9, l + 20, f * 0.9, 'fill="currentColor" fill-opacity=".25"');
    if (seats) {
      var per = Math.floor(seats / 2) - (w >= 85 ? 1 : 0), cs = Math.min(45, l / per - 12);
      for (var i = 0; i < per; i++) {
        var cx = m[3] + (l / per) * (i + 0.5) - cs / 2;
        s += rect(cx, m[0] - cs - 4, cs, cs, 'rx="6" fill="currentColor" fill-opacity=".25"') + rect(cx, m[0] + w + 4, cs, cs, 'rx="6" fill="currentColor" fill-opacity=".25"');
      }
      if (w >= 85) { s += rect(m[3] - cs - 4, m[0] + w / 2 - cs / 2, cs, cs, 'rx="6" fill="currentColor" fill-opacity=".25"') + rect(m[3] + l + 4, m[0] + w / 2 - cs / 2, cs, cs, 'rx="6" fill="currentColor" fill-opacity=".25"'); }
    }
    s += rect(m[3], m[0], l, w, 'rx="4" fill="var(--accent)" fill-opacity=".9"');
    s += t(m[3] + l / 2, m[0] + w / 2, l + x + w, ' fill="var(--accent-ink)" font-weight="600"');
    if (m[0] >= f * 1.6) s += t(m[3] + l / 2, (seats ? f * 0.8 : m[0] / 2), m[0] + cm);
    if (m[1] >= f * 2.4) s += t(m[3] + l + m[1] / 2, m[0] + w / 2 - (seats ? f * 2.4 : 0), m[1] + cm);
    if (k === 'coffee') s += t(m[3] + l / 2, H - f * 0.45, HE ? 'ספה' : 'Sofa');
    if (k === 'bed') s += t(f * 1.3, f * 1.0, HE ? 'קיר' : 'Wall', ' text-anchor="' + (HE ? 'end' : 'start') + '"');
    return '<svg class="fit-svg" viewBox="' + (-pad) + ' ' + (-pad) + ' ' + (W + 2 * pad) + ' ' + (H + 2 * pad) + '" aria-hidden="true" focusable="false">' + s + '</svg>' +
      '<p class="small">' + esc(txt) + '</p><p class="small muted">' + esc(HE ? 'טיפ: סמנו את המידות על הרצפה בנייר דבק כדי לראות איך זה מרגיש בחדר.' : 'Tip: mark the size on the floor with masking tape to see how it feels in the room.') + '</p>';
  }

  /* ---------- product page ---------- */
  var pp = $('[data-product-page]');
  if (pp) {
    var pid = hashId();
    if (pid && document.getElementById(pid)) pid = '';   // e.g. #order from an old link
    var prod = byId(PRODUCTS, pid) || (pid ? null : PRODUCTS[0]);
    if (!prod) {
      var failed = window.PRODUCTS_FAILED;
      pp.innerHTML = '<div class="wrap" style="padding-top:160px;padding-bottom:120px"><h1>' + esc(failed ? T.loadFailTitle : T.noProduct) + '</h1>' +
        (failed ? '<p>' + esc(T.loadFail) + '</p><p><a class="btn btn-accent" href="" data-retry>' + esc(T.retry) + '</a></p>' : '') +
        '<p><a href="collection.html">' + esc(T.backShop) + '</a></p></div>';
      prod = null;
    }
    if (prod) {
    document.title = L(prod, 'name') + ' | ' + TITLE_BRAND;
    setWaItem(L(prod, 'name'), prod.id);
    var set = function (k, v) { $$('[data-p="' + k + '"]', pp).forEach(function (e) { e.textContent = v; }); };
    ['name', 'meta', 'desc', 'wood'].forEach(function (k) { set(k, L(prod, k)); });
    set('dims', sizeText(prod));
    set('lead', prod.ready ? T.readyLead + (L(prod, 'readyNote') ? ' · ' + L(prod, 'readyNote') : '') + (prod.leadWeeks ? T.orNew + prod.leadWeeks + T.weeks : '') : prod.leadWeeks ? prod.leadWeeks + T.weeks : '—');
    set('care', (CARE[prod.care] || {})[HE ? 'he' : 'en'] || '');
    var dl = $('[data-p="delivery"]', pp); if (dl) dl.innerHTML = deliveryHTML();
    var rl = $('[data-room-link]', pp); if (rl) rl.href = 'room.html#' + encodeURIComponent(prod.id);
    var fitBox = $('[data-fit]', pp), fit = fitHTML(prod);
    if (fitBox && fit) { $('[data-fit-body]', fitBox).innerHTML = fit; fitBox.hidden = false; }
    set('price', CO.priceText(prod, 'physical'));
    if (isDeal(prod)) $$('[data-p="price"]', pp).forEach(function (e) { e.innerHTML = priceHTML(prod); });
    var dn = $('[data-p="priceNote"]', pp); if (dn && isDeal(prod) && L(prod, 'dealNote')) { dn.textContent = L(prod, 'dealNote'); dn.hidden = false; }
    // kit price + optional paid assembly
    var asm = prod.assemblyPrice, asmOn = (SITE.assembly || {}).enabled !== false && asm !== null && asm !== undefined && asm !== '';
    var ar = $('[data-p-row="assembly"]', pp), ad = $('[data-p="assembly"]', pp);
    if (ad) {
      if (asmOn) ad.textContent = Number(asm) === 0 ? T.asmFree : T.asmOptional + ' · \u2066+' + CO.priceText({ price: Number(asm) }, 'physical') + '\u2069';
      else { ad.hidden = true; if (ar) ar.hidden = true; }
    }
    // finish choice (up to 2) + optional second coat, chosen in the order form
    var fins = (prod.finishes || []).filter(function (f) { return f && (f.name || f.name_he); });
    if (!fins.length && prod.care !== 'board') fins = (SITE.finishOptions || []).slice();
    var l2 = prod.layer2Price; if (l2 === '' || l2 === undefined || isNaN(Number(l2))) l2 = null; else if (l2 !== null) l2 = Number(l2);
    var money = function (n) { return CO.priceText({ price: Number(n) }, 'physical'); };
    var fr = $('[data-p-row="finish"]', pp), fd = $('[data-p="finish"]', pp);
    if (fd) {
      var known = function (v) { return v !== null && v !== undefined && v !== '' && !isNaN(Number(v)); };
      var parts;
      if (prod.perCoat) {
        // one finish list from the Sheet + one price per coat (both coats are the same finish)
        parts = fins.map(function (f) { return L(f, 'name'); });
        parts.push(T.coats + (l2 !== null ? ' (' + (l2 ? '+' + money(l2) + ' ' + T.perCoat : T.inclP) + ')' : ''));
      } else {
        parts = fins.map(function (f) { return L(f, 'name') + (known(f.price) ? ' (' + (Number(f.price) ? '+' + money(f.price) : T.inclP) + ')' : ''); });
        if (fins.length) parts.push(T.coats + (l2 !== null ? ' (' + T.coat2 + ' ' + (l2 ? '+' + money(l2) : T.inclP) + ')' : ''));
      }
      if (parts.length) fd.textContent = T.finishPick + parts.join(' · ');
      else { fd.hidden = true; if (fr) fr.hidden = true; }
    }

    // gallery: swipe / arrows / keyboard / thumbnails, all in sync
    var gal = $('[data-gallery]', pp), main = $('[data-gallery-main]', gal), thumbs = $('[data-gallery-thumbs]', gal);
    var photos = prod.photos.length ? prod.photos : [null, null, null];
    var notes = HE ? ['במקום, בתוך החדר', 'פרטים וחיבורים', 'מידות ביחס לחדר'] : ['In place, in the room', 'Details and joints', 'Scale in the room'];
    var many = photos.length > 1, cur = 0;
    // drawn chevrons: text arrows (‹ ›) are flipped by the browser in Hebrew and pointed inward
    var chev = function (d) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + (d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; };
    var reduce = function () { return document.documentElement.classList.contains('a11y-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
    main.setAttribute('role', 'region'); main.setAttribute('aria-roledescription', T.carousel); main.setAttribute('aria-label', T.photosOf + L(prod, 'name'));
    main.innerHTML = '<div class="gallery-track"' + (many ? ' tabindex="0"' : '') + '>' + photos.map(function (ph, i) {
      return '<div class="gallery-slide" role="group" aria-roledescription="' + esc(T.slide) + '" aria-label="' + (i + 1) + T.of + photos.length + '">' +
        photoHTML(ph, TONES[prod.room], L(prod, 'name') + ' — ' + notes[i % notes.length], i === 0, '(max-width: 900px) 100vw, 55vw') + '</div>';
    }).join('') + '</div>' + (many ?
      '<button type="button" class="gallery-nav prev" data-gal="-1" aria-label="' + esc(T.prevPhoto) + '">' + chev(HE ? 'r' : 'l') + '</button>' +
      '<button type="button" class="gallery-nav next" data-gal="1" aria-label="' + esc(T.nextPhoto) + '">' + chev(HE ? 'l' : 'r') + '</button>' +
      '<p class="gallery-count" aria-live="polite"><span data-gal-cur>1</span> / ' + photos.length + '</p>' : '');
    var track = $('.gallery-track', main), slides = $$('.gallery-slide', main);
    var mark = function (i) {
      cur = i;
      var c = $('[data-gal-cur]', main); if (c) c.textContent = i + 1;
      $$('button', thumbs).forEach(function (b, j) { b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      var pv = $('.gallery-nav.prev', main), nx = $('.gallery-nav.next', main);
      if (pv) pv.disabled = i === 0; if (nx) nx.disabled = i === photos.length - 1;
    };
    var go = function (i) {
      i = Math.max(0, Math.min(photos.length - 1, i));
      var sl = slides[i], tr = track.getBoundingClientRect(), r = sl.getBoundingClientRect();
      track.scrollBy({ left: r.left - tr.left, behavior: reduce() ? 'auto' : 'smooth' });
      mark(i);
    };
    // which slide is showing (works in RTL and LTR, after a swipe too)
    var syncT;
    track.addEventListener('scroll', function () {
      clearTimeout(syncT);
      syncT = setTimeout(function () {
        var tr = track.getBoundingClientRect(), best = 0, d = Infinity;
        slides.forEach(function (sl, j) { var x = Math.abs(sl.getBoundingClientRect().left - tr.left); if (x < d) { d = x; best = j; } });
        if (best !== cur) mark(best);
      }, 80);
    }, { passive: true });
    $$('.gallery-nav', main).forEach(function (b) { b.addEventListener('click', function () { go(cur + Number(b.getAttribute('data-gal'))); }); });
    track.addEventListener('keydown', function (e) {
      var fwd = HE ? 'ArrowLeft' : 'ArrowRight', back = HE ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd) { e.preventDefault(); go(cur + 1); }
      else if (e.key === back) { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(photos.length - 1); }
    });
    if (many) photos.forEach(function (ph, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'thumb';
      b.setAttribute('aria-label', T.photoOf + (i + 1) + T.of + photos.length);
      b.innerHTML = photoHTML(ph, TONES[prod.room], '', false, '120px').replace(/<span class="ph-note[^"]*">[^<]*<\/span>/, '');
      b.addEventListener('click', function () { go(i); });
      thumbs.appendChild(b);
    });
    else thumbs.hidden = true;
    mark(0);

    // actions: pay link if set up, otherwise enquiry (form + WhatsApp)
    var pay = $('[data-pay]', pp), waBtn = $('[data-order-wa]', pp);
    var approval = (SITE.orders || {}).approval || 'manual';
    if (approval === 'auto' && CO.physicalMode(prod) === 'link') { CO.wirePhysical(pay, prod); pay.textContent = T.payNow; pay.hidden = false; }
    var oform = $('#order form', pp);
    if (oform) {
      oform.setAttribute('data-price', prod.price || ''); oform.setAttribute('data-product', prod.id); oform.setAttribute('data-room', prod.room);
      oform.setAttribute('data-size', sizeText(prod));
      if (asmOn) oform.setAttribute('data-assembly', Number(asm)); else oform.removeAttribute('data-assembly');
      if (fins.length) oform.setAttribute('data-finishes', JSON.stringify(fins)); else oform.removeAttribute('data-finishes');
      if (prod.perCoat) oform.setAttribute('data-per-coat', ''); else oform.removeAttribute('data-per-coat');
      if (l2 !== null) oform.setAttribute('data-layer2', l2); else oform.removeAttribute('data-layer2');
      if (prod.ready) { oform.setAttribute('data-ready', ''); oform.setAttribute('data-lead', prod.leadWeeks || ''); oform.setAttribute('data-ready-note', L(prod, 'readyNote') || ''); }
      var sz = prod.size || [];
      ['length', 'width', 'height'].forEach(function (n, i) {
        var h = oform.querySelector('input[name="' + n + '"]');
        if (!h) { h = document.createElement('input'); h.type = 'hidden'; h.name = n; oform.appendChild(h); }
        h.value = sz[i] == null ? '' : sz[i];
      });
    }
    waBtn.href = wa(T.waOrder + L(prod, 'name')); waBtn.target = '_blank'; waBtn.rel = 'noopener';
    var hidden = $('input[name="product"]', pp); if (hidden) hidden.value = prod.name_he || prod.name;
    var hid = $('input[name="product_id"]', pp); if (hid) hid.value = prod.id;
    var ofor = $('[data-order-for]', pp); if (ofor) ofor.textContent = L(prod, 'name');

    // 3D: how the piece is built (from its build plan's model), inside the product page
    var plan3d = prod.plan && byId(PLANS, prod.plan), simBox = $('[data-product-sim]', pp);
    if (plan3d && simBox && window.Model3D && Model3D.MODELS[plan3d.model]) {
      $('#how-built', pp).hidden = false;
      Model3D.simulator(simBox, plan3d.model, { scale: SIM_SCALE[plan3d.model] || 1.15 });
    }
    // plan teaser
    var teaser = $('[data-plan-teaser]', pp);
    if (teaser) {
      var pl = prod.plan && byId(PLANS, prod.plan);
      if (pl) { $('a', teaser).href = 'plan.html#' + pl.id; teaser.hidden = false; }
    }
    var rel = $('[data-related]', pp);
    if (rel) PRODUCTS.filter(function (x) { return x.room === prod.room && x.id !== prod.id; }).concat(PRODUCTS.filter(function (x) { return x.room !== prod.room; }))
      .slice(0, 4).forEach(function (x) { rel.appendChild(productCard(x)); });
    // in-page links (#order, skip link) must not replace the product id in the address
    pp.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      var t = a && document.getElementById(a.getAttribute('href').slice(1));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: document.documentElement.classList.contains('a11y-motion') ? 'auto' : 'smooth', block: 'start' });
      var f = t.querySelector('input[name="name"]') || t; if (f === t) t.setAttribute('tabindex', '-1');
      f.focus({ preventScroll: true });
    });
    window.addEventListener('hashchange', function () { if (!document.getElementById(hashId())) { window.scrollTo({ top: 0, behavior: 'instant' }); location.reload(); } });   // another product: open it at the top
  }
  }

  /* ---------- plans landing ---------- */
  var heroSim = $('[data-sim]');
  if (heroSim) Model3D.simulator(heroSim, heroSim.getAttribute('data-sim'), { scale: 1.25 });
  var ex = $('[data-exploded]');
  if (ex) Model3D.mount(ex, ex.getAttribute('data-exploded'), { mode: 'exploded', rig: 'rig-ex', scale: 1.05, grid: true, gridFade: '#0B1724' });
  $$('[data-bundle]').forEach(function (a) {
    var key = a.getAttribute('data-bundle'), b = ((SITE.payments || {}).bundles || {})[key] || {};
    CO.wireDigital(a, { id: 'bundle-' + key, price: b.price, checkout: b.checkout || {} });
    var amt = $('[data-bundle-price="' + key + '"]');
    if (amt) amt.firstChild.nodeValue = CO.priceText({ price: b.price }, 'digital');
  });

  var cat = $('[data-catalogue]');
  if (cat) {
    var state = { category: 'all', level: 'all', time: 'all', tools: 'all', q: '' };
    var TOKENS = { balcony: ['category', 'balcony'], garden: ['category', 'garden'], indoor: ['category', 'indoor'],
      beginner: ['level', 'beginner'], intermediate: ['level', 'intermediate'],
      afternoon: ['time', 'afternoon'], weekend: ['time', 'weekend'], longer: ['time', 'longer'],
      drill: ['tools', 'drill'], power: ['tools', 'power'] };
    var fromHash = function () {
      var t = TOKENS[hashId()];
      state = { category: 'all', level: 'all', time: 'all', tools: 'all', q: state.q };
      if (t) state[t[0]] = t[1];
    };
    var cards = PLANS.map(function (p) { var c = planCard(p); cat.appendChild(c); return { p: p, el: c }; });
    var count = $('[data-count]'), empty = $('[data-empty]'), search = $('[data-search]');
    var applyPlans = function () {
      var n = 0, q = state.q.trim().toLowerCase();
      cards.forEach(function (c) {
        var p = c.p, ok = (state.category === 'all' || p.category === state.category) && (state.level === 'all' || p.level === state.level) &&
          (state.time === 'all' || p.time === state.time) && (state.tools === 'all' || p.tools === state.tools) &&
          (!q || [p.name, p.name_he, p.blurb, p.blurb_he].join(' ').toLowerCase().indexOf(q) > -1);
        c.el.hidden = !ok; if (ok) n++;
      });
      if (count) count.textContent = T.plansN(n);
      if (empty) empty.hidden = n > 0;
      $$('[data-filter]').forEach(function (b) { var s = b.getAttribute('data-filter').split(':'); b.setAttribute('aria-pressed', state[s[0]] === s[1] ? 'true' : 'false'); });
      $$('select[data-select]').forEach(function (s) { s.value = state[s.getAttribute('data-select')]; });
    };
    fromHash();
    window.addEventListener('hashchange', function () { fromHash(); applyPlans(); });
    $$('[data-filter]').forEach(function (b) { b.addEventListener('click', function () { var s = b.getAttribute('data-filter').split(':'); state[s[0]] = s[1]; applyPlans(); }); });
    $$('select[data-select]').forEach(function (s) { s.addEventListener('change', function () { state[s.getAttribute('data-select')] = s.value; applyPlans(); }); });
    if (search) search.addEventListener('input', function () { state.q = search.value; applyPlans(); });
    $$('[data-reset]').forEach(function (r) { r.addEventListener('click', function () { state = { category: 'all', level: 'all', time: 'all', tools: 'all', q: '' }; if (search) search.value = ''; applyPlans(); }); });
    applyPlans();
  }

  /* ---------- plan page ---------- */
  var planRoot = $('[data-plan-page]');
  if (planRoot) {
    window.addEventListener('hashchange', function () { if (location.hash.length > 1 && !document.getElementById(hashId())) { window.scrollTo({ top: 0, behavior: 'instant' }); location.reload(); } });
    var id = hashId();
    if (id && document.getElementById(id)) id = '';   // e.g. #buy or #main from an old link
    var plan = id ? byId(PLANS, id) : (byId(PLANS, 'balcony-bench') || PLANS[0]);
    if (!plan) {
      // wrong or old plan link: say so (like a wrong product link) instead of silently showing another plan
      planRoot.innerHTML = '<div class="wrap" style="padding-top:160px;padding-bottom:120px"><h1>' + esc(T.noPlan) + '</h1>' +
        '<p>' + esc(T.noPlanLine) + '</p><p><a class="btn btn-accent" href="plans.html#catalogue">' + esc(T.allPlans) + '</a></p></div>';
      document.title = T.noPlan + ' | ' + TITLE_BRAND;
    }
    if (plan) {
    document.title = L(plan, 'name') + ' | ' + TITLE_BRAND;
    setWaItem(L(plan, 'name'), plan.id);
    $$('[data-plan]').forEach(function (e) {
      var k = e.getAttribute('data-plan'), v;
      if (k === 'price') v = CO.priceText(plan, 'digital');
      else if (k === 'time') v = T.time[plan.time];
      else if (k === 'tools') v = T.tools[plan.tools];
      else if (k === 'category') v = T.category[plan.category];
      else if (k === 'level') v = T.level[plan.level];
      else v = L(plan, k);
      e.textContent = v;
    });
    var units = 'metric', sizeEl = $('[data-size]');
    var showSize = function () { sizeEl.textContent = units === 'metric' ? plan.size : plan.sizeImperial; };
    $$('[data-units]').forEach(function (b) {
      b.addEventListener('click', function () { units = b.getAttribute('data-units'); showSize(); $$('[data-units]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
    });
    showSize();
    $$('[data-buy-plan]').forEach(function (a) { CO.wireDigital(a, plan); });
    var model = Model3D.MODELS[plan.model], steps = (HE && model.steps_he ? model.steps_he : model.steps).slice(1);
    var list = $('[data-steps]');
    if (list) steps.forEach(function (s, i) {
      var li = document.createElement('li');
      li.innerHTML = '<b>' + String(i + 1).padStart(2, '0') + '</b><span><strong>' + esc(s[0]) + '</strong><br><span class="muted">' + esc(s[1]) + '</span></span>';
      list.appendChild(li);
    });
    Model3D.simulator($('[data-plan-sim]'), plan.model, { scale: SIM_SCALE[plan.model] || 1.15 });
    var finished = byId(PRODUCTS, (PRODUCTS.filter(function (x) { return x.plan === plan.id; })[0] || {}).id);
    var fin = $('[data-finished]');
    if (fin && finished) fin.href = 'product.html#' + finished.id; else if (fin) fin.href = 'collection.html';
    var more = $('[data-more]');
    if (more) PLANS.filter(function (p) { return p.id !== plan.id; }).slice(0, 3).forEach(function (p) { more.appendChild(planCard(p)); });
    }
  }

  /* Pages whose address holds an item or filter (#coffee-table, #outdoor): in-page links (skip link, 'Built. Get the plan')
     scroll and move focus without changing the address, so the page doesn't switch to another item or drop the filter. */
  if (pp || planRoot || coll || $('[data-room-product-link]') || document.querySelector('base')) {   // + 404 page (has a <base>)
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      var t = a && a.getAttribute('href').length > 1 && document.getElementById(a.getAttribute('href').slice(1));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: document.documentElement.classList.contains('a11y-motion') ? 'auto' : 'smooth', block: 'start' });
      if (!t.matches('a[href],button,input,select,textarea,[tabindex]')) t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true });
    });
  }
})();
