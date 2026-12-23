/* Test only. GÖREV 13 account card (Vücut > Hesap) driven through its own buttons, against tests/mock-supabase.js. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  var errs = [], ph = window.__PHASE, AD = window.AD;
  function ok(c, m) { if (!c) { errs.push(m); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function type(id, v) { var i = document.getElementById(id); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }
  async function vucut() { $('.tb[data-tab="profil"]').click(); await wait(250); $('#acct').scrollIntoView({ block: 'start' }); await wait(100); }
  function big() { return $$('#acct button, #acct input').filter(function (b) { var r = b.getBoundingClientRect(); return r.height < 44; }).map(function (b) { return b.textContent || b.id; }); }
  async function run() {
    if (ph === 'out') {
      await vucut();
      var c = $('#acct');
      ok(!!c, 'Hesap bölümü yok');
      ok(!!$('#acct-email') && !!$('#acct-pass') && /Giriş yap/.test(txt($('#acct-go'))), 'giriş alanları');
      ok(!/Kayıt ol/i.test(txt(c)), 'kayıt ol olmamalı');
      ok(/Önce yedek dosyası indir/.test(txt(c)), 'yedek indir düğmesi');
      ok($$('.acct-priv p').length === 4, 'gizlilik notu 4 satır');
      ok(!big().length, '44 px altı: ' + big().join(','));
      $('#acct-go').click(); await wait(100);
      ok(/E-posta ve şifreni yaz/.test(txt($('#acct-err'))), 'boş alan uyarısı');
      type('acct-email', 'a@test'); type('acct-pass', 'yanlis');
      $('#acct-go').click(); await wait(600);
      ok(/E-posta veya şifre yanlış/.test(txt($('#acct-err'))), 'yanlış şifre mesajı: ' + txt($('#acct-err')));
      return done();
    }
    if (ph === 'in') {
      await vucut();
      type('acct-email', 'a@test'); type('acct-pass', 'pass-a');
      $('#acct-go').click(); await wait(1500);
      ok(AD.sb.state().in, 'giriş olmadı');
      await vucut();
      var c = $('#acct'), t = txt(c);
      ok(/a@test/.test(t), 'e-posta görünmüyor');
      ok(/^Eşitlendi/.test(txt($('#acct-status'))), 'durum: ' + txt($('#acct-status')));
      ok(/Şimdi eşitle/.test(t) && /Şifre değiştir/.test(t) && /Çıkış yap/.test(t) && /Hesabımı ve bulut verilerimi sil/.test(t), 'girişli düğmeler');
      ok(/Eşitleme öncesi kopyayı geri yükle/.test(t), 'kopya geri yükle düğmesi');
      ok(!big().length, '44 px altı: ' + big().join(','));
      ok(document.documentElement.outerHTML.indexOf(JSON.parse(localStorage.getItem('antrenman-defteri-auth-v1')).access) < 0, 'token sayfada');
      return done();
    }
    if (ph === 'actions') {
      await vucut();
      $('[data-act="acct-sync"]').click(); await wait(80);
      var mid = txt($('#acct-status'));
      await wait(900);
      ok(/^Eşitlendi/.test(txt($('#acct-status'))), 'Şimdi eşitle sonrası: ' + txt($('#acct-status')) + ' (arada: ' + mid + ')');
      /* password */
      $('[data-act="acct-pw"]').click(); await wait(150);
      type('acct-newpw', '123'); $('#acct-pw-form button[type="submit"]').click(); await wait(150);
      ok(/en az 6/.test(txt($('#acct-err'))), 'kısa şifre uyarısı');
      type('acct-newpw', 'yeni-sifre-2'); $('#acct-pw-form button[type="submit"]').click(); await wait(600);
      ok(!$('#acct-pw-form') && /Şifren değişti/.test(txt($('#toast'))), 'şifre değişti');
      /* snapshots sheet */
      $('[data-act="acct-snaps"]').click(); await wait(250);
      ok(!!$('.sheet') && $$('.snap-row').length >= 1 && /İlk eşitleme öncesi/.test(txt($('.sheet'))), 'kopya listesi');
      $('.sheet [data-sheet="restore"]').click(); await wait(200);
      ok(/geri yüklensin mi/.test(txt($('.sheet'))), 'geri yükleme onayı');
      $('.sheet [data-sheet="ok"]').click(); await wait(300);
      ok(/Kopya geri yüklendi/.test(txt($('#toast'))), 'geri yükleme bildirimi');
      return done();
    }
    if (ph === 'del') {
      await vucut();
      var n0 = Object.keys(JSON.parse(localStorage.getItem('antrenman-defteri-v1') || '{}')).length;
      $('[data-act="acct-del"]').click(); await wait(200);
      ok(/Buluttaki tüm verilerin silinir\. Bu cihazdaki kayıtların kalır\./.test(txt($('.sheet'))), 'silme 1. onay metni');
      $('.sheet [data-sheet="no"]').click(); await wait(150);
      ok(AD.sb.state().in, 'Vazgeç hesabı silmemeli');
      $('[data-act="acct-del"]').click(); await wait(200); $('.sheet [data-sheet="ok"]').click(); await wait(250);
      ok(/Emin misin/.test(txt($('.sheet'))), 'silme 2. onay');
      $('.sheet [data-sheet="ok"]').click(); await wait(900);
      ok(!AD.sb.state().in && !!$('#acct-email'), 'silindikten sonra girişsiz görünüm');
      ok(Object.keys(JSON.parse(localStorage.getItem('antrenman-defteri-v1') || '{}')).length === n0, 'yerel kayıtlar duruyor');
      return done();
    }
    if (ph === 'logout') {
      await vucut();
      $('[data-act="acct-out"]').click(); await wait(300);
      ok(!AD.sb.state().in && !!$('#acct-email') && /Çıkış yaptın/.test(txt($('#toast'))), 'çıkış');
      return done();
    }
    if (ph === 'shotOut' || ph === 'shotIn') { await vucut(); return done(); }
    return done({ unknown: ph });
  }
  function done(x) { var o = { pass: errs.length === 0, phase: ph, errors: errs }; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return JSON.stringify(o); }
  return run().catch(function (e) { errs.push('hata: ' + e.message); return done(); });
})()
