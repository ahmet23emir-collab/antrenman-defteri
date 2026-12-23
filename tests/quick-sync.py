"""Test only. GÖREV 20: one-tap logging travels between two devices in the daily record; old records stay.
Needs the app on :8765 and tests/mock-supabase.js on :8791. Never touches the real Supabase.
Usage: python tests/quick-sync.py [dark|light]"""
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
    return subprocess.run([AB, '--session', s, *a], input=inp, capture_output=True, text=True, encoding='utf-8').stdout.strip()


def js(s, code):
    raw = ab(s, 'eval', '--stdin', inp=code)
    try:
        v = json.loads(raw)
        return json.loads(v) if isinstance(v, str) and v[:1] in '{[' else v
    except Exception:
        return raw


def ev(s, phase, arg=None):
    ab(s, 'eval', 'window.__PHASE=%s; window.__ARG=%s; 1' % (json.dumps(phase), json.dumps(arg or {})))
    return json.loads(json.loads(ab(s, 'eval', '--stdin', inp=SYNC_JS)))


def mock(path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    t = urllib.request.urlopen(urllib.request.Request(MOCK + path, data=data, method='POST' if data is not None else 'GET', headers={'Content-Type': 'application/json'})).read()
    return json.loads(t) if t else {}


def prof(s):
    v = js(s, "localStorage.getItem('antrenman-defteri-profile-v1')")
    return json.loads(v) if isinstance(v, str) else (v or {})


def cloud_profile(uid):
    r = [x for x in mock('/__state')['rows'] if x['user_id'] == uid and x['kind'] == 'profile']
    return r[0] if r else None


def device(seed_js=''):
    s = 'so%d' % random.randint(10000, 99999)
    ab(s, 'set', 'viewport', '400', '860', '2'); ab(s, 'open', APP + '#antrenman'); ab(s, 'set', 'media', TH); ab(s, 'wait', '1000')
    ab(s, 'eval', "localStorage.clear(); sessionStorage.clear(); localStorage.setItem('antrenman-defteri-sbtest', JSON.stringify({url:'%s', key:'sb_publishable_test'})); %s location.hash='antrenman'; location.reload(); 1" % (MOCK, seed_js))
    ab(s, 'wait', '1800')
    return s


def wait_until(s, cond_js, ms=8000):
    t = time.time()
    while time.time() - t < ms / 1000:
        if js(s, cond_js) is True:
            return True
        time.sleep(0.3)
    return False



from datetime import date
T = date.today().isoformat()


def daily(s):
    v = js(s, "localStorage.getItem('antrenman-defteri-daily-v1')")
    return json.loads(v) if isinstance(v, str) else (v or {})


mock('/__reset', {})
A = device("localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}}));")
ab(A, 'eval', "location.hash='profil'; 1"); ab(A, 'eval', "document.querySelector('.tb[data-tab=profil]').click(); 1"); ab(A, 'wait', '300')
ab(A, 'upload', '#import-file', EMIR); ab(A, 'wait', '800')
ev(A, 'login', {'email': 'a@test', 'pw': 'pass-a'})
old = {k: v for k, v in daily(A).items() if k != T}
ok(len(old) > 0, 'A: eski günlük kayıtlar var (%d)' % len(old))
B = device()
ev(B, 'login', {'email': 'a@test', 'pw': 'pass-a'})
# ---- A: one tap each ----
js(A, "window.AD.quick.water(500); window.AD.quick.water(1000); window.AD.quick.supp('kreatin'); window.AD.quick.prot('evet'); 1")
a = daily(A).get(T, {})
ok(a.get('water') == 1500 and a.get('s', {}).get('kreatin') and a.get('pq') == 'evet' and a.get('u', 0) > 0, 'A: bugünün kaydı yazıldı: %s' % {k: a.get(k) for k in ('water', 's', 'pq')})
ev(A, 'run')
cl = [x for x in mock('/__state')['rows'] if x['user_id'] == 'u-a' and x['kind'] == 'daily' and x['doc_key'] == T]
ok(cl and cl[0]['doc'].get('pq') == 'evet' and cl[0]['doc'].get('water') == 1500, 'bulutta bugünün kaydı (pq dahil)')
ev(B, 'run')
b = daily(B).get(T, {})
ok(b.get('water') == 1500 and b.get('s', {}).get('kreatin') and b.get('pq') == 'evet', 'B: eşitlendi: %s' % {k: b.get(k) for k in ('water', 's', 'pq')})
# ---- B: change the answer, take creatine back -> A ----
js(B, "window.AD.quick.prot('kismen'); window.AD.quick.supp('kreatin'); 1")
ev(B, 'run'); ev(A, 'run')
a = daily(A).get(T, {})
ok(a.get('pq') == 'kismen' and not a.get('s', {}).get('kreatin') and a.get('water') == 1500, 'A: B’deki değişiklik geldi: %s' % {k: a.get(k) for k in ('water', 's', 'pq')})
ok({k: v for k, v in daily(A).items() if k != T} == old, 'A: eski günlük kayıtlar aynen')
ok({k: v for k, v in daily(B).items() if k != T} == old, 'B: eski günlük kayıtlar aynen')
ok(not mock('/__state')['violations'], 'anahtar Authorization başlığında hiç yok')
for s in (A, B):
    ab(s, 'close')
print('\n'.join(notes + fails))
print('\nSONUÇ: %d geçti, %d kaldı' % (len(notes), len(fails)))
sys.exit(1 if fails else 0)
