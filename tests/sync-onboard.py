"""Test only. GÖREV 13b: signing in on a new device must never let a fresh onboarding profile overwrite the account.
Needs the app on :8765 and tests/mock-supabase.js on :8791. Never touches the real Supabase.
Usage: python tests/sync-onboard.py [dark|light]"""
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


mock('/__reset', {})
# ---- the account: Emir's data, own program, profile u from his backup ----
A = device("localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}}));")
ab(A, 'eval', "location.hash='profil'; 1"); ab(A, 'eval', "document.querySelector('.tb[data-tab=profil]').click(); 1"); ab(A, 'wait', '300')
ab(A, 'upload', '#import-file', EMIR); ab(A, 'wait', '800')
r = ev(A, 'login', {'email': 'a@test', 'pw': 'pass-a'})
cp0 = cloud_profile('u-a')
ok(cp0 is not None and cp0['doc'].get('activeProgram') == 'own', 'hesap hazır: bulutta profil var (activeProgram own)')
nw_cloud = len([x for x in mock('/__state')['rows'] if x['user_id'] == 'u-a' and x['kind'] == 'workouts'])

# ---- (a) empty device: the welcome screen offers sign-in; after the first sync the cloud profile is here ----
D1 = device()
ok(js(D1, "!!document.querySelector('.ob')") is True, '(a) boş cihazda karşılama açık')
link = js(D1, "(function(){var b=document.querySelector('.ob [data-ob=\"login\"]'); if(!b) return 'yok'; var r=b.getBoundingClientRect(); return JSON.stringify({t:b.innerText.trim(), h:r.height});})()")
ok(isinstance(link, dict) and link['t'] == 'Zaten hesabım var, giriş yap' and link['h'] >= 44, '(a) karşılamanın altında giriş bağlantısı: %s' % link)
if isinstance(link, dict):
    js(D1, "document.querySelector('.ob [data-ob=\"login\"]').click(); 1"); ab(D1, 'wait', '300')
    form = js(D1, "JSON.stringify({e:!!document.querySelector('.ob #ob-email'), p:!!document.querySelector('.ob #ob-pass'), go:(document.querySelector('.ob #ob-go')||{}).innerText})")
    ok(form.get('e') and form.get('p') and form.get('go') == 'Giriş yap', '(a) aynı giriş formu açıldı: %s' % form)
    js(D1, "document.getElementById('ob-email').value='a@test'; document.getElementById('ob-pass').value='yanlis'; document.getElementById('ob-go').click(); 1"); ab(D1, 'wait', '700')
    ok('yanlış' in str(js(D1, "document.getElementById('ob-err').innerText")), '(a) yanlış şifre karşılamada da mesaj veriyor')
    js(D1, "document.getElementById('ob-pass').value='pass-a'; document.getElementById('ob-go').click(); 1")
    ok(wait_until(D1, "!document.querySelector('.ob') && !!(window.AD.sb.state().lastOk)"), '(a) giriş ve ilk eşitleme bitince karşılama kapandı')
    r = ev(D1, 'local')
    lp = prof(D1)
    ok(lp.get('u') == cp0['u'] and lp.get('activeProgram') == 'own' and lp.get('plan') is None, '(a) bulut profili geldi (u %s)' % lp.get('u'))
    ok(len(r['local']['w']) >= nw_cloud, '(a) bulut antrenmanları geldi (%d)' % len(r['local']['w']))
    ab(D1, 'eval', 'location.reload(); 1'); ab(D1, 'wait', '1800')
    ok(js(D1, "!document.querySelector('.ob')") is True, '(a) yenilemeden sonra karşılama açılmıyor')
    ok(cloud_profile('u-a')['u'] == cp0['u'], '(a) bulut profili değişmedi')
    sn = js(D1, 'JSON.stringify(window.AD.sb.snaps())')
    ok(isinstance(sn, list) and any(x['first'] for x in sn), '(a) ilk eşitlemeden önce yerel kopya alındı')

# ---- (b) empty device, onboarding finished (new plan, newer u), then sign in: the cloud profile is kept ----
D2 = device()
js(D2, """(async function(){
  function w(ms){return new Promise(function(r){setTimeout(r,ms);});}
  function t(id,v){var i=document.getElementById(id); i.value=v; i.dispatchEvent(new Event('input',{bubbles:true}));}
  t('ob-h','170'); t('ob-bw','70'); t('ob-age','30'); document.querySelector('[data-ob="next"]').click(); await w(250);
  var picks=[['gender','erkek'],['goal','kas'],['level','yeni'],['equip','salon'],['days','3']];
  for (var i=0;i<picks.length;i++){ document.querySelector('.ob [data-ob="'+picks[i][0]+'"][data-v="'+picks[i][1]+'"]').click(); await w(350); }
  document.querySelector('[data-ob="done"]').click(); await w(400); return 1; })()""")
lp = prof(D2)
ok(lp.get('activeProgram') == 'auto' and lp.get('plan') and lp['u'] > cp0['u'], '(b) karşılama bitti: yerel profil daha yeni (u %d > %d) ve otomatik programlı' % (lp['u'], cp0['u']))
r = ev(D2, 'login', {'email': 'a@test', 'pw': 'pass-a'})
cp = cloud_profile('u-a')
ok(cp['u'] == cp0['u'] and cp['doc'].get('activeProgram') == 'own' and cp['doc'].get('plan') is None and cp['doc'].get('autoProgram') is None, '(b) bulut profili ezilmedi (plan/autoProgram/activeProgram aynen)')
lp = prof(D2)
ok(lp.get('activeProgram') == 'own' and lp.get('plan') is None and lp.get('u') == cp0['u'], '(b) bu cihaza bulut profili geldi')
ok(not [d for d in r['state']['dirty'] if d.startswith('p:')], '(b) yerel profil gönderim kuyruğunda değil')
ok(any(x['first'] and x['uid'] == 'u-a' and x['n'] == 0 for x in r['snaps']), '(b) ilk eşitlemeden önce yerel kopya yine alındı (karşılama profiliyle)')
ok(len(r['local']['w']) >= nw_cloud, '(b) bulut antrenmanları da geldi')

# ---- (c) device with real local data: the old rule (newer u wins) stays ----
newer = int(time.time() * 1000)
seed = ("localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-12-03_legs':{date:'2026-12-03',s:'legs',fin:true,sets:{'leg-press':[{d:true,w:[140],r:[8]}]},u:%d}}));"
        "localStorage.setItem('antrenman-defteri-profile-v1', JSON.stringify({protK:2.2,sex:'e',u:%d}));") % (newer, newer)
D3 = device(seed)
ok(js(D3, "!document.querySelector('.ob')") is True, '(c) gerçek verisi olan cihazda karşılama yok')
r = ev(D3, 'login', {'email': 'a@test', 'pw': 'pass-a'})
cp = cloud_profile('u-a')
ok(cp['u'] == newer and cp['doc'].get('protK') == 2.2, '(c) yerel gerçek veri varken daha yeni yerel profil kazanır (eski kural)')
ok(any(x['doc_key'] == '2026-12-03_legs' for x in mock('/__state')['rows'] if x['user_id'] == 'u-a'), '(c) yerel antrenman buluta gitti')
v = mock('/__state')['violations']
ok(not v, 'anahtar Authorization başlığında hiç yok')
for s in (A, D1, D2, D3):
    ab(s, 'close')
print('\n'.join(notes + fails))
print('\nSONUÇ: %d geçti, %d kaldı' % (len(notes), len(fails)))
sys.exit(1 if fails else 0)
