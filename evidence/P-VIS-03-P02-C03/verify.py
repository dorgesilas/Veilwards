"""Run from this directory. Distances in tiles. Angles in radians."""
import json, gzip
from math import dist,hypot,sin,cos,atan2,tau
from itertools import combinations,permutations
from collections import Counter

def load(name):
    return json.load(gzip.open(name+'.json.gz'))

def pos(m):
    return m['root'][12:15:2]

def yaw(m):
    return atan2(m['root'][8],m['root'][10])

def delta(a,b):
    return atan2(sin(a-b),cos(a-b))

def match(event):
    c,s,*rows=event
    def cost(perm):
        return sum((x-rows[j][4]*c-rows[j][5]*s)**2+(z+rows[j][4]*s-rows[j][5]*c)**2
            for (_,_,x,z,_,_),j in zip(rows,perm))
    actual=[r[1] for r in rows]
    assert sorted(actual)==list(range(len(rows)))
    assert cost(actual)<=min(map(cost,permutations(actual)))+1e-9

def shaft(m,p,spear):
    w=m['weapon']
    x,y,z=p['root'][12:15]
    lo,hi=(-.168,.54) if spear else (.061,.306)
    if abs(w[5])>1e-8:
        a,b=sorted(((y-.01-w[13])/w[5],(y+.531-w[13])/w[5]))
        lo,hi=max(lo,a),min(hi,b)
    if lo>hi:return 10
    k=((x-w[12])*w[4]+(z-w[14])*w[6])/max(1e-10,w[4]**2+w[6]**2)
    k=max(lo,min(k,hi))
    return hypot(w[12]+k*w[4]-x,w[14]+k*w[6]-z)

def stats(d):
    gaps=[10]*5
    bound=[0]*5
    for key,rs in d.items():
        spear=key.startswith('lancer') or key=='kill'
        for i,r in enumerate(rs):
            for m in r['members']:
                x=pos(m)
                gaps[1]=min(gaps[1],*(dist(x,p) for p in r['peer']))
                for p in r['members']:
                    if m==p:continue
                    gaps[0]=min(gaps[0],dist(x,pos(p)))
                    j=2+int(spear)
                    gap=shaft(m,p,spear)
                    gaps[j]=min(gaps[j],gap)
                    if spear and m['visible'][5]>.99:gaps[4]=min(gaps[4],gap)
                bound[0]=max(bound[0],dist(x,r['root'][:2]))
                bound[1]=max(bound[1],.04*m['phaseSpeed'])
                if i:
                    prev=rs[i-1]
                    bound[2]=max(bound[2],dist(r['flag'][::2],prev['flag'][::2]))
                    bound[3]=max(bound[3],abs(r['flag'][1]-prev['flag'][1]))
                    bound[4]=max(bound[4],dist(m['visible'][:2],prev['members'][m['id']]['visible'][:2]))
    print('min gap own/other/sword/spear/lowered',gaps,'max leash/step/poleXZ/poleY/baseStep',bound)
    return gaps,bound

old,d=load('before'),load('after')
assert old.keys()==d.keys()
stats(old)
gap,peak=stats(d)
assert gap[0]>.19 and gap[1]>.14 and min(gap[2:])>.07 and gap[4]>.15 and peak[4]<=.10001
assert all(x<=y+1e-5 for x,y in zip(peak,[1.45,.16,.1,.08]))
counts=Counter()
for key,rs in d.items():
    baseline=old[key]
    assert len(rs)==len(baseline)
    spear=key.startswith('lancer') or key=='kill'
    starts=set()
    for i,(r,b) in enumerate(zip(rs,baseline)):
        counts['frames']+=1
        for field in ['t','cmd','root','hit','sim','flag']:
            assert r[field]==b[field],(key,i,field)
        counts['rechecks']+=bool(r.get('rechecked'))
        if i:
            prev=rs[i-1]
            assert abs(dist(r['flag'][::2],prev['flag'][::2])-dist(r['root'][:2],prev['root'][:2]))<1e-7
            if prev['travel'] and not r['travel']:assert r['rechecked']
        members=r['members']
        assert sorted(m['slot'] for m in members)==[m['id'] for m in members]==list(range(len(members)))
        for event in r['remaps']:
            match(event)
            counts['matches']+=1
        if r['target'] is not None:assert r['target'] in r['eligible'],(key,i)
        if r['travel'] and r['eligible']:
            counts['occupiable']+=1
            counts['occupied']+=bool(r['target'])
            counts['priorOccupied']+=bool(b['target'])
        for m in members:
            assert not m['ground'] and hypot(*m['off'])<=1.45001
            assert abs(delta(yaw(m),m['heading']))<1e-5
            v=m['visible']
            assert abs(v[4])<=.054 and dist(pos(m),v[:2])<=.08201
            if not i:continue
            p=prev['members'][m['id']]
            dt=r['t']-prev['t']
            speed=dist(v[:2],p['visible'][:2])/dt
            phase=(p['visible'][3]+(10*min(2.5,speed)*dt if speed>.14 else 0))%tau
            assert abs(phase-v[3])<.00001
            counts['gaits']+=1
            if m['committed']:
                assert speed<1e-5 and r['t']<m['depart']
            if abs(m['swing'])>1e-6:
                cue=m['cue']
                start=round(cue[0]/.04)
                assert not cue[2] and rs[start]['hit'][0][2]==cue[3]
                if not m.get('active'):
                    assert abs(m['swing'])<abs(p['swing']) and abs(m['swing'])<.02
                elif not p.get('active'):
                    assert (start,m['id']) not in starts and cue[3] in r['eligible'],(key,i,m['id'])
                    starts.add((start,m['id']))
                if m['swing']>.12:
                    x,z=next(e[1:3] for e in r['sim'][-1] if e[0]==cue[3])
                    assert cos(yaw(m)-atan2(x-pos(m)[0],z-pos(m)[1]))>.97
        for hit in r['hit']:
            counts['hits']+=1
            assert r['observed']==b['observed']==[r['t'],hit[2],'stab',2]
            alive=hit[2] in r['eligible']
            moving=r['root'][6]>0
            counts['live']+=alive
            counts['moving']+=moving
            def strikes(rows):
                return [(j,m['id'],round(m['visible'][5],2)) for j,q in enumerate(rows[i:i+23],i)
                   for m in q['members'] if m['swing']>.8 and m['cue'][0]==r['t'] and not m['cue'][2]
                   and m['cue'][3]==hit[2] and (not spear or m['visible'][5]>.95)]
            seen=strikes(rs)
            counts['represented']+=bool(seen)
            counts['priorRepresented']+=bool(strikes(baseline))
            assert alive==bool(seen),(key,i,seen)
            print(key,i,'action',hit[0],'target',hit[2],'v',round(r['root'][6],3),'peak frames (tick,id,ready)',seen)
    counts['starts']+=len(starts)
    assert not rs[-1]['travel']
    for m in rs[-1]['members']:
        assert dist(m['off'],m['home'])<1e-5 and m['visible'][4]==0 and not m['swing'] and not m.get('armed')
print(counts)

def pivot(rows,start,n):
    segment=rows[start-1:start+n]
    onset=[];settled=[];paths=[];sweep=sync=0
    for j in range(5):
        members=[r['members'][j] for r in segment]
        onset.append(next(start-1+i for i,m in enumerate(members) if abs(delta(yaw(m),yaw(members[0])))>.01))
        settled.append(1+max(start-1+i for i,m in enumerate(members) if abs(delta(yaw(m),yaw(members[-1])))>.01))
        paths.append(round(sum(dist(a['off'],b['off']) for a,b in zip(members,members[1:])),3))
    for a,b in zip(segment,segment[1:]):
        turns=[delta(yaw(m),yaw(p)) for m,p in zip(b['members'],a['members'])]
        sync+=max(turns)-min(turns)<1e-5 and abs(turns[0])>.005
        polar=[delta(atan2(*m['off']),atan2(*p['off'])) for m,p in zip(b['members'],a['members'])
               if min(hypot(*m['off']),hypot(*p['off']))>.1]
        sweep+=len(polar)>=3 and max(polar)-min(polar)<.01 and abs(polar[0])>.015
    print('yaw onset/end, local lengths, common yaw/offset steps',onset,settled,paths,sync,sweep)
    return onset,settled,sync,sweep
for role in ['vanguard','lancer']:
    for name,start,n in [('reverse',39,19),('quarter',101,13)]:
        key=role+'-'+name
        print(key)
        assert pivot(old[key],start,n)[2]>0
        a,b,c,e=pivot(d[key],start,n)
        assert len(set(a))>1 and len(set(b))>1 and not c and not e
    rs=d[role+'-late']
    start=89 if role=='vanguard' else 78
    print(role,'rear catch-up, per id')
    for j in range(5):
        seq=[r['members'][j] for r in rs]
        free=next(i for i in range(start+8,len(rs)) if not seq[i]['committed'])
        settled=max((i+1 for i in range(start,len(rs)) if dist(seq[i]['off'],seq[i]['home'])>.01),default=start)
        print(j,'free',free,'settled',settled,'max speed after recovery',round(max(m['phaseSpeed'] for m in seq[start+17:]),3),
              'world travel',round(sum(dist(pos(p),pos(q)) for p,q in zip(seq[start:],seq[start+1:])),3))
    assert any(m['committed'] for m in rs[start+8]['members'])
    assert any(not m['committed'] and m['phaseSpeed']>.2 for m in rs[start+8]['members'])

# Grip-relative edge tangent on the actual post-order slash.
seq=d['vanguard-late']
for i in [94,95,96]:
    w=[r['members'][0]['weapon'] for r in seq[i-1:i+2]]
    def dot(k):
        return sum(w[1][k+j]*(w[2][4+j]-w[0][4+j]) for j in range(3))
    edge=abs(dot(0))/hypot(dot(0),dot(8))
    print('grip relative edge',i,edge)
    assert edge>.99

for key in ['vanguard-pass','lancer-pass','vanguard-late','lancer-late']:
    for label,seq in [('before',old[key]),('after',d[key])]:
        near=[];ready=0;contact=0;motion=[]
        for i,r in enumerate(seq):
            if not r['eligible'] or not r['travel']:continue
            x,z=next(e[1:3] for e in r['sim'][-1] if e[0]==r['eligible'][0])
            near.append(sum(sorted(dist(pos(m),(x,z)) for m in r['members'])[:2])/2)
            contact+=sum(cos(yaw(m)-atan2(x-pos(m)[0],z-pos(m)[1]))>.97 for m in r['members'])>=2
            ready+=any(m['visible'][5]>.95 for m in r['members'])
            motion.append(i)
        print(key,label,'travel in range, facing pair, lowered, mean nearest two',len(near),contact,ready,round(sum(near)/len(near),3))
for key in ['vanguard-reverse','lancer-reverse','vanguard-quarter','lancer-quarter','vanguard-oblique','lancer-oblique']:
    seq=d[key]
    print(key,'peak spread, moving off-center min radius, paths through pivot')
    begin=100 if key.endswith('quarter') else 30 if key.endswith('oblique') else 38
    seg=seq[begin:begin+30]
    print(max(abs(delta(yaw(a),yaw(b))) for r in seg for a,b in combinations(r['members'],2)),
        min(hypot(*m['off']) for r in seg for m in r['members'][1:]),
        [round(sum(dist(a['members'][j]['off'],b['members'][j]['off']) for a,b in zip(seg,seg[1:])),3) for j in range(5)])
