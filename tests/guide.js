/* Test only. GÖREV 12b movement guide. Run with Emir's data loaded (backup imported into the test browser). */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], out = {}, AD = window.AD;
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function tabBtn(t) { $('.tb[data-tab="' + t + '"]').click(); return wait(300); }
  function touch(box, type, y) {
    var t = new Touch({ identifier: 1, target: box, clientX: 200, clientY: y });
    box.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true }));
  }
  async function run() {
    /* 1. matching */
    ok(AD.guideKey('Lat Pulldown (dar, nötr tutuş)') === 'Lat Pulldown', 'parantez eki: Lat Pulldown');
    ok(AD.guideKey('Chin-up (avuç içi sana bakan)') === 'Chin-up', 'parantez eki: Chin-up');
    ok(AD.guideKey('Lateral Raise (kablo)') === 'Lateral Raise', 'parantez eki: Lateral Raise');
    ok(AD.guideKey('  LATERAL   raise ') === 'Lateral Raise', 'büyük/küçük harf ve boşluk');
    ok(AD.guideKey('Cable Row') === 'Seated Cable Row', 'alias: Cable Row');
    ok(AD.guideKey('Dumbbell Lateral Raise') === 'Lateral Raise', 'alias: Dumbbell Lateral Raise');
    ok(AD.guideKey('Barfiks (Pull-up)') === 'Barfiks (Pull-up)' && AD.guideKey('Tek Kol Kablo Overhead Extension (her kol)') === 'Tek Kol Kablo Overhead Extension', 'yeni girişler eşleşir');
    ok(AD.guideKey('Bilinmeyen Hareket') === null, 'eşleşmeyen ad null');
    ok(JSON.stringify(AD.guideKeys('Hammer Curl & Reverse Barbell Curl')) === '["Hammer Curl","Reverse Barbell Curl"]', 'süperset iki anahtar');
    ok(JSON.stringify(AD.guideKeys('Hammer Curl & Bilinmeyen')) === '["Hammer Curl"]', 'süperset: bir parça yoksa olan');
    ok(AD.guideKeys('Bilinmeyen & Başka').length === 0, 'süperset: ikisi de yoksa boş');
    out.missing = AD.guideMissing();
    ok(out.missing.length === 0, 'eşleşmeyen hareket adı: ' + out.missing.join(', '));
    /* 2. antrenman: find a day with guided and unguided exercises */
    await tabBtn('antrenman');
    var g = $('[data-act="land-grid"]'); if (g) { g.click(); await wait(100); }
    var days = $$('.land .wk').map(function (b) { return b.getAttribute('data-i'); });
    var seenWith = 0, seenWithout = 0, rowShift = 0, sample = null, supSeen = 0;
    for (var di = 0; di < days.length; di++) {
      if (!$('.land')) { await tabBtn('gecmis'); await tabBtn('antrenman'); }
      var g2 = $('[data-act="land-grid"]'); if (g2 && !$('.land .wk')) { g2.click(); await wait(100); }
      var wk = $('.land .wk[data-i="' + days[di] + '"]'); if (!wk) { continue; }
      wk.click(); await wait(100);
      var st = $('[data-act="start"]'); if (!st) { continue; }
      st.click(); await wait(300);
      $$('#day .ex').forEach(function (card) {
        var name = txt($('h3', card)), b = $('.gd-b', card), has = AD.guideKeys(name).length > 0;
        ok(has === !!b, name + ': ? butonu ' + (b ? 'var' : 'yok') + ', rehber ' + (has ? 'var' : 'yok'));
        if (b) {
          seenWith++;
          var r = b.getBoundingClientRect();
          ok(r.width >= 44 && r.height >= 44, name + ': dokunma alanı ' + r.width + 'x' + r.height);
          if (!sample) { sample = card; }
          /* header and rows must not move because of the button */
          var hh = $('.ex-h', card).offsetHeight, top = $('.set', card).getBoundingClientRect().top;
          b.style.display = 'none';
          var h2 = $('.ex-h', card).offsetHeight, top2 = $('.set', card).getBoundingClientRect().top;
          b.style.display = '';
          if (hh !== h2 || Math.abs(top - top2) > 0.5) { rowShift++; out.shift = name + ' ' + hh + '/' + h2; }
        } else { seenWithout++; }
      });
      /* superset: both parts in one panel, one after the other */
      var sup = $$('#day .ex').filter(function (c) { return /&/.test(txt($('h3', c))); })[0];
      if (sup) {
        supSeen++;
        var sb = $('.gd-b', sup); ok(!!sb, 'süpersette ? butonu yok');
        if (sb) {
          sb.click(); await wait(250);
          var pt = txt($('.sheet-guide'));
          ok($$('.sheet-guide .gd-part').length === 2 && /Hammer Curl/.test(pt) && /Reverse Barbell Curl/.test(pt), 'süperset paneli iki parça göstermiyor');
          ok($$('.sheet-guide .gd-gen').length === 1, 'genel uyarı bir kez olmalı');
          $('.sheet-guide [data-sheet="close"]').click(); await wait(100);
        }
      }
      await tabBtn('gecmis'); await tabBtn('antrenman');
    }
    out.counts = { withGuide: seenWith, without: seenWithout };
    ok(seenWith > 0 && seenWithout === 0, 'her hareketin rehberi olmalı: rehbersiz ' + seenWithout);
    ok(supSeen > 0, 'süperset hareketi görülmedi');
    ok(rowShift === 0, 'başlık/set satırı kaydı: ' + out.shift);
    /* 3. panel on a real day: pick the first day that has a guided exercise */
    var started = false;
    for (var dj = 0; dj < days.length && !started; dj++) {
      await tabBtn('gecmis'); await tabBtn('antrenman');
      var g3 = $('[data-act="land-grid"]'); if (g3) { g3.click(); await wait(100); }
      var w3 = $('.land .wk[data-i="' + days[dj] + '"]'); if (!w3) { continue; }
      w3.click(); await wait(100);
      var s3 = $('[data-act="start"]'); if (!s3) { continue; }
      s3.click(); await wait(300);
      if ($('#day .gd-b')) { started = true; }
    }
    ok(started, 'rehberli hareketli gün açılamadı');
    var card = $('#day .ex:has(.gd-b)'), row = $('.set:not(.done)', card), inp = row.querySelector('input[data-k="r"]');
    inp.value = '7'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    var wInp = row.querySelector('input[data-k="w"]'); wInp.value = '42,5'; wInp.dispatchEvent(new Event('input', { bubbles: true }));
    /* rest timer running from a finished set elsewhere */
    var other = $$('#day .set:not(.done)').filter(function (x) { return x !== row; })[0];
    if (other) {
      var orr = other.querySelector('input[data-k="r"]'); orr.value = '8'; orr.dispatchEvent(new Event('input', { bubbles: true }));
      var ow = other.querySelector('input[data-k="w"]'); if (!ow.value) { ow.value = '20'; ow.dispatchEvent(new Event('input', { bubbles: true })); }
      other.querySelector('.chk').click(); await wait(200);
    }
    var t1 = txt($('#rest-time'));
    var yBefore = window.scrollY;
    $('.gd-b', card).click(); await wait(300);
    ok(!!$('.sheet.sheet-guide'), 'panel açıldı');
    var panel = txt($('.sheet-guide'));
    ['Hazırlık', 'Nasıl yapılır', 'Sık hatalar', 'Çalışan kaslar', 'Kapat', 'Keskin ağrı'].forEach(function (w) { ok(panel.indexOf(w) >= 0, 'panelde yok: ' + w); });
    ok($$('.sheet-guide ol li').length === 3, '3 numaralı adım');
    ok($$('.sheet-guide .gd-chips span').length >= 1, 'kas etiketleri');
    ok(getComputedStyle(document.documentElement).overflow === 'hidden', 'arka plan kaydırması kilitli');
    var big = $$('.sheet-guide button').every(function (b) { var r = b.getBoundingClientRect(); return r.height >= 44; });
    ok(big, 'panel düğmesi 44 px altında');
    await wait(1300);
    var t2 = txt($('#rest-time'));
    out.rest = [t1, t2];
    if (other) { ok(t1 !== t2, 'dinlenme sayacı panel açıkken durdu: ' + t1 + ' / ' + t2); }
    /* close: Kapat */
    $('.sheet-guide [data-sheet="close"]').click(); await wait(100);
    ok(!$('.sheet'), 'Kapat kapatmadı');
    ok(getComputedStyle(document.documentElement).overflow !== 'hidden', 'kaydırma kilidi kalktı');
    ok(inp.value === '7' && wInp.value === '42,5', 'set girişi bozuldu');
    ok(window.scrollY === yBefore, 'sayfa kaydı');
    /* close: outside tap, Escape */
    $('.gd-b', card).click(); await wait(200); $('.sheet-guide').click(); await wait(100);
    ok(!$('.sheet'), 'dışarı dokunma kapatmadı');
    $('.gd-b', card).click(); await wait(200); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await wait(100);
    ok(!$('.sheet'), 'Escape kapatmadı');
    /* close: swipe down (short drag stays, long drag closes) */
    $('.gd-b', card).click(); await wait(200);
    var box = $('.sheet-guide .sheet-in');
    touch(box, 'touchstart', 300); touch(box, 'touchmove', 340); touch(box, 'touchend', 340); await wait(50);
    ok(!!$('.sheet'), 'kısa kaydırma kapattı');
    touch(box, 'touchstart', 300); touch(box, 'touchmove', 380); touch(box, 'touchmove', 460); touch(box, 'touchend', 460); await wait(100);
    ok(!$('.sheet'), 'aşağı kaydırma kapatmadı');
    ok(inp.value === '7', 'set girişi bozuldu (kaydırma sonrası)');
    var sk = $('#rest-skip'); if (sk) { sk.click(); }
    /* 4. İlerleme */
    await tabBtn('gecmis');
    var seg = $$('button').filter(function (b) { return txt(b) === 'İlerleme'; })[0]; if (seg) { seg.click(); await wait(200); }
    var sel = $('#prog-sel'), opts = $$('option', sel);
    var withG = opts.filter(function (o) { return AD.guideKey(o.textContent); })[0], withoutG = opts.filter(function (o) { return !AD.guideKey(o.textContent); })[0];
    if (withG) { sel.value = withG.value; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(200); }
    var link = $('#prog-card .gd-link');
    ok(!!link, 'İlerleme: Nasıl yapılır bağlantısı yok');
    if (link) {
      var lr = link.getBoundingClientRect(); ok(lr.height >= 44, 'bağlantı yüksekliği ' + lr.height);
      link.click(); await wait(200); ok(!!$('.sheet-guide'), 'İlerleme: panel açılmadı');
      ok(txt($('.sheet-guide h2')) === AD.guideKey(withG.textContent), 'İlerleme: yanlış rehber');
      $('.sheet-guide [data-sheet="close"]').click(); await wait(100);
    }
    if (withoutG) { sel = $('#prog-sel'); sel.value = withoutG.value; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(200); ok(!$('#prog-card .gd-link'), 'İlerleme: rehbersiz harekette bağlantı var: ' + withoutG.textContent); }
    return JSON.stringify({ pass: errs.length === 0, errors: errs, out: out });
  }
  return run().catch(function (e) { return JSON.stringify({ pass: false, errors: ['hata: ' + e.message + ' ' + (e.stack || '').split('\n')[1]], out: out }); });
})()
