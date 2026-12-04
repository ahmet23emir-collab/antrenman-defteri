/* Test only. GÖREV 14 weekly summary screen. Phases: shift (test copy only), card, open, last, close. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE;
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function store() { return [localStorage.getItem('antrenman-defteri-v1'), localStorage.getItem('antrenman-defteri-daily-v1'), localStorage.getItem('antrenman-defteri-profile-v1')].join('|'); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  async function prog() {
    $('.tb[data-tab="gecmis"]').click(); await wait(250);
    var s = $$('button').filter(function (b) { return txt(b) === 'İlerleme'; })[0]; if (s && s.getAttribute('aria-pressed') !== 'true') { s.click(); await wait(250); }
  }
  function small() { return $$('#view button, #view a').filter(function (b) { var r = b.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map(function (b) { return txt(b) || b.className; }); }
  async function run() {
    if (ph === 'shift') {
      /* test copy only: move the week of 16 Nov to this week, and add three weigh-ins */
      var w = JSON.parse(localStorage.getItem('antrenman-defteri-v1')), d = JSON.parse(localStorage.getItem('antrenman-defteri-daily-v1') || '{}');
      var n = new Date(), mon = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7));
      Object.keys(w).forEach(function (k) {
        var x = w[k]; if (x.date < '2026-11-16' || x.date > '2026-11-22') { return; }
        var off = Math.round((new Date(x.date + 'T12:00') - new Date('2026-11-16T12:00')) / 86400000), nd = new Date(mon); nd.setDate(mon.getDate() + off);
        if (nd > n) { nd = new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
        var c = JSON.parse(JSON.stringify(x)); c.date = ymd(nd); w[c.date + '_' + c.s] = c;
      });
      [0, 1, 2].forEach(function (i) { var dd = new Date(mon); dd.setDate(mon.getDate() + i); if (dd <= n) { var k = ymd(dd); d[k] = Object.assign({ date: k, s: { kreatin: true } }, d[k] || {}, { bw: 80.2 + i * 0.2, u: Date.now() + i }); } });
      [7, 6].forEach(function (i) { var dd = new Date(mon); dd.setDate(mon.getDate() - i); var k = ymd(dd); d[k] = { date: k, s: {}, bw: 80.9, u: Date.now() }; });
      localStorage.setItem('antrenman-defteri-v1', JSON.stringify(w)); localStorage.setItem('antrenman-defteri-daily-v1', JSON.stringify(d));
      location.reload(); return done();
    }
    if (ph === 'card') {
      await prog();
      var c = $('.wsum-card');
      ok(!!c && $('#view .wsum-card') === $$('#view .card')[0], 'Bu hafta kartı İlerleme\'nin en üstünde değil');
      ok(c && /Bu hafta/.test(txt(c)) && /seans/.test(txt(c)) && /Haftalık özeti aç/.test(txt(c)), 'kart içeriği: ' + txt(c));
      ok(!small().length, '44 px altı: ' + small().join(','));
      return done();
    }
    if (ph === 'open') {
      var s0 = store();
      await prog(); $('.wsum-card').click(); await wait(250);
      ok(!!$('.wsum') && /Haftalık özet/.test(txt($('.wsum-head'))) && /sürüyor/.test(txt($('.wsum-head'))), 'özet ekranı açılmadı');
      ok($('[data-act="sum-week"][data-v="this"]').getAttribute('aria-pressed') === 'true', 'Bu hafta seçili');
      ok($$('.wsum-days li').length === 7, '7 gün');
      ok(!small().length, '44 px altı: ' + small().join(','));
      ok(document.documentElement.scrollWidth <= 400, 'yatay taşma ' + document.documentElement.scrollWidth);
      ok(store() === s0, 'ekran depoya yazdı');
      return done({ text: txt($('.wsum')).slice(0, 400) });
    }
    if (ph === 'last') {
      var s1 = store();
      $('[data-act="sum-week"][data-v="last"]').click(); await wait(250);
      ok(!/sürüyor/.test(txt($('.wsum-head'))) && $('[data-act="sum-week"][data-v="last"]').getAttribute('aria-pressed') === 'true', 'Geçen hafta geçişi');
      ok(store() === s1, 'ekran depoya yazdı');
      return done({ text: txt($('.wsum')).slice(0, 300) });
    }
    if (ph === 'close') {
      $('[data-act="sum-close"]').click(); await wait(250);
      ok(!$('.wsum') && !!$('.wsum-card') && !!$('#prog-sel'), 'geri: İlerleme ekranına dönmedi');
      return done();
    }
    return done({ unknown: ph });
  }
  function done(x) { var o = { pass: errs.length === 0, phase: ph, errors: errs }; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
