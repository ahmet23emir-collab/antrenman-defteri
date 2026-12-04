"""Test only. GÖREV 14 weekly summary (engine), with a copy of Emir's backup loaded into an empty test browser.
The backup file is only read. Usage: python tests/summary-run.py [dark|light]"""
import json, subprocess, sys, random, shutil, datetime
AB = shutil.which('agent-browser') or 'agent-browser'
APP = 'http://127.0.0.1:8765/index.html'
EMIR = r'C:\Users\Ahmet Emir\Desktop\antrenman-defteri\yedekler\antrenman-yedek-2026-11-22.json'
TH = sys.argv[1] if len(sys.argv) > 1 else 'dark'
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


def summ(s, monday):
    return js(s, 'JSON.stringify(window.AD.weekSummary(%s))' % json.dumps(monday))


def device(seed=''):
    s = 'su%d' % random.randint(10000, 99999)
    ab(s, 'set', 'viewport', '400', '860', '2'); ab(s, 'open', APP + '#gecmis'); ab(s, 'set', 'media', TH); ab(s, 'wait', '1000')
    ab(s, 'eval', "localStorage.clear(); sessionStorage.clear(); localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}})); %s location.hash='gecmis'; location.reload(); 1" % seed)
    ab(s, 'wait', '1800')
    ab(s, 'upload', '#import-file', EMIR); ab(s, 'wait', '800')
    return s


def monday(d):
    return d - datetime.timedelta(days=d.weekday())


bk = json.load(open(EMIR, encoding='utf-8'))
TODAY = datetime.date.today()
THIS = monday(TODAY).isoformat()
# expected sessions per week, straight from the backup file (docs with at least one done set, lift days only)
exp = {}
for k, d in bk['workouts'].items():
    if d.get('s') in ('cardio', 'rest'):
        continue
    if any(x.get('d') for v in (d.get('sets') or {}).values() for x in v):
        m = monday(datetime.date.fromisoformat(d['date'])).isoformat()
        exp[m] = exp.get(m, 0) + 1

# ---------------- Emir's program ----------------
E = device()
before = js(E, "JSON.stringify([localStorage.getItem('antrenman-defteri-v1'), localStorage.getItem('antrenman-defteri-daily-v1'), localStorage.getItem('antrenman-defteri-profile-v1')])")
weeks = [(monday(datetime.date(2026, 11, 2)) + datetime.timedelta(days=7 * i)).isoformat() for i in range(5)]
res = {w: summ(E, w) for w in weeks}
for w in weeks:
    r = res[w]
    ok(r['sessions']['done'] == exp.get(w, 0) and r['sessions']['planned'] == 5, 'hafta %s: %d/%d seans (yedekten beklenen %d)' % (w, r['sessions']['done'], r['sessions']['planned'], exp.get(w, 0)))
    want = ('tam' if r['sessions']['done'] >= 5 else 'suruyor') if w == THIS else ('tam' if r['sessions']['done'] >= 5 else ('bos' if r['sessions']['done'] == 0 else 'eksik'))
    ok(r['sessions']['status'] == want, 'hafta %s durum %s' % (w, r['sessions']['status']))
    ok(r['lowData'] == (r['sessions']['done'] < 2), 'hafta %s az veri kuralı' % w)
    if r['lowData']:
        ok(not r['coach']['tips'] and r['goal'].startswith('Bu hafta için 1 hedef'), 'hafta %s: az veride yargı yok, 1 hedef' % w)
    else:
        ok(1 <= len(r['coach']['tips']) <= 3 and r['coach']['line'], 'hafta %s: koç notu ve en çok 3 öneri: %s' % (w, r['coach']['tips']))
    ok(len(r['progress']) <= 3 and len(r['stalled']) <= 2, 'hafta %s: ilerleyen ≤3, takılan ≤2' % w)
r = res['2026-11-16']
ok(r['sessions']['dates'] == sorted(r['sessions']['dates']) and all('2026-11-16' <= d <= '2026-11-22' for d in r['sessions']['dates']), 'seans tarihleri haftanın içinde')
ok(not any(m['status'] == 'suruyor' for m in r['muscles']), 'biten haftada "sürüyor" yok')
eks = [m for m in r['muscles'] if m['pct'] < 0.8]
ok(all(m['status'] == 'eksik' for m in eks) and all(m['status'] == 'fazla' for m in r['muscles'] if m['pct'] > 1.2 and m['name'] != 'Kalça'), '%80 altı eksik, %120 üstü fazla (kalça sabit alt sınır)')
# program note: Emir has no level -> "orta" 10–14; Ön bacak 6 and Arka bacak 7 sets are candidates; same note at most every 3 weeks
many = [(monday(datetime.date(2026, 1, 5)) + datetime.timedelta(days=7 * i)).isoformat() for i in range(12)]
pn = [summ(E, w)['programNote'] for w in many]
names = [p['muscle'] if p else None for p in pn]
ok(any(names) and set(n for n in names if n) <= {'Ön bacak', 'Arka bacak'}, 'program notu adayları: %s' % sorted(set(n for n in names if n)))
gapok = all(not (names[i] and names[i] in names[i + 1:i + 3]) for i in range(len(names)))
ok(gapok, 'aynı not en sık 3 haftada bir: %s' % names)
p0 = [p for p in pn if p and p['muscle'] == 'Ön bacak']
ok(p0 and p0[0]['text'] == 'Ön bacak programında haftada 6 set var; gelişim için 10–14 aralığı önerilir.', 'program notu metni: %s' % (p0[0]['text'] if p0 else None))
nobw = summ(E, '2026-11-02')
ok(nobw['bw'] is None or isinstance(nobw['bw']['avg'], (int, float)), 'kilo: veri yoksa gösterilmez')
after = js(E, "JSON.stringify([localStorage.getItem('antrenman-defteri-v1'), localStorage.getItem('antrenman-defteri-daily-v1'), localStorage.getItem('antrenman-defteri-profile-v1')])")
ok(before == after, 'salt okuma: özet hesapları depoya hiçbir şey yazmadı')
ab(E, 'close')

# ---------------- current week: empty, one session, week boundary, muscle cross-check ----------------
sun = (monday(TODAY) - datetime.timedelta(days=1)).isoformat()
mon = THIS
seed = ("var s={date:'%s',s:'push1',fin:true,cardio:{d:false,m:null},sets:{'chest-press':[{d:true,w:[40],r:[8]},{d:true,w:[40],r:[7]}],'lateral-raise':[{d:true,w:[10],r:[10]}]},add:{},t0:1,t1:2,note:'',u:1797000000000};"
        "var m={date:'%s',s:'pull1',fin:true,cardio:{d:false,m:null},sets:{'cable-row':[{d:true,w:[50],r:[10]}]},add:{},t0:1,t1:2,note:'',u:1797000000001};"
        "localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}, ['%s_push1']:s, ['%s_pull1']:m}));") % (sun, mon, sun, mon)
F = device(seed)
cur = summ(F, THIS)
prev = summ(F, (monday(TODAY) - datetime.timedelta(days=7)).isoformat())
ok(mon in cur['sessions']['dates'] and sun not in cur['sessions']['dates'], 'hafta sınırı: Pazartesi bu haftada, Pazar geçen haftada')
ok(sun in prev['sessions']['dates'], 'Pazar kaydı geçen haftanın özetinde')
ok(cur['current'] and cur['lowData'] and cur['sessions']['done'] == 1 and 'haftayı 2 seansla kapat' in cur['goal'], 'tek seanslı hafta: sıcak mesaj ve 1 hedef (%s)' % cur['goal'])
wm = js(F, 'JSON.stringify(window.AD.weekMuscle())')
ok(all(abs(m['done'] - wm['done'][m['i']]) < 1e-9 and abs(m['plan'] - wm['plan'][m['i']]) < 1e-9 for m in cur['muscles']), 'kas setleri "Bu hafta çalışan kaslar" ile aynı hesap')
ok(cur['bw'] is None and all(x['days'] == 0 for x in cur['supps']), 'kilo/takviye verisi olmayan hafta: kilo gösterilmez, takviye 0 gün')
fut = summ(F, (monday(TODAY) + datetime.timedelta(days=7)).isoformat())
ok(fut['sessions']['done'] == 0, 'gelecek hafta boş')
ab(F, 'close')
G = device("localStorage.setItem('antrenman-defteri-v1', JSON.stringify({'2026-01-01_push1':{date:'2026-01-01',s:'push1',sets:{},u:1}}));")
emp = summ(G, THIS)
ok(emp['lowData'] and emp['sessions']['done'] == 0 and emp['sessions']['status'] == 'suruyor' and emp['goal'].startswith('Bu hafta için 1 hedef'), 'boş hafta: %s / %s' % (emp['coach']['line'], emp['goal']))
ab(G, 'close')

# ---------------- automatic program, levels yeni / orta / ileri ----------------
for lvl in ('yeni', 'orta', 'ileri'):
    H = device()
    js(H, """(function(){ var pl={gender:'erkek',goal:'kas',level:'%s',equip:'salon',days:3}; var p=JSON.parse(localStorage.getItem('antrenman-defteri-profile-v1'));
      p.plan=pl; p.plan.builtAt='2026-11-01'; p.autoProgram=AD.buildProgram(pl); p.activeProgram='auto'; p.u=Date.now();
      /* a full past week of the automatic program: every set done */
      var w=JSON.parse(localStorage.getItem('antrenman-defteri-v1')); var mon='2026-11-23';
      p.autoProgram.days.forEach(function(d,i){ var date=['2026-11-23','2026-11-25','2026-11-27'][i]; var sets={}; d.ex.forEach(function(e){ sets[e.id]=[]; for(var j=0;j<e.sets;j++){ sets[e.id].push({d:true,w:[20],r:[e.reps?e.reps[1]:10]}); } }); w[date+'_'+d.sid]={date:date,s:d.sid,fin:true,cardio:{d:false,m:null},sets:sets,add:{},t0:1,t1:2,note:'',u:1797000000000+i}; });
      localStorage.setItem('antrenman-defteri-v1', JSON.stringify(w)); localStorage.setItem('antrenman-defteri-profile-v1', JSON.stringify(p)); location.reload(); return 1; })()""" % lvl)
    ab(H, 'wait', '1800')
    r = summ(H, '2026-11-23')
    ok(r['sessions']['planned'] == 3 and r['sessions']['done'] == 3 and r['sessions']['status'] == 'tam', '%s: otomatik program 3/3 tam' % lvl)
    ok(all(m['status'] == 'iyi' for m in r['muscles']), '%s: bütün setler yapılınca bütün gruplar hedefte' % lvl)
    ok(r['simple'] == (lvl == 'yeni') and len(r['coach']['tips']) <= (2 if lvl == 'yeni' else 3), '%s: sade dil %s, öneri %d' % (lvl, r['simple'], len(r['coach']['tips'])))
    ok(any('artır' in t for t in r['coach']['tips']), '%s: üst tekrara ulaşınca kilo artır önerisi: %s' % (lvl, r['coach']['tips']))
    if lvl == 'yeni':
        ok(all(('+' not in t) and ('%' not in t) for t in r['coach']['tips']), 'yeni: sade dil (yüzde/artı işareti yok): %s' % r['coach']['tips'])
    ab(H, 'close')
print('\n'.join(notes + fails))
print('\nSONUÇ: %d geçti, %d kaldı' % (len(notes), len(fails)))
sys.exit(1 if fails else 0)
