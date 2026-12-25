"""Actual Training Ground, no injected actions, actors or time sources in gameplay."""
import sys, json, gzip, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path('tests/miniature/slim').resolve()))
import browser as lab

OUT=Path('evidence/P-VIS-03-P02-C03')
OUT.mkdir(parents=True,exist_ok=True)
lab.OUT=OUT
old=next(Path('artifacts/P-VIS-03-P02-C02').glob('*Parity*')).read_text()
assert hashlib.sha256(old.encode()).hexdigest()=='cba62826a5524d6bbcde46cc9f18e0ffc436e34a79f3e03460c96d63be760eee'
def current():
    return next(Path('dist').glob('*Organic_Formation*')).read_text()

def go(x,z):
    return "miniatureOrder({type:'move',x:%s,z:%s})"%(x,z)

cases={}
for role,x in [('vanguard',7),('lancer',10)]:
    first=f"chosenRole='{role}';resetMiniatures()"
    for name,steps in {
        'retreat':[('placeTargets();marchTo(7)',70),('marchTo(3)',175)],
        'late':[('placeTargets();marchTo(7)',59 if x==10 else 68),('marchTo(3)',180)],
        'early':[('attackLane()',50 if x==7 else 40),('marchTo(3)',176)],
        'pass':[(f"dummy({x+1},8);marchTo(12)",230)],
        'repeat':[('placeTargets();marchTo(7)',66),(go(x+1,7),54),(go(x,7),51),(go(x+1,7),48),('marchTo(3)',195)],
        'reverse':[('marchTo(11)',38),('marchTo(2)',200)],
        'right':[('marchTo(11)',36),(go(x-3,6),190)],
        "quarter":[("marchTo(7)",100),(go(x-3,7),195)],
        'oblique':[('marchTo(11)',30),('marchTo(2)',6),(go(x-3,10),6),('marchTo(3)',202)],
        'ridge':[('marchTo(11)',180),("testDamage(chosenRole,'50')",35)],
    }.items():
        cases[role+'-'+name]=[(first.replace('()','(true)') if name=='ridge' else first,1)]+steps
cases['retarget']=[("chosenRole='vanguard';resetMiniatures()",1),('attackLane()',100),('marchTo(4)',5),('attackDummy(state.enemies[1])',35),('marchTo(3)',220)]
cases['switch']=[("chosenRole='vanguard';resetMiniatures();dummy(7,8);dummy(8,8)",1),
 ('marchTo(7)',60),('attackDummy(state.enemies[1])',46),('attackDummy(state.enemies[0])',55),
 ("miniatureOrder({type:'hold'})",16),('marchTo(3)',190)]
cases['kill']=[("chosenRole='lancer';resetMiniatures();vulnerable(true)",1),("attackLane()",170),("vulnerable(false);marchTo(3)",170)]
cases['choke']=[("chosenRole='vanguard';resetMiniatures(true);applyStageMap('nav-lab-choke');invalidateNavigationCache()",1),(go(7,7),110),(go(12,7),210)]
cases['near']=[("chosenRole='vanguard';resetMiniatures()",1),(go(12,6),190),(go(7,6),210)]

def script():
    src=Path('tests/miniature/parity/trace.js').read_text()
    return src+Path(__file__).with_name('observe.js').read_text()

def record(name,html):
    page,js=lab.open_page(html,script=script())
    with gzip.open(OUT/(name+'.json.gz'),'wt',compresslevel=3) as f:
        f.write('{')
        for i,(key,steps) in enumerate(cases.items()):
            raw=js('JSON.stringify(runSteps('+json.dumps(steps)+'))')
            rows=json.loads(raw)
            print(name,key,'hits',[(j,round(r['root'][6],2),r['travel'],r['target'],r['hit'][0][:3]) for j,r in enumerate(rows) if r['hit']],flush=True)
            f.write((',' if i else '')+json.dumps(key)+':'+raw)
        f.write('}')
    page.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for name in sys.argv[1:]:
            record(name,old if name=='before' else current())
            assert not lab.errors,lab.errors
        lab.browser.close()
