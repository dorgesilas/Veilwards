"""Paired clock replays. Read archived C03 ticks or replay the exact artifact at another rate."""
from pathlib import Path
import sys,json,gzip,math,itertools
sys.path.insert(0,'tests/miniature/audit')
import common as audit
from common import lab,base,cases,browser
out=Path('evidence/P-VIS-03-P02-C04')
out.mkdir(exist_ok=True)
lab.OUT=out
source=next(Path('dist').glob('*C04_Fluid*')).read_text()

observe="""
let calls=0;
const oldPlan=planOccupation;
planOccupation=(...args)=>{if(args[0].type===chosenRole)calls++;return oldPlan(...args)};
const readTick=trace;
trace=cmd=>{
 calls=0;
 const f=readTick(cmd),g=individualVisuals.get(liveRole(chosenRole).id);
 f.plans=calls;f.formed=g.formed;
 for(const m of f.members){
  const p=g.members.get(m.id);
  m.velocity=[p.vx,p.vz];
 }
 return f;
};
"""

def run(js,key,clock):
    steps=cases[key]
    if clock!='40':
        steps=[(cmd,n*2 if i else n) for i,(cmd,n) in enumerate(steps)]
    return json.loads(js('JSON.stringify(runSteps('+json.dumps(steps)+'))'))

def record(clock,subset):
    src=base.script()+observe
    if clock!='40':
        dt='.02' if clock=='20' else '(rows.length%2?.012:.028)'
        src=src.replace('miniatureStep(.04)','miniatureStep('+dt+')')
    page,js=lab.open_page(source,(960,640),script=src)
    if clock!='40':ref,compare=lab.open_page(audit.html,(960,640),script=src)
    for key in cases:
        if subset and key.split('-')[1] not in subset:continue
        rows=run(js,key,clock)
        old=json.load(gzip.open(audit.out/(key+'.json.gz'))) if clock=='40' else run(compare,key,clock)
        assert len(rows)==len(old)
        for i,(a,b) in enumerate(zip(old,rows)):
            for field in ['root','t','cmd','sim','hit','observed','eligible','target','flag']:
                assert a[field]==b[field],(key,i,field,a[field],b[field])
        if clock=='40':
            with gzip.GzipFile(out/(key+'.json.gz'),'wb',mtime=0,compresslevel=3) as f:
                f.write(json.dumps(rows,separators=(',',':')).encode())
        print(clock,key,metrics(key,rows),flush=True)
    page.close()
    if clock!='40':ref.close()

def xy(m):return m['root'][12:15:2]
def metrics(key,rows):
    from math import dist
    gap=peer=10;leash=jump=blocked=0;live=strong=moving=holds=0;miss=[]
    for i,r in enumerate(rows):
        if r['hit'] and r['hit'][0][2] in r['eligible']:
            live+=1
            moving+=r['root'][:2]!=rows[i-1]['root'][:2]
            if any(m['swing']>.8 and m['cue'][0]==r['t'] and m['cue'][3]==r['hit'][0][2] and
               (key.startswith('vanguard') or m['visible'][5]>.95) for q in rows[i:i+45] for m in q['members']):strong+=1
            else:miss.append(i)
        for j,m in enumerate(r['members']):
            w=xy(m)
            gap=min(gap,*(dist(w,xy(p)) for p in r['members'] if p!=m))
            peer=min(peer,*(dist(w,p) for p in r['peer']))
            blocked+=m['ground'];holds+=m['committed']
            leash=max(leash,dist(w,r['root'][:2]))
            if i:jump=max(jump,dist(w,xy(rows[i-1]['members'][j])))
    final=max(dist(m['off'],m['home']) for m in rows[-1]['members'])
    return dict(n=len(rows),live=live,moving=moving,strong=strong,miss=miss,plans=sum(r['plans'] for r in rows),
        matches=sum(len(r['remaps']) for r in rows)-1,gap=round(gap,5),peer=round(peer,5),blocked=blocked,holds=holds,
        leash=round(leash,5),jump=round(jump,5),end=round(final,5))
if __name__=='__main__':
    with browser():record(sys.argv[1],sys.argv[2:])
