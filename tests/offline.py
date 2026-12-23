"""Test only. GÖREV 21: the app opens without a network, with its own font. Starts its own small server, lets sw.js install,
stops the server, reloads. Usage: python tests/offline.py [port]"""
import functools, http.server, json, os, shutil, subprocess, sys, threading, random
AB = shutil.which('agent-browser') or 'agent-browser'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else random.randint(9100, 9800)
S = 'off%d' % PORT
seen, fails = [], []


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        seen.append(self.path)


def ab(*a, inp=None):
    return subprocess.run([AB, '--session', S, *a], input=inp, capture_output=True, text=True, encoding='utf-8').stdout.strip()


def js(x):
    raw = ab('eval', '--stdin', inp=x).splitlines()
    try:
        v = json.loads(raw[-1]); return json.loads(v) if isinstance(v, str) and v[:1] in '{[' else v
    except Exception:
        return raw


def ok(c, m):
    print(('OK   ' if c else 'FAIL ') + m)
    if not c:
        fails.append(m)


srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
LOOK = """(async function () { await document.fonts.ready; var c = await caches.keys(), n = 0; for (var k of c) { n += (await (await caches.open(k)).keys()).length; }
 return JSON.stringify({ ob: !!document.querySelector('.ob'), text: document.body.innerText.length, font: [...document.fonts].filter(function (f) { return f.status === 'loaded'; }).length, tr: document.fonts.check('700 20px "Familjen Grotesk Variable"', 'İtiş ğşı'),
 caches: c, n: n, ctl: !!navigator.serviceWorker.controller, home: !!document.querySelector('.home'), ext: performance.getEntriesByType('resource').map(function (r) { return r.name; }).filter(function (u) { return u.indexOf(location.origin) !== 0; }) }); })()"""
ab('set', 'viewport', '400', '860', '2')
ab('open', 'http://127.0.0.1:%d/index.html' % PORT); ab('wait', '2500')
a = js(LOOK)
ok(a['ctl'] and len(a['caches']) == 1 and a['n'] >= 9, 'service worker kuruldu: %s, %d dosya' % (a['caches'], a['n']))
ok(a['font'] == 2 and a['tr'], 'yerel yazı tipi yüklendi')
ok(not a['ext'], 'dışarıya istek yok: %s' % a['ext'])
srv.shutdown(); srv.server_close(); before = len(seen)
ab('reload'); ab('wait', '1500')
b = js(LOOK)
ok(b['ob'] and b['text'] > 100, 'sunucu kapalıyken karşılama açıldı')
ok(b['font'] == 2 and b['tr'], 'sunucu kapalıyken yazı tipi önbellekten geldi')
js("localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-05_push1':{date:'2026-01-05',s:'push1',sets:{'chest-press':[{d:true,w:[40],r:[8]}]},u:5}})); location.hash='antrenman'; 1")
ab('reload'); ab('wait', '1500')
c = js(LOOK)
ok(c['home'] and js("document.getElementById('cnt').innerText") == '1', 'sunucu kapalıyken bina açıldı (1 kat)')
ok(len(seen) == before, 'sunucu gerçekten kapalı')
ab('close')
print('SONUÇ: %s' % ('geçti' if not fails else '%d kaldı' % len(fails)))
sys.exit(1 if fails else 0)
