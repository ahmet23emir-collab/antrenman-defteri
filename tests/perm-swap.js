/* Test only. GÖREV 19 "Bu hareketi değiştir" (kalıcı değişim). Phases (window.__PHASE):
   cover   : every single exercise has at least 2 alternatives in each setting (own, gym, home); home offers only dumbbell
             and body weight; at most 6; every library exercise has a guide
   perm    : Emir's data -> İtiş 1: panel, "Hep böyle yap", old records untouched, weekly targets and summary unchanged,
             first-session start line, set stamps the record, Alet dolu on top of the swap, Vücut list + "Eski haline getir"
   today   : "Sadece bugün" from the new panel writes only the session (profile unchanged)
   backup  : (after perm + reload) the swap survives a backup round trip through normProfile */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, AD = window.AD, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function tab(t) { $('.tb[data-tab="' + t + '"]').click(); return wait(250); }
  function v1() { return JSON.parse(localStorage.getItem('antrenman-defteri-v1') || '{}'); }
  function prof() { return JSON.parse(localStorage.getItem('antrenman-defteri-profile-v1') || '{}'); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  async function openDay(i) {
    await tab('denge'); await tab('antrenman');
    var g = $('[data-act="land-grid"]'); if (g) { g.click(); await wait(100); }
    var w = $('.land .wk[data-i="' + i + '"]'); if (w) { w.click(); await wait(100); }
    var s = $('[data-act="start"]'); if (s) { s.click(); await wait(300); }
    /* a half-done session opens straight away: pick the day from the week grid there */
    var w2 = $('#week .wk[data-i="' + i + '"]');
    if (w2 && w2.getAttribute('aria-pressed') !== 'true') { w2.click(); await wait(300); var s2 = $('[data-act="start"]'); if (s2) { s2.click(); await wait(300); } }
  }
  function card(name) { return $$('#day .ex').filter(function (c) { return txt($('h3', c)) === name; })[0]; }
  function typeSet(row, w, r) {
    var wi = $('input[data-k="w"]', row), ri = $('input[data-k="r"]', row);
    wi.value = w; wi.dispatchEvent(new Event('input', { bubbles: true }));
    ri.value = r; ri.dispatchEvent(new Event('input', { bubbles: true }));
  }
  /* every written set of an exercise (empty placeholder rows are not data) */
  function setsFor(id) { var o = {}, l = v1(); Object.keys(l).forEach(function (k) { var a = l[k].sets && l[k].sets[id]; if (a && a.some(function (x) { return x.d || x.w.some(function (v) { return v !== null; }) || x.r.some(function (v) { return v !== null; }); })) { o[k] = a; } }); return JSON.stringify(o); }
  async function openChange(c) {
    var d = $('details.how', c); d.open = true; await wait(50);
    var b = $('[data-act="chg-open"]', c);
    ok(!!b && b.getBoundingClientRect().height >= 44, 'Bu hareketi değiştir düğmesi yok / küçük');
    b.click(); await wait(250);
    return $('.sheet-guide');
  }
  async function run() {
    if (ph === 'cover') {
      var cov = AD.altCoverage(), home = { db: 1, bw: 1 }, cat = {};
      AD.catIds().forEach(function (id) { cat[id] = 1; });
      ['own', 'salon', 'ev'].forEach(function (k) {
        Object.keys(cov[k]).forEach(function (id) {
          var a = cov[k][id];
          ok(a.length >= 2, k + ': ' + id + ' için ' + a.length + ' alternatif');
          ok(a.length <= 6, k + ': ' + id + ' 6’dan fazla');
          ok(a.indexOf(id) < 0, k + ': kendisi önerildi ' + id);
        });
      });
      /* home: no machine, no bar */
      var mus = {};
      Object.keys(cov.ev).forEach(function (id) { cov.ev[id].forEach(function (x) { mus[x] = 1; }); });
      Object.keys(mus).forEach(function (x) { ok(['pulldown', 'pullup', 'chinup', 'dips', 'hanging-leg-raise', 'chest-press', 'leg-press', 'cable-curl'].indexOf(x) < 0, 'ev planında ekipman dışı öneri: ' + x); });
      ['push-up', 'close-pushup', 'db-skull', 'db-pullover', 'slide-leg-curl', 'sl-calf', 'seated-db-calf', 'reverse-crunch', 'dead-bug', 'glute-bridge', 'db-step-up'].forEach(function (id) { ok(!!cat[id], 'kitaplıkta yok: ' + id); });
      ok(AD.guideMissing().length === 0, 'rehbersiz: ' + AD.guideMissing().join(', '));
      ['Şınav (Push-up)', 'Dar Şınav (Close-Grip Push-up)', 'Dumbbell Skull Crusher', 'Dumbbell Pullover', 'Sliding Leg Curl', 'Single-Leg Calf Raise', 'Seated Dumbbell Calf Raise', 'Reverse Crunch', 'Dead Bug', 'Glute Bridge', 'Dumbbell Step-up'].forEach(function (n) { ok(!!AD.guideKey(n), 'yeni hareketin rehberi yok: ' + n); });
      out.counts = {}; ['own', 'salon', 'ev'].forEach(function (k) { out.counts[k] = Object.keys(cov[k]).map(function (id) { return cov[k][id].length; }).join(''); });
    }
    if (ph === 'perm') {
      var mon = AD.mondayOf ? AD.mondayOf(ymd(new Date())) : null;
      var wmBefore = JSON.stringify(AD.weekMuscle()), sumBefore = AD.weekSummary(mon);
      var oldChest = setsFor('chest-press'), u0 = prof().u || 0;
      var oldKeys = Object.keys(v1()).filter(function (k) { return /_push1$/.test(k) && v1()[k].sets['chest-press'] && v1()[k].sets['chest-press'].some(function (x) { return x.d; }); });
      ok(oldKeys.length > 0, 'Emir verisinde chest-press kaydı yok');
      await openDay(0);
      var c0 = card('Plate Loaded Chest Press'); ok(!!c0, 'Chest Press kartı yok');
      var tgt = txt($('.tgt', c0)), eff = txt($('.eff', c0)), nsets = $$('.set', c0).length;
      var sh = await openChange(c0);
      ok(!!sh && txt($('h2', sh)) === 'Hareketi değiştir', 'panel başlığı');
      var rows = $$('.alt-row', sh);
      ok(rows.length >= 2 && rows.length <= 6, 'öneri sayısı ' + rows.length);
      ok(rows.every(function (r) { return txt($('.chg-note', r)).length > 3; }), 'her öneride kısa not');
      ok($$('button', sh).every(function (b) { return b.getBoundingClientRect().height >= 44; }), 'panelde 44 px altı düğme');
      out.opts = rows.map(function (r) { return txt($('.alt-n', r)); });
      var pick = rows.filter(function (r) { return txt($('.alt-n', r)) === 'Dumbbell Bench Press'; })[0];
      ok(!!pick, 'Dumbbell Bench Press önerilmedi');
      $('[data-sheet="pick"]', pick).click(); await wait(250);
      var sh2 = $('.sheet-guide');
      ok(!!$('[data-sheet="today"]', sh2) && !!$('[data-sheet="always"]', sh2), 'iki seçenek yok');
      ok(/Sadece bugün/.test(txt(sh2)) && /Hep böyle yap/.test(txt(sh2)), 'seçenek metinleri');
      $('[data-sheet="always"]', sh2).click(); await wait(300);
      var p1 = prof();
      ok(p1.swaps && p1.swaps['chest-press'] === 'db-bench', 'profile.swaps yazılmadı: ' + JSON.stringify(p1.swaps));
      ok(p1.u > u0, 'profil u güncellenmedi');
      var c1 = $$('#day .ex')[0];
      ok(txt($('h3', c1)) === 'Dumbbell Bench Press', 'kalıcı değişim ekranda yok: ' + txt($('h3', c1)));
      ok(!$('.sw-lbl', c1), 'kalıcı değişimde Bugünlük etiketi olmamalı');
      ok(txt($('.tgt', c1)) === tgt && txt($('.eff', c1)) === eff && $$('.set', c1).length === nsets, 'set/tekrar/RIR asıl hareketten gelmeli');
      ok(/Başlangıç kilosu/.test(txt(c1)), 'ilk seans başlangıç kilosu satırı yok');
      ok(setsFor('chest-press') === oldChest, 'eski chest-press kayıtları değişti');
      /* old sessions still show the program's own exercise */
      oldKeys.forEach(function (k) { ok(AD.exNames('push1', k)[0] === 'chest-press', 'eski seans yeni hareketi gösteriyor: ' + k); });
      ok(AD.exNames('push1')[0] === 'db-bench', 'program günü değişmedi');
      /* İlerleme keeps the old line */
      ok(AD.allEx().indexOf('chest-press|0') >= 0, 'İlerleme’de eski hareket satırı kayboldu');
      /* weekly targets and the summary do not break */
      ok(JSON.stringify(AD.weekMuscle().map ? AD.weekMuscle() : AD.weekMuscle()) !== undefined, 'weekMuscle');
      var wmAfter = AD.weekMuscle();
      ok(JSON.stringify(wmAfter.plan || wmAfter) === JSON.stringify((JSON.parse(wmBefore).plan) || JSON.parse(wmBefore)), 'haftalık kas hedefleri değişti');
      var sumAfter = AD.weekSummary(mon);
      ok(sumAfter && sumAfter.sessions && sumAfter.sessions.planned === sumBefore.sessions.planned, 'haftalık özet planlanan seans değişti');
      ok(JSON.stringify(sumAfter.muscles && sumAfter.muscles.map(function (m) { return m.plan; })) === JSON.stringify(sumBefore.muscles && sumBefore.muscles.map(function (m) { return m.plan; })), 'haftalık özet set hedefleri değişti');
      /* a set: stored under the new exercise, the record is stamped */
      var row = $('.set', c1); typeSet(row, '30', '8'); $('.chk', row).click(); await wait(250);
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      var key = ymd(new Date()) + '_push1', doc = v1()[key];
      ok(doc && doc.sets['db-bench'] && doc.sets['db-bench'][0].d, 'set yeni harekete yazılmadı');
      ok(doc && doc.sw && doc.sw['chest-press'] === 'db-bench', 'seans damgası yok: ' + JSON.stringify(doc && doc.sw));
      ok(AD.allEx().indexOf('db-bench|0') >= 0, 'İlerleme’de yeni hareket satırı yok');
      /* Alet dolu on top of the permanent swap: keyed by the program slot, Geri al returns to the swap */
      var c2 = $$('#day .ex')[1];
      ok(txt($('h3', c2)) === 'Smith Machine Low Incline Press', 'ikinci hareket');
      /* Vücut: list and undo */
      await tab('profil');
      var lst = $('.swp-list');
      ok(!!lst && /Plate Loaded Chest Press/.test(txt(lst)) && /Dumbbell Bench Press/.test(txt(lst)), 'Değiştirilen hareketler listesi');
      var rb = $('[data-act="swap-revert"][data-v="chest-press"]');
      ok(!!rb && rb.getBoundingClientRect().height >= 44, 'Eski haline getir düğmesi');
      rb.click(); await wait(300);
      ok(Object.keys(prof().swaps || {}).length === 0, 'geri alma profile yazılmadı');
      ok(!$('.swp-list'), 'liste boşalmadı');
      ok(AD.exNames('push1')[0] === 'chest-press', 'program eski haline dönmedi');
      ok(AD.exNames('push1', key)[0] === 'db-bench', 'bugünkü kayıt yapılan hareketi göstermiyor');
      ok(setsFor('chest-press') === oldChest, 'geri almada eski kayıtlar değişti');
      ok(v1()[key].sets['db-bench'][0].d, 'geri almada yeni hareketin seti silindi');
      /* do it again (for the next phases): from today's card, "Hep böyle yap" again */
      await tab('antrenman');
      out.after = $$('#day .ex').map(function (c) { return txt($('h3', c)); }).slice(0, 2);
    }
    if (ph === 'permAlt') {
      /* a clean push1 day, the swap set through the panel; then Alet dolu on top */
      AD.setPermSwap('leg-ext', 'reverse-lunge'); await wait(200);
      await openDay(2);
      var c = card('Reverse Lunge');
      ok(!!c, 'kalıcı hareket görünmüyor');
      var ab = $('.alt-b', c);
      ok(!!ab, 'kalıcı harekette Alet dolu yok');
      ab.click(); await wait(250);
      var names = $$('.sheet-guide .alt-n').map(txt);
      ok(names.length && names.indexOf('Leg Extension') < 0, 'Alet dolu asıl hareketi önermemeli: ' + names.join(','));
      $('.sheet-guide [data-sheet="use"]').click(); await wait(250);
      var key = ymd(new Date()) + '_legs', d = v1()[key];
      var c1 = $$('#day .ex')[3];
      ok(d.sw['leg-ext'] && d.sw['leg-ext'] !== 'reverse-lunge', 'bugünlük değişim slot kimliğine yazılmadı: ' + JSON.stringify(d.sw));
      ok(/Bugünlük: Reverse Lunge yerine/.test(txt($('.sw-lbl', c1))), 'bugünlük etiketi kalıcı hareketi göstermeli: ' + txt($('.sw-lbl', c1)));
      $('.sw-undo', c1).click(); await wait(250);
      ok(txt($('h3', $$('#day .ex')[3])) === 'Reverse Lunge', 'Geri al kalıcı harekete dönmedi');
      AD.setPermSwap('leg-ext', 'leg-ext'); await wait(200);
      ok(txt($('h3', $$('#day .ex')[3])) === 'Leg Extension', 'eski haline dönmedi');
    }
    if (ph === 'today') {
      var u0b = prof().u || 0, sw0 = JSON.stringify(prof().swaps || {});
      await openDay(0);
      var cc = card('Smith Machine Low Incline Press');
      var sh3 = await openChange(cc);
      $('[data-sheet="pick"]', sh3).click(); await wait(250);
      var t = $('.sheet-guide [data-sheet="today"]');
      ok(!!t && !t.disabled, 'Sadece bugün kapalı');
      t.click(); await wait(250);
      var key2 = ymd(new Date()) + '_push1';
      ok(v1()[key2] && v1()[key2].sw && v1()[key2].sw['smith-incline'], 'Sadece bugün sw yazmadı');
      ok(JSON.stringify(prof().swaps || {}) === sw0, 'Sadece bugün profili değiştirdi');
      ok(AD.exNames('push1').indexOf('smith-incline') >= 0, 'Sadece bugün programı değiştirdi');
      /* once a set is done, "Sadece bugün" is closed, "Hep böyle yap" stays open */
      var c3 = $$('#day .ex').filter(function (c) { return /yerine/.test(txt($('.sw-lbl', c) || null)); })[0];
      var row3 = $('.set', c3); typeSet(row3, '20', '8'); $('.chk', row3).click(); await wait(250);
      var sk3 = $('#rest-skip'); if (sk3) { sk3.click(); }
      var sh4 = await openChange($$('#day .ex').filter(function (c) { return /yerine/.test(txt($('.sw-lbl', c) || null)); })[0]);
      $('[data-sheet="pick"]', sh4).click(); await wait(250);
      ok($('.sheet-guide [data-sheet="today"]').disabled, 'set sonrası Sadece bugün açık');
      ok(!$('.sheet-guide [data-sheet="always"]').disabled, 'Hep böyle yap kapalı');
      $('.sheet-guide [data-sheet="close"]').click(); await wait(150);
      out.u = prof().u > u0b;
    }
    if (ph === 'backupOut') {
      AD.setPermSwap('leg-curl', 'sl-rdl'); await wait(150);
      out.swaps = prof().swaps;
    }
    if (ph === 'backupIn') {
      var n = AD.normProfile({ swaps: { 'leg-curl': 'sl-rdl', bad: 7, 'x': 'x' } });
      ok(n.swaps['leg-curl'] === 'sl-rdl' && !('bad' in n.swaps) && !('x' in n.swaps), 'normProfile swaps doğrulaması');
      ok(JSON.stringify(AD.normProfile({}).swaps) === '{}', 'eski profil boş swaps almalı');
      ok(AD.exNames('legs').indexOf('sl-rdl') >= 0 && AD.exNames('legs').indexOf('leg-curl') < 0, 'yedekten sonra değişim yok');
    }
    return JSON.stringify({ pass: errs.length === 0, phase: ph, errors: errs, out: out });
  }
  return run().catch(function (e) { return JSON.stringify({ pass: false, phase: ph, errors: ['istisna: ' + e.message + ' ' + (e.stack || '').split('\n')[1]], out: out }); });
})();
