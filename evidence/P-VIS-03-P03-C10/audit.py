"""Run from archive root after articulation/check.sh and WebGL captures."""
import ast, collections, gzip, json
from pathlib import Path

out = Path('evidence/P-VIS-03-P03-C10')
def frames(tag):
    return map(json.loads, open('dist/'+tag+'-recovery'))

def compare(a,b):
    counts=collections.Counter()
    actions=collections.Counter()
    changes=collections.Counter()
    for x,y in zip(frames(a),frames(b),strict=True):
        r,s=x.pop('rows'),y.pop('rows')
        assert x==y
        key=x['role'],x['mode'],x['clock']
        if key[1]=='rank':
            actions[key]+=len(x['attacks'])
        counts['frames']+=1
        for u,v in zip(r,s,strict=True):
            counts['poses']+=1
            for k in ('i','root','station','display','writer','id','variant','closed','cue','delay','end','phase','target','ready','input','swing','base'):
                assert u.get(k)==v.get(k),(b,key,x['ms'],u['i'],k)
            if any(u[k]!=v[k] for k in ('arms','local','weapon','grips')):
                assert v['writer'] in ('swordPose/protectBlade','settleShaft'),(key,x['ms'],u['writer'])
                changes[v['writer']]+=1
            if v['writer'].startswith('equip'):
                counts[v['writer']]+=1
    assert len(actions)==12 and min(actions.values())>=2
    print(b,dict(counts),'changed submissions',dict(changes))
    for tag in [a,b]:
        with gzip.open(out/(tag+'.jsonl.gz'),'rt') as f:
            saved=iter(map(json.loads,f))
            for row in frames(tag):
                if row['mode']!='rank':continue
                role=row['role']
                mixed=tag.startswith('mixed')
                start=2000 if mixed and role=='lancer' else 0
                if not start<=row['ms']<=start+1020:continue
                slots={'vanguard':[2 if mixed else 0,4],'lancer':[3,4]}.get(role,[4])
                row['rows']=[r for r in row['rows'] if r['i'] in slots]
                assert next(saved)==row,(tag,role,row['ms'])
            assert next(saved,None) is None
        print(tag,'archived matrices match replay')
for pair in [('mixed9','mixed10'),('P03-C09','P03-C10')]:
    compare(*pair)
for name in ['P03-C07','mixed10']:
    rows=(out/(name+'-guards.txt')).read_text().splitlines()
    assert len(rows)==8
    for line in rows:
        m=ast.literal_eval(line[line.index('{'):])
        assert m['peer']>.19 and m['weapon']>.07 and m['lowered']>.15 and m['boot']>.05
        assert m['step']<=.16 and m['ground']==0 and m['plant']<1e-6
    print(name,'8 swept guard drills passed')
def web(tag):
    return list(map(json.loads,(out/(tag+'-webgl.jsonl')).read_text().splitlines()))
old,new=web('P03-C09'),web('P03-C10')
assert len(old)==len(new)==52
for a,b in zip(old,new):
    for k in ('role','t','stage','yaw','wide','pose'):
        assert a[k]==b[k]
    for p in b['samples']:
        assert a['samples'][p][:2]==b['samples'][p][:2]
for role in ('vanguard','lancer','archer','healer'):
    for tag,series in [('C09',old),('C10',new)]:
        rows=[f for f in series if f['role']==role and not f['wide']]
        assert len(rows)==12
        hits={p:sum(f['samples'][p][2] for f in rows) for p in rows[0]['samples']}
        print(tag,role,'exact pixel totals',hits)
        if role=='vanguard':
            # The buckler occludes the left palm at both front angles.
            back=[f for f in map(json.loads,open(out/'shield.jsonl')) if f['tag']=='P03-'+tag]
            assert len(back)==3
            rear=[f['samples']['grip0'][2] for f in back]
            print(tag,'rear shield grip',rear)
            if tag=='C10':assert min(rear)>0
            hits['grip0']+=sum(rear)
        if tag=='C10':assert min(hits.values())>0
