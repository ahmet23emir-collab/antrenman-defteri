/* Test only. GÖREV 17 exercise figures. Run in the app page (agent-browser eval).
   For every guide entry with a figure: numbers are finite, the drawing stays inside its frame, limbs keep their
   length through the whole loop (side view), feet do not sink through the floor, a working muscle is highlighted,
   the loop really moves, and there is a still start/end pair. Then the guide panel is opened for real:
   every drawing is at least 96 px tall at 400 px (animated, and both stills shown with reduced motion).
   window.__REDUCED = true for the reduced-motion run. */
(function () {
  var errs = [], out = { figs: 0 }, RED = !!window.__REDUCED;
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function frames(el, attr) {
    var an = [].filter.call(el.querySelectorAll('animate'), function (a) { return a.getAttribute('attributeName') === attr; })[0];
    return an ? an.getAttribute('values').split(';').map(Number) : [Number(el.getAttribute(attr))];
  }
  function checkFig(key) {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-9999px;top:0;width:360px';
    box.innerHTML = window.AD.figHTML(key);
    document.body.appendChild(box);
    var svgs = box.querySelectorAll('svg'), anim = svgs[0], fig = window.AD.figData(key);
    ok(svgs.length === 3, key + ': canlı + 2 sabit poz yok (' + svgs.length + ')');
    ok(anim.querySelectorAll('animate').length > 0, key + ': döngü yok');
    ok(anim.querySelectorAll('.fg-m').length > 0, key + ': çalışan kas vurgusu yok');
    [].forEach.call(anim.querySelectorAll('line,circle'), function (el) {
      var isL = el.tagName === 'line', xs = isL ? ['x1', 'x2'] : ['cx'], ys = isL ? ['y1', 'y2'] : ['cy'];
      xs.concat(ys).forEach(function (a) {
        frames(el, a).forEach(function (v) {
          ok(isFinite(v), key + ': sayı değil ' + a);
          if (xs.indexOf(a) >= 0) { ok(v >= -2 && v <= 122, key + ': çerçeve dışı ' + a + '=' + v); } else { ok(v >= -2 && v <= 102, key + ': çerçeve dışı ' + a + '=' + v); }
        });
      });
      var cls = el.getAttribute('class');
      /* a limb drawn shorter on purpose (arm coming toward the viewer, [a, b, scale]) is left out of the length check */
      var proj = fig.p.some(function (q) { return Array.isArray(q.a) && q.a.length > 2; });
      if (isL && (cls === 'fg-b' || cls === 'fg-f') && (fig.v || 's') === 's' && !proj) {
        var X1 = frames(el, 'x1'), Y1 = frames(el, 'y1'), X2 = frames(el, 'x2'), Y2 = frames(el, 'y2'), n = Math.max(X1.length, Y1.length, X2.length, Y2.length);
        var L = [];
        for (var i = 0; i < n; i++) { var dx = (X2[i] !== undefined ? X2[i] : X2[0]) - (X1[i] !== undefined ? X1[i] : X1[0]), dy = (Y2[i] !== undefined ? Y2[i] : Y2[0]) - (Y1[i] !== undefined ? Y1[i] : Y1[0]); L.push(Math.sqrt(dx * dx + dy * dy)); }
        ok(Math.max.apply(null, L) - Math.min.apply(null, L) < 0.8, key + ': uzuv boyu değişiyor ' + L[0].toFixed(1) + '→' + Math.min.apply(null, L).toFixed(1));
        /* feet and shins stay above the floor */
        if (fig.fl !== false) { Y1.concat(Y2).forEach(function (v) { ok(v <= (fig.fy || 95) + 1.5, key + ': zeminin altında y=' + v); }); }
      }
    });
    /* size at 400 px: the guide panel's inner width is about 336 px */
    box.style.width = '336px';
    var st = box.querySelector('.fg-still'), an2 = box.querySelector('.fg-anim');
    an2.style.display = 'block'; st.style.display = 'none';
    var hA = Math.round(anim.getBoundingClientRect().height);
    an2.style.display = 'none'; st.style.display = 'grid';
    var hS = [].map.call(st.querySelectorAll('svg'), function (x) { return Math.round(x.getBoundingClientRect().height); });
    ok(hA >= 96, key + ': canlı çizim 96 px altında (' + hA + ')');
    hS.forEach(function (h) { ok(h >= 96, key + ': sabit poz 96 px altında (' + h + ')'); });
    out.minH = Math.min(out.minH || 999, hA, Math.min.apply(null, hS));
    box.remove();
    out.figs++;
  }
  async function run() {
    var keys = window.AD.figKeys();
    out.keys = keys.length;
    keys.forEach(checkFig);
    /* real panel at 400 px */
    var t = document.querySelector('.tb[data-tab="antrenman"]'); if (t) { t.click(); await wait(200); }
    var s = document.querySelector('[data-act="start"]'); if (s) { s.click(); await wait(300); }
    var withFig = [].filter.call(document.querySelectorAll('#day .gd-b'), function (b) { return b.getAttribute('data-g').split('|').some(function (k) { return keys.indexOf(k) >= 0; }); })[0];
    ok(!!withFig, 'figürlü hareketin ? düğmesi yok');
    if (withFig) {
      withFig.click(); await wait(400);
      var f = document.querySelector('.sheet .fg');
      ok(!!f, 'rehber panelinde figür yok');
      if (f) {
        var vis = [].filter.call(f.querySelectorAll('svg'), function (x) { return x.getBoundingClientRect().height > 0; });
        ok(vis.length === (RED ? 2 : 1), (RED ? 'hareketi azaltta iki sabit poz' : 'canlı figür') + ' görünmüyor (' + vis.length + ')');
        out.heights = vis.map(function (sv) {
          var top = 1e9, bot = -1e9;
          [].forEach.call(sv.querySelectorAll('.fg-b'), function (e) { var r = e.getBoundingClientRect(); if (r.height || r.width) { top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); } });
          return Math.round(bot - top);
        });
        out.svgH = vis.map(function (x) { return Math.round(x.getBoundingClientRect().height); });
        out.svgH.forEach(function (h) { ok(h >= 96, 'panelde çizim 96 px altında: ' + h); });
        ok(document.querySelector('.sheet .fg').getAttribute('aria-label').indexOf('çizimi') > 0, 'figür etiketi yok');
      }
      var c = document.querySelector('[data-sheet="close"]'); if (c) { c.click(); await wait(250); }
    }
    return done();
  }
  function done() { return JSON.stringify({ pass: errs.length === 0, reduced: RED, errors: errs.slice(0, 30), nErr: errs.length, out: out }); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
