/* Test only: a tiny stand-in for Supabase auth + PostgREST (user_docs) + RPC delete_my_account.
   No dependencies. Never talks to the real Supabase.
   Usage: node tests/mock-supabase.js [port]   (default 8791)
   Key expected in the apikey header: sb_publishable_test
   Test users: a@test / pass-a, b@test / pass-b, c@test / pass-c
   Admin (tests only): GET /__state, POST /__reset, POST /__config {exp, down}, POST /__expire, POST /__revoke {email} */
var http = require('http');
var crypto = require('crypto');
var PORT = +process.argv[2] || 8791;
var KEY = 'sb_publishable_test';
var st;
function reset() {
  st = {
    users: { 'a@test': { id: 'u-a', pw: 'pass-a' }, 'b@test': { id: 'u-b', pw: 'pass-b' }, 'c@test': { id: 'u-c', pw: 'pass-c' } },
    tokens: {}, refresh: {}, rows: [], exp: 3600, down: false, lastTs: 0,
    counts: { login: 0, refresh: 0, get: 0, upsert: 0, rejectedOlder: 0, logout: 0, pw: 0, del: 0, unauth: 0 },
    violations: []
  };
}
reset();
function rnd() { return crypto.randomBytes(16).toString('hex'); }
function issue(email) {
  var u = st.users[email], at = 'at-' + rnd(), rt = 'rt-' + rnd();
  st.tokens[at] = { uid: u.id, email: email, exp: Date.now() + st.exp * 1000 };
  st.refresh[rt] = { email: email };
  return { access_token: at, token_type: 'bearer', expires_in: st.exp, expires_at: Math.floor(Date.now() / 1000) + st.exp, refresh_token: rt, user: { id: u.id, email: email } };
}
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'apikey, authorization, content-type, prefer');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
}
function send(res, code, obj) { cors(res); res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(obj === undefined ? '' : JSON.stringify(obj)); }
function tsNow() { var t = Math.max(Date.now(), st.lastTs + 1); st.lastTs = t; return new Date(t).toISOString().replace('Z', '000+00:00'); }
function who(req) {
  var a = req.headers.authorization || '';
  if (!/^Bearer /.test(a)) { return null; }
  var t = st.tokens[a.slice(7)];
  if (!t || t.exp < Date.now()) { return null; }
  return t;
}
http.createServer(function (req, res) {
  var body = '';
  req.on('data', function (c) { body += c; });
  req.on('end', function () {
    var u = new URL(req.url, 'http://x'), p = u.pathname, j = null;
    try { j = body ? JSON.parse(body) : null; } catch (e) {}
    if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); return res.end(); }
    /* admin */
    if (p === '/__state') { return send(res, 200, { rows: st.rows, users: Object.keys(st.users), counts: st.counts, violations: st.violations, tokens: Object.keys(st.tokens).length }); }
    if (p === '/__reset') { reset(); return send(res, 200, { ok: true }); }
    if (p === '/__config') { if (j && j.exp) { st.exp = j.exp; } if (j && typeof j.down === 'boolean') { st.down = j.down; } return send(res, 200, { exp: st.exp, down: st.down }); }
    if (p === '/__expire') { Object.keys(st.tokens).forEach(function (k) { st.tokens[k].exp = 0; }); return send(res, 200, { ok: true }); }
    if (p === '/__revoke') { Object.keys(st.refresh).forEach(function (k) { if (!j || st.refresh[k].email === j.email) { delete st.refresh[k]; } }); Object.keys(st.tokens).forEach(function (k) { if (!j || st.tokens[k].email === j.email) { st.tokens[k].exp = 0; } }); return send(res, 200, { ok: true }); }
    if (st.down) { req.socket.destroy(); return; }
    /* header rules: the publishable key goes only in apikey, never in Authorization */
    if (req.headers.apikey !== KEY) { st.violations.push('apikey eksik/yanlış: ' + req.method + ' ' + p); return send(res, 401, { message: 'No API key found in request' }); }
    if ((req.headers.authorization || '') === 'Bearer ' + KEY || /sb_publishable/.test(req.headers.authorization || '')) { st.violations.push('anahtar Authorization içinde: ' + req.method + ' ' + p); }
    if (p === '/auth/v1/token') {
      var g = u.searchParams.get('grant_type');
      if (g === 'password') {
        st.counts.login++;
        var usr = j && st.users[j.email];
        if (!usr || usr.pw !== j.password) { return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' }); }
        return send(res, 200, issue(j.email));
      }
      if (g === 'refresh_token') {
        st.counts.refresh++;
        var r = j && st.refresh[j.refresh_token];
        if (!r || !st.users[r.email]) { return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' }); }
        delete st.refresh[j.refresh_token];
        return send(res, 200, issue(r.email));
      }
      return send(res, 400, { error: 'unsupported_grant_type' });
    }
    var me = who(req);
    if (p === '/auth/v1/logout') { st.counts.logout++; if (me) { Object.keys(st.refresh).forEach(function (k) { if (st.refresh[k].email === me.email) { delete st.refresh[k]; } }); } cors(res); res.writeHead(204); return res.end(); }
    if (!me) { st.counts.unauth++; return send(res, 401, { code: 'PGRST301', message: 'JWT expired' }); }
    if (p === '/auth/v1/user' && req.method === 'PUT') {
      st.counts.pw++;
      if (!j || typeof j.password !== 'string' || j.password.length < 6) { return send(res, 422, { msg: 'Password should be at least 6 characters' }); }
      st.users[me.email].pw = j.password;
      return send(res, 200, { id: me.uid, email: me.email });
    }
    if (p === '/rest/v1/rpc/delete_my_account' && req.method === 'POST') {
      st.counts.del++;
      st.rows = st.rows.filter(function (x) { return x.user_id !== me.uid; });
      delete st.users[me.email];
      Object.keys(st.tokens).forEach(function (k) { if (st.tokens[k].uid === me.uid) { delete st.tokens[k]; } });
      cors(res); res.writeHead(204); return res.end();
    }
    if (p === '/rest/v1/user_docs' && req.method === 'GET') {
      st.counts.get++;
      var rows = st.rows.filter(function (x) { return x.user_id === me.uid; });
      var f = u.searchParams.get('server_ts');
      if (f && /^gt\./.test(f)) { var since = Date.parse(f.slice(3)); rows = rows.filter(function (x) { return Date.parse(x.server_ts) > since; }); }
      rows.sort(function (a, b) { return Date.parse(a.server_ts) - Date.parse(b.server_ts) || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0) || (a.doc_key < b.doc_key ? -1 : 1); });
      var off = +u.searchParams.get('offset') || 0, lim = +u.searchParams.get('limit') || 1000;
      rows = rows.slice(off, off + lim).map(function (x) { return { kind: x.kind, doc_key: x.doc_key, doc: x.doc, u: x.u, server_ts: x.server_ts, deleted: x.deleted }; });
      return send(res, 200, rows);
    }
    if (p === '/rest/v1/user_docs' && req.method === 'POST') {
      st.counts.upsert++;
      if (u.searchParams.get('on_conflict') !== 'user_id,kind,doc_key') { return send(res, 400, { message: 'on_conflict' }); }
      var list = Array.isArray(j) ? j : [j], ts = tsNow();
      for (var i = 0; i < list.length; i++) {
        var row = list[i];
        if (!row || row.user_id !== me.uid) { return send(res, 403, { code: '42501', message: 'new row violates row-level security policy' }); }
        if (['workouts', 'daily', 'profile'].indexOf(row.kind) < 0) { return send(res, 400, { message: 'kind' }); }
      }
      list.forEach(function (row) {
        var ex = st.rows.filter(function (x) { return x.user_id === row.user_id && x.kind === row.kind && x.doc_key === row.doc_key; })[0];
        if (ex) {
          if (+row.u < +ex.u) { st.counts.rejectedOlder++; return; }
          ex.doc = row.doc; ex.u = +row.u; ex.deleted = !!row.deleted; ex.server_ts = ts;
        } else {
          st.rows.push({ user_id: row.user_id, kind: row.kind, doc_key: row.doc_key, doc: row.doc, u: +row.u, deleted: !!row.deleted, server_ts: ts });
        }
      });
      cors(res); res.writeHead(201); return res.end();
    }
    return send(res, 404, { message: 'not found ' + req.method + ' ' + p });
  });
}).listen(PORT, '127.0.0.1', function () { console.log('mock-supabase ' + PORT); });
