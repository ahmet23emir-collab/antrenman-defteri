/* Test only. GÖREV 13 sync engine against tests/mock-supabase.js (never the real Supabase).
   window.__PHASE selects a step, window.__ARG carries its input. Every phase returns JSON. */
(function () {
  var ph = window.__PHASE, arg = window.__ARG || {}, AD = window.AD;
  function ls(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function local() {
    var w = ls('antrenman-defteri-v1') || {}, d = ls('antrenman-defteri-daily-v1') || {}, p = ls('antrenman-defteri-profile-v1') || {};
    return { w: Object.keys(w).sort(), d: Object.keys(d).sort(), daily: d, workouts: w, pu: p.u || 0 };
  }
  function out(o) { o.state = AD && AD.sb ? AD.sb.state() : null; return JSON.stringify(o); }
  async function run() {
    if (ph === 'cfg') { localStorage.setItem('antrenman-defteri-sbtest', JSON.stringify({ url: 'http://127.0.0.1:8791', key: 'sb_publishable_test' })); return out({ ok: true }); }
    if (ph === 'seed') {
      /* raw storage for a device that already has its own data (written before the app loads it) */
      Object.keys(arg).forEach(function (k) { localStorage.setItem(k, JSON.stringify(arg[k])); });
      return out({ ok: true });
    }
    if (ph === 'login') {
      var err = null;
      try { await AD.sb.login(arg.email, arg.pw); } catch (e) { err = e.status || e.message; }
      return out({ err: err, snaps: AD.sb.snaps(), local: local() });
    }
    if (ph === 'run') { await AD.sb.run(); return out({ snaps: AD.sb.snaps(), local: local() }); }
    if (ph === 'local') { return out({ local: local(), sync: ls('antrenman-defteri-sync-v1') }); }
    if (ph === 'bw') {
      /* the Vücut field, as a person types it */
      document.querySelector('.tb[data-tab="profil"]').click(); await wait(200);
      var i = document.getElementById('bw-in'); i.focus(); i.value = String(arg.v).replace('.', ','); i.dispatchEvent(new Event('input', { bubbles: true })); i.blur();
      await wait(arg.wait || 0);
      return out({ today: ymd(new Date()), local: { bw: (ls('antrenman-defteri-daily-v1') || {})[ymd(new Date())] } });
    }
    if (ph === 'authExpSoon') { var a = ls('antrenman-defteri-auth-v1'); a.exp = Date.now() + 5000; localStorage.setItem('antrenman-defteri-auth-v1', JSON.stringify(a)); return out({ ok: true }); }
    if (ph === 'authLeak') {
      /* the token must not show up in the page, the profile, the sync state or a backup */
      var a2 = ls('antrenman-defteri-auth-v1'), tok = a2 && a2.access, rt = a2 && a2.refresh, hits = [];
      ['antrenman-defteri-v1', 'antrenman-defteri-daily-v1', 'antrenman-defteri-profile-v1', 'antrenman-defteri-sync-v1', 'antrenman-defteri-snap-v1'].forEach(function (k) { var v = localStorage.getItem(k) || ''; if (tok && v.indexOf(tok) >= 0 || rt && v.indexOf(rt) >= 0) { hits.push(k); } });
      if (tok && document.documentElement.outerHTML.indexOf(tok) >= 0) { hits.push('sayfa'); }
      return out({ hits: hits, hasTok: !!tok });
    }
    if (ph === 'fill') {
      /* leave almost no room in localStorage */
      var n = 0, sizes = [1048576, 262144, 65536, 16384, 4096, 1024, 256, 64, 16];
      sizes.forEach(function (sz) { var s = new Array(sz + 1).join('x'); for (;;) { try { localStorage.setItem('__junk' + (n++), s); } catch (e) { break; } } });
      return out({ junkKeys: n });
    }
    if (ph === 'unfill') { Object.keys(localStorage).forEach(function (k) { if (/^__junk/.test(k)) { localStorage.removeItem(k); } }); return out({ ok: true }); }
    if (ph === 'restore') {
      var sn = AD.sb.snaps().filter(function (x) { return x.first; })[0], t0 = Date.now();
      var okR = AD.sb.restore(sn.at);
      return out({ ok: okR, t0: t0, local: local() });
    }
    if (ph === 'pw') { var e1 = null; try { await AD.sb.changePassword(arg.pw); } catch (e) { e1 = e.status || e.message; } return out({ err: e1 }); }
    if (ph === 'logout') { AD.sb.logout(); await wait(200); return out({ local: local() }); }
    if (ph === 'del') { var e2 = null; try { await AD.sb.deleteAccount(); } catch (e) { e2 = e.status || e.message; } return out({ err: e2, local: local() }); }
    return out({ unknown: ph });
  }
  return run().catch(function (e) { return JSON.stringify({ fail: e.message, stack: String(e.stack).split('\n').slice(0, 3) }); });
})()
