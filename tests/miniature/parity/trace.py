import sys, gzip, json
from pathlib import Path
sys.path.insert(0,str(Path('tests/miniature/slim').resolve()))
import browser as lab
from playwright.sync_api import sync_playwright

OUT=Path('evidence/P-VIS-03-P02-C02')
OUT.mkdir(parents=True,exist_ok=True)
scenarios={}
for role in ['vanguard','lancer']:
    reset=f"chosenRole='{role}';resetMiniatures()"
    start=[(reset,1),('attackLane()',50 if role=='vanguard' else 40)]
    scenarios[role]=start+[('marchTo(3)',205)]
    scenarios[role+'-turn']=[(reset,1),('marchTo(11)',38),('marchTo(2)',18),("miniatureOrder({type:'move',x:5,z:7})",240)]
    scenarios[role+'-ridge']=[(reset.replace('()','(true)'),1),('marchTo(11)',180),("testDamage(chosenRole,'50')",25)]
scenarios['early']=[("chosenRole='vanguard';resetMiniatures()",1),('attackLane()',46),('marchTo(4)',8),('marchTo(11)',5),('marchTo(3)',160)]
scenarios['repeat']=[("chosenRole='vanguard';resetMiniatures()",1),('attackLane()',100),('marchTo(4)',5),('attackDummy(state.enemies[1])',35),('marchTo(3)',205)]
scenarios['right']=[("chosenRole='vanguard';resetMiniatures()",1),('attackLane()',52),("miniatureOrder({type:'move',x:3,z:7})",180)]
scenarios['arrival']=[("chosenRole='vanguard';resetMiniatures()",1),('marchTo(11)',145),('marchTo(2)',245)]
scenarios['lane']=[("chosenRole='lancer';resetMiniatures()",1),('attackLane()',86),('marchTo(4)',110)]
scenarios['choke']=[("chosenRole='vanguard';resetMiniatures(true);applyStageMap('nav-lab-choke');invalidateNavigationCache()",1),
                    ("miniatureOrder({type:'move',x:7,z:7})",110),
                    ("miniatureOrder({type:'move',x:12,z:7})",200)]
with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for name in sys.argv[1:]:
        html=lab.c02 if name=='accepted' else lab.slim if name=='slim' else next(Path('dist').glob('*Animation_Parity*')).read_text()
        page,js=lab.open_page(html,(800,500),script=Path(__file__).with_suffix('.js').read_text())
        data={'config':js('[individualAnimationMode,usesContinuousAnimation(),usesUnifiedRecoveryAnimation(),usesMovementContinuityAnimation(),infantryEnabled,infantryChoice,formationSpears,finalSoldiers,scaledSoldiers,vanguardCarry,useMeleeLanes(state.squads[0]),individualSequenceStrength]')}
        print(name,data['config'],flush=True)
        for key,steps in scenarios.items():
            data[key]=json.loads(js('JSON.stringify(runSteps('+json.dumps(steps)+'))'))
            assert all(m['root'] and m['weapon'] for r in data[key] for m in r['members'])
        with gzip.open(OUT/(name+'.json.gz'),'wt') as f:
            json.dump(data,f,separators=(',',':'))
        page.close()
    assert not lab.errors,lab.errors
    lab.browser.close()
