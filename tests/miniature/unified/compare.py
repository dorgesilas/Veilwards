import json, math
from pathlib import Path
out = Path('evidence/P-VIS-03-P03-C05')
def pair(suffix):
    return [json.loads(Path(f'dist/{tag}-{suffix}.json').read_text()) for tag in ('P03-C04','focused5')]
for name in ('motion','rows'):
    a,b=pair(name)
    assert len(a)==84 and a==b
print('84 motion scenarios exact',sum(len(r[3]) for r in a),'frames')
a,b=pair('drills')
assert len(a)==len(b)==45
for x,y in zip(a,b):
    assert x['digest']==y['digest'] and x['actions']==y['actions']
    if x['role']!='archer': assert x['hash']==y['hash']
print('45 drills matched, 30 melee pose hashes identical')
a,b=pair('archer')
assert len(a)==len(b)==39
for x,y in zip(a,b):
    for k in ('hash','orders','paths','cues'):assert x[2][k]==y[2][k]
print('39 Archer trials, releases',*[sum(len(x[2]['releases']) for x in rows) for rows in (a,b)],'max seam',max(y[2]['err'] for y in b))
lines=list(map(json.loads,Path('dist/heals.jsonl').read_text().splitlines()))
assert len(lines)==78
for x,y in zip(lines[:39],lines[39:]):
    assert x['heals']==y['heals']
    assert all(l[:4]+l[7:] in [p[:4]+p[7:] for p in x['lines']] for l in y['lines'])
print('39 heal trials, lines',*[sum(len(x['lines']) for x in rows) for rows in (lines[:39],lines[39:])],'max palm error',max(x['gap'] for x in lines[39:]))
for clock in (40,20,9):
    data=json.loads((out/f'focused5{clock}.json').read_text())
    assert all(ok==(d<=r) for *_,d,r,ok in data['decisions'])
    started={}
    for sc,role,t,action,target,slot,phase,x,z,d,r,ok in data['decisions']:
        key=(sc,role,action,target,slot)
        if phase=='start':
            assert key not in started
            started[key]=0 if ok else None
        else:
            assert started[key] is not None
            started[key]+=1
            assert started[key]<=(3 if role=='healer' else 1)
    for o in data['observations']:
        if o['scenario'] not in ['boundary','eighty']:continue
        f=o['frames']
        x=4 if o['role4']=='archer' else 8
        radius=max(math.hypot(i[1]-x,i[2]-5) for row in f for i in row[1])
        gap=min(math.dist(i[1:3],j[1:3]) for row in f for i in row[1] for j in row[1] if i!=j)
        assert radius<=1.35 and gap>=.28 and o['releases']>0
        print(clock,o['role4'],o['scenario'],'peak radius',round(radius,4),'min gap',round(gap,4),'emissions',o['releases'])
stress=list(map(json.loads,(out/'stress.jsonl').read_text().splitlines()))
assert len(stress)==40
for r in stress:
    assert r['visible']==r['bodies']==200 and not any([r['paths'],r['stats']['drops'],r['stats']['bowDrops']])
for i in range(10):
    v=stress[i::10]
    assert all(r['tris']==v[0]['tris'] and r['calls']==v[0]['calls'] for r in v)
    print(v[0]['kind'],v[0]['mode'],'CPU',*[r['cpu'] for r in v],'frame',*[r['frame'] for r in v])
v=[r for r in stress if r['tag']=='P03-C05']
print('peak heap',max(max(r['heap']) for r in v),'peak post GC',max(r['heap'][-1] for r in v))
print('peaks',[(k,max(r[k] for r in v)) for k in ['arrows','up','down','simul','pending']])
