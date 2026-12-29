"""Independent invariants from paired C06/C07 logs. Run from delivery root."""
import json,ast
from pathlib import Path
D=Path('evidence/P-VIS-03-P03-C07')
def pair(k):
    return [json.loads(Path(f'dist/focused{i}-{k}.json').read_text()) for i in (6,7)]
a,b=pair('rows')
assert len(a)==len(b)==84
for x,y in zip(a,b):
    assert x[:3]==y[:3] and [r[:8] for r in x[3]]==[r[:8] for r in y[3]]
    if x[0]=='healer':assert x==y
    if x!=y:
        first=next(r for r,s in zip(x[3],y[3]) if r!=s)
        assert first[6]==0
print('Motion frames',sum(len(x[3]) for x in a),'exact pose trials',sum(x==y for x,y in zip(a,b)))
for x,y in zip(*pair('motion')):
    for r,s in zip(x['orders'],y['orders']):
        if r['a']['type']=='hold':
            for k in ('body','body01'):r.pop(k);s.pop(k)
    assert x==y
a,b=pair('drills')
assert len(a)==len(b)==45
for x,y in zip(a,b):
    for key in ('digest','actions'):assert x[key]==y[key]
    if x['shots']!=y['shots']:print('background shots',x['mode'],x['role'],x['clock'],len(x['shots']),len(y['shots']))
a,b=pair('archer')
assert len(a)==len(b)==39
for x,y in zip(a,b):
    for k in ('hash','orders','paths','cues','interrupt'):assert x[2][k]==y[2][k]
    if x[2]['releases']!=y[2]['releases']:print('participation',x[:2],len(x[2]['releases']),len(y[2]['releases']))
print('Archer releases',*[sum(len(x[2]['releases']) for x in rows) for rows in [a,b]])
f=list(Path('dist').glob('focused7-*[0-9].json'))
assert len(f)==39
for p in f:assert p.read_bytes()==Path(str(p).replace('focused7','focused6')).read_bytes()
lines=list(map(json.loads,(D/'heals.jsonl').read_text().splitlines()))
assert len(lines)==78
for x,y in zip(lines[:39],lines[39:]):
    assert x['heals']==y['heals']
    assert [l[:4]+l[7:] for l in x['lines']]==[l[:4]+l[7:] for l in y['lines']]
print('39 heals exact',sum(len(x['lines']) for x in lines[39:]),'pairs, max palm error',max(x['gap'] for x in lines[39:]))
for role in json.loads((D/'P03-C07-motion.json').read_text()):
    r=role['summary']
    assert r['maxAngle']<=37.5 and r['maxStep']<.16 and r['maxReturn']<=.85 and r['late']<.001 and r['expanded']>0
    print(r)
for n in [6,7]:
    for row in (D/f'guard{n}.log').read_text().splitlines():
        data=ast.literal_eval(row[row.index('{'):])
        assert data['peer']>.19 and data['weapon']>.07 and data['lowered']>.15 and data['boot']>.05
        assert data['step']<=.16 and data['ground']==0 and data['plant']<1e-6
    gaze=json.loads((D/f'P03-C0{n}-locks.json').read_text())
    print('lock switches',n,[m['switches'] for m in gaze['count7']])
    if n==7:assert all(not m['switches'] for m in gaze['count7'])
for clock in [40,20,9]:
    data=json.loads((D/f'focused7{clock}.json').read_text())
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
assert Path('dist/P03-C06-auth.json').read_bytes()==Path('dist/P03-C07-auth.json').read_bytes()
for r in json.loads((D/'P03-C07-park.json').read_text()):
    assert not r['outsideClaims'] and not r['advance']
    assert all(not m[3] for ms,z,az,d,inrange,hp,poses,n in r['frames'] if not inrange for m in poses)
    emitted=[g for g in r['gates'] if g[4]=='emit' and g[-1]]
    assert any(g[0]>14 for g in emitted)
    print('park',r['role'],r['clock'][0],'first emission',round(emitted[0][0],3),'total',len(emitted))
stress=list(map(json.loads,(D/'stress.jsonl').read_text().splitlines()))
assert len(stress)==68
for i in range(17):
    v=stress[i::17]
    for r in v:
        assert r['visible']==r['bodies']==200 and not any([r['paths'],r['stats']['drops'],r['stats']['bowDrops']])
        assert r['calls']==v[0]['calls'] and r['tris']==v[0]['tris'] and r['scans']==v[0]['scans']
    print(r['kind'],r['mode'],r['calls'][0],r['tris'][0],'CPU',*[row['cpu'] for row in v],'scans',r['scans'])
v=[r for r in stress if r['tag']=='P03-C07']
print('peak heap',max(max(r['heap']) for r in v),'post GC',max(r['heap'][-1] for r in v))
a,b=[json.loads((D/f'priority{n}.json').read_text()) for n in [6,7]]
assert a['events7']==b['events7'] and all(m[2]==1 for m in b['tie7']) and all(m[3]==0 for m in b['actual7'])
print('Real combat ledger entries',len(b['events7']),'tie preview 1 actual 0')
