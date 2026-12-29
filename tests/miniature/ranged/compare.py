"""Require paired authority and all inherited melee poses. Run after check and film."""
from pathlib import Path
import json, math

out = Path('evidence/P-VIS-03-P03-C04')
def pair(name):
    return [json.loads(Path(f'dist/P03-C0{i}{name}.json').read_text()) for i in (3,4)]

a,b=pair('-rows')
assert len(a)==len(b)==84
for x,y in zip(a,b):
    assert x[:3]==y[:3] and [r[:8] for r in x[3]]==[r[:8] for r in y[3]]
    if x[0]!='healer': assert x==y
print('84 paired motion traces',sum(len(x[3]) for x in a),'frames')
for x,y in zip(*pair('-motion')):
    for m,n in zip(x['orders'],y['orders']):
        if x['role']=='healer':
            for k in ('body','body01'):
                m.pop(k);n.pop(k)
    assert x==y
a,b=pair('-drills')
assert len(a)==len(b)==45
for x,y in zip(a,b):
    assert x['digest']==y['digest'] and x['actions']==y['actions']
    assert x['hash']==y['hash']
    assert all(r in x['shots'] for r in y['shots'])
print('45 drill hashes and actions, 30 melee replays exact')
a,b=pair('-archer')
assert len(a)==len(b)==39
for x,y in zip(a,b):
    for k in ('hash','orders','cues','paths'):assert x[2][k]==y[2][k]
    assert all(r in x[2]['releases'] for r in y[2]['releases'])
print('Archer releases',*[sum(len(x[2]['releases']) for x in rows) for rows in (a,b)])
print('Max bow seam',max(x[2]['err'] for x in b))
files=list(Path('dist').glob('P03-C04-*[0-9].json'))
assert len(files)==39
for f in files:assert f.read_bytes()==Path(str(f).replace('C04','C03')).read_bytes()
lines=list(map(json.loads,Path('dist/heals.jsonl').read_text().splitlines()[-78:]))
for x,y in zip(lines[:39],lines[39:]):
    assert x['starts']==y['starts']
    assert [p[:4]+p[7:] for p in x['lines']]==[p[:4]+p[7:] for p in y['lines']]
print('39 paired heals, starts, line pairs, cancellations, peak hand error',
      sum(len(x['starts']) for x in lines[39:]),sum(len(x['lines']) for x in lines[39:]),
      sum(x['stats']['cancelled'] for x in lines[39:]),max(x['gap'] for x in lines[39:]))
a,b=pair('-boundary')
assert a==b
print('Boundary paired rows',len(a))
view=json.loads((out/'P03-C04.json').read_text())
for r in view['observations']:
    if r['scenario']!='boundary':continue
    assert r['frames'][-1][1]==r['frames'][-4][1]
    points=[f[1] for f in r['frames']]
    center=4 if r['role4']=='archer' else 8
    extent=max(math.hypot(x-center,z-5) for frame in points for _,x,z,d in frame)
    gap=min(math.dist(p[1:3],q[1:3]) for frame in points for p in frame for q in frame if p!=q)
    assert extent<=.85 and gap>=.27999
    print(r['role4'],'extent, spacing',extent,gap)
a,b=pair('arrival')
c,d=pair('vanguard')
assert c==d and [x[:5] for x in a]==[x[:5] for x in b]
(out/'arrival.json').write_text(json.dumps(dict(C03=a,C04=b,Vanguard=d),separators=(',',':')))
for rows in [a,b,d]:
    i=next(i for i,row in enumerate(rows) if i>2 and not row[4])
    print('Arrival, follower axial travel after stop, end of first leg',rows[i][0],rows[119][7]-rows[i][7])
