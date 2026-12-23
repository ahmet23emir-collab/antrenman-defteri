"""Test only. GÖREV 19: a permanent swap travels between two devices through the profile; old records stay.
Needs the app on :8765 and tests/mock-supabase.js on :8791. Never touches the real Supabase.
Usage: python tests/perm-sync.py [dark|light]"""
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



def chest(s):
    v = js(s, "localStorage.getItem('antrenman-defteri-v1')")
    l = json.loads(v) if isinstance(v, str) else (v or {})
    return json.dumps({k: d['sets']['chest-press'] for k, d in sorted(l.items()) if d.get('sets', {}).get('chest-press') and any(x.get('d') for x in d['sets']['chest-press'])}, sort_keys=True)


mock('/__reset', {})
# ---- device A: Emir's data, signed in ----
A = device("localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}}));")
ab(A, 'eval', "location.hash='profil'; 1"); ab(A, 'eval', "document.querySelector('.tb[data-tab=profil]').click(); 1"); ab(A, 'wait', '300')
ab(A, 'upload', '#import-file', EMIR); ab(A, 'wait', '800')
ev(A, 'login', {'email': 'a@test', 'pw': 'pass-a'})
chestA0 = chest(A)
ok(chestA0 != '{}', 'A: eski chest-press kayıtları var')
# ---- device B: empty, signs in to the same account ----
B = device()
ev(B, 'login', {'email': 'a@test', 'pw': 'pass-a'})
ok(js(B, "window.AD.exNames('push1')[0]") == 'chest-press', 'B: başlangıçta asıl hareket')
ok(chest(B) == chestA0, 'B: eski kayıtlar buluttan geldi')
# ---- A: "Hep böyle yap" -> cloud -> B ----
u0 = cloud_profile('u-a')['u']
js(A, "window.AD.setPermSwap('chest-press','db-bench'); 1")
ev(A, 'run')
cp = cloud_profile('u-a')
ok(cp['u'] > u0 and cp['doc'].get('swaps') == {'chest-press': 'db-bench'}, 'bulut profilinde swaps ve yeni u: %s' % cp['doc'].get('swaps'))
ev(B, 'run')
ok(prof(B).get('swaps') == {'chest-press': 'db-bench'}, 'B: swaps eşitlendi')
ok(js(B, "window.AD.exNames('push1')[0]") == 'db-bench', 'B: program sayfa yenilemeden değişti')
ok(chest(B) == chestA0, 'B: eski kayıtlar korunuyor')
# ---- B: undo -> cloud -> A ----
js(B, "window.AD.setPermSwap('chest-press','chest-press'); 1")
ev(B, 'run'); ev(A, 'run')
ok(prof(A).get('swaps') == {}, 'A: geri alma eşitlendi')
ok(js(A, "window.AD.exNames('push1')[0]") == 'chest-press', 'A: program eski haline döndü')
ok(chest(A) == chestA0, 'A: eski kayıtlar hiç değişmedi')
rows = [x for x in mock('/__state')['rows'] if x['user_id'] == 'u-a' and x['kind'] == 'workouts']
cl = {x['doc_key']: x['doc']['sets']['chest-press'] for x in rows if x['doc'].get('sets', {}).get('chest-press') and any(s.get('d') for s in x['doc']['sets']['chest-press'])}
ok(json.dumps(cl, sort_keys=True) == chestA0, 'bulutta eski kayıtlar aynen')
ok(not mock('/__state')['violations'], 'anahtar Authorization başlığında hiç yok')
for s in (A, B):
    ab(s, 'close')
print('\n'.join(notes + fails))
print('\nSONUÇ: %d geçti, %d kaldı' % (len(notes), len(fails)))
sys.exit(1 if fails else 0)
