"""Read-only paired motion checks over the three Training clocks."""
from collections import Counter
from itertools import combinations, groupby
from math import atan2,cos,sin,dist,hypot,sqrt,tau
from replay import *

# Keep inherited nearest-permutation and height-clipped weapon measurements.
src=Path('evidence/P-VIS-03-P02-C03/verify.py').read_text()
exec(src[:src.index('def stats(')])

def turns(rows,index,n):
    start=rows[index]
    def offsets(r):
        return [(pos(m)[0]-r['root'][0],pos(m)[1]-r['root'][1]) for m in r['members']]
    a=offsets(start)
    last=index
    on=[None]*5
    together=0
    for i in range(index+1,index+1+20*n):
        r=rows[i]
        if last==i-1 and dist(start['root'][:2],r['root'][:2])<1e-6:last=i
        d=[delta(yaw(m),yaw(p)) for m,p in zip(r['members'],rows[i-1]['members'])]
        together+=min(d)>.01 or max(d)<-.01
        for j,v in enumerate(d):
            if abs(v)>.01 and on[j] is None:on[j]=i
    b=offsets(rows[last])
    phi=atan2(sum(z*u-x*v for (x,z),(u,v) in zip(a,b)),sum(x*u+z*v for (x,z),(u,v) in zip(a,b)))
    err=sum(dist([cos(phi)*x+sin(phi)*z,cos(phi)*z-sin(phi)*x],p)**2 for (x,z),p in zip(a,b))
    move=sum(dist(x,y)**2 for x,y in zip(a,b))
    return [index,last,round(sqrt(move/5),5),round(1-err/move,5) if move>1e-8 else None,together,on]

def jog(rows,n,j):
    z=[r['members'][j]['off'][1] for r in rows[::n]]
    dv=[b-a for a,b in zip(z,z[1:])]
    runs=[sum(g) for k,g in groupby((v for v in dv[51:134] if abs(v)>=.004),lambda v:v>0)]
    legs=[v for v in runs if abs(v)>=.1]
    return [round(sum(map(abs,dv[65:133])),5),sum(a*b<0 for a,b in zip(legs,legs[1:]))]

def inspect(rows,key,n,c,limits,candidate):
    role,name=key.split('-')
    spear=role=='lancer'
    hits={};starts=set();missing=[]
    for i,r in enumerate(rows):
        t=r['t'];prev=rows[i-1] if i else r
        root=r['root'][:2]
        dt=t-prev['t']
        members=r['members']
        # Both Alphas initialize. The uncommanded peer does not remap again.
        if not i:assert len(r['remaps'])==2
        c.update(samples=1,plans=r['plan'],assignments=len(r['remaps'])-int(not i),rechecks=int(r.get('rechecked',False)))
        for e in r['remaps']:match(e)
        if r['target'] is not None:assert r['target'] in r['eligible']
        assert sorted(m['slot'] for m in members)==[m['id'] for m in members]==list(range(len(members)))
        if i:
            assert abs(dist(r['flag'][::2],prev['flag'][::2])-dist(root,prev['root'][:2]))<1e-7
            limits['poleY']=max(limits['poleY'],abs(r['flag'][1]-prev['flag'][1]))
        for h in r['hit']:
            hits[t]=h[2];c['hits']+=1
            assert r['observed'][:2]==[t,h[2]]
            if h[2] in r['eligible']:
                moving=dist(root,prev['root'][:2])>1e-7
                ok=any(m.get('cue') and m['cue'][0]==t and m['cue'][3]==h[2] and m['swing']>.8
                       and (not spear or m['visible'][5]>.95)
                       for row in rows[i:i+24*n] for m in row['members'])
                c.update(live=1,moving=int(moving),strong=int(ok),strongMoving=int(ok and moving))
                if not ok:missing.append(i)
        for j,m in enumerate(members):
            if candidate:
                assert m.get('facing') is None or m['facing']==r['target']
                if m.get('active') and not r['target']:
                    assert not delta(m['heading'],prev['members'][j]['heading'])
                if not r['target']:assert m.get('armed') is None or m.get('active')
            p=prev['members'][j];v=m['visible'];x=pos(m)
            assert not m['ground'] and hypot(*m['off'])<=1.45001,(key,i,j)
            assert abs(delta(yaw(m),m['heading']))<1e-5
            assert abs(v[4])<=.054 and dist(x,v[:2])<=.08201
            limits['leash']=max(limits['leash'],dist(x,root))
            limits['allied']=min(limits['allied'],*(dist(x,q) for q in r['peer']))
            if i:
                step=dist(v[:2],p['visible'][:2])
                speed=step/dt
                phase=(p['visible'][3]+(10*min(2.5,speed)*dt if speed>.14 else 0))%tau
                assert abs(phase-v[3])<.00001
                limits['baseStep']=max(limits['baseStep'],step)
                limits['step']=max(limits['step'],dist(x,pos(p)))
                if m['committed']:
                    c['holds']+=1
                    if candidate:assert speed<1e-5 and t<m['depart'],(key,i,j,speed)
            if m.get('active') and not p.get('active'):
                cue=m['cue']
                assert not cue[2] and hits[cue[0]]==cue[3] and cue[3] in r['eligible'] and cue[3]==r['target']
                assert (cue[0],j) not in starts
                starts.add((cue[0],j))
            if abs(m['swing'])>1e-6:
                cue=m['cue']
                assert cue and not cue[2] and hits[cue[0]]==cue[3]
            for peer in members:
                if peer is m:continue
                d=dist(x,pos(peer))
                limits['own']=min(limits['own'],d)
                if d>1:continue
                gap=shaft(m,peer,spear)
                k='spear' if spear else 'blade'
                limits[k]=min(limits[k],gap)
                if spear and v[5]>.99:limits['lowered']=min(limits['lowered'],gap)
    c['starts']+=len(starts)
    result={'miss':missing,'end':round(max(dist(m['off'],m['home']) for m in rows[-1]['members']),5)}
    if name=='jog':result['jog']=[jog(rows,n,j) for j in range(5)]
    if name in ('rest45','march45','quarter','reverse','rest180','combat','rapid','right','oblique','shallow','small','march90'):
        index=0 if name.startswith('rest') else next(i-1 for i,r in enumerate(rows) if i>1 and r['cmd'])
        result['pivot']=turns(rows,index,n)
    if name in ('pocket','edge','feint','jog','inside'):
        result['pairs']=sum(1 for k,g in groupby(tuple(m['id'] for m in r['members'] if m.get('facing')) for r in rows))
    return result

def check(clock):
    n=1 if clock=='40' else 2
    counts=[Counter(),Counter()]
    limits=[dict.fromkeys(['own','allied','blade','spear','lowered'],10)|dict.fromkeys(['leash','step','baseStep','poleY'],0) for _ in counts]
    report={}
    for key in cases:
        a,b=[json.load(gzip.open(out/clock/(key+s+'.json.gz'))) for s in ('-old','')]
        assert len(a)==len(b)
        assert all(r[k]==p[k] for r,p in zip(a,b) for k in fields+['flag'])
        pair=[inspect(rows,key,n,counts[j],limits[j],j) for j,rows in enumerate((a,b))]
        report[key]=pair
        if any(r['miss'] for r in pair) or 'jog' in pair[0] or key.endswith('45'):print(clock,key,pair,flush=True)
    print(clock,counts,limits,flush=True)
    (out/(clock+'.json')).write_text(json.dumps(dict(cases=report,counts=counts,limits=limits),indent=1))
    for k,(a,b) in report.items():
        if 'jog' in b:
            assert b['jog'][1][0]<.25 and all(v[1]<=1 for v in b['jog'])
        if k.endswith('45'):assert b['pivot'][2]<.1
        assert b['end']<.025,(k,b)
    assert counts[1]['strong']>=counts[0]['strong'] and counts[1]['strongMoving']>=counts[0]['strongMoving']
    assert counts[1]['plans']<counts[0]['plans'] and counts[1]['assignments']<counts[0]['assignments']
    v=limits[1]
    assert v['own']>=.19 and v['leash']<=1.45 and v['allied']>.14
    assert min(v['blade'],v['spear'])>.07 and v['lowered']>.15
    assert v['baseStep']<=.10001 and v['step']<=.16 and v['poleY']<=.08001

if __name__=='__main__':
    for clock in sys.argv[1:] or clocks:check(clock)
