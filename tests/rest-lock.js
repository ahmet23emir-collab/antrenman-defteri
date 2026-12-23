/* Test only. GÖREV 18: the rest ring and the clock come from one absolute end time, and the screen stays on
   while training. A fake clock (Date.now offset) and fake visibility stand in for a locked phone.
   Phases: ring (half-way, 2 s left, finished while away, far too late, normal end, +15 sn),
   lock (Wake Lock mock: workout start, setting off/on, hidden/visible, finish, unsupported). */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var errs = [], out = {}, ph = window.__PHASE;
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var realNow = Date.now, off = 0;
  Date.now = function () { return realNow() + off; };
  var vis = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return vis; } });
  Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return vis !== 'visible'; } });
  function setVis(v) { vis = v; document.dispatchEvent(new Event('visibilitychange')); }
  function near(a, b, tol) { return Math.abs(a - b) <= tol; }
  /* fill (percent) expected for `remain` ms of `total` */
  function want(info, remainMs) { return 100 * (1 - remainMs / info.total); }
  function done() {
    Date.now = realNow;
    return JSON.stringify({ pass: errs.length === 0, phase: ph, errors: errs.slice(0, 8), out: out });
  }
  /* what is really painted: the clip on the filling layer, as percent filled */
  function pct(info) { var m = /inset\(([\d.]+)%/.exec(document.getElementById('rest-fill').style.clipPath); return Math.abs(info.fill * 100 - (100 - m[1])) < .1 ? 100 - m[1] : -999; }
  async function run() {
    var t0 = $('.tb[data-tab="antrenman"]'); if (t0) { t0.click(); await wait(200); }
    if (ph === 'ring') {
      /* the real bug: a locked phone left the ring at its old place while the clock read the real time */
      window.AD.startRest(90); await wait(60);
      var i0 = window.AD.restInfo();
      ok(i0.state === 'run' && !i0.hidden, 'sayaç başlamadı');
      ok(near(pct(i0), 0, 1.5), 'başlangıçta zemin dolu değil: ' + pct(i0));
      /* A: locked, 45 s pass, unlocked. Freeze the ring at a stale place first, so only the wake-up can fix it. */
      setVis('hidden'); off += 45000;
      document.getElementById('rest-fill').style.clipPath = 'inset(75% 0 0 0)';
      setVis('visible');                       /* checked right now, before any timer can run */
      var a = window.AD.restInfo();
      ok(a.text === '0:45', 'yarıda: yazı ' + a.text);
      ok(near(pct(a), want(a, 45000), 1.2), 'yarıda: zemin ' + pct(a) + ' beklenen ' + want(a, 45000).toFixed(2));
      /* B: 2 s left, ring must be almost empty (the old bug showed a quarter) */
      setVis('hidden'); off += 43000;
      document.getElementById('rest-fill').style.clipPath = 'inset(75% 0 0 0)';
      window.dispatchEvent(new Event('pageshow'));
      var b = window.AD.restInfo();
      ok(b.text === '0:02', '2 sn kala: yazı ' + b.text);
      ok(near(pct(b), want(b, 2000), 1.2), '2 sn kala: zemin ' + pct(b) + ' beklenen ' + want(b, 2000).toFixed(2));
      ok(pct(b) > 90, '2 sn kala zemin çeyrekte kaldı: ' + pct(b));
      vis = 'visible';
      /* C: finished 3 s ago while away: finished state, no beep */
      var beeps0 = window.AD.restInfo().beeps;
      setVis('hidden'); off += 5000; setVis('visible');
      var c = window.AD.restInfo();
      ok(c.state === 'end' && c.ended && c.label === 'Sıradaki set', 'bitmiş durum gösterilmedi: ' + JSON.stringify(c));
      ok(c.beeps === beeps0, 'uyanınca bip çaldı');
      setVis('hidden'); setVis('visible'); window.dispatchEvent(new Event('pageshow'));
      ok(window.AD.restInfo().beeps === beeps0, 'tekrar uyanınca bip çaldı');
      /* D: far too late: closed quietly */
      setVis('hidden'); off += 60000; setVis('visible');
      var d = window.AD.restInfo();
      ok(d.state === 'off' && d.hidden, 'çok geç dönüşte kapanmadı: ' + JSON.stringify(d));
      ok(d.beeps === beeps0, 'çok geç dönüşte bip çaldı');
      /* D2: ended long ago while running, never rendered (state run, end far in the past) */
      window.AD.startRest(30); await wait(40);
      setVis('hidden'); off += 400000; setVis('visible');
      var d2 = window.AD.restInfo();
      ok(d2.state === 'off' && d2.hidden && d2.beeps === beeps0, 'çok geç (çalışırken) dönüş: ' + JSON.stringify(d2));
      /* E: normal end in the foreground still beeps once */
      window.AD.startRest(20); await wait(40);
      off += 20000 + 100; await wait(700);
      var e = window.AD.restInfo();
      ok(e.state === 'end' && e.beeps === beeps0 + 1, 'normal bitişte tek bip: ' + JSON.stringify(e));
      window.dispatchEvent(new Event('pageshow')); setVis('hidden'); setVis('visible');
      ok(window.AD.restInfo().beeps === beeps0 + 1, 'bitişten sonra uyanınca bip tekrarlandı');
      /* F: +15 sn keeps ring and clock together */
      window.AD.startRest(60); await wait(40);
      off += 30000;
      document.getElementById('rest-add').click(); await wait(40);
      var f = window.AD.restInfo();
      ok(f.total === 75000 || near(f.total, 75000, 300), 'toplam +15 olmadı: ' + f.total);
      ok(near(pct(f), want(f, f.end - Date.now()), 1.5), '+15 sonrası zemin yazıyla uyumsuz');
      document.getElementById('rest-skip').click();
      ok(window.AD.restInfo().state === 'off', 'Geç çalışmadı');
      return done();
    }
    if (ph === 'lock') {
      var made = [], supported = true;
      function mock() {
        navigator.wakeLock = { request: function (t) {
          made.push({ t: t, released: false, ls: [] });
          var o = made[made.length - 1];
          return Promise.resolve({ release: function () { o.released = true; o.ls.forEach(function (f) { f(); }); return Promise.resolve(); }, addEventListener: function (n, f) { if (n === 'release') { o.ls.push(f); } } });
        } };
      }
      try { Object.defineProperty(navigator, 'wakeLock', { configurable: true, writable: true, value: undefined }); } catch (e) {}
      mock();
      var held = function () { return made.filter(function (m) { return !m.released; }).length; };
      var aw = function () { return window.AD.awakeInfo(); };
      out.default = aw().pref;
      ok(aw().pref === true, 'ekran ayarı varsayılan açık değil');
      ok(!aw().live && held() === 0, 'Bugün ekranında ekran kilidi istendi');
      var st = $('[data-act="start"]'); ok(!!st, 'Başla yok');
      st.click(); await wait(150);
      ok(aw().live && aw().held && held() === 1 && made[0].t === 'screen', 'antrenman başlayınca kilit istenmedi: ' + JSON.stringify(aw()));
      /* page hidden: the browser drops it; coming back asks again */
      made[0].released = true; made[0].ls.forEach(function (f) { f(); });
      setVis('hidden'); await wait(30);
      ok(held() === 0, 'gizliyken kilit tutuluyor');
      setVis('visible'); await wait(100);
      ok(held() === 1 && made.length === 2, 'dönünce yeniden istenmedi: made=' + made.length + ' held=' + held());
      /* setting off releases, on asks again */
      var tb = $('.tb[data-tab="profil"]'); tb.click(); await wait(200);
      var tg = $('[data-act="awake-toggle"]'); ok(!!tg, 'Vücut > Ekran ayarı yok');
      if (tg) { ok(tg.getBoundingClientRect().height >= 44 && tg.getBoundingClientRect().width >= 44, 'ayar düğmesi 44 px altında'); tg.click(); await wait(100); }
      ok(aw().pref === false && held() === 0, 'ayar kapalıyken kilit bırakılmadı');
      ok(JSON.parse(localStorage.getItem('antrenman-defteri-ui-v1')).awake === false, 'ayar cihaza yazılmadı');
      ok(!/awake/.test(localStorage.getItem('antrenman-defteri-v1') + localStorage.getItem('antrenman-defteri-profile-v1')), 'ayar kullanıcı verisine karıştı');
      tg = $('[data-act="awake-toggle"]'); tg.click(); await wait(150);
      ok(aw().pref === true && held() === 1, 'ayar açılınca kilit istenmedi');
      /* rest keeps the screen on, even outside the workout screen, and the finished state lets go */
      /* finish releases */
      $('.tb[data-tab="antrenman"]').click(); await wait(200);
      /* nothing was done yet, so the Bugün screen is back: leaving the workout screen let go of the lock */
      ok(!aw().live && held() === 0, 'Bugün ekranına dönünce kilit bırakılmadı: ' + JSON.stringify(aw()));
      var st3 = $('[data-act="start"]'); if (st3) { st3.click(); await wait(150); }
      ok(aw().live && held() === 1, 'yeniden başlayınca kilit istenmedi');
      var fin = $('#focus [data-act="finish"]') || $('[data-act="finish"]');
      var sets = [].slice.call(document.querySelectorAll('#day .set:not(.done)'));
      sets.forEach(function (r) {
        [].forEach.call(r.querySelectorAll('input[data-k="r"]'), function (i) { if (!i.value) { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); } });
        r.querySelector('.chk').click();
      });
      await wait(150); var sk = $('#rest-skip'); if (sk) { sk.click(); }
      fin = $('#focus [data-act="finish"]') || $('[data-act="finish"]'); ok(!!fin, 'Antrenmanı bitir yok');
      fin.click(); await wait(60);
      var yes = $('[data-sheet="ok"]'); if (yes) { yes.click(); }
      await wait(250);
      ok(!aw().live && held() === 0, 'antrenman bitince kilit bırakılmadı: ' + JSON.stringify(aw()) + ' held=' + held());
      var fc = $('[data-act="fin-close"]'); if (fc) { fc.click(); await wait(150); }
      /* unsupported: silent */
      navigator.wakeLock = undefined;
      var st2 = $('[data-act="start"]'); if (st2) { st2.click(); await wait(150); }
      ok(aw().held === false, 'desteklenmiyorken tutulmuş görünüyor');
      return done();
    }
    return done();
  }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
