/* Test only. GÖREV 15 cila: Bugün ekranı. Phases: greet, ring0, ringHalf, ringDone, water, label */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, AD = window.AD, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function small() { return $$('#view button, #view a').filter(function (b) { var r = b.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map(function (b) { return txt(b) || b.className; }); }
  async function land() { $('.tb[data-tab="denge"]').click(); await wait(150); $('.tb[data-tab="antrenman"]').click(); await wait(300); }
  /* the home markup, parsed off-screen: the week line on the home screen and the week card on Denge read one source */
  function ringState() {
    var box = document.createElement('div'); box.innerHTML = AD.landingHTML();
    function t2(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    var wk = /Bu hafta (\d+)\/(\d+)/.exec(t2(box.querySelector('.wkc'))), T = new Date(), S = AD.weekSummary(AD.mondayOf(T.getFullYear() + '-' + ('0' + (T.getMonth() + 1)).slice(-2) + '-' + ('0' + T.getDate()).slice(-2))).sessions;
    var center = wk ? +wk[1] : -1, lit = AD.building().n - (window.__N0 || 0), m = [0, S.done, S.planned];
    return { center: center, lit: lit, cardDone: m ? +m[1] : null, cardPlan: m ? +m[2] : null };
  }
  async function run() {
    if (ph === 'ring0') {
      await land(); window.__N0 = AD.building().n;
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
      ok(txt($('#cnt')) === String(AD.building().n), 'ekrandaki kat sayısı');
      ok(s3.center === 1 && s3.lit === 1 && s3.cardDone === 1, 'bitmiş seans tutarlı: ' + JSON.stringify(s3));
      return done();
    }
    if (ph === 'water') {
      $('.tb[data-tab="gunluk"]').click(); await wait(300);
      var c = $('#wc-card');
      ok(!!c && !$('.wb-bottle', c), 'kompakt su kartı (büyük şişe yok)');
      ok(c.getBoundingClientRect().height < 190, 'kart küçük: ' + Math.round(c.getBoundingClientRect().height) + ' px');
      ok(!$$('#wc-card .shine').length, 'gri dikey çubuk (cam parlaması) yok');
      var main = $('.wc-b.main', c), bg = getComputedStyle(main).backgroundColor, bd = getComputedStyle(main).borderTopWidth;
      ok(/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && parseFloat(bd) >= 1, '+250 ml dolu değil, çerçeveli: ' + bg + ' ' + bd);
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
      await land();
      return done();
    }
    return done({ unknown: ph });
  }
  function done(x) { var o = { pass: errs.length === 0, phase: ph, errors: errs, out: out }; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
