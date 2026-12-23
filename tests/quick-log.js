/* Test only. GÖREV 20 hızlı kayıt. Phases (window.__PHASE):
   chips   : Emir's data -> İtiş 1, one set, finish: "Bugün için" chips on the finish screen (water +500/+1 L, Kreatin, Whey);
             a supplement already ticked today comes filled; a second tap takes it back; the screen is not redrawn
   eod     : fake clock: no card at 19:59, card at 20:00; protein Evet/Kısmen/Hayır, weight field, chips; the card leaves
             once the day is fully logged; "Bugün gösterme" keeps it away for the day (also after a reload: eodAfter)
   old     : every daily record of the backup reads back unchanged (no new keys), pq/eod are validated
   summary : protein line and coach rule in the weekly summary; no line when no answer */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, AD = window.AD, out = {};
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function tab(t) { if (t === 'takviye' || t === 'beslenme') { $('.tb[data-tab="gunluk"]').click(); var v = $('[data-act="dview"][data-v="' + t + '"]'); if (v) { v.click(); } return wait(250); } $('.tb[data-tab="' + t + '"]').click(); return wait(250); }
  function dly() { return JSON.parse(localStorage.getItem('antrenman-defteri-daily-v1') || '{}'); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var T = ymd(new Date());
  function tday() { return dly()[T] || { water: 0, s: {} }; }
  /* fake clock: today at hh:mm local time */
  var realNow = Date.now.bind(Date);
  function clockAt(h, m) { var d = new Date(); d.setHours(h, m, 0, 0); var off = d.getTime() - realNow(); Date.now = function () { return realNow() + off; }; }
  function clockReal() { Date.now = realNow; }
  async function landing() { await tab('denge'); await tab('antrenman'); }
  /* the evening card lives on Günlük since GÖREV 21 */
  async function daily() { await tab('denge'); await tab('beslenme'); }
  async function run() {
    if (ph === 'chips') {
      /* whey ticked earlier today on Takviye */
      await tab('takviye');
      var wb = $('[data-act="supp"][data-sid="whey"]'); ok(!!wb, 'Takviye whey düğmesi yok'); if (wb) { wb.click(); await wait(150); }
      ok(tday().s.whey === true, 'whey işaretlenmedi');
      await landing();
      var s0 = $('[data-act="start"]'); if (s0) { s0.click(); await wait(300); }
      var row = $('#day .set'), wi = $('input[data-k="w"]', row), ri = $('input[data-k="r"]', row);
      wi.value = '40'; wi.dispatchEvent(new Event('input', { bubbles: true })); ri.value = '6'; ri.dispatchEvent(new Event('input', { bubbles: true }));
      $('.chk', row).click(); await wait(250);
      var sk = $('#rest-skip'); if (sk) { sk.click(); }
      $('[data-act="finish"]').click(); await wait(250);
      var okb = $('.sheet [data-sheet="ok"]'); if (okb) { okb.click(); await wait(600); }
      var fin = $('.fin2'); ok(!!fin, 'bitiş ekranı yok');
      var q = $('.fin2-q', fin); ok(!!q && /Bugün için/.test(txt(q)), 'Bugün için satırı yok');
      var foot = $('.fin2-foot', fin);
      ok(q && foot && q.getBoundingClientRect().top < foot.getBoundingClientRect().top, 'Bugün için, Kaydet ve bitir’in üstünde değil');
      var labels = $$('.qc', q).map(txt);
      out.labels = labels;
      ok(labels.join('|') === 'Su +500 ml|Su +1 L|Kreatin|Whey', 'çipler: ' + labels.join('|'));
      ok($$('.qc', q).every(function (b) { return b.getBoundingClientRect().height >= 44; }), '44 px altı çip');
      ok($('[data-act="q-supp"][data-sid="whey"]').getAttribute('aria-pressed') === 'true', 'bugün işaretli whey dolu gelmedi');
      ok($('[data-act="q-supp"][data-sid="kreatin"]').getAttribute('aria-pressed') === 'false', 'kreatin boş gelmeli');
      var hero = $('.fin2-hero'), w0 = tday().water || 0;
      $('[data-act="q-water"][data-v="500"]').click(); await wait(100);
      ok(tday().water === w0 + 500, 'su +500 yazılmadı: ' + tday().water);
      ok($('[data-act="q-water"][data-v="500"]').getAttribute('aria-pressed') === 'true', 'su çipi dolu değil');
      $('[data-act="q-water"][data-v="1000"]').click(); await wait(100);
      ok(tday().water === w0 + 1500, 'su +1 L yazılmadı');
      $('[data-act="q-water"][data-v="500"]').click(); await wait(100);
      ok(tday().water === w0 + 1000, 'ikinci dokunuş 500 ml’yi geri almadı');
      $('[data-act="q-supp"][data-sid="kreatin"]').click(); await wait(100);
      ok(tday().s.kreatin === true, 'kreatin yazılmadı');
      $('[data-act="q-supp"][data-sid="whey"]').click(); await wait(100);
      ok(!tday().s.whey, 'whey geri alınmadı');
      ok($('.fin2-hero') === hero, 'bitiş ekranı yeniden çizildi');
      ok(/Su bugün 1,0/.test(txt($('.fin2-q'))) || w0 > 0, 'su toplamı yazısı: ' + txt($('.fin2-q')));
      ok(tday().u > 0, 'günlük u yok');
      /* Takviye tab sees the same record */
      $('[data-act="fin-close"]').click(); await wait(250);
      await tab('takviye');
      var kb = $('[data-act="supp"][data-sid="kreatin"]');
      ok(kb && (kb.getAttribute('aria-pressed') === 'true' || kb.classList.contains('on') || /done|on/.test(kb.className)), 'Takviye sekmesi kreatini görmüyor: ' + (kb && kb.outerHTML.slice(0, 120)));
      await tab('antrenman');
    }
    if (ph === 'eod') {
      clockAt(19, 59); await daily();
      ok(!$('#eod-card'), '19:59’da kart var');
      clockAt(20, 0); await daily();
      var c = $('#eod-card'); ok(!!c, '20:00’de kart yok');
      ok(/Gün sonu: bugünü kapat/.test(txt(c)), 'kart başlığı');
      ok(/Protein hedefine ulaştın mı\?/.test(txt(c)) && $$('[data-act="q-prot"]', c).map(txt).join('|') === 'Evet|Kısmen|Hayır', 'protein sorusu');
      ok($$('button, input', c).every(function (b) { return b.getBoundingClientRect().height >= 44; }), 'kartta 44 px altı öğe');
      ok($$('.eod', document).length === 1, 'tek kart olmalı');
      $('[data-act="q-prot"][data-v="kismen"]', c).click(); await wait(100);
      ok(tday().pq === 'kismen', 'protein cevabı yazılmadı');
      $('[data-act="q-prot"][data-v="kismen"]').click(); await wait(100);
      ok(!('pq' in tday()), 'ikinci dokunuş cevabı geri almadı');
      var bw = $('#eod-bw'); bw.value = '81,4'; bw.dispatchEvent(new Event('input', { bubbles: true })); await wait(50);
      ok(tday().bw === 81.4, 'kilo yazılmadı: ' + tday().bw);
      /* complete the day: water to the goal, supplements, protein -> the card leaves by itself */
      $('[data-act="q-prot"][data-v="evet"]').click(); await wait(80);
      ['kreatin', 'whey'].forEach(function (id) { var b = $('#eod-card [data-act="q-supp"][data-sid="' + id + '"]'); if (b && b.getAttribute('aria-pressed') !== 'true') { b.click(); } });
      await wait(80);
      /* the chips add at most 1.5 L; the rest from the Bugün water card */
      for (var i = 0; i < 8 && $('#eod-card'); i++) { $('#wc-card [data-act="water"][data-v="1000"]').click(); await wait(120); }
      ok(!$('#eod-card'), 'gün tam kaydedilince kart kapanmadı');
      await daily();
      ok(!$('#eod-card'), 'tam günde kart yeniden çıktı');
      /* undo protein -> the card is back; "Bugün gösterme" */
      var d = JSON.parse(localStorage.getItem('antrenman-defteri-daily-v1')); delete d[T].pq; d[T].u = Date.now(); localStorage.setItem('antrenman-defteri-daily-v1', JSON.stringify(d));
      out.reload = true;
    }
    if (ph === 'eodAfter') {
      clockAt(21, 15); await daily();
      var c2 = $('#eod-card'); ok(!!c2, 'eksik günde kart yok');
      $('[data-act="eod-hide"]', c2).click(); await wait(150);
      ok(!$('#eod-card') && tday().eod === true, 'Bugün gösterme çalışmadı');
      await daily(); ok(!$('#eod-card'), 'kapatılan kart geri geldi');
      clockReal();
    }
    if (ph === 'eodAfter2') {
      clockAt(22, 30); await daily();
      ok(!$('#eod-card'), 'yenilemeden sonra kapatılan kart geri geldi');
      clockReal();
    }
    if (ph === 'old') {
      var all = dly(), n = 0;
      Object.keys(all).forEach(function (k) {
        if (k === T) { return; }
        n++;
        var a = JSON.stringify(all[k]), b = JSON.stringify(AD.normDaily(JSON.parse(a)));
        ok(a === b, 'eski günlük kayıt değişti: ' + k);
        ok(!('pq' in all[k]) && !('eod' in all[k]), 'eski kayda yeni alan eklendi: ' + k);
      });
      ok(n > 0, 'yedekte günlük kayıt yok');
      var x = AD.normDaily({ date: '2026-01-01', pq: 'belki', eod: 'evet', water: 500 });
      ok(!('pq' in x) && !('eod' in x) && x.water === 500, 'geçersiz pq/eod kabul edildi');
      var y = AD.normDaily({ date: '2026-01-01', pq: 'evet', eod: true });
      ok(y.pq === 'evet' && y.eod === true, 'geçerli pq/eod okunmadı');
      out.n = n;
    }
    if (ph === 'summary') {
      var mon = AD.mondayOf(T);
      var s0 = AD.weekSummary('2026-11-16');
      ok(s0.protein === null, 'cevap yokken protein satırı var');
      out.lowNov = s0.lowData;
    }
    if (ph === 'summary2') {
      var s1 = AD.weekSummary('2026-11-16');
      ok(s1.protein && s1.protein.yes === 1 && s1.protein.answered === 4, 'protein sayımı: ' + JSON.stringify(s1.protein));
      ok(s1.protein && s1.protein.text === 'Protein hedefine 1/7 gün ulaştın.', 'protein satırı: ' + (s1.protein && s1.protein.text));
      if (!s1.lowData) { ok(s1.coach.tips.some(function (t) { return /Protein hedefini 4 günün 1’i tutturdun/.test(t); }), 'koç notu protein kuralı: ' + JSON.stringify(s1.coach.tips)); }
      out.tips = s1.coach.tips; out.low = s1.lowData;
      var s2 = AD.weekSummary(AD.mondayOf(T));
      ok(s2.protein && /Protein hedefine 0\/\d gün ulaştın \(1 gün kısmen\)\./.test(s2.protein.text), 'bu hafta satırı: ' + (s2.protein && s2.protein.text));
      /* the screen */
      await tab('denge');
      var ip = $('[data-act="hview"][data-v="ilerleme"]'); if (ip) { ip.click(); await wait(250); }
      var so = $('[data-act="sum-open"]'); if (so) { so.click(); await wait(300); }
      ok(/Protein hedefine/.test(txt($('.wsum'))), 'özet ekranında protein satırı yok');
      var lw = $('[data-act="sum-week"][data-v="last"]'); if (lw) { lw.click(); await wait(250); }
      out.last = txt($('.wsum-prot'));
    }
    return JSON.stringify({ pass: errs.length === 0, phase: ph, errors: errs, out: out });
  }
  return run().catch(function (e) { Date.now = realNow; return JSON.stringify({ pass: false, phase: ph, errors: ['istisna: ' + e.message + ' ' + (e.stack || '').split('\n')[1]], out: out }); });
})();
