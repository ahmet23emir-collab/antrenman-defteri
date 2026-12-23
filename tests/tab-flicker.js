/* Test only. GÖREV 12a: rapid taps must not make the screen blink.
   Measures #view opacity every animation frame and counts re-renders (innerHTML replacements of #view).
   same    : tap the open tab twice quickly -> no re-render, opacity stays 1
   switch  : tap two different tabs back and forth 6 times, 40 ms apart -> after the last tap the view is fully opaque at once
   seg     : Seanslar / İlerleme toggled quickly, and the pressed one again -> pressed one does nothing
   Returns min opacity seen and render counts. */
(function () {
  var view = document.getElementById('view');
  var $ = function (s) { return document.querySelector(s); };
  function tabBtn(t) { return $('.tb[data-tab="' + t + '"]'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function probe() {
    var o = { renders: 0, minOp: 1, stop: null };
    var mo = new MutationObserver(function (m) { m.forEach(function (r) { if (r.type === 'childList' && r.target === view) { o.renders++; } }); });
    mo.observe(view, { childList: true });
    var on = true;
    (function tick() { if (!on) { return; } o.minOp = Math.min(o.minOp, +getComputedStyle(view).opacity); requestAnimationFrame(tick); })();
    o.stop = function () { on = false; mo.disconnect(); };
    return o;
  }
  var errs = [], out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  async function run() {
    tabBtn('profil').click(); await wait(400);
    var p = probe();
    tabBtn('profil').click(); await wait(30); tabBtn('profil').click(); await wait(300);
    p.stop(); out.same = { renders: p.renders, minOp: p.minOp };
    ok(p.renders === 0 && p.minOp === 1, 'açık sekmeye basınca yeniden çizim/animasyon var: ' + JSON.stringify(out.same));
    /* the first tap may fade normally; every later quick tap must keep the view fully opaque */
    tabBtn('gunluk').click(); await wait(40);
    tabBtn('profil').click();
    p = probe();
    await wait(40);
    for (var i = 2; i < 6; i++) { tabBtn(i % 2 ? 'profil' : 'gunluk').click(); await wait(40); }
    var right = +getComputedStyle(view).opacity;
    await wait(300);
    p.stop(); out.switch = { renders: p.renders, minOp: p.minOp, opacityRightAfterLastTap: right };
    ok(p.minOp >= 0.99 && right >= 0.99, 'hızlı geçişte görünüm soluyor: ' + JSON.stringify(out.switch));
    tabBtn('denge').click(); await wait(400);
    var sb = function (v) { return $('[data-act="hview"][data-v="' + v + '"]'); };
    var cur = $('[data-act="hview"][aria-pressed="true"]').getAttribute('data-v');
    p = probe();
    sb(cur).click(); await wait(30); sb(cur).click(); await wait(200);
    p.stop(); out.segSame = { renders: p.renders, minOp: p.minOp };
    ok(p.renders === 0, 'seçili Seanslar/İlerleme düğmesine basınca yeniden çizim: ' + JSON.stringify(out.segSame));
    p = probe();
    for (var j = 0; j < 4; j++) { sb(j % 2 ? 'seans' : 'ilerleme').click(); await wait(40); }
    await wait(300);
    p.stop(); out.segSwitch = { renders: p.renders, minOp: p.minOp };
    ok(p.minOp >= 0.99, 'Seanslar/İlerleme geçişinde soluyor: ' + JSON.stringify(out.segSwitch));
    /* body map: muscles fade in once; a redraw (12 hafta / Tümü) must not fade them again */
    if (!$('[data-act="hview"][data-v="ilerleme"][aria-pressed="true"]')) { sb('ilerleme').click(); await wait(100); }
    var rg = Array.prototype.slice.call(document.querySelectorAll('[data-act="prange"]'));
    var other = rg.filter(function (x) { return x.getAttribute('aria-pressed') !== 'true'; })[0];
    if (other) { other.click(); await wait(100); }
    var m = $('.bm-m');
    out.bmAnim = m ? getComputedStyle(m).animationName : 'harita yok';
    ok(out.bmAnim === 'none', 'vücut haritası yeniden çizimde yine soluyor: ' + out.bmAnim);
    /* water: +250 three times quickly on Takviye */
    tabBtn('gunluk').click(); await wait(200); $('[data-act="dview"][data-v="takviye"]').click(); await wait(400);
    p = probe();
    for (var w = 0; w < 3; w++) { var wb = $('.wb-plus'); if (wb) { wb.click(); } await wait(40); }
    await wait(300);
    p.stop(); out.water = { renders: p.renders, minOp: p.minOp };
    ok(p.minOp >= 0.99, 'su düğmesinde soluyor: ' + JSON.stringify(out.water));
    var wm = $('.wb-minus'); for (w = 0; w < 3; w++) { if (wm) { wm.click(); } await wait(40); }
    /* set ✓: two quick taps on the same set (done, then undone) */
    tabBtn('antrenman').click(); await wait(400);
    var st = $('[data-act="start"]'); if (st) { st.click(); await wait(300); }
    var row = $('#day .set:not(.done)');
    if (row) {
      var r = row.querySelector('input[data-k="r"]'); r.value = '8'; r.dispatchEvent(new Event('input', { bubbles: true }));
      p = probe();
      row.querySelector('.chk').click(); await wait(40); row.querySelector('.chk').click(); await wait(300);
      p.stop(); out.check = { renders: p.renders, minOp: p.minOp, y: window.scrollY };
      ok(p.minOp >= 0.99, 'hızlı ✓ basışında soluyor: ' + JSON.stringify(out.check));
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
    } else { out.check = 'set yok'; }
    return JSON.stringify({ pass: errs.length === 0, errors: errs, m: out });
  }
  return run().catch(function (e) { return JSON.stringify({ pass: false, errors: ['hata: ' + e.message] }); });
})()
