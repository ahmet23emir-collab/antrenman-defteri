/* Test only. GÖREV 12c beginner mode. Phases (window.__PHASE), run in a fresh test browser; reload between phases where noted:
   yeni      : empty storage -> setup as yeni -> strip, tips card, RIR link -> Terimler
   spoof8    : plan.builtAt = 8 days ago (then reload)      -> check2: strip says 2/2
   spoof15   : plan.builtAt = 15 days ago (then reload)     -> check0: no strip, program unchanged
   panel     : builtAt = today (then reload) -> start workout, first touch of an exercise opens the guide once
   panelAfter: (after reload) guideSeen kept; the same exercise does not open it again
   close     : Kapat on the strip and on the tips card persist (alisma off, firstTips true)
   orta      : empty storage -> setup as orta -> nothing of the beginner mode, Terimler there
   emir      : Emir's data loaded -> nothing, Terimler there */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE;
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function type(id, v) { var i = document.getElementById(id); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }
  function pick(a, v) { var b = $('.ob [data-ob="' + a + '"][data-v="' + v + '"]'); if (!b) { errs.push('kart yok ' + a + '=' + v); return wait(0); } b.click(); return wait(320); }
  function prof() { return JSON.parse(localStorage.getItem('antrenman-defteri-profile-v1') || '{}'); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function ago(n) { var d = new Date(); d.setDate(d.getDate() - n); return ymd(d); }
  function setPlan(fn) { var p = prof(); fn(p.plan); localStorage.setItem('antrenman-defteri-profile-v1', JSON.stringify(p)); }
  async function setup(level) {
    type('ob-h', '178'); type('ob-bw', '80,5'); type('ob-age', '29');
    $('[data-ob="next"]').click(); await wait(200);
    await pick('gender', 'erkek'); await pick('goal', 'kas'); await pick('level', level); await pick('equip', 'salon'); await pick('days', 3);
    $('[data-ob="done"]').click(); await wait(400);
  }
  function none() {
    ok(!$('.al-strip'), 'alışma şeridi çıkmamalı');
    ok(!$('.tips-card'), 'ilk antrenman kartı çıkmamalı');
  }
  async function terms() {
    $('.tb[data-tab="profil"]').click(); await wait(250);
    ok(!!$('#terms') && /Terimler/.test(txt($('#terms summary'))), 'Terimler bölümü yok');
    if (!$('#terms').open) { $('#terms summary').click(); await wait(100); }
    var t = txt($('#terms'));
    ['Set', 'Tekrar', 'RIR', 'Dinlenme', 'Isınma', 'Kilo artır', 'Bileşik hareket', 'İzolasyon', 'Süperset'].forEach(function (w) { ok(t.indexOf(w) >= 0, 'sözlükte yok: ' + w); });
    ok($$('#terms dt').length === 9, 'sözlük 9 giriş olmalı: ' + $$('#terms dt').length);
    $('.tb[data-tab="antrenman"]').click(); await wait(200);
  }
  async function run() {
    if (ph === 'yeni') {
      ok(!!$('.ob'), 'karşılama açılmadı');
      await setup('yeni');
      var s = $('.al-strip');
      ok(!!s, 'şerit yok');
      var st = txt(s);
      ok(/Alışma haftası 1\/2/.test(st) && /Hafif ağırlıkla başla\. Setin sonunda 3 tekrar daha yapabilecek gibi hissetmelisin \(RIR 3\)\./.test(st), 'şerit metni: ' + st);
      ok(!!$('[data-act="term-rir"]', s) && !!$('[data-act="al-off"]', s), 'şerit bağlantıları');
      var tc = $('.tips-card'); ok(!!tc, 'ilk antrenman kartı yok');
      var tt = txt(tc);
      ok(/İlk antrenmanın için 3 ipucu/.test(tt) && $$('li', tc).length === 3 && /5 dakika yürü/.test(tt) && /12 tekrar rahat/.test(tt) && /\? butonuna bas/.test(tt), 'kart metni: ' + tt);
      var p = prof();
      ok(p.plan && p.plan.builtAt === ymd(new Date()) && p.plan.alisma === 'on', 'plan.builtAt/alisma: ' + JSON.stringify(p.plan));
      var hr = $('.tips-card').getBoundingClientRect(), tops = $$('.al-strip button, .tips-card button').every(function (b) { return b.getBoundingClientRect().height >= 44; });
      ok(tops, 'şerit/kart düğmeleri 44 px altında');
      $('[data-act="term-rir"]').click(); await wait(300);
      ok(txt($('#ttl')) === 'Profil', 'RIR nedir? Profil’e gitmedi');
      ok($('#terms').open && !!$('#term-rir'), 'RIR nedir? sözlüğü açmadı');
      var r = $('#term-rir').getBoundingClientRect(); ok(r.top >= 0 && r.bottom <= innerHeight, 'RIR girişi görünür değil');
      $('.tb[data-tab="antrenman"]').click(); await wait(200);
      await terms();
      return done();
    }
    if (ph === 'spoof8') { setPlan(function (pl) { pl.builtAt = ago(8); pl.alisma = 'on'; }); return done(); }
    if (ph === 'check2') { ok(/Alışma haftası 2\/2/.test(txt($('.al-strip'))), 'şerit 2/2 olmalı: ' + txt($('.al-strip'))); return done(); }
    if (ph === 'spoof15') { setPlan(function (pl) { pl.builtAt = ago(15); pl.alisma = 'on'; }); return done(); }
    if (ph === 'check0') {
      ok(!$('.al-strip'), '2 hafta sonra şerit kalkmalı');
      ok(!!$('.tips-card'), 'ilk antrenman kartı kayıt yokken durmalı');
      var p0 = prof(); ok(p0.activeProgram === 'auto' && p0.autoProgram.days.length === 3, 'program değişmemeli');
      return done();
    }
    if (ph === 'spoofToday') { setPlan(function (pl) { pl.builtAt = ymd(new Date()); pl.alisma = 'on'; }); return done(); }
    if (ph === 'panel') {
      $('[data-act="start"]').click(); await wait(300);
      var card = $('#day .ex'), name = txt($('h3', card)), inp = $('.set input.in', card);
      ok(!$('.sheet'), 'panel kendiliğinden açılmamalı (henüz dokunulmadı)');
      $('.fx-foot [data-act="drawer"]').click(); await wait(400);
      inp.focus(); await wait(300);
      if (!$('.sheet-guide')) { inp.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); await wait(300); }
      ok(!!$('.sheet-guide'), 'ilk dokunuşta panel açılmadı');
      var pt = txt($('.sheet-guide'));
      ok(/Başlangıç kilosu/.test(pt) && /En hafif ağırlıkla başla, 12 tekrar rahat gelirse bir kademe artır; son tekrarlar zorlayıcı ama form bozulmadan yapılabilen kiloyu yaz\./.test(pt), 'başlangıç kilosu yazısı yok');
      ok(/Hazırlık/.test(pt) && /Sık hatalar/.test(pt), 'panel içeriği');
      var seen = Object.keys(prof().guideSeen || {});
      ok(seen.length === 1, 'guideSeen bir giriş olmalı: ' + seen.join(','));
      $('.sheet-guide [data-sheet="close"]').click(); await wait(150);
      ok(!$('.sheet'), 'panel kapanmadı');
      inp.blur(); inp.focus(); await wait(300);
      ok(!$('.sheet'), 'aynı hareket ikinci kez açıldı');
      var inp2 = $$('#day .ex')[1] && $('.set input.in', $$('#day .ex')[1]);
      inp2.focus(); await wait(300);
      ok(!!$('.sheet-guide') && Object.keys(prof().guideSeen).length === 2, 'ikinci harekette de ilk dokunuşta açılmalı');
      $('.sheet-guide [data-sheet="close"]').click(); await wait(150);
      /* "?" still opens it any time */
      $('.gd-b', card).click(); await wait(250); ok(!!$('.sheet-guide'), '? butonu yine açmalı');
      $('.sheet-guide [data-sheet="close"]').click(); await wait(150);
      /* the set screen itself: the first + on a third, new exercise opens its guide too */
      $('.dr-h [data-act="drawer"]').click(); await wait(350);
      $('[data-act="fx-step"]').click(); await wait(250); ok(!$('.sheet'), 'görülmüş hareketin rehberi + ile yeniden açıldı');
      var pf = prof(), k0 = Object.keys(pf.guideSeen).sort().join();
      $$('#day .ex').slice(0, 2).forEach(function (c) { $$('.set:not(.done)', c).forEach(function (r) { var i = $('input[data-k="r"]', r); i.value = '10'; i.dispatchEvent(new Event('input', { bubbles: true })); $('.chk', r).click(); }); });
      $('#rest-skip').click(); await wait(150); $('[data-act="fx-step"][data-k="r"]').click(); await wait(300);
      ok(!!$('.sheet-guide') && Object.keys(prof().guideSeen).length === 3, 'set ekranında ilk + rehberi açmadı');
      $('.sheet-guide [data-sheet="close"]').click(); await wait(150);
      return done({ seen: Object.keys(prof().guideSeen) });
    }
    if (ph === 'panelAfter') {
      $('.tb[data-tab="antrenman"]').click(); await wait(300);
      var st2 = $('[data-act="start"]'); if (st2) { st2.click(); await wait(300); }
      var c0 = $('#day .ex'), i0 = $('.set input.in', c0);
      ok(Object.keys(prof().guideSeen).length === 3, 'guideSeen yenilemeden sonra kayboldu');
      $('.fx-foot [data-act="drawer"]').click(); await wait(400); i0.focus(); await wait(300);
      ok(!$('.sheet'), 'yenilemeden sonra aynı hareket tekrar açıldı');
      return done();
    }
    if (ph === 'close') {
      $('.tb[data-tab="antrenman"]').click(); await wait(300);
      var g = $('[data-act="land-grid"]');
      $('[data-act="al-off"]').click(); await wait(150);
      ok(!$('.al-strip') && prof().plan.alisma === 'off', 'şerit Kapat ile kapanmadı / off yazılmadı');
      $('[data-act="tips-off"]').click(); await wait(150);
      ok(!$('.tips-card') && prof().firstTips === true, 'kart Kapat ile kapanmadı / kalıcı değil');
      return done();
    }
    if (ph === 'closeAfter') { ok(!$('.al-strip') && !$('.tips-card'), 'kapatılanlar geri geldi'); return done(); }
    if (ph === 'orta') { await setup('orta'); none(); await terms(); ok(prof().plan.level === 'orta', 'orta plan'); return done(); }
    if (ph === 'emir') { none(); await terms(); ok(!prof().plan, 'Emir’in profilinde plan olmamalı'); return done(); }
    return done({ unknown: ph });
  }
  function done(extra) { var o = { pass: errs.length === 0, phase: ph, errors: errs }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); return done(); });
})()
