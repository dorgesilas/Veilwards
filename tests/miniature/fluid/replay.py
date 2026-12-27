"""Pair unmodified published C03 and built C04 with the same Training inputs."""
import sys, json, gzip, hashlib
from pathlib import Path
sys.path.insert(0,'tests/miniature/audit')
from common import base, lab, cases, browser, html as old

out=Path('evidence/P-VIS-03-P02-C04')
out.mkdir(exist_ok=True,parents=True)
new=next(Path('dist').glob('*C04_Fluid_Formation*')).read_text()
clocks={'40':[40],'20':[20,20],'mixed':[9,31,27,13,16,24,33,7]}
extra="""
const detailed=trace, planner=planOccupation;
let count=0;
planOccupation=(...args)=>{
 if(args[0].type===chosenRole)count++;
 return planner(...args);
};
trace=cmd=>{
 const r=detailed(cmd),g=individualVisuals.get(liveRole(chosenRole).id);
 r.plan=count; count=0;
 r.rest=g.resting;
 for(const m of r.members){
  const p=g.members.get(m.id);
  m.velocity=[p.vx,p.vz,p.velocity];
  m.destination=g.resting===undefined?m.destination:g.target?m.goal:m.home;
  m.rank=p.spearRank;
 }
 return r;
}
"""
def script(clock):
    code=base.script()
    # Command boundaries remain multiples of 40 ms. Render both substeps.
    code=code.replace('const rows=[];',f'const rows=[],clock={clocks[clock]};let f=0;')
    code=code.replace('if(rows.length)miniatureStep(.04);', '''
   if(rows.length){
    miniatureStep(clock[f++%clock.length]/1000);
    if(clock.length>1){
     rows.push(trace(i?'':cmd));
     miniatureStep(clock[f++%clock.length]/1000);
    }
   }''').replace("const frame=trace(i?'':cmd);","const frame=trace(i||rows.length&&clock.length>1?'':cmd);")
    code=code.replace("m.phase!==again", "JSON.stringify(m.root)!==JSON.stringify(again.members[k].root)||m.phase!==again")
    return code+extra

fields='t cmd root travel hit sim eligible observed target'.split()
def replay(clock,keys):
    folder=out/clock
    folder.mkdir(exist_ok=True)
    pages=[lab.open_page(source,(960,640),script=script(clock)) for source in [old,new]]
    total=0
    for key,steps in cases.items():
        if keys and key.split('-')[1] not in keys:continue
        code='JSON.stringify(runSteps('+json.dumps(steps)+'))'
        raw=[js(code) for p,js in pages]
        before,after=map(json.loads,raw)
        assert len(before)==len(after)==(sum(n for c,n in steps)-1)*(1 if clock=='40' else 2)+1
        for i,(a,b) in enumerate(zip(before,after)):
            for field in fields:assert a[field]==b[field],(key,i,field,a[field],b[field])
        total+=len(after)
        for suffix,data in zip(['-old',''],raw):
            with gzip.GzipFile(folder/(key+suffix+'.json.gz'),'wb',mtime=0,compresslevel=2) as f:f.write(data.encode())
        print(clock,key,len(after),'matched',*[hashlib.sha256(data.encode()).hexdigest()[:16] for data in raw],flush=True)
    print(clock,total,'paired samples')
    for p,js in pages:p.close()

if __name__=='__main__':
    with browser():
        for clock in ([sys.argv[1]] if sys.argv[1:] else clocks):replay(clock,sys.argv[2:])
