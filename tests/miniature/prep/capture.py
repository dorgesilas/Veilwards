"""At repo root, use pinned C05 schedules and unmodified viewer inspector."""
import sys,base64,zipfile
from pathlib import Path
pin=Path('dist/pinned/tests/miniature/momentum')
sys.path.insert(0,str(pin))
from trial import *
A=new
B=next(Path('dist').glob('*C06*html')).read_text()
assert hashlib.sha256(A.encode()).hexdigest()=="eaef9e38baa07349eb61c91d4d7935c5dbe0206cee49478ced25be86e6fd585c"
assert hashlib.sha256(B.encode()).hexdigest()=="df3a6f556733305da66753efcba4780d098e82c65458752ba1aca644ac43ecef"
out=Path('evidence/P-VIS-03-P02-C06')
out.mkdir(exist_ok=True,parents=True)
here=Path(__file__).parent
probe=(here/'record.js').read_text()
stock=set(cases)
for role,x in [('vanguard',7),('lancer',10)]:
    first=cases[role+'-reverse'][:1]
    for key,seq in {
        'left':[(base.go(x-2,2),183)],
        'rightward':[(base.go(x+2,2),183)],
        'hold':[('marchTo(2)',5),("miniatureOrder({type:'hold'})",75)],
        'rounded':[('marchTo(2)',4),(f'applyAction(liveRole(chosenRole).id,{{type:"move",x:{x},z:7}})',100)],
        'repeat180':[('marchTo(2)',56),('marchTo(11)',230)],
        'loss':[('marchTo(2)',4),("testDamage(chosenRole,'50')",200)],
        'rejectTurn':[('marchTo(2)',4),("if(applyAction(liveRole(chosenRole).id,{type:'move',x:1.5,z:2})!==false)throw Error('accepted')",191)]
    }.items():cases[role+'-'+key]=first+[('marchTo(11)',38)]+seq
    cases[role+'-mixed']=first+[(f'dummy({x},8);marchTo(11)',57 if x==7 else 45),('marchTo(2)',200)]
    cases[role+'-attackMove']=first+[(f"vulnerable(true);dummy({x},8);applyAction(liveRole(chosenRole).id,{{type:'tactical',mode:'attackMove',x:{x},z:11}})",260)]

    for sign,label in [(1,"East"),(-1,"West")]:
        for n,side in [(48 if x==7 else 44,"above"),(46 if x==7 else 42,"below")]:
            cases[role+"-"+side+label]=first+[(base.go(x+sign*4,9),n),(base.go(x+sign,2),210)]
def record(clock,keys):
    dst=Path('dist/sealed')/clock
    dst.mkdir(parents=True,exist_ok=True)
    script=seed+replay.script(clock)+extra+probe
    with browser():
        pages=[lab.open_page(src,(640,480),script=script) for src in [A,B]]
        for key,steps in cases.items():
            if keys and key not in keys:continue
            for i,(p,js) in enumerate(pages):
                enc=js('rng=51;pack(runSteps('+json.dumps(steps)+'))')
                (dst/(key+'AB'[i]+'.gz')).write_bytes(base64.b64decode(enc))
            print(clock,key,flush=True)
        for p,_ in pages:p.close()
if __name__=='__main__':
    args=sys.argv[1:]
    for clock in (args[:1] or clocks):record(clock,args[1:])
