/* "See it in your room" (room.html): the customer's own photo (never uploaded) + a piece placed on it.
   Pieces with a build plan use the 3D model (turnable); others use their first photo. True scale from one measured line. */
(function () {
  'use strict';
  var tries = 0;
  // wait until the products are loaded (products.js → site.js)
  (function wait() { if (window.shoreshWa || tries++ > 150) init(); else setTimeout(wait, 100); })();

  function init() {
    var root = document.querySelector('[data-room-tool]'); if (!root) return;
    var HE = (document.documentElement.lang || '').indexOf('he') === 0;
    var PRODUCTS = window.PRODUCTS || [], PLANS = window.PLANS || [], M = window.Model3D;
    var ROOT = document.documentElement.getAttribute('data-root') || '';
    var T = HE ? { measureNow: 'לחצו על נקודת ההתחלה בתמונה…', measure2: 'עכשיו על נקודת הסוף…', measured: 'נמדד. הרהיט בגודל אמיתי (בקירוב).', needPhoto: 'קודם העלו תמונה.', noPieces: 'אין כרגע רהיטים להצגה.', loadFail: 'הרהיטים לא נטענו. רעננו את העמוד ונסו שוב.', size: 'מידות: ', cm: ' ס"מ' }
      : { measureNow: 'Tap the start point on the photo…', measure2: 'Now the end point…', measured: 'Measured. The piece is now at its real size (roughly).', needPhoto: 'Upload a photo first.', noPieces: 'No pieces to show right now.', loadFail: 'The pieces didn’t load. Refresh the page and try again.', size: 'Size: ', cm: ' cm' };
    var $ = function (s) { return root.querySelector(s); };
    var L = function (o, k) { return o ? (HE && o[k + '_he'] ? o[k + '_he'] : o[k]) : ''; };
    var canvas = $('[data-room-canvas]'), piece = $('[data-room-piece]'), sel = $('#rm-product'), size = $('#rm-size'), turn = $('#rm-turn');
    var line = $('[data-room-line]'), msg = $('[data-measure-msg]'), cmIn = $('#rm-cm'), link = $('[data-room-product-link]');
    var modelOf = function (p) { var pl = p.plan && PLANS.filter(function (x) { return x.id === p.plan; })[0]; return pl && M && M.MODELS[pl.model] ? pl.model : ''; };
    var list = PRODUCTS.filter(function (p) { return modelOf(p) || (p.photos && p.photos[0]); });
    if (!list.length) { sel.innerHTML = '<option>' + (window.PRODUCTS_FAILED ? T.loadFail : T.noPieces) + '</option>'; sel.disabled = true; return; }
    sel.innerHTML = list.map(function (p, i) { return '<option value="' + i + '">' + String(L(p, 'name')).replace(/</g, '&lt;') + '</option>'; }).join('');
    var want = decodeURIComponent(location.hash.slice(1) || '');
    list.forEach(function (p, i) { if (p.id === want) sel.value = String(i); });

    var pos = { x: 0, y: 0 }, cur = null, base = 1, pxPerCm = 0, rig = null;
    function place() { piece.style.left = pos.x + 'px'; piece.style.top = pos.y + 'px'; }
    function center() { var r = canvas.getBoundingClientRect(); pos = { x: r.width / 2, y: r.height * 0.62 }; place(); }
    // first look: the piece takes at most ~55% of the picture width (big pieces on a phone fitted the whole box)
    function fit(w) { var cw = canvas.getBoundingClientRect().width; return w > 0 && cw > 0 ? Math.min(1, cw * 0.55 / w) : 1; }
    function lengthCm(p) { var n = Number((p.size || [])[0]); return n > 0 ? n : 100; }
    function apply() {
      var u = Number(size.value) / 100;
      if (rig) rig.style.transform = 'rotateX(-16deg) rotateY(' + Number(turn.value) + 'deg)';
      var inner = piece.firstElementChild; if (inner && inner !== piece.querySelector('.room-grab')) inner.style.transform = (inner.classList.contains('room-cut') ? 'translate(-50%,-80%) ' : '') + 'scale(' + (u * base) + ')';
    }
    function show() {
      cur = list[Number(sel.value) || 0];
      piece.innerHTML = ''; rig = null; base = 1;
      piece.setAttribute('aria-label', L(cur, 'name') + ' · ' + T.size + (cur.size || []).filter(Boolean).join(' × ') + T.cm);
      link.href = 'product.html#' + encodeURIComponent(cur.id);
      var m = modelOf(cur);
      if (m) {
        var st = document.createElement('div'); st.className = 'room-stage'; piece.appendChild(st);
        M.mount(st, m, { mode: 'static', rig: 'rig-room', scale: 1 });
        rig = st.querySelector('.rig-room');
        // model size in px per cm at scale 1 (measured flat, then turned back)
        rig.style.transform = 'none';
        var faces = st.querySelectorAll('.face'), x0 = Infinity, x1 = -Infinity;
        Array.prototype.forEach.call(faces, function (f) { var r = f.getBoundingClientRect(); if (r.width) { x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right); } });
        var w = x1 > x0 ? x1 - x0 : 300;
        st.dataset.pxPerCm = w / lengthCm(cur);
        st.dataset.w = w; base = fit(w);
      } else {
        var img = document.createElement('img'); img.className = 'room-cut'; img.alt = ''; img.src = /^(https?:)?\/\//.test(cur.photos[0].src) ? cur.photos[0].src : ROOT + cur.photos[0].src;
        piece.appendChild(img); img.dataset.pxPerCm = 260 / lengthCm(cur); img.dataset.w = 260; base = fit(260);
      }
      var grab = document.createElement('div'); grab.className = 'room-grab'; piece.appendChild(grab);
      if (pxPerCm) trueScale(); else apply();
    }
    function trueScale() {
      var inner = piece.firstElementChild, per = Number(inner && inner.dataset.pxPerCm) || 1;
      base = pxPerCm / per; size.value = 100; apply();
    }
    // photo: shown from the device only (object URL), never sent anywhere
    $('#rm-photo').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var old = canvas.querySelector('img.room-bg'); if (old) { URL.revokeObjectURL(old.src); old.remove(); }
      var img = document.createElement('img'); img.className = 'room-bg'; img.alt = HE ? 'התמונה של החדר שלכם' : 'Your room photo';
      img.onload = function () { $('[data-room-empty]').hidden = true; canvas.classList.add('has-photo'); center(); pxPerCm = 0; var inner = piece.firstElementChild; base = fit(Number(inner && inner.dataset.w) || 0); apply(); };
      img.src = URL.createObjectURL(f); canvas.insertBefore(img, canvas.firstChild);
    });
    sel.addEventListener('change', show);
    size.addEventListener('input', apply); turn.addEventListener('input', apply);
    // drag (mouse / touch / pen)
    var drag = null;
    piece.addEventListener('pointerdown', function (e) { if (canvas.classList.contains('measuring')) return; drag = { x: e.clientX - pos.x, y: e.clientY - pos.y }; piece.setPointerCapture(e.pointerId); piece.classList.add('dragging'); e.preventDefault(); });
    piece.addEventListener('pointermove', function (e) { if (!drag) return; var r = canvas.getBoundingClientRect(); pos.x = Math.max(0, Math.min(r.width, e.clientX - drag.x)); pos.y = Math.max(0, Math.min(r.height, e.clientY - drag.y)); place(); });
    piece.addEventListener('pointerup', function () { drag = null; piece.classList.remove('dragging'); });
    piece.addEventListener('pointercancel', function () { drag = null; piece.classList.remove('dragging'); });
    piece.addEventListener('keydown', function (e) {
      var d = e.shiftKey ? 40 : 10, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
      if (!k) return; e.preventDefault(); var r = canvas.getBoundingClientRect();
      pos.x = Math.max(0, Math.min(r.width, pos.x + k[0])); pos.y = Math.max(0, Math.min(r.height, pos.y + k[1])); place();
    });
    // true scale: two taps on the photo + the real length
    var pts = [];
    $('[data-measure]').addEventListener('click', function () {
      if (!canvas.querySelector('img.room-bg')) { msg.textContent = T.needPhoto; return; }
      pts = []; line.innerHTML = ''; canvas.classList.add('measuring'); msg.textContent = T.measureNow;
    });
    canvas.addEventListener('click', function (e) {
      if (!canvas.classList.contains('measuring')) return;
      var r = canvas.getBoundingClientRect(); pts.push({ x: e.clientX - r.left, y: e.clientY - r.top });
      line.innerHTML = pts.map(function (p) { return '<circle cx="' + p.x + '" cy="' + p.y + '" r="6" fill="#FF9F43" stroke="#fff" stroke-width="2"/>'; }).join('') +
        (pts.length === 2 ? '<line x1="' + pts[0].x + '" y1="' + pts[0].y + '" x2="' + pts[1].x + '" y2="' + pts[1].y + '" stroke="#FF9F43" stroke-width="3" stroke-dasharray="8 6"/>' : '');
      if (pts.length === 1) { msg.textContent = T.measure2; return; }
      canvas.classList.remove('measuring');
      var d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), cm = Number(cmIn.value) || 80;
      pxPerCm = d / cm; trueScale(); msg.textContent = T.measured;
    });
    cmIn.addEventListener('change', function () { if (pts.length === 2) { pxPerCm = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) / (Number(cmIn.value) || 80); trueScale(); } });
    window.addEventListener('resize', function () { var r = canvas.getBoundingClientRect(); pos.x = Math.min(pos.x, r.width); pos.y = Math.min(pos.y, r.height); place(); });
    center(); show();
  }
})();
