"""Test only. GÖREV 13 sync scenarios: two (or more) "devices" = separate agent-browser sessions, one mock server.
Needs: python -m http.server 8765 (app) and node tests/mock-supabase.js 8791 (mock). Never touches the real Supabase.
Usage: python tests/sync-run.py [dark|light]"""
import json, subprocess, sys, time, urllib.request, random, shutil
AB = shutil.which('agent-browser') or 'agent-browser'

APP = 'http://127.0.0.1:8765/index.html'
MOCK = 'http://127.0.0.1:' + __import__('os').environ.get('MOCK_PORT', '8791')
EMIR = r'C:\Users\Ahmet Emir\Desktop\antrenman-defteri\yedekler\antrenman-yedek-2026-11-22.json'
TH = sys.argv[1] if len(sys.argv) > 1 else 'dark'
SYNC_JS = open('tests/sync.js', encoding='utf-8').read()
fails, notes = [], []


def ok(c, m):
    (notes if c else fails).append(('OK  ' if c else 'FAIL ') + m)


def ab(s, *a, inp=None):
    r = subprocess.run([AB, '--session', s, *a], input=inp, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def ev(s, phase, arg=None):
    ab(s, 'eval', 'window.__PHASE=%s; window.__ARG=%s; 1' % (json.dumps(phase), json.dumps(arg or {})))
    raw = ab(s, 'eval', '--stdin', inp=SYNC_JS)
    try:
        return json.loads(json.loads(raw))
    except Exception:
        return {'raw': raw[:300]}


def mock(path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(MOCK + path, data=data, method='POST' if data is not None else 'GET', headers={'Content-Type': 'application/json'})
    t = urllib.request.urlopen(req).read()
    return json.loads(t) if t else {}


def rows(uid):
    return [r for r in mock('/__state')['rows'] if r['user_id'] == uid]


def device(empty_dummy=True):
    s = 'sy%d' % random.randint(10000, 99999)
    ab(s, 'set', 'viewport', '400', '860', '2')
    ab(s, 'open', APP + '#profil')
    ab(s, 'set', 'media', TH)
    ab(s, 'wait', '1000')
    seed = "localStorage.clear(); sessionStorage.clear(); localStorage.setItem('antrenman-defteri-sbtest', JSON.stringify({url:'%s', key:'sb_publishable_test'}));" % MOCK
    if empty_dummy:
        seed += " localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}}));"
    ab(s, 'eval', seed + " location.hash='profil'; location.reload(); 1")
    ab(s, 'wait', '1800')
    return s


def reload(s):
    ab(s, 'eval', 'location.reload(); 1')
    ab(s, 'wait', '1800')


mock('/__reset', {})
TODAY = time.strftime('%Y-%m-%d')

# ---- 1. device A: Emir's data, first sync into an empty cloud ----
A = device()
ab(A, 'upload', '#import-file', EMIR); ab(A, 'wait', '800')
r = ev(A, 'login', {'email': 'a@test', 'pw': 'pass-a'})
loc = r['local']
ok(r.get('err') is None, 'A giriş: %s' % r.get('err'))
ok(any(x['first'] and x['uid'] == 'u-a' for x in r['snaps']), 'A: ilk eşitlemeden önce ilk kopya alındı')
ra = rows('u-a')
nw, nd = len(loc['w']), len(loc['d'])
ok(len([x for x in ra if x['kind'] == 'workouts']) == nw and len([x for x in ra if x['kind'] == 'daily']) == nd and len([x for x in ra if x['kind'] == 'profile']) == 1,
   'A: bulut boşken hepsi yüklendi (%d antrenman, %d gün, 1 profil) -> bulut %d satır' % (nw, nd, len(ra)))
ok(r['state']['st'] == 'ok' and not r['state']['dirty'] and r['state']['text'].startswith('Eşitlendi'), 'A durum: %s' % r['state']['text'])
r = ev(A, 'authLeak'); ok(r['hasTok'] and not r['hits'], 'token sayfada/veride/yedekte yok: %s' % r['hits'])

# ---- 2. device B: own data, first sync into a full cloud (merge, nothing lost) ----
B = device(empty_dummy=False)
own_w = {'date': '2026-12-01', 's': 'pull1', 'fin': True, 'cardio': {'d': False, 'm': None}, 'sets': {'cable-row': [{'d': True, 'w': [50], 'r': [10]}]}, 'add': {}, 't0': 1, 't1': 2, 'note': 'B cihazı', 'u': 1796000000000}
dB = {
    '2026-11-10': {'date': '2026-11-10', 'water': 999, 'u': 1794341689353 + 5000},   # newer than A -> B wins
    '2026-11-16': {'date': '2026-11-16', 'water': 111, 'u': 1000},                    # older than A -> A wins
    '2026-11-30': {'date': '2026-11-30', 'water': 500, 'u': 1795900000000},           # only on B
}
ev(B, 'seed', {'antrenman-defteri-v1': {'2026-12-01_pull1': own_w}, 'antrenman-defteri-daily-v1': dB})
reload(B)
r = ev(B, 'login', {'email': 'a@test', 'pw': 'pass-a'})
lb = r['local']
ok(any(x['first'] and x['uid'] == 'u-a' for x in r['snaps']), 'B: ilk eşitlemeden önce ilk kopya alındı')
ok(set(loc['w']) | {'2026-12-01_pull1'} <= set(lb['w']), 'B: A\'nın bütün antrenmanları + kendi antrenmanı (%d)' % len(lb['w']))
ok(set(loc['d']) | {'2026-11-30'} <= set(lb['d']), 'B: günlüklerin birleşimi (%d)' % len(lb['d']))
ok(lb['daily']['2026-11-10']['water'] == 999, 'B: daha yeni yerel gün korunur (2026-11-10 su 999)')
ok(lb['daily']['2026-11-16']['water'] == 1500, 'B: daha yeni bulut günü gelir (2026-11-16 su 1500)')
cloud = {(x['kind'], x['doc_key']): x for x in rows('u-a')}
ok(('workouts', '2026-12-01_pull1') in cloud and cloud[('daily', '2026-11-10')]['doc']['water'] == 999 and cloud[('daily', '2026-11-16')]['doc']['water'] == 1500,
   'bulut: B\'nin antrenmanı ve daha yeni günü yazıldı, eski gün ezilmedi')
r = ev(A, 'run'); la = r['local']
ok('2026-12-01_pull1' in la['w'] and la['daily']['2026-11-10']['water'] == 999 and '2026-11-30' in la['d'], 'A: B\'nin verisini aldı')
ok(set(la['w']) == set(lb['w']) and set(la['d']) == set(lb['d']), 'A ve B aynı belge kümesi (hiçbiri kaybolmadı)')

# ---- 3. same document on both devices: last writer wins ----
ev(A, 'bw', {'v': 80.5, 'wait': 3800})
time.sleep(0.5)
ev(B, 'run')
ev(B, 'bw', {'v': 81, 'wait': 3800})
time.sleep(0.5)
r = ev(A, 'run')
ok(r['local']['daily'][TODAY]['bw'] == 81, 'son yazan kazanır: A\'da bugün kilo %s (beklenen 81)' % r['local']['daily'][TODAY]['bw'])
cd = [x for x in rows('u-a') if x['kind'] == 'daily' and x['doc_key'] == TODAY][0]
ok(cd['doc']['bw'] == 81, 'bulutta bugün kilo 81')

# ---- 4. offline write, then online ----
ab(B, 'set', 'offline', 'on')
r = ev(B, 'bw', {'v': 82, 'wait': 3800})
r = ev(B, 'local')
ok('d:' + TODAY in (r['sync'] or {}).get('dirty', {}), 'çevrimdışı değişiklik kalıcı kuyrukta')
ok(r['state']['text'].startswith('Çevrimdışı'), 'durum: %s' % r['state']['text'])
reload(B)
r = ev(B, 'local')
ok('d:' + TODAY in (r['sync'] or {}).get('dirty', {}) and r['local']['daily'][TODAY]['bw'] == 82, 'sayfa yenilense de kuyruk ve veri duruyor')
ab(B, 'set', 'offline', 'off')
ab(B, 'wait', '2500')
cd = [x for x in rows('u-a') if x['kind'] == 'daily' and x['doc_key'] == TODAY][0]
ok(cd['doc']['bw'] == 82, 'çevrimiçi olunca kendiliğinden eşitlendi (bulut kilo %s)' % cd['doc']['bw'])

# ---- 5. token refresh: rejected access token, and one about to expire ----
c0 = mock('/__state')['counts']['refresh']
mock('/__expire', {})
r = ev(A, 'run')
c1 = mock('/__state')['counts']['refresh']
ok(c1 == c0 + 1 and r['state']['st'] == 'ok', 'süresi dolan token yenilendi ve eşitleme sürdü (yenileme %d -> %d)' % (c0, c1))
ev(A, 'authExpSoon'); reload(A)
r = ev(A, 'run')
c2 = mock('/__state')['counts']['refresh']
ok(c2 == c1 + 1 and r['state']['st'] == 'ok', 'bitmek üzere olan token önceden yenilendi')

# ---- 6. refresh refused -> session ends, data stays ----
mock('/__revoke', {'email': 'a@test'})
before = ev(B, 'local')['local']
r = ev(B, 'run')
ok(not r['state']['in'] and r['state']['ended'] and r['state']['text'].startswith('Oturum'), 'yenileme reddedilince oturum kapandı: %s' % r['state']['text'])
ok(r['local']['w'] == before['w'] and r['local']['d'] == before['d'], 'oturum kapanınca yerel veri aynen duruyor')
# the revoke ended every session of a@test, A's too: A signs in again (same account, no new first sync)
r = ev(A, 'run')
ok(not r['state']['in'], 'aynı hesabın öbür cihazı da oturumu kapalı görüyor')
up_before = mock('/__state')['counts']['upsert']
r = ev(A, 'login', {'email': 'a@test', 'pw': 'pass-a'})
ok(r['state']['in'] and r['state']['st'] == 'ok' and len([x for x in r['snaps'] if x['first'] and x['uid'] == 'u-a']) == 1, 'A yeniden giriş: eşitlendi, ikinci bir "ilk kopya" yok')

# ---- 7. u-less old backup ----
C = device()
old = {'app': 'antrenman-defteri', 'v': 2, 'exported': '2025-01-01', 'workouts': {'2025-06-01_legs': {'date': '2025-06-01', 's': 'legs', 'fin': True, 'sets': {'leg-press': [{'d': True, 'w': [100], 'r': [10]}]}}},
       'daily': {'2025-06-01': {'date': '2025-06-01', 'water': 2000}}, 'profile': {'protK': 2, 'sex': 'k'}}
open('.superpowers/old-backup.json', 'w', encoding='utf-8').write(json.dumps(old))
ab(C, 'upload', '#import-file', r'C:\Users\Ahmet Emir\Desktop\antrenman-defteri\.superpowers\old-backup.json'); ab(C, 'wait', '800')
reload(C)
r = ev(C, 'local')
w = r['local']['workouts'].get('2025-06-01_legs'); d = r['local']['daily'].get('2025-06-01')
ok(w and w['u'] == 1 and d and d['u'] == 1, 'u\'suz eski yedek: kayıtlar u=1 ile kaldı (yenilemeden sonra)')
r = ev(C, 'login', {'email': 'c@test', 'pw': 'pass-c'})
rc = {(x['kind'], x['doc_key']): x for x in rows('u-c')}
ok(('workouts', '2025-06-01_legs') in rc and rc[('workouts', '2025-06-01_legs')]['u'] == 1 and ('daily', '2025-06-01') in rc, 'u\'suz kayıtlar buluta yazıldı')

# ---- 8. the first copy cannot be saved -> no sync starts ----
D = device()
ev(D, 'seed', {'antrenman-defteri-v1': {'2026-12-02_legs': {'date': '2026-12-02', 's': 'legs', 'fin': True, 'sets': {'leg-press': [{'d': True, 'w': [120], 'r': [8]}]}, 'u': 1796100000000}}})
reload(D)
up0 = mock('/__state')['counts']['upsert']
ev(D, 'fill')
r = ev(D, 'login', {'email': 'b@test', 'pw': 'pass-b'})
ok(not rows('u-b') and mock('/__state')['counts']['upsert'] == up0, 'ilk kopya alınamayınca eşitleme başlamadı (bulut boş)')
ok(r['state']['st'] == 'snap', 'durum: %s' % r['state']['text'])
ev(D, 'unfill')
r = ev(D, 'run')
ok(any(x['first'] for x in r['snaps']) and ('workouts', '2026-12-02_legs') in {(x['kind'], x['doc_key']) for x in rows('u-b')}, 'yer açılınca kopya alındı, sonra eşitlendi')

# ---- 9. restore the pre-sync copy ----
r = ev(A, 'restore')
ok(r['ok'], 'kopya geri yüklendi')
la2 = r['local']
ok('2026-12-01_pull1' in la2['w'] and TODAY in la2['d'], 'geri yükleme sonradan gelen kayıtları silmedi')
ok(all(la2['workouts'][k]['u'] >= r['t0'] for k in loc['w']), 'geri yüklenen belgeler şimdiki zamanı aldı')
time.sleep(1.2)
r = ev(A, 'run')
ra = {(x['kind'], x['doc_key']): x for x in rows('u-a')}
ok(all(ra[('workouts', k)]['u'] >= la2['workouts'][k]['u'] for k in loc['w']), 'geri yüklenenler buluta da yazıldı')

# ---- 10. password change, delete account, logout ----
r = ev(A, 'pw', {'pw': 'yeni-sifre-1'})
ok(r['err'] is None, 'şifre değişti')
E = device()
r = ev(E, 'login', {'email': 'a@test', 'pw': 'yeni-sifre-1'})
ok(r['err'] is None and r['state']['in'], 'yeni şifreyle giriş')
nA = len(ev(A, 'local')['local']['w'])
r = ev(A, 'del')
ok(r['err'] is None and not r['state']['in'], 'hesap silindi, oturum kapandı')
ok(not rows('u-a') and 'a@test' not in mock('/__state')['users'], 'buluttaki bütün satırlar ve kullanıcı silindi')
ok(len(r['local']['w']) == nA, 'bu cihazdaki kayıtlar duruyor (%d)' % nA)
nC = ev(C, 'local')['local']
r = ev(C, 'logout')
ok(not r['state']['in'] and r['local']['w'] == nC['w'] and r['local']['d'] == nC['d'], 'çıkış: yerel veri kaldı')

# ---- 11. headers ----
v = mock('/__state')['violations']
ok(not v, 'yayımlanabilir anahtar yalnızca apikey başlığında, Authorization\'da hiç yok: %s' % v[:3])

for s in (A, B, C, D, E):
    ab(s, 'close')
print('\n'.join(notes + fails))
print('\nSONUÇ: %d geçti, %d kaldı' % (len(notes), len(fails)))
sys.exit(1 if fails else 0)
