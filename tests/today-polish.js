/* Test only. GÖREV 15 cila: Bugün ekranı. Phases: greet, ring0, ringHalf, ringDone, water, label */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, AD = window.AD, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function small() { return $$('#view button, #view a').filter(function (b) { var r = b.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map(function (b) { return txt(b) || b.className; }); }
  async function land() { $('.tb[data-tab="gecmis"]').click(); await wait(150); $('.tb[data-tab="antrenman"]').click(); await wait(300); }
  /* the Bugün markup, parsed off-screen: with a half-done session the app opens the workout instead of Bugün */
  function ringState() {
    var box = document.createElement('div'); box.innerHTML = AD.landingHTML();
    function t2(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    var center = +t2(box.querySelector('.wr-n b')), lit = box.querySelectorAll('.wring .wr-a.on').length;
    var card = t2(box.querySelector('.wsum-card .wsum-n')).replace(/\s/g, ''), m = card.match(/^(\d+)\/(\d+)$/);
    return { center: center, lit: lit, cardDone: m ? +m[1] : null, cardPlan: m ? +m[2] : null };
  }
  async function run() {
    if (ph === 'greet') {
      var want = { 0: 'İyi geceler', 3: 'İyi geceler', 4: 'İyi geceler', 5: 'Günaydın', 8: 'Günaydın', 11: 'Günaydın', 12: 'İyi günler', 15: 'İyi günler', 17: 'İyi günler', 18: 'İyi akşamlar', 20: 'İyi akşamlar', 21: 'İyi akşamlar', 22: 'İyi geceler', 23: 'İyi geceler' };
      Object.keys(want).forEach(function (h) { ok(AD.greeting(+h) === want[h], h + ':00 -> ' + AD.greeting(+h) + ' (beklenen ' + want[h] + ')'); });
      await land();
      var g = txt($('.greet')), h = new Date().getHours();
      ok(g === AD.greeting(h), 'ekrandaki selam saate uyuyor: ' + g);
      return done();
    }
    if (ph === 'ring0') {
      await land();
      var s = ringState();
      ok(s.center === 0 && s.lit === 0 && s.cardDone === 0 && s.cardPlan === 5, 'boş hafta tutarlı: ' + JSON.stringify(s));
      ok(/Bugünün hedefi/.test(txt($('.ready'))) || !$('.ready'), 'başlık: ' + txt($('.ready')).slice(0, 30));
      ok(!/Bugün hazır/.test(document.body.innerText), 'eski "Bugün hazır" başlığı kalmış');
      return done();
    }
    if (ph === 'ringHalf') {
      /* a session with a set done but not finished: ring, arcs and card must all say 1 */
      $('[data-act="start"]').click(); await wait(300);
      var row = $('#day .set:not(.done)');
      $$('input[data-k="r"]', row).forEach(function (i) { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); });
      $('.chk', row).click(); await wait(200);
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      var s2 = ringState();
      ok(s2.center === 1 && s2.lit === 1 && s2.cardDone === 1, 'yarım seans: halka ortası, dilim ve kart aynı (1): ' + JSON.stringify(s2));
      out.half = s2;
      return done();
    }
    if (ph === 'ringDone') {
      var st3 = $('[data-act="start"]'); if (st3) { st3.click(); await wait(300); }
      $$('#day .set:not(.done)').forEach(function (r) {
        $$('input[data-k="r"]', r).forEach(function (i) { if (!i.value) { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); } });
        $('.chk', r).click();
      });
      await wait(300); var sk2 = $('#rest-skip'); if (sk2) { sk2.click(); }
      $('#focus [data-act="finish"]').click(); await wait(300);
      var y = $('[data-sheet="ok"]'); if (y) { y.click(); await wait(300); }
      $('[data-act="fin-close"]').click(); await wait(300);
      await land();
      var s3 = ringState();
      ok(txt($('.wr-n b')) === String(s3.center), 'ekrandaki halka da aynı sayıyı gösteriyor');
      ok(s3.center === 1 && s3.lit === 1 && s3.cardDone === 1, 'bitmiş seans tutarlı: ' + JSON.stringify(s3));
      return done();
    }
    if (ph === 'water') {
      await land();
      var c = $('#wc-card');
      ok(!!c && !$('.wb-bottle', c), 'kompakt su kartı (büyük şişe yok)');
      ok(c.getBoundingClientRect().height < 190, 'kart küçük: ' + Math.round(c.getBoundingClientRect().height) + ' px');
      ok(!$$('#wc-card .shine').length, 'gri dikey çubuk (cam parlaması) yok');
      var main = $('.wc-b.main', c), bg = getComputedStyle(main).backgroundColor, bd = getComputedStyle(main).borderTopWidth;
      ok(/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && parseFloat(bd) >= 1, '+250 ml dolu değil, çerçeveli: ' + bg + ' ' + bd);
      var primary = $('.btn.go'); ok(!!primary && /Antrenmana başla|Devam et/.test(txt(primary)), 'tek ana düğme Antrenmana başla');
      ok($$('#view .btn.go').length === 1, 'ekranda tek dolu ana düğme: ' + $$('#view .btn.go').length);
      ['−', '+250 ml', '+500 ml', '+1 L'].forEach(function (t) { ok($$('.wc-b', c).some(function (b) { return txt(b) === t; }), 'düğme yok: ' + t); });
      ok(!small().length, '44 px altı: ' + small().join(','));
      var before = JSON.parse(localStorage.getItem('antrenman-defteri-daily-v1') || '{}'), k = Object.keys(before).filter(function (x) { return x === new Date().toISOString().slice(0, 4) || true; });
      function waterNow() { var d = JSON.parse(localStorage.getItem('antrenman-defteri-daily-v1') || '{}'), t = new Date(), key = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); return d[key] ? d[key].water : 0; }
      var w0 = waterNow();
      $$('.wc-b', c).filter(function (b) { return txt(b) === '+250 ml'; })[0].click(); await wait(200);
      ok(waterNow() === w0 + 250, '+250 ml veriyi değiştirdi: ' + w0 + ' -> ' + waterNow());
      $$('#wc-card .wc-b').filter(function (b) { return txt(b) === '+500 ml'; })[0].click(); await wait(200);
      $$('#wc-card .wc-b').filter(function (b) { return txt(b) === '+1 L'; })[0].click(); await wait(200);
      ok(waterNow() === w0 + 1750, '+500 ml ve +1 L: ' + waterNow());
      $$('#wc-card .wc-b').filter(function (b) { return txt(b) === '−'; })[0].click(); await wait(200);
      ok(waterNow() === w0 + 1500, '− 250 ml: ' + waterNow());
      ok(/1,5 \/ /.test(txt($('#wc-card .wc-n'))), 'kart yeni değeri gösteriyor: ' + txt($('#wc-card .wc-n')));
      return done();
    }
    return done({ unknown: ph });
  }
  function done(x) { var o = { pass: errs.length === 0, phase: ph, errors: errs, out: out }; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
