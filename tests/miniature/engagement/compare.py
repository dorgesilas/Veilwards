import json
from pathlib import Path
D=Path('evidence/P-VIS-03-P03-C06')
def pair(k):
    return [json.loads(Path(f'dist/focused{i}-{k}.json').read_text()) for i in (5,6)]
for k in ('motion','rows'):
    a,b=pair(k)
    assert a==b and len(a)==84
print('84 motion trials exact',sum(len(row[3]) for row in a),'frames')
a,b=pair('drills')
assert len(a)==len(b)==45
for x,y in zip(a,b):
    for key in ('digest','actions','shots'):assert x[key]==y[key]
    if x['role']!='archer':assert x==y
print('45 drill digests, actions and shots matched. 30 melee poses exact')
a,b=pair('archer')
assert len(a)==len(b)==39
for x,y in zip(a,b):
    for k in ('hash','orders','paths','cues','releases','interrupt'):assert x[2][k]==y[2][k]
print('39 Archer trials exact cues and releases',sum(len(x[2]['releases']) for x in b))
f=list(Path('dist').glob('focused6-*[0-9].json'))
assert len(f)==39
for p in f:assert p.read_bytes()==Path(str(p).replace('focused6','focused5')).read_bytes()
lines=list(map(json.loads,(D/'heals.jsonl').read_text().splitlines()))
assert len(lines)==78
for x,y in zip(lines[:39],lines[39:]):
    assert x['heals']==y['heals']
    assert [l[:4]+l[7:] for l in x['lines']]==[l[:4]+l[7:] for l in y['lines']]
print('39 heals exact',sum(len(x['lines']) for x in lines[39:]),'pairs, max palm error',max(x['gap'] for x in lines[39:]))
for clock in [40,20,9]:
    data=json.loads((D/f'focused6{clock}.json').read_text())
    started={}
    for sc,role,t,action,target,slot,phase,x,z,d,r,ok in data['decisions']:
        key=sc,role,action,target,slot
        assert ok==(d<=r)
        if phase=='start':
            assert key not in started
            started[key]=0 if ok else None
        else:
            started[key]+=1
            assert started[key]<=(3 if role=='healer' else 1)
    for o in data['observations']:
        if o['scenario'] in ['boundary','eighty','in','wall']:
            assert o['releases']>0
            print(clock,o['role4'],o['scenario'],o['releases'],'emitted',o['stats']['bowRange']+o['stats']['lineRange'],'suppressed')
assert Path('dist/P03-C05-auth.json').read_bytes()==Path('dist/P03-C06-auth.json').read_bytes()
for r in json.loads((D/'P03-C06-park.json').read_text()):
    assert not r['outsideClaims'] and not r['advance']
    assert all(not m[3] for ms,z,az,d,inrange,hp,poses,n in r['frames'] if not inrange for m in poses)
    emitted=[g for g in r['gates'] if g[4]=='emit' and g[-1]]
    assert any(g[0]>14 for g in emitted)
    print('park',r['role'],r['clock'][0],'first emission',round(emitted[0][0],3),'total',len(emitted))
stress=list(map(json.loads,(D/'stress.jsonl').read_text().splitlines()))
assert len(stress)==24
for i in range(6):
    v=stress[i::6]
    for r in v:
        assert r['visible']==r['bodies']==200 and not any([r['paths'],r['stats']['drops'],r['stats']['bowDrops']])
        assert r['calls']==v[0]['calls'] and r['tris']==v[0]['tris']
        if r['mode']=='outside':assert bool(r['claims'])==(r['tag']=='P03-C05')
    print(r['kind'],r['mode'],r['calls'][0],r['tris'][0],'CPU',*[row['cpu'] for row in v],'claims',*[row['claims'] for row in v])
