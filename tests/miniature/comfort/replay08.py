import os, base64, gzip, hashlib, json, sys
from pathlib import Path
sys.path.insert(0,'tests/miniature/arrival')
from run_trial import HTML, browser, lab, schedules, cases, seed, replay, extra, probe, extraProbe, base, clocks
from compare import view, sweep

a=HTML.decode()
b=next(Path('dist').glob('*P02-C08*Solo.html')).read_text()
work=Path('dist/comfort')
work.mkdir(exist_ok=True,parents=True)
dst=Path('evidence/P-VIS-03-P02-C08/candidate')
dst.mkdir(exist_ok=True,parents=True)
observe="""
const basicRow=trace;
trace=c=>{
 const r=basicRow(c),s=liveRole(chosenRole),g=individualVisuals.get(s.id);
 for(const m of r.members){
  const h=g.members.get(m.id),p=miniatureHistory.get(s.id*8+m.id);
  m.anchor=h.anchored?[h.anchorX,h.anchorZ,!!h.standing]:null;
  m.lock=!!(h.contact||h.playCue||h.started||h.finishing||h.retracting||p.swing||p.ready||h.departAt>r.t||g.target);
  m.feet=m.boots.map(([x,y,z])=>[terrain(x,z),y-.057-terrain(x,z),blocked(Math.round(x),Math.round(z))]);
 }
 return r;
};
"""
def trials():
    drills=dict(schedules())
    for role,x in [('vanguard',7),('lancer',10)]:
        first=cases[role+'-rest45'][:1]
        diag=base.go(x-3,8)
        at=104 if x==7 else 97
        for label,(u,v) in dict(north=(0,-1),west=(-1,0),east=(1,0),nw=(-1,-1),ne=(1,-1),se=(1,1),sw=(-1,1)).items():
            drills[role+'-ambush'+label]=first+[(diag,at+90),(f'dummy({x-3+u},{8+v})',70)]
        for name,seq in dict(
          combatLoss=[(diag,at+90),(f'dummy({x-3},9)',3),("testDamage(chosenRole,'50')",100)],
          breakaway=[(diag,at+90),(f'dummy({x-3},9)',3),(base.go(x,4),240)],
          peelAttack=[(base.go(x,7),80),('placeTargets()',55),(base.go(x+2,6),170),(base.go(x,7),190)],
          holdTail=[(diag,at+49),("miniatureOrder({type:'hold'})",120)],
          fightTail=[(diag,at+48),(f'dummy({x-3},9)',140),('marchTo(2)',230)],
          lossTail=[(diag,at+49),("testDamage(chosenRole,'50')",110)],
          carryOrder=[(diag,at+1),(base.go(x,5),184)],
          jam=[(diag,at+110),(base.go(x,5),19),(base.go(x-4,9),10),("miniatureOrder({type:'hold'})",110)],
        ).items():drills[role+'-'+name]=first+seq
        for key in ('early','hold'):
            drills[role+'-stock'+key]=cases[role+'-'+key]
        loss=("testDamage(chosenRole,'50')",100)
        drills[role+'-lossFight']=first+[(diag,at+90),loss,(f'dummy({x-3},9)',100)]
        drills[role+'-lossLeave']=first+[(diag,at+90),loss,(base.go(x,5),230)]
    return dict(cases,**drills)
def path(clock,key,n):
    return work/f'{clock}-{key}-{n}.gz'
def load(clock,key):
    return [json.load(gzip.open(path(clock,key,n))) for n in (0,1)]
def capture(clock,only):
    script=seed+replay.script(clock)+extra+probe+extraProbe+observe
    with browser():
        use_saved=os.environ.get('C08_REUSE_A')=='1'
        pages=[lab.open_page(src,(640,480),script=script) for src in ([b] if use_saved else [a,b])]
        print('SHA-256',*[hashlib.sha256(src.encode()).hexdigest() for src in (a,b)],flush=True)
        for key,steps in trials().items():
            if only and key.split('-')[-1] not in only:continue
            for n,(p,js) in enumerate(pages,int(use_saved)):
                if use_saved:assert path(clock,key,0).exists()
                data=js('rng=51;pack(runSteps('+json.dumps(steps)+'))')
                path(clock,key,n).write_bytes(base64.b64decode(data))
            print(clock,key,flush=True)
        for p,_ in pages:p.close()
if __name__=='__main__':capture(sys.argv[1],sys.argv[2:])
