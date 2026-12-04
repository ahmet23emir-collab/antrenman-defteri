/* Test only. GÖREV 16 motion. Every animation that answers an action lasts 150–600 ms (plus a short stagger delay);
   the only endless ones are the breathing muscles, the takviye bottle wave and the rest-ring pulse.
   With reduced motion nothing animates and numbers show their end value at once.
   Phases: boot (right after a reload), step, check, water, finish, summary. window.__REDUCED = true for the reduced run. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, RED = !!window.__REDUCED, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var ENDLESS = /mm-breathe|wb-wave|beat|end-beat/;
  function anims() {
    return document.getAnimations().map(function (a) {
      var t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}, name = a.animationName || (a.effect && a.effect.target && a.effect.target.className && String(a.effect.target.className.baseVal !== undefined ? a.effect.target.className.baseVal : a.effect.target.className)) || 'waapi';
      return { name: name, dur: +t.duration || 0, delay: +t.delay || 0, iter: t.iterations, state: a.playState, prop: a.transitionProperty || '' };
    });
  }
  /* checks the animations running right now */
  function judge(where) {
    var list = anims(), finite = list.filter(function (a) { return a.iter !== Infinity && !ENDLESS.test(a.name) && a.prop !== 'stroke-dashoffset'; });
    if (RED) {
      var running = list.filter(function (a) { return a.state === 'running' && a.prop !== 'stroke-dashoffset'; });
      ok(running.length === 0, where + ': hareketi azaltta çalışan animasyon var: ' + JSON.stringify(running.slice(0, 3)));
      return 0;
    }
    finite.forEach(function (a) {
      ok(a.dur >= 150 && a.dur <= 600, where + ': süre dışı ' + a.name + ' ' + a.dur + ' ms');
      ok(a.delay <= 600, where + ': gecikme uzun ' + a.name + ' ' + a.delay + ' ms');
    });
    return finite.length;
  }
  async function run() {
    if (ph === 'boot') {
      /* the app-open moment, played again here so it can be measured while it runs */
      document.getAnimations().forEach(function (a) { if (a.effect.getTiming().iterations !== Infinity) { a.finish(); } });
      window.AD.bootMotion();
      var n = judge('açılış');
      if (!RED) { ok(n >= 5, 'açılışta kademeli giriş yok (' + n + ')'); }
      var cur = txt($('.wr-n b')), fin = String($('.wring').getAttribute('data-done'));
      out.ringStart = cur;
      if (RED) { ok(cur === fin, 'hareketi azaltta halka sayısı hemen son değerde: ' + cur + ' / ' + fin); }
      await wait(900);
      ok(txt($('.wr-n b')) === fin, 'halka sayısı son değere ulaştı: ' + txt($('.wr-n b')) + ' / ' + fin);
      return done();
    }
    if (ph === 'step') {
      var s = $('[data-act="start"]'); if (s) { s.click(); await wait(300); }
      document.getAnimations().forEach(function (a) { a.finish(); });
      $('[data-act="fx-step"][data-k="w"][data-d="1"]').click();
      var n2 = judge('kilo +');
      if (!RED) { ok(n2 >= 1, 'rakam yuvarlanmadı'); }
      $('[data-act="fx-step"][data-k="r"][data-d="1"]').click();
      judge('tekrar +');
      await wait(400);
      return done();
    }
    if (ph === 'check') {
      document.getAnimations().forEach(function (a) { if (a.effect.getTiming().iterations !== Infinity) { a.finish(); } });
      $('[data-act="fx-check"]').click();
      var n3 = judge('set ✓');
      if (!RED) { ok(n3 >= 2, 'set ✓ anı yok (' + n3 + ')'); }
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      await wait(700);
      return done();
    }
    if (ph === 'water') {
      $('.tb[data-tab="gecmis"]').click(); await wait(250); $('.tb[data-tab="antrenman"]').click(); await wait(400);
      document.getAnimations().forEach(function (a) { if (a.effect.getTiming().iterations !== Infinity) { a.finish(); } });
      var plus = $$('#wc-card .wc-b').filter(function (b) { return txt(b) === '+1 L'; })[0];
      if (plus) {
        plus.click(); var n4 = judge('su +'); if (!RED) { ok(n4 >= 2, 'su animasyonu yok (' + n4 + ')'); }
        await wait(600); plus = $$('#wc-card .wc-b').filter(function (b) { return txt(b) === '+1 L'; })[0]; plus.click(); await wait(50); judge('su +2');
        await wait(600); plus = $$('#wc-card .wc-b').filter(function (b) { return txt(b) === '+1 L'; })[0]; plus.click(); await wait(50); judge('su hedef');
      } else { errs.push('su kartı yok (yarım seans varken Bugün açılmaz)'); }
      await wait(600);
      return done();
    }
    if (ph === 'finish') {
      var s2 = $('[data-act="start"]'); if (s2) { s2.click(); await wait(300); }
      $$('#day .set:not(.done)').forEach(function (r) {
        $$('input[data-k="r"]', r).forEach(function (i) { if (!i.value) { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); } });
        $('.chk', r).click();
      });
      await wait(200); var sk2 = $('#rest-skip'); if (sk2) { sk2.click(); }
      document.getAnimations().forEach(function (a) { if (a.effect.getTiming().iterations !== Infinity) { a.finish(); } });
      $('#focus [data-act="finish"]').click(); await wait(30);
      var y = $('[data-sheet="ok"]'); if (y) { y.click(); }
      await wait(40);
      var n5 = judge('bitiş');
      var b = $$('.fin2-stats b').map(txt);
      out.finStart = b;
      if (!RED) { ok(n5 >= 3, 'bitiş anı yok (' + n5 + ')'); }
      await wait(1300);
      var b2 = $$('.fin2-stats b').map(txt);
      out.finEnd = b2;
      ok(b2.length === 3 && b2[2] !== '0', 'bitiş rakamları son değerde: ' + b2.join(' | '));
      if (RED) { ok(JSON.stringify(b) === JSON.stringify(b2), 'hareketi azaltta rakamlar saymadan son değerde'); }
      $('[data-act="fin-close"]').click(); await wait(300);
      return done();
    }
    if (ph === 'summary') {
      /* a second finished session this week, so the summary shows its muscle bars (not the low-data view) */
      $('.tb[data-tab="gecmis"]').click(); await wait(200); $('.tb[data-tab="antrenman"]').click(); await wait(300);
      var g = $('[data-act="land-grid"]'); if (g) { g.click(); await wait(150); }
      var other = $$('.land .wk').filter(function (w) { return !w.classList.contains('st-done'); })[0];
      if (other) { other.click(); await wait(150); }
      var s3 = $('[data-act="start"]'); if (s3) { s3.click(); await wait(300); }
      $$('#day .set:not(.done)').forEach(function (r) {
        $$('input[data-k="r"]', r).forEach(function (i) { if (!i.value) { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); } });
        $('.chk', r).click();
      });
      await wait(200); var sk3 = $('#rest-skip'); if (sk3) { sk3.click(); }
      var fb = $('#focus [data-act="finish"]') || $('[data-act="finish"]'); if (fb) { fb.click(); await wait(200); }
      var y2 = $('[data-sheet="ok"]'); if (y2) { y2.click(); await wait(200); }
      var fc = $('[data-act="fin-close"]'); if (fc) { fc.click(); await wait(300); }
      $('.tb[data-tab="gecmis"]').click(); await wait(300);
      var seg = $$('button').filter(function (x) { return txt(x) === 'İlerleme'; })[0]; if (seg) { seg.click(); await wait(250); }
      document.getAnimations().forEach(function (a) { if (a.effect.getTiming().iterations !== Infinity) { a.finish(); } });
      $('.wsum-card').click(); await wait(30);
      var n6 = judge('özet');
      if (!RED) { ok(n6 >= 5, 'kas çubukları sırayla dolmadı (' + n6 + ')'); }
      await wait(900);
      $('[data-act="sum-close"]').click(); await wait(200);
      return done();
    }
    return done({ unknown: ph });
  }
  function done(x) { var o = { pass: errs.length === 0, phase: ph, reduced: RED, errors: errs.slice(0, 6), out: out }; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
