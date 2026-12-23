/* Test only. GÖREV 21: the building is worked out from the saved sessions (read only). Phases:
   empty  : no session -> 0 floors, 21 to the first goal
   emir   : Emir's data -> floors = sessions with a done set, windows = done sets, records per floor, nothing written
   seedN  : writes N synthetic sessions into the (empty) test browser, then reload -> checkN (N = 20, 21, 78, 110, 200)
   weeks  : garden rule: 5 sessions in a week -> one garden on the 5th; 6th session adds no second garden; cardio is no floor;
            an automatic 3-day week gets its garden at 3 even though the active program has 5 days */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var errs = [], ph = window.__PHASE, AD = window.AD, out = {}, SK = 'antrenman-defteri-v1';
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function txt(el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function set(w, r, d) { return { d: d !== false, w: [w], r: [r] }; }
  var IDS = { push1: 'chest-press', pull1: 'pulldown', legs: 'smith-squat', push2: 'shoulder-press', pull2: 'pulldown', 'a-full1': 'smith-squat', 'a-full2': 'leg-press', 'a-full3': 'chest-press' };
  function doc(date, sid, w, n) { var o = {}, a = []; for (var i = 0; i < (n || 3); i++) { a.push(set(w, 8)); } o[IDS[sid]] = a; return { date: date, s: sid, sets: o, fin: true, t0: Date.parse(date + 'T10:00:00'), t1: Date.parse(date + 'T11:00:00'), u: Date.parse(date + 'T11:00:00') }; }
  async function run() {
    var m;
    if (ph === 'empty') {
      var b = AD.building();
      ok(b.n === 0 && b.m === 0 && b.goal.f === 21 && b.left === 21, 'boş bina: ' + JSON.stringify(b));
    } else if (ph === 'emir') {
      var before = localStorage.getItem(SK), log = JSON.parse(before), e = AD.building(), want = 0, sets = 0;
      Object.keys(log).forEach(function (k) {
        var d = log[k], n = 0; if (!(d.u > 0)) { return; }
        Object.keys(d.sets).forEach(function (id) { d.sets[id].forEach(function (s) { if (s.d) { n++; } }); });
        if (n && d.s !== 'cardio' && d.s !== 'rest') { want++; sets += n; }
      });
      ok(e.n === want && e.floors.length === want, 'kat sayısı ' + e.n + ' beklenen ' + want);
      ok(e.floors.reduce(function (a, f) { return a + f.n; }, 0) === sets, 'pencere = set');
      ok(e.m === want * 3 && e.left === 21 - want, 'metre ve hedef');
      ok(e.floors.every(function (f, i) { return !i || e.floors[i - 1].date <= f.date; }), 'katlar tarih sırasında');
      ok(e.floors[0].recs.length === 0 && e.floors.some(function (f) { return f.recs.length; }), 'ilk katta rekor olmaz, sonrakilerde var');
      ok(localStorage.getItem(SK) === before, 'hesap kayıtları değiştirdi');
      location.hash = 'antrenman'; await wait(400);
      ok(txt($('#cnt')) === String(want) && $$('.fl').length <= want, 'ekrandaki kat sayısı: ' + txt($('#cnt')));
      ok($$('.fl .rec').length > 0, 'yanık rekor penceresi çizilmedi');
      $('.fl').dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(300);
      ok(/\. kat/.test(txt($('.sheet-in'))) && $$('.sheet-in .dx').length > 0, 'kata dokununca özet açılmadı');
      var c = $('[data-sheet="close"]'); if (c) { c.click(); }
    } else if ((m = /^seed(\d+)$/.exec(ph))) {
      var L = {}, N = +m[1], day = new Date(); day.setDate(day.getDate() - 7); var SID = ['push1', 'pull1', 'legs', 'push2'];
      for (var i = N - 1; i >= 0; i--) { var x = doc(ymd(day), SID[i % 4], 40 + (i % 9)); L[x.date + '_' + x.s] = x; day.setDate(day.getDate() - 2); }
      localStorage.setItem(SK, JSON.stringify(L));
    } else if ((m = /^check(\d+)$/.exec(ph))) {
      var n = +m[1], q = AD.building(), G = n < 21 ? 21 : (n < 79 ? 79 : (n < 110 ? 110 : 0));
      ok(q.n === n && q.m === n * 3, n + ' kat: ' + q.n + ', ' + q.m + ' m');
      ok(G ? q.goal.f === G && q.left === G - n : q.goal === null, 'hedef: ' + JSON.stringify(q.goal));
      var gl = txt($('.goal-l')); out.goal = gl;
      ok(G ? new RegExp((G - n) + ' kat kaldı').test(gl) : /Üç hedefi de geçtin/.test(gl), 'hedef metni: ' + gl);
      if (n >= 78) {
        var sc = $('.home-s'), most = 0, t0 = performance.now(), worst = 0;
        for (var y = 0; y <= sc.scrollHeight; y += 900) { sc.scrollTop = y; var a0 = performance.now(); await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); worst = Math.max(worst, performance.now() - a0); most = Math.max(most, $$('.fl').length); }
        out.most = most; out.worstMs = Math.round(worst);
        ok(most < 45, 'sanallaştırma yok: ' + most + ' kat DOM’da');
        sc.scrollTop = sc.scrollHeight; await wait(120);
        ok($$('.fl[data-i="0"]').length === 1, 'en alttaki kat çizilmedi');
        sc.scrollTop = 0; await wait(120);
        ok($$('.fl[data-i="' + (n - 1) + '"]').length === 1 && $$('.fl[data-i="0"]').length === 0, 'en üste dönünce kat listesi yanlış');
        var idx = $$('.fl').map(function (f) { return +f.getAttribute('data-i'); });
        ok(idx.every(function (v, k) { return !k || idx[k - 1] > v; }), 'DOM sırası bozuk: ' + idx.join(','));
      }
    } else if (ph === 'weeks') {
      var W = {}, add = function (x) { W[x.date + '_' + x.s] = x; };
      [['2026-06-01', 'push1'], ['2026-06-02', 'pull1'], ['2026-06-03', 'legs'], ['2026-06-05', 'push2'], ['2026-06-06', 'pull2'], ['2026-06-07', 'push1'], ['2026-06-08', 'push1'], ['2026-06-09', 'pull1'],
        ['2026-06-15', 'a-full1'], ['2026-06-17', 'a-full2'], ['2026-06-19', 'a-full3']].forEach(function (z) { add(doc(z[0], z[1], 50)); });
      add({ date: '2026-06-04', s: 'cardio', cardio: { d: true, m: 20 }, sets: {}, u: 5 });
      var und = doc('2026-06-10', 'legs', 50); und.sets['smith-squat'].forEach(function (s) { s.d = false; }); add(und);
      localStorage.setItem(SK, JSON.stringify(W));
    } else if (ph === 'weeksCheck') {
      var w = AD.building(), g = w.floors.filter(function (f) { return f.garden; }).map(function (f) { return f.date; });
      ok(w.n === 11, 'kardiyo ve işaretsiz seans kat olmamalı: ' + w.n);
      ok(g.join() === '2026-06-06,2026-06-19' && w.gardens === 2, 'bahçeler: ' + g.join());
    } else if (ph === 'sky') {
      var s = { 0: 'gece', 5: 'gece', 6: 'sabah', 10: 'sabah', 11: 'gun', 16: 'gun', 17: 'aksam', 20: 'aksam', 21: 'gece', 23: 'gece' };
      Object.keys(s).forEach(function (h) { ok(AD.skyOf(+h) === s[h], h + ':00 -> ' + AD.skyOf(+h)); });
    } else { ok(false, 'bilinmeyen aşama ' + ph); }
    return done();
  }
  function done() { return JSON.stringify({ pass: !errs.length, phase: ph, errors: errs, out: out }); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
