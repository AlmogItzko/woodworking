/* Page wiring: menu, plan cards, catalogue filters, plan page. */
(function () {
  'use strict';
  var SITE = window.SITE || {}, PLANS = window.PLANS || [], L = window.PLAN_LABELS || {};
  var CARD_SCALE = { bench: 0.48, table: 0.6, planter: 0.62, pergola: 0.55, stool: 0.8, shelf: 0.72 };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function priceText(p) { return p && p !== 'TODO' ? (SITE.currency || '$') + p : (SITE.currency || '$') + '—'; }
  function hasCheckout(url) { return url && url !== '#'; }

  // menu
  var tog = $('.menu-toggle'), nav = $('.nav');
  if (tog && nav) tog.addEventListener('click', function () {
    var open = nav.classList.toggle('open'); tog.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // WhatsApp + email links
  $$('[data-wa]').forEach(function (a) {
    var msg = a.getAttribute('data-wa') || 'Hi! I have a question about your plans.';
    a.href = 'https://wa.me/' + (SITE.whatsapp || '') + '?text=' + encodeURIComponent(msg);
    a.target = '_blank'; a.rel = 'noopener';
  });
  $$('[data-email]').forEach(function (a) { a.href = 'mailto:' + SITE.email; a.textContent = SITE.email; });
  $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });

  // checkout buttons
  function wireBuy(a, url) {
    if (hasCheckout(url)) { a.href = url; return; }
    a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.textContent = 'Coming soon';
    a.style.opacity = '0.6'; a.style.cursor = 'default';
  }
  $$('[data-bundle]').forEach(function (a) {
    var b = (SITE.bundles || {})[a.getAttribute('data-bundle')] || {};
    wireBuy(a, b.url);
    var amt = $('[data-bundle-price="' + a.getAttribute('data-bundle') + '"]');
    if (amt) amt.firstChild.nodeValue = priceText(b.price);
  });

  // cards
  function card(p) {
    var art = document.createElement('article');
    art.className = 'card';
    art.innerHTML =
      '<div class="stage"><span class="level">' + esc(p.level) + '</span></div>' +
      '<div class="card-body">' +
      '<h3><a href="plan.html#' + encodeURIComponent(p.id) + '">' + esc(p.name) + '</a></h3>' +
      '<p class="card-meta">' + esc(p.size.split(' ')[0]) + ' mm · ' + esc((L.time || {})[p.time] || p.time) + ' · ' + esc((L.tools || {})[p.tools] || p.tools) + '</p>' +
      '<div class="card-foot"><span class="price">' + priceText(p.price) + '</span>' +
      '<a class="btn btn-accent" data-buy>Buy plan</a></div></div>';
    Model3D.mount($('.stage', art), p.model, { mode: 'static', rig: 'rig-card', scale: CARD_SCALE[p.model] || 0.6 });
    $('.stage', art).removeAttribute('aria-hidden');
    $('.stage .origin', art).setAttribute('aria-hidden', 'true');
    wireBuy($('[data-buy]', art), p.url);
    if (hasCheckout(p.url)) $('[data-buy]', art).setAttribute('aria-label', 'Buy plan: ' + p.name);
    return art;
  }

  // home: featured
  var featured = $('[data-featured]');
  if (featured) PLANS.filter(function (p) { return p.featured; }).forEach(function (p) { featured.appendChild(card(p)); });

  // home: hero sim + exploded
  var heroSim = $('[data-sim]');
  if (heroSim) Model3D.simulator(heroSim, heroSim.getAttribute('data-sim'), { scale: 1.25 });
  var ex = $('[data-exploded]');
  if (ex) Model3D.mount(ex, ex.getAttribute('data-exploded'), { mode: 'exploded', rig: 'rig-ex', scale: 1.05, grid: true, gridFade: '#0B1724' });

  // catalogue
  var cat = $('[data-catalogue]');
  if (cat) {
    var state = { category: 'all', level: 'all', time: 'all', tools: 'all', q: '' };
    var TOKENS = { balcony: ['category', 'balcony'], garden: ['category', 'garden'], indoor: ['category', 'indoor'],
      beginner: ['level', 'beginner'], intermediate: ['level', 'intermediate'],
      afternoon: ['time', 'afternoon'], weekend: ['time', 'weekend'], longer: ['time', 'longer'],
      drill: ['tools', 'drill'], power: ['tools', 'power'] };
    function fromHash() {
      var t = TOKENS[location.hash.replace('#', '')];
      state = { category: 'all', level: 'all', time: 'all', tools: 'all', q: state.q };
      if (t) state[t[0]] = t[1];
    }
    fromHash();
    window.addEventListener('hashchange', function () { fromHash(); apply(); });
    var cards = PLANS.map(function (p) { var c = card(p); cat.appendChild(c); return { p: p, el: c }; });
    var count = $('[data-count]'), empty = $('[data-empty]');
    function apply() {
      var n = 0, q = state.q.trim().toLowerCase();
      cards.forEach(function (c) {
        var p = c.p, ok = (state.category === 'all' || p.category === state.category) &&
          (state.level === 'all' || p.level.toLowerCase() === state.level) &&
          (state.time === 'all' || p.time === state.time) &&
          (state.tools === 'all' || p.tools === state.tools) &&
          (!q || (p.name + ' ' + p.blurb).toLowerCase().indexOf(q) > -1);
        c.el.hidden = !ok; if (ok) n++;
      });
      if (count) count.textContent = n + (n === 1 ? ' plan' : ' plans');
      if (empty) empty.hidden = n > 0;
      $$('[data-filter]').forEach(function (b) {
        var parts = b.getAttribute('data-filter').split(':');
        b.setAttribute('aria-pressed', state[parts[0]] === parts[1] ? 'true' : 'false');
      });
      $$('select[data-select]').forEach(function (s) { s.value = state[s.getAttribute('data-select')]; });
    }
    $$('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () { var p = b.getAttribute('data-filter').split(':'); state[p[0]] = p[1]; apply(); });
    });
    $$('select[data-select]').forEach(function (s) {
      s.addEventListener('change', function () { state[s.getAttribute('data-select')] = s.value; apply(); });
    });
    var search = $('[data-search]');
    if (search) search.addEventListener('input', function () { state.q = search.value; apply(); });
    var reset = $('[data-reset]');
    if (reset) reset.addEventListener('click', function () { state = { category: 'all', level: 'all', time: 'all', tools: 'all', q: '' }; if (search) search.value = ''; apply(); });
    apply();
  }

  // plan page
  var planRoot = $('[data-plan-page]');
  if (planRoot) window.addEventListener('hashchange', function () { if (location.hash.length > 1 && location.hash !== '#buy') location.reload(); });
  if (planRoot) {
    var id = location.hash.replace('#', '') || new URLSearchParams(location.search).get('id') || 'balcony-bench';
    var plan = PLANS.filter(function (p) { return p.id === id; })[0] || PLANS[0];
    document.title = plan.name + ' — woodworking plan | ' + (SITE.brand || '');
    $$('[data-plan]').forEach(function (e) {
      var k = e.getAttribute('data-plan'), v = plan[k];
      if (k === 'price') v = priceText(plan.price);
      if (k === 'time') v = (L.time || {})[plan.time];
      if (k === 'tools') v = (L.tools || {})[plan.tools];
      if (k === 'category') v = (L.category || {})[plan.category];
      e.textContent = v;
    });
    var units = 'metric', sizeEl = $('[data-size]');
    function showSize() { sizeEl.textContent = units === 'metric' ? plan.size : plan.sizeImperial; }
    $$('[data-units]').forEach(function (b) {
      b.addEventListener('click', function () {
        units = b.getAttribute('data-units'); showSize();
        $$('[data-units]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
    showSize();
    $$('[data-buy-plan]').forEach(function (a) { wireBuy(a, plan.url); });
    var steps = Model3D.MODELS[plan.model].steps.slice(1);
    var list = $('[data-steps]');
    if (list) steps.forEach(function (s, i) {
      var li = document.createElement('li');
      li.innerHTML = '<b>' + String(i + 1).padStart(2, '0') + '</b><span><strong>' + esc(s[0]) + '</strong><br><span class="muted">' + esc(s[1]) + '</span></span>';
      list.appendChild(li);
    });
    var sim = $('[data-plan-sim]');
    Model3D.simulator(sim, plan.model, { scale: plan.model === 'stool' ? 1.6 : plan.model === 'shelf' ? 1.4 : 1.15 });
    var more = $('[data-more]');
    if (more) PLANS.filter(function (p) { return p.id !== plan.id; }).slice(0, 3).forEach(function (p) { more.appendChild(card(p)); });
  }
})();

/* ---------- Shop (light pages) ---------- */
(function () {
  'use strict';
  var SHOP = window.SHOP || { rooms: [] }, PRODUCTS = window.PRODUCTS || [], STR = window.SHOP_THE_ROOM, SITE = window.SITE || {};
  var TONES = { bedroom: '#55606A', outdoor: '#4E5A52', kitchen: '#5B5F66', living: '#4A5560', dining: '#3F4A44', gifts: '#606A62' };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function price(p) { return (SHOP.currency || '₪') + (p && p !== 'TODO' ? p : '—'); }
  function room(id) { return SHOP.rooms.filter(function (r) { return r.id === id; })[0] || {}; }
  function byId(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  function wa(text) { return 'https://wa.me/' + (SITE.whatsapp || '') + '?text=' + encodeURIComponent(text); }
  function ph(photo, tone, note, alt) {
    return '<div class="ph" style="background:' + tone + '">' +
      (photo ? '<img src="' + esc(photo) + '" alt="' + esc(alt || '') + '" loading="lazy">' : '<span class="ph-note">Photo: ' + esc(note) + '</span>') + '</div>';
  }

  function product(p) {
    var d = document.createElement('div');
    d.className = 'product';
    d.setAttribute('data-room', p.room);
    d.innerHTML =
      '<a href="#order-' + esc(p.id) + '" data-order="' + esc(p.id) + '" style="text-decoration:none;color:inherit">' +
      ph(p.photo, TONES[p.room] || '#55606A', p.name, p.name) + '<p class="p-name">' + esc(p.name) + '</p></a>' +
      '<p class="p-meta">' + esc(p.meta) + '</p>' +
      '<div class="p-row"><span style="font-weight:600">' + price(p.price) + '</span>' +
      '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + wa('Hi! I\'d like to order: ' + p.name) + '" aria-label="Order ' + esc(p.name) + ' on WhatsApp">Order</a></div>' +
      (p.plan ? '<a class="plan-link" href="plan.html#' + esc(p.plan) + '">Build it yourself: get the plan</a>' : '');
    $('[data-order]', d).addEventListener('click', function (e) { e.preventDefault(); window.open(wa('Hi! I\'d like to order: ' + p.name), '_blank', 'noopener'); });
    return d;
  }

  // rooms mosaic
  var mosaic = $('[data-rooms]');
  if (mosaic) {
    var shapes = ['tall', 'wide', '', '', 'wide', ''];
    SHOP.rooms.forEach(function (r, i) {
      var a = document.createElement('a');
      a.href = 'collection.html#' + r.id;
      if (shapes[i]) a.className = shapes[i];
      a.innerHTML = '<div class="ph" style="background:' + (TONES[r.id] || '#55606A') + '">' +
        (r.photo ? '<img src="' + esc(r.photo) + '" alt="">' : '<div class="zoom"></div><span class="ph-note">Photo: ' + esc(r.note) + '</span>') + '</div>' +
        '<span class="room-label"><strong>' + esc(r.name) + '</strong><span>' + esc(r.line) + '</span></span>';
      mosaic.appendChild(a);
    });
  }

  // new this season
  var fresh = $('[data-new]');
  if (fresh) PRODUCTS.filter(function (p) { return p.isNew; }).slice(0, 4).forEach(function (p) { fresh.appendChild(product(p)); });

  // shop the room
  var strRoot = $('[data-str]');
  if (strRoot && STR) {
    var photo = $('[data-str-photo]', strRoot), card = $('[data-str-card]', strRoot);
    photo.insertAdjacentHTML('afterbegin', ph(STR.photo, '#4E5A52', STR.note, STR.title));
    var btns = STR.spots.map(function (s, i) {
      var p = byId(s.product); if (!p) return null;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'spot';
      b.style.left = s.x + '%'; b.style.top = s.y + '%';
      b.setAttribute('aria-label', p.name);
      b.innerHTML = '<span></span>';
      b.addEventListener('click', function () { show(i); });
      photo.appendChild(b);
      return b;
    });
    function show(i) {
      var p = byId(STR.spots[i].product);
      btns.forEach(function (b, j) { if (b) b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      card.innerHTML = ph(p.photo, TONES[p.room], '', p.name).replace('<span class="ph-note">Photo: </span>', '') +
        '<div style="min-width:0"><p style="font-weight:700;font-size:19px">' + esc(p.name) + '</p><p class="muted" style="font-size:15px;margin-bottom:6px">' + esc(p.meta) + '</p>' +
        '<a href="' + wa('Hi! I\'d like to order: ' + p.name) + '" target="_blank" rel="noopener" style="font-weight:600">' + price(p.price) + ' · Order</a></div>';
    }
    show(0);
  }

  // collection page
  var coll = $('[data-collection]');
  if (coll) {
    var items = PRODUCTS.map(function (p) { var el = product(p); coll.appendChild(el); return { p: p, el: el }; });
    var chips = $('[data-room-chips]');
    [{ id: 'all', name: 'Everything' }].concat(SHOP.rooms).forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = r.name; b.setAttribute('data-room-chip', r.id);
      b.addEventListener('click', function () { if (r.id === 'all') { history.replaceState(null, '', location.pathname); apply(); } else location.hash = r.id; });
      chips.appendChild(b);
    });
    function apply() {
      var cur = location.hash.replace('#', '');
      if (!room(cur).id) cur = 'all';
      var r = room(cur), n = 0;
      items.forEach(function (it) { var ok = cur === 'all' || it.p.room === cur; it.el.hidden = !ok; if (ok) n++; });
      $$('[data-room-chip]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-room-chip') === cur ? 'true' : 'false'); });
      $('[data-coll-title]').textContent = cur === 'all' ? 'Everything' : r.name;
      $('[data-coll-line]').textContent = cur === 'all' ? 'Every piece, built to order in our workshop and delivered in Israel.' : r.line + '. Built to order and delivered in Israel.';
      $('[data-coll-count]').textContent = n + (n === 1 ? ' piece' : ' pieces');
    }
    window.addEventListener('hashchange', apply);
    apply();
  }
})();
