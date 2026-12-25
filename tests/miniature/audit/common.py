"""Stage 1. Read the published HTML, never build or write a game."""
from pathlib import Path
import sys,json,hashlib,gzip
from playwright.sync_api import sync_playwright
from contextlib import contextmanager
sys.path.insert(0,'tests/miniature/organic')
import run as base
lab=base.lab
out=Path('evidence/P-VIS-03-P02-C04-I01')
out.mkdir(exist_ok=True,parents=True)
html=next(Path('artifacts/P-VIS-03-P02-C03').glob('*.html')).read_bytes()
assert len(html)==2596118 and hashlib.sha256(html).hexdigest()=='08d2c0e9ba5b497d217d8fca8edccd76ca0d4ab63dbef363cef7046c93a405d0'
html=html.decode()
@contextmanager
def browser():
    with sync_playwright() as pw:
        lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        print('Chromium',lab.browser.version,flush=True)
        yield lab.browser
        lab.browser.close()
        assert not lab.errors,lab.errors

cases={}
for role,x in [('vanguard',7),('lancer',10)]:
    pre=base.cases[role+'-late'][:1]
    place=f'dummy({x},8);marchTo(7)'
    def go(a,b):return base.go(x+a,b)
    stay=[(place,71)]
    for n in [23,25,22,24,25,21]:
        stay.extend([(go(0,6),n),(go(0,7),n+6)])
    exit=[(place,68)]
    for n in [39,35,42]:
        exit.extend([(go(0,5),n),(go(0,7),47)])
    away=[(go(0,3),180)]
    for case,seq in {
        'inside':stay+away,
        'edge':exit+away,
        'jog':[(place,65),(go(1,7),15),(go(0,7),7),(go(-1,7),17),(go(0,7),14),
               (go(1,7),27),(go(0,6),12),(go(0,7),24),(go(1,7),12),(go(-1,7),19)]+away,
        'combat':[(place,74),(go(-3,7),16),(go(0,7),9),(go(0,4),16),(go(1,7),15)]+away,
        'rest180':[(go(0,2),158)],'rest45':[(go(-3,8),173)],
        'march45':[(go(0,11),28),(go(-3,9),185)],
        'shallow':[(go(0,11),33),(go(-2,11),200)],
        'rapid':[(go(0,11),35),(go(0,2),9),(go(0,11),6),(go(0,3),10),(go(0,10),193)],
        'stop':[(go(0,11),46),("miniatureOrder({type:'hold'})",95)],
        'choke':[(go(0,7),110),(go(5 if x==7 else -5,7),245)],
        'near':[(go(5 if x==7 else -5,6),193),(go(0,6),215)],
        'kill':[('vulnerable(true);attackLane()',181),('vulnerable(false);marchTo(3)',184)],
        'switch':[(f'dummy({x},8);dummy({x+1},8);marchTo(7)',60),('attackDummy(state.enemies[1])',46),
                  ('attackDummy(state.enemies[0])',55)]+away,
    }.items():
        if case=='choke':first=[(pre[0][0].replace('()','(true)')+";applyStageMap('nav-lab-choke');invalidateNavigationCache()",1)]
        else:first=pre
        cases[role+'-'+case]=first+seq
    for case in ['late','early','reverse','quarter','right','oblique','pass','ridge','repeat']:
        k=role+'-'+case
        cases[k]=base.cases[k]

# A return to the same rounded tile can cancel the route. Use the tile
# beyond the dummy to ask for an actual change of direction in the pocket.
for role,x in [('vanguard',7),('lancer',10)]:
    start=cases[role+'-inside'][:2]
    for label,pairs in [('pocket',[(25,25),(26,26),(24,24),(26,26),(23,23),(25,25)]),
                        ('feint',[(21,7),(9,10),(8,11),(11,7),(9,8),(12,10)])]:
        steps=start.copy()
        for back,forward in pairs:
            steps.extend([(base.go(x,6),back),(base.go(x,9),forward)])
        cases[role+'-'+label]=steps+[(base.go(x,3),194)]
for role,x in [('vanguard',7),('lancer',10)]:
    first=cases[role+'-late'][:1]
    cases[role+'-small']=first+[(base.go(x-3,8),4),(base.go(x,11),184)]
    cases[role+'-march90']=first+[(base.go(x,11),27),(base.go(x-3,6),185)]
