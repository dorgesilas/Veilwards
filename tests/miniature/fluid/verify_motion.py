"""Check submitted geometry & action provenance at 40 ms. Compare the original audit windows."""
from check import *
import analysis as stage1
import csv, ast

# Use exactly the C03 matrix, minimum assignment, shaft and grip tests.
checks=Path('evidence/P-VIS-03-P02-C03/verify.py').read_text()
exec(checks.split('old,d=load')[0])
d={key:load(str(out/key)) for key in cases}
gap,peak=stats(d)
assert gap[0]>.19 and gap[1]>.14 and min(gap[2:])>.07 and gap[4]>.15 and peak[4]<=.10001
assert all(x<=y+1e-5 for x,y in zip(peak,[1.45,.16,.1,.08]))
counts=Counter()
for key,rs in d.items():
    stage1.baseline(rs)
    starts=set()
    hits={r['t']:r['hit'][0][2] for r in rs if r['hit']}
    counts['hits']+=len(hits)
    counts['plans']+=sum(r['plans'] for r in rs)
    counts['matches']+=sum(len(r['remaps']) for r in rs)-1  # exclude other squad at reset
    for i,r in enumerate(rs):
        prev=rs[max(i-1,0)]
        counts['ticks']+=1
        for event in r['remaps']:match(event)
        assert r['target'] is None or r['target'] in r['eligible']
        assert abs(dist(r['flag'][::2],prev['flag'][::2])-dist(r['root'][:2],prev['root'][:2]))<1e-7
        if prev['travel'] and not r['travel']:assert r['rechecked']
        for m in r['members']:
            assert not m['ground'] and hypot(*m['off'])<=1.45001
            assert abs(delta(yaw(m),m['heading']))<1e-5
            if m.get('facing'):assert m['facing'] in r['eligible']
            if not i:continue
            p=prev['members'][m['id']]
            v=m['visible']
            dt=r['t']-prev['t']
            speed=dist(v[:2],p['visible'][:2])/dt
            phase=(p['visible'][3]+(10*min(2.5,speed)*dt if speed>.14 else 0))%tau
            assert abs(phase-v[3])<.00001,(key,i)
            counts['gaits']+=1
            if m['committed']:
                counts['holds']+=1
                assert speed<1e-5 and r['t']<m['depart']
            if m.get('active') and not p.get('active'):
                pair=(m['armed'],m['id'])
                assert pair not in starts and hits[m['armed']] in r['eligible'] and m['armed']<=r['t']
                starts.add(pair)
            if abs(m['swing'])>1e-6:
                cue=m['cue']
                assert not cue[2] and hits[cue[0]]==cue[3] and cue[0]<=r['t']
                if not m.get('active'):assert abs(m['swing'])<min(abs(p['swing']),.02)
                if m['swing']>.12:
                    x,z=next(e[1:3] for e in r['sim'][-1] if e[0]==cue[3])
                    assert cos(yaw(m)-atan2(x-pos(m)[0],z-pos(m)[1]))>.97
        for hit in r['hit']:
            assert r['observed']==[r['t'],hit[2],'stab',2]
            alive=hit[2] in r['eligible']
            counts['live']+=alive
            counts['translated']+=alive and r['root'][:2]!=prev['root'][:2]
            peaks=[(j,m['id']) for j,q in enumerate(rs[i:i+23],i) for m in q['members']
                   if m['swing']>.8 and m['cue'][0]==r['t'] and m['cue'][3]==hit[2]
                   and (key.startswith('vanguard') or m['visible'][5]>.95)]
            assert alive==bool(peaks),(key,i,peaks)
            counts['represented']+=bool(peaks)
            print(key,i,'action',hit[0],'target',hit[2],'peak frames (tick,id)',peaks)
    counts['starts']+=len(starts)
    assert not rs[-1]['travel'] and rs[-1]['formed']
    assert all(dist(m['off'],m['home'])<1e-6 and not m['visible'][4] and not m.get('armed')
               and not m['swing'] for m in rs[-1]['members'])
    print(key,'end',rs[-1]['travel'],rs[-1]['formed'],max(dist(m['off'],m['home']) for m in rs[-1]['members']))
print(counts)
for role,i in [('vanguard',89),('lancer',78)]:
    seq=d[role+'-late']
    assert any(m['committed'] for m in seq[i+8]['members'])
    assert any(not m['committed'] and m['phaseSpeed']>.2 for m in seq[i+8]['members'])
    print(role,'late',[(m['id'],m['committed'],round(m['phaseSpeed'],3)) for m in seq[i+8]['members']])
# The lead is now 3, not the old 0. Measure the actual blade.
assert d['vanguard-late'][96]['members'][3]['swing']>.8
exec(checks[checks.index('# Grip-relative'):checks.index("for key in ['vanguard-pass'")].replace("['members'][0]", "['members'][3]"))

def depth(rows,j):
    z=[r['members'][j]['off'][1] for r in rows]
    runs=[]
    for i in range(52,135):
        dz=z[i]-z[i-1]
        if abs(dz)<.004:continue
        if not runs or runs[-1][2]*dz<0:runs.append([i,i,dz])
        else:runs[-1][1]=i;runs[-1][2]+=dz
    legs=[r for r in runs if abs(r[2])>=.1]
    return sum(b[2]*a[2]<0 and b[0]-a[1]<=12 for a,b in zip(legs,legs[1:])),round(sum(abs(z[i]-z[i-1]) for i in range(66,134)),5)

with (out/'turns.csv').open('w') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow('case tick rootDegrees progress rootDistance fitDegrees rmsResidual rmsTravel explained concentration yaw0 yaw1 yaw2 yaw3 yaw4'.split())
    for role in ['vanguard','lancer']:
        for name in ('jog','pocket','edge','rest45','march45','rest180','reverse','combat','quarter','march90','small','rapid','oblique'):
            key=role+'-'+name
            for v,rs in [('C03',stage1.load(key)),('C04',d[key])]:
                k=v+'-'+key
                if name=='jog':
                    scores=[depth(rs,j) for j in range(5)]
                    print(k,'reversals/local z',scores)
                    if v=='C04':assert all(n<=1 and dz<.3 for n,dz in scores[:3])
                elif name in ('pocket','edge'):
                    sl=rs[72:370] if name=='pocket' else rs[69:325]
                    print(k,'contact runs',[(a,len(list(b))) for a,b in itertools.groupby(map(stage1.which,sl))])
                    if name=='pocket' and v=='C04':assert all(stage1.which(r)=='34' for r in sl)
                else:
                    start=1 if name.startswith('rest') else next(i for i,r in enumerate(rs) if i>1 and r['cmd'])
                    stage1.pivot(k,rs,start,start+19,w)
assert counts['plans']<607 and counts['matches']<366
with (out/'turns.csv').open() as f:
    turns=list(csv.DictReader(f))
for role in ['vanguard','lancer']:
    for name,last in [('rest45',9),('march45',37)]:
        key='C04-'+role+'-'+name
        pause=[r for r in turns if r['case']==key and int(r['tick'])<=last]
        assert pause and max(float(r['rmsTravel']) for r in pause)<.1
        assert all(float(r['rootDistance'])==0 for r in pause)
        assert not any(r['remaps'] for r in d[role+'-'+name][1:last+1])
for clock in ('40','20','variable'):
    records=[ast.literal_eval(line.split(' ',2)[2]) for line in (out/(clock+'.log')).read_text().splitlines()[1:]]
    assert len(records)==54
    print(clock,{k:fn(r[k] for r in records) for fn,keys in [(sum,'n live moving strong plans matches blocked holds'),(min,'gap peer'),(max,'leash jump end')] for k in keys.split()})
    assert all(not r['miss'] and not r['blocked'] and r['gap']>.19 and r['peer']>.14 and r['leash']<=1.45 for r in records)
