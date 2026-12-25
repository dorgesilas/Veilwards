"""Run in the evidence directory. All distances are tiles, angles radians."""
from itertools import permutations, combinations
from math import atan2, dist, hypot, sin, cos
import json, gzip

def load(name):
    with gzip.open(name+'.json.gz') as f:
        return json.load(f)

def point(m):
    return m['root'][12:15:2]

def yaw(m):
    return atan2(m['root'][8],m['root'][10])

def match(event):
    c,s,*rows=event
    def cost(perm):
        return sum((x-rows[j][4]*c-rows[j][5]*s)**2+(z+rows[j][4]*s-rows[j][5]*c)**2
            for (_,_,x,z,_,_),j in zip(rows,perm))
    actual=[r[1] for r in rows]
    assert sorted(actual)==list(range(len(rows)))
    assert cost(actual)<=min(map(cost,permutations(actual)))+1e-9

def blade(m):
    # Long axis is column Y. Cutting edge is column X. Measure its
    # alignment with the component of the tip velocity normal to the blade.
    a=m['weapon']
    return [a[12+i]+.306*a[4+i] for i in range(3)]

def alignment(rows,i,relative=False):
    f=lambda j:rows[j]['members'][0]
    a=f(i)['weapon']
    v=[b-a for a,b in zip(blade(f(i-1)),blade(f(i+1)))]
    if relative:
        v=[v[j]-(f(i+1)['weapon'][12+j]-f(i-1)['weapon'][12+j]) for j in range(3)]
    dot=lambda k:sum(a[k+j]*v[j] for j in range(3))
    return abs(dot(0))/hypot(dot(0),dot(8))

ref,old,new=map(load,['accepted','slim','parity'])
assert ref['config']==old['config']==new['config']
checks=0
for key in new:
    if key=='config':continue
    rows=new[key]
    assert len(rows)==len(old[key])==len(ref[key])
    for i,r in enumerate(rows):
        for other in [old[key][i],ref[key][i]]:
            assert (other['t'],other['cmd'],other['root'])==(r['t'],r['cmd'],r['root']), (key,i)
        assert [m['id'] for m in r['members']]==list(range(len(r['members'])))
        assert sorted(m['slot'] for m in r['members'])==list(range(len(r['members'])))
        for event in r['remaps']:
            match(event)
            checks+=1
        for m in r['members']:
            assert not m['ground']
            assert abs(sin(yaw(m)-m['heading']))<1e-5 and cos(yaw(m)-m['heading'])>0
            assert hypot(*m['off'])<=1.450001
            assert dist(point(m),m['visible'][:2])<=.08201
            if not i: continue
            p=rows[i-1]['members'][m['id']]
            if m['committed']:
                assert m['cue']==p['cue']
                assert dist(m['visible'][:2],p['visible'][:2])<1e-6
                assert r['t']<m['depart']
            if r['travel'] and not m['committed']:
                assert abs(m['swing'])<=abs(p['swing'])+.00001
        if i:
            p=rows[i-1]
            assert dist(r['flag'][::2],p['flag'][::2])<=.10001
            assert abs(r['flag'][1]-p['flag'][1])<=.08001
            assert abs(dist(r['flag'][::2],p['flag'][::2])-dist(r['root'][:2],p['root'][:2]))<1e-7
            if p['travel'] and not r['travel']:assert r['rechecked']
    assert not rows[-1]['travel']
    for m in rows[-1]['members']:
        assert dist(m['off'],m['home'])<.00001 and m['visible'][4]==0
    for label,d in [('accepted',ref),('slim',old),('parity',new)]:
        seq=d[key]
        gap=min((dist(point(a),point(b)),i,a['id'],b['id']) for i,r in enumerate(seq) for a,b in combinations(r['members'],2))
        if label=='parity':assert gap[0]>.19,(key,gap)
        print(key,label,'minimum horizontal gap',gap,'peak flag XZ/Y',
              max(dist(p['flag'][::2],q['flag'][::2]) for p,q in zip(seq,seq[1:])),
              max(abs(p['flag'][1]-q['flag'][1]) for p,q in zip(seq,seq[1:])))
print('assignment events including initial placement',checks)
print('samples per build',sum(len(v) for k,v in new.items() if k!='config'))
for k,start in [('early',47),('vanguard',51),('repeat',101),('right',53),('lancer',41),('lane',87)]:
    rows=new[k]
    times=[next(i for i in range(start,start+13) if not rows[i]['members'][id]['committed']) for id in range(5)]
    assert len(set(times))>1
    print(k,'first free tick per member',times)
    if k=='vanguard':
        assert rows[start]['members'][3]['moving']
        assert max(r['members'][1]['swing'] for r in rows[start:start+9])>.8
for d in (ref,old,new):
    seq=d['vanguard-turn']
    print('reverse at tick 50 heading',yaw(seq[50]['members'][0]),'stations',[m['slot'] for m in seq[50]['members']])
    seq=d['repeat']
    print('retarget at 4.28',dist(*[point(seq[107]['members'][j]) for j in (2,4)]))
    print('flag relative Z at 50/54',*[r['flag'][2]-r['root'][1] for r in d['vanguard'][50:55:4]])
assert [m['slot'] for m in new['vanguard-turn'][50]['members']]==[0,4,3,2,1]
for d in (old,new):
    scores=[alignment(d['vanguard'],i) for i in (47,48,49)]
    print('stroke alignment',scores)
    relative=[alignment(d['vanguard'],i,True) for i in (47,48,49)]
    print('grip-relative arc',relative)
    if d is new:
        assert min(relative)>.98
        assert min(scores)>.90
for i in range(35,56):
    assert [m['visible'][5] for m in new['lane'][i]['members']]==[1,0,0,1,1]
print('PASS')
