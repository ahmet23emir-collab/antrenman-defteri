/* Test only. GÖREV 15: Bugün screen v2 and the one-set focus panel (runs on a copy of Emir's data). Phases: land, focus, done */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function small() { return $$('#view button, #view a, #view input').filter(function (b) { var r = b.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map(function (b) { return txt(b) || b.className || b.id; }); }
  async function run() {
    if (ph === 'land') {
      $('.tb[data-tab="antrenman"]').click(); await wait(300);
      ok(!!$('.lh .ldate') && !!$('.wring svg') && $$('.wring .wr-a').length === 7, 'üst satır: tarih ve 7 dilimli halka');
      ok(/Bu hafta \d\/\d/.test(txt($('.wkc'))), 'halka metni: ' + txt($('.wkc')));
      var star = $('.today2');
      ok(!!star && /Bugünün antrenmanı/.test(txt(star)) && $$('.t2-map svg', star).length === 2 && $$('.mm-m.hi', star).length > 0, 'yıldız kart, vurgulu kas haritası');
      ok(/Antrenmana başla|Devam et/.test(txt($('[data-act="start"]'))), 'büyük başla düğmesi');
      ok(!!$('.land .wsum-card') && !!$('.land #wc-card'), 'Bu hafta kartı ve kompakt su kartı');
      ok(!small().length, '44 px altı: ' + small().join(','));
      ok(document.documentElement.scrollWidth <= 400, 'yatay taşma');
      /* Bu hafta card opens the weekly summary in Geçmiş */
      $('.land .wsum-card').click(); await wait(300);
      ok(!!$('.wsum') && $('.tb[data-tab="gecmis"]').getAttribute('aria-current') === 'page', 'Bu hafta kartı özeti açmadı');
      $('[data-act="sum-close"]').click(); await wait(200);
      $('.tb[data-tab="antrenman"]').click(); await wait(300);
      return done();
    }
    if (ph === 'focus') {
      $('[data-act="start"]').click(); await wait(400);
      var f = $('#focus');
      ok(!!f && /Hareket 1 \/ \d/.test(txt(f)) && /Set 1 \/ \d/.test(txt(f)), 'odak paneli: ' + txt(f).slice(0, 80));
      ok(f.getBoundingClientRect().top >= 0 && f.getBoundingClientRect().top < 430, 'açılışta panel görünür (üst ' + Math.round(f.getBoundingClientRect().top) + ')');
      var name = txt($('.fx-name')), card = $('#day .ex.is-active'), row = $('.set:not(.done)', card);
      ok(card && txt($('h3', card)) === name, 'listede etkin kart işaretli');
      ok(/Geçen: /.test(txt($('.fx-last'))), 'geçen seansın değeri');
      var w = $('input[data-k="w"]', row), r = $('input[data-k="r"]', row);
      var ph0 = w.getAttribute('data-ph');
      $('[data-act="fx-step"][data-k="w"][data-d="1"]').click(); await wait(80);
      ok(w.value === (function () { var b = parseFloat((ph0 || '0').replace(',', '.')); return String(b + 2.5).replace('.', ','); })(), '+ kiloyu bir kademe artırdı: ' + w.value + ' (geçen ' + ph0 + ')');
      $('[data-act="fx-step"][data-k="r"][data-d="1"]').click(); await wait(80);
      $('[data-act="fx-step"][data-k="r"][data-d="-1"]').click(); await wait(80);
      $('[data-act="fx-step"][data-k="r"][data-d="1"]').click(); await wait(80);
      var rv = r.value;
      ok(rv !== '' && txt($$('.fx-v')[1]) === rv, 'tekrar satıra yazıldı ve panelde görünüyor: ' + rv);
      var wv = w.value;
      /* the rest of the list follows the first set weight (existing carry rule) */
      var nextRow = $$('.set', card)[1];
      ok(!nextRow || $('input[data-k="w"]', nextRow).value === wv, 'ilk sete yazılan kilo sonraki sete geçti');
      $('[data-act="fx-check"]').click(); await wait(300);
      ok(row.classList.contains('done'), 'panelden ✓ satırı işaretledi');
      ok(!!$('#rest:not([hidden])') || !$('#rest').hidden, 'dinlenme sayacı başladı');
      ok(/Set 2 \/ /.test(txt($('#focus'))) || /Hareket 2/.test(txt($('#focus'))), 'panel sıradaki sete geçti: ' + txt($('#focus')).slice(0, 40));
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      /* a set with no reps and no earlier value: the panel says so, nothing is marked */
      var f2 = $('#day .ex.is-active'), row2 = $('.set:not(.done)', f2), r2 = $('input[data-k="r"]', row2);
      r2.value = ''; r2.setAttribute('data-ph', ''); r2.dispatchEvent(new Event('input', { bubbles: true }));
      $('[data-act="fx-check"]').click(); await wait(200);
      ok(!row2.classList.contains('done') && /Tekrar sayısını yaz/.test(txt($('#focus'))), 'tekrar yokken uyarı, set işaretlenmedi');
      ok(!small().length, '44 px altı: ' + small().join(','));
      ok(document.documentElement.scrollWidth <= 400, 'yatay taşma');
      return done();
    }
    if (ph === 'done') {
      /* every set done -> the panel offers to finish */
      $$('#day .set:not(.done)').forEach(function (row) {
        $$('input[data-k="r"]', row).forEach(function (i) { if (!i.value) { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); } });
        $('.chk', row).click();
      });
      await wait(300);
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      ok(/Bütün setler tamam/.test(txt($('#focus'))) && !!$('#focus [data-act="finish"]'), 'bütün setler tamam paneli');
      return done();
    }
    if (ph === 'fin') {
      $('#focus [data-act="finish"]').click(); await wait(400);
      var y = $('[data-sheet="ok"]'); if (y) { y.click(); await wait(400); }
      var f = $('.fin2');
      ok(!!f && getComputedStyle(f).position === 'fixed', 'tam ekran özet');
      ok(/Antrenman tamam/.test(txt(f)) && $$('.fin2-stats > div').length === 3 && !!$('.fin2-coach') && txt($('.fin2-coach')).length > 10, 'süre, hacim, set ve koç notu');
      ok(/Kaydet ve bitir/.test(txt($('[data-act="fin-close"]'))), 'Kaydet ve bitir düğmesi');
      var anim = getComputedStyle($('.fin2-check')).animationName;
      out.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      ok(out.reduce ? anim === 'none' : f.classList.contains('fresh'), 'bitiş anı (hareketi azaltta yok): ' + anim);
      ok(!small().length, '44 px altı: ' + small().join(','));
      $('[data-act="fin-close"]').click(); await wait(300);
      ok(!$('.fin2') && /Bugün tamam/.test(txt($('.today2'))), 'kapanınca Bugün tamam');
      return done();
    }
    return done({ unknown: ph });
  }
  function done(x) { var o = { pass: errs.length === 0, phase: ph, errors: errs, out: out }; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
