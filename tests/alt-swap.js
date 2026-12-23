/* Test only. GÖREV 12d "Alet dolu". Phases (window.__PHASE):
   swap      : Emir's data -> İtiş 1: panel, swap, Geri al, swap again, set + finish; İlerleme and weekly muscle sets follow the real exercise
   superset  : no "Alet dolu" on a superset, and every single exercise with alternatives has one
   backupOut : returns a backup (same format as "Yedeği indir") for the next phase
   backupIn  : (after importing that backup into an empty browser) the swap is still there
   beginner  : new yeni user -> swap to a first-time alternative opens its guide by itself */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, AD = window.AD, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function tab(t) { $('.tb[data-tab="' + t + '"]').click(); return wait(250); }
  function v1() { return JSON.parse(localStorage.getItem('antrenman-defteri-v1') || '{}'); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  async function openDay(i) {
    await tab('denge'); await tab('antrenman');
    var g = $('[data-act="land-grid"]'); if (g) { g.click(); await wait(100); }
    var w = $('.land .wk[data-i="' + i + '"]'); if (w) { w.click(); await wait(100); }
    var s = $('[data-act="start"]'); if (s) { s.click(); await wait(300); }
  }
  function card(name) { return $$('#day .ex').filter(function (c) { return txt($('h3', c)) === name; })[0]; }
  function typeSet(row, w, r) {
    var wi = $('input[data-k="w"]', row), ri = $('input[data-k="r"]', row);
    wi.value = w; wi.dispatchEvent(new Event('input', { bubbles: true }));
    ri.value = r; ri.dispatchEvent(new Event('input', { bubbles: true }));
  }
  async function run() {
    if (ph === 'swap') {
      await openDay(0);
      /* "Alet dolu" and "?" never share touch area */
      $$('#day .ex').forEach(function (c) {
        var a = $('.alt-b', c), q = $('.gd-b', c);
        if (!a || !q) { return; }
        var r1 = a.getBoundingClientRect(), r2 = q.getBoundingClientRect();
        ok(r1.right <= r2.left || r2.right <= r1.left || r1.bottom <= r2.top || r2.bottom <= r1.top, 'Alet dolu ile ? çakışıyor: ' + txt($('h3', c)));
      });
      var c0 = card('Plate Loaded Chest Press');
      ok(!!c0, 'Chest Press kartı yok');
      var tgtBefore = txt($('.tgt', c0)), effBefore = txt($('.eff', c0)), setsBefore = $$('.set', c0).length, rowH = $('.set', c0).offsetHeight;
      var ab = $('.alt-b', c0);
      ok(!!ab && !ab.hidden, 'Alet dolu butonu yok');
      var r = ab.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, 'Alet dolu dokunma alanı ' + r.width + 'x' + r.height);
      /* the button must not change the set rows */
      ab.style.display = 'none'; var rowH2 = $('.set', c0).offsetHeight, top2 = $('.set', c0).getBoundingClientRect().top; ab.style.display = '';
      var top1 = $('.set', c0).getBoundingClientRect().top;
      ok(rowH === rowH2 && Math.abs(top1 - top2) < 0.5, 'Alet dolu set satırını kaydırdı: ' + top1 + '/' + top2);
      ab.click(); await wait(250);
      var sh = $('.sheet-guide');
      ok(!!sh && txt($('h2', sh)) === 'Aleti bekleme', 'panel başlığı');
      var rows = $$('.alt-row', sh);
      ok(rows.length >= 1 && rows.length <= 3, 'alternatif sayısı ' + rows.length);
      ok(txt($('.alt-n', rows[0])) === 'Dumbbell Bench Press', 'ilk alternatif: ' + txt($('.alt-n', rows[0])));
      ok($$('.gd-chips span', rows[0]).length >= 1 && /Nasıl yapılır/.test(txt(rows[0])) && /Bugünlük bununla yap/.test(txt(rows[0])), 'alternatif satırı içeriği');
      ok($$('button', sh).every(function (b) { return b.getBoundingClientRect().height >= 44; }), 'panelde 44 px altı düğme');
      $('[data-sheet="use"]', rows[0]).click(); await wait(250);
      var c1 = $$('#day .ex')[0];
      ok(txt($('h3', c1)) === 'Dumbbell Bench Press', 'değişim olmadı: ' + txt($('h3', c1)));
      ok(/Bugünlük: Plate Loaded Chest Press yerine/.test(txt($('.sw-lbl', c1))), 'Bugünlük etiketi');
      ok(txt($('.tgt', c1)) === tgtBefore && txt($('.eff', c1)) === effBefore && $$('.set', c1).length === setsBefore, 'set/tekrar/RIR orijinalden gelmeli');
      ok($$('input[data-k="w"]', c1).every(function (i) { return i.value === ''; }), 'kilo alanı boş başlamalı');
      ok(!$('.alt-b', c1), 'değişmiş harekette Alet dolu olmamalı');
      ok(!!$('.gd-b', c1), 'alternatifte ? butonu');
      var key = ymd(new Date()) + '_push1';
      ok(v1()[key] && v1()[key].sw && v1()[key].sw['chest-press'] === 'db-bench', 'sw kaydedilmedi: ' + JSON.stringify(v1()[key] && v1()[key].sw));
      /* Geri al */
      var un = $('.sw-undo', c1); ok(!!un && !un.hidden && un.getBoundingClientRect().height >= 44, 'Geri al yok / küçük');
      un.click(); await wait(200);
      var c2 = $$('#day .ex')[0];
      ok(txt($('h3', c2)) === 'Plate Loaded Chest Press' && !$('.sw-lbl', c2), 'Geri al geri getirmedi');
      ok(Object.keys(v1()[key].sw || {}).length === 0 && !v1()[key].sets['db-bench'], 'Geri al sw/set temizlemedi');
      /* swap again, do a set, finish */
      $('.alt-b', c2).click(); await wait(200); $('.sheet-guide [data-sheet="use"]').click(); await wait(250);
      var c3 = $$('#day .ex')[0], row = $('.set', c3);
      typeSet(row, '30', '8'); $('.chk', row).click(); await wait(200);
      ok(row.classList.contains('done'), 'set işaretlenmedi');
      ok($('.sw-undo', c3).hidden, 'set sonrası Geri al gizlenmeli');
      ok(v1()[key].sets['db-bench'] && v1()[key].sets['db-bench'][0].d && !(v1()[key].sets['chest-press'] || []).some(function (x) { return x.d; }), 'set alternatifin kimliğine yazılmalı');
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      var c4 = card('Smith Machine Low Incline Press'), r4 = $('.set', c4);
      typeSet(r4, '40', '6'); $('.chk', r4).click(); await wait(200);
      ok($('.alt-b', c4).hidden, 'set işaretlenince Alet dolu gizlenmeli');
      if ($('#rest-skip')) { $('#rest-skip').click(); }
      $('[data-act="finish"]').click(); await wait(150);
      var yes = $('[data-sheet="ok"]'); if (yes) { yes.click(); await wait(300); }
      ok(/Antrenman tamam/.test(document.body.innerText), 'bitiş ekranı');
      /* weekly counts follow the real exercise */
      var wm = AD.weekMuscle();
      out.chestDone = wm.done[0];
      ok(wm.done[0] === 2, 'Göğüs haftalık set 2 olmalı (db-bench 1 + incline 1): ' + wm.done[0]);
      await tab('antrenman');
      ok(/Bu hafta 1\/5/.test(txt($('.wkc'))) || /Bu hafta 1\/5/.test(document.body.innerText), 'Bu hafta 1/5: ' + txt($('.wkc')));
      /* İlerleme: the alternative has its own line */
      await tab('denge');
      var seg = $$('button').filter(function (b) { return txt(b) === 'İlerleme'; })[0]; if (seg) { seg.click(); await wait(200); }
      var opt = $$('#prog-sel option').filter(function (o) { return o.textContent === 'Dumbbell Bench Press'; })[0];
      ok(!!opt, 'İlerleme listesinde alternatif yok');
      if (opt) {
        var sel = $('#prog-sel'); sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(200);
        ok(/1 seans|30 kg × 8|30 × 8/.test(txt($('#prog-card'))), 'alternatifin geçmişi görünmüyor: ' + txt($('#prog-card')).slice(0, 160));
      }
      var segS = $$('button').filter(function (b) { return txt(b) === 'Seanslar'; })[0]; if (segS) { segS.click(); await wait(200); }
      var sess = $('.sess[data-k="' + key + '"]');
      ok(!!sess, 'Geçmiş seans kartı yok');
      if (sess) { sess.click(); await wait(200); ok(/Dumbbell Bench Press/.test(txt($('.sheet-in'))), 'detayda alternatif yok'); var cl = $('.sheet [data-sheet]'); if (cl) { cl.click(); } }
      return done();
    }
    if (ph === 'superset') {
      var seen = 0;
      for (var i = 0; i < 6; i++) {
        await openDay(i);
        $$('#day .ex').forEach(function (c) {
          var n = txt($('h3', c)), b = $('.alt-b', c);
          if (/&/.test(n)) { seen++; ok(!b, 'süpersette Alet dolu var: ' + n); }
        });
      }
      ok(seen > 0, 'süperset görülmedi');
      return done();
    }
    if (ph === 'backupOut') {
      var bk = { app: 'antrenman-defteri', v: 2, exported: new Date().toISOString(), workouts: v1(), daily: JSON.parse(localStorage.getItem('antrenman-defteri-daily-v1') || '{}'), profile: JSON.parse(localStorage.getItem('antrenman-defteri-profile-v1') || '{}') };
      return JSON.stringify(bk);
    }
    if (ph === 'backupIn') {
      var k2 = ymd(new Date()) + '_push1', d2 = v1()[k2];
      ok(d2 && d2.sw && d2.sw['chest-press'] === 'db-bench', 'yedekten sw gelmedi: ' + JSON.stringify(d2 && d2.sw));
      await tab('denge'); $('[data-act="hview"][data-v="seans"]').click(); await wait(200);
      var s2 = $('.sess[data-k="' + k2 + '"]'); ok(!!s2, 'yedekten gelen seans listede yok');
      if (s2) { s2.click(); await wait(200); ok(/Dumbbell Bench Press/.test(txt($('.sheet-in'))), 'yedekten gelen detayda alternatif yok'); }
      return done();
    }
    if (ph === 'beginner') {
      $('[data-act="start"]').click(); await wait(300);
      var cb = $$('#day .ex')[0];
      ok(txt($('h3', cb)) === 'Smith Machine Squat', 'ilk hareket: ' + txt($('h3', cb)));
      $('.alt-b', cb).click(); await wait(200);
      var names = $$('.sheet-guide .alt-n').map(txt);
      out.alts = names;
      ok(names[0] === 'Leg Press' && names.length === 3, 'alternatif sırası (önce aynı ekipman): ' + names.join(', '));
      $('.sheet-guide [data-sheet="use"]').click(); await wait(300);
      ok(!!$('.sheet-guide') && txt($('.sheet-guide h2')) === 'Leg Press', 'yeni başlayanda alternatifin rehberi açılmadı');
      ok(/Başlangıç kilosu/.test(txt($('.sheet-guide'))), 'başlangıç kilosu yazısı');
      return done();
    }
    return done({ unknown: ph });
  }
  function done(extra) { var o = { pass: errs.length === 0, phase: ph, errors: errs, out: out }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); return done(); });
})()
