"""Replay instrumented copies of the two actual HTML files. Run from repo root."""
from pathlib import Path
import sys, gzip, json, hashlib, lzma
sys.path.insert(0,'tests/miniature/fluid')
import replay
from replay import lab, browser, base, clocks

out=Path('evidence/P-VIS-03-P02-C05')
out.mkdir(exist_ok=True,parents=True)
raw=Path('dist/c05-raw')
old=replay.new
assert hashlib.sha256(old.encode()).hexdigest()=='45f3504225061234f4500344c806da5cdb6a71c54d0ce4b0bc4644fd501876eb'
new=next(Path('dist').glob('*C05_Mid*')).read_text()
cases=dict(replay.cases)
for role,x in [('vanguard',7),('lancer',10)]:
    start=cases[role+'-rapid'][:1]
    for name,seq in {
        'rest90':[(base.go(x-3,5),190)],
        'rest135':[(base.go(x-3,2),200)],
        'march135':[('marchTo(11)',27),(base.go(x-3,3),200)],
        'straight':[('marchTo(11)',205)],
        'spam':[('marchTo(11)',28)]+[('marchTo(2)',2),('marchTo(11)',2)]*12+[('marchTo(2)',190)],
        'reject':[('marchTo(11)',28),("if(applyAction(liveRole(chosenRole).id,{type:'move',x:1.5,z:2})!==false)throw Error('accepted')",177)]
    }.items():
        cases[role+'-'+name]=start+seq

seed="""let rng=1;Math.random=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296);"""
extra="""
const measure=trace;
trace=cmd=>{
 const s=liveRole(chosenRole),r=measure(cmd);
 r.route=s.route.map(w=>[w.x,w.z]);
 r.bounds=[s.range,effectiveMarchMaxSpeed(s),s.navHostileBlocked];
 r.targets=state.enemies.map(e=>[e.id,e.x,e.z,e.hp,dist(s,e)]);
 return r;
};
"""
def run(clock):
    folder=raw/clock
    folder.mkdir(exist_ok=True,parents=True)
    with browser() as br:
        code=seed+replay.script(clock)+extra
        pages=[lab.open_page(src,(960,640),script=code) for src in (old,new)]
        count=0
        for key,steps in cases.items():
            pair=[]
            for suffix,(p,js) in zip(('-old',''),pages):
                data=js('rng=51;JSON.stringify(runSteps('+json.dumps(steps)+'))')
                rows=json.loads(data)
                pair.append(rows)
                with gzip.GzipFile(folder/(key+suffix+'.json.gz'),'wb',mtime=0,compresslevel=1) as f:f.write(data.encode())
            a,b=pair
            assert a[0]==b[0] and len(a)==len(b)
            assert all(x['cmd']==y['cmd'] and x['t']==y['t'] for x,y in zip(a,b))
            if key.endswith(('straight','reject')):assert a==b
            count+=len(a)
            print(clock,key,len(a),count,flush=True)
        for p,js in pages:p.close()

def pack(clock):
    folder=raw/clock
    path=out/(clock+'.jsonl.xz')
    with lzma.open(path,'wb',preset=1) as f:
        for key in cases:
            for tag in ('-old',''):
                name=key+tag+'.json.gz'
                f.write(name.encode()+b'\t'+gzip.open(folder/name).read()+b'\n')
    with lzma.open(path,'rb') as f:
        for line in f:
            name,data=line.rstrip().split(b'\t',1)
            assert gzip.open(folder/name.decode()).read()==data
    print(path,path.stat().st_size,flush=True)

if __name__=='__main__':
    for clock in sys.argv[1:] or clocks:
        run(clock)
        pack(clock)
