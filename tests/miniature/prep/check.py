"""Exact comparison, C05 inspector and additional world-space checks."""
from capture import *
from collections import Counter
from math import dist, degrees, hypot
sys.path.insert(0,"tests/miniature/fluid")
import verify as view

def pair(key,clock):
    path=Path('dist/sealed')/clock
    return [json.load(gzip.open(path/(key+tag+'.gz'))) for tag in 'AB']

def sweep(prev,now,spear,metrics):
    def lerp(a,b,t):
        return [x+(y-x)*t for x,y in zip(a,b)]
    # Chord samples between observed matrices. This is not continuous collision detection.
    for t in [.25,.5,.75,1]:
        row=[dict(root=lerp(a['root'],b['root'],t),weapon=lerp(a['weapon'],b['weapon'],t),
             feet=[lerp(x,y,t) for x,y in zip(a['boots'],b['boots'])]) for a,b in zip(prev,now)]
        for j,m in enumerate(row):
            for k,p in enumerate(row):
                if k==j:continue
                metrics['peer']=min(metrics['peer'],dist(view.pos(m),view.pos(p)))
                metrics['weapon']=min(metrics['weapon'],view.shaft(m,p,spear))
                metrics['boot']=min(metrics['boot'],*(dist(x[::2],y[::2]) for x in m['feet'] for y in p['feet']))

def inspect(key,clock,a,b,metrics):
    role,name=key.split('-')
    assert len(a)==len(b)
    pivots=0;mix=0;skips=0;windows=0
    for i,(r,q) in enumerate(zip(a,b)):
        assert r['auth']==q['auth'],(key,clock,i,'authoritative')
        for k in r:
            if k!='members':assert r[k]==q[k],(key,i,k)
        assert len(r['members'])==len(q['members'])
        if 'at' in q and (not i or q['at']!=b[i-1].get('at')):
            windows+=1;skips+=sum('pivot' not in m for m in q['members'])
        active=False
        for j,(m,n) in enumerate(zip(r['members'],q['members'])):
            for k in m:
                if k not in ('visible','root','weapon','phaseSpeed','boots'):assert m[k]==n[k],(key,i,k)
            v,w=m['visible'],n['visible']
            assert v[:2]+v[3:4]+v[5:]==w[:2]+w[3:4]+w[5:]
            if m.get('facing')!=None or m.get('armed')!=None or m.get('active') or m['committed'] or (role=='lancer' and (m['rank'] or v[5])):
                assert m['root']==n['root'] and m['weapon']==n['weapon'] and m['boots']==n['boots'],(key,i,j,'reserved')
            if 'pivot' not in n:
                assert m['root']==n['root'] and m['boots']==n['boots'] and m['weapon']==n['weapon']
                continue
            active=True;pivots+=1
            offset=dist(view.pos(m),view.pos(n))
            metrics['offset']=max(metrics['offset'],offset)
            assert offset<=.040001 and dist(view.pos(n),q['root'][:2])<=1.35001
            prev=b[i-1]['members'][j]
            start,side,weight,cancel,yaw=n['pivot'];foot=int(side>0)
            if not cancel and weight==1 and q['t']>=start and abs(w[2]-yaw)<=1.2:
                boot=n['boots'][foot]
                # Compare to ideal sole anchor in world coordinates at pre-order station.
                ref=next(z for z in reversed(b[:i]) if z['t']<=q['at']+1e-7)['members'][j]['visible']
                from math import sin,cos
                point=[ref[0]+.031*side*cos(yaw)+.008*sin(yaw),ref[1]+.008*cos(yaw)-.031*side*sin(yaw)]
                drift=dist(point,boot[::2])
                metrics['plant']=max(metrics['plant'],drift)
                metrics['supported']+=1
                if name=='reverse':
                    metrics['openPlant']=max(metrics['openPlant'],drift)
                    metrics['soleError']=max(metrics['soleError'],abs(boot[1]-.057-.004))
            if name=='reverse':
                metrics['bootStep']=max(metrics['bootStep'],*(dist(u,z) for u,z in zip(n['boots'],prev['boots'])))
        if active:
            sweep(b[i-1]['members'],q['members'],role=='lancer',metrics)
            if any(n.get('facing') for n in q['members']):mix+=1
    result=dict(samples=len(b),pivotSamples=pivots,mixed=mix,windows=windows,skips=skips)
    if name in ('reverse','aboveEast','aboveWest','belowEast','belowWest','mixed','rest180'):
        start=next(i-1 for i,r in enumerate(a) if i>1 and r['cmd']) if name!='rest180' else 0
        elapsed=lambda r:round(r['t']-a[start]['t'],5)
        result['travel']=[next((elapsed(r) for r in a[start:] if dist(r['root'][:2],a[start]['root'][:2])>d),None) for d in [1e-7,.099999]]
        result['onset']=[[next((elapsed(r) for r in rows[start:] if abs(view.delta(view.yaw(r['members'][j]),view.yaw(a[start]['members'][j])))>.01),None) for j in range(5)] for rows in (a,b)]
        result['yaw']=[[elapsed(r),*[round(degrees(view.yaw(m)),2) for m in r['members']]] for r in b[start:] if elapsed(r)<.85]
        if name=='reverse':
            assert len(set(result['onset'][1]))>=3
            assert max(result['onset'][1])<result['travel'][0]
            for j in range(5):
                angles=[abs(row[j+1]) for row in result['yaw']]
                assert all(y>=x-.01 for x,y in zip(angles,angles[1:])) and angles[-1]>179.9
    if name in ('straight','rest180','march45','march90','belowEast','belowWest','reject'):assert not pivots
    return result

def check(clock,keys):
    limits=dict.fromkeys(['own','allied','blade','spear','lowered'],10)|dict.fromkeys(['leash','step','baseStep','poleY'],0)
    metrics=Counter(peer=10,weapon=10,boot=10);counts=Counter();results={}
    for key in keys or cases:
        a,b=pair(key,clock)
        result=inspect(key,clock,a,b,metrics)
        if key in stock:
            # C06 has separate logical and displayed headings. The logical
            # value already matched A. Test the submitted yaw against the
            # body matrix with the unchanged C05 inspector on this view.
            for r in b:
                for m in r['members']:m['heading']=m['visible'][2]
            result['viewer']=view.inspect(b,key,1 if clock=='40' else 2,counts,limits,True)
        results[key]=result
        if result['windows'] or keys:print(clock,key,{k:v for k,v in result.items() if k not in ('viewer','yaw')},flush=True)
    print(clock,counts,limits,metrics,flush=True)
    if keys:return
    (out/(clock+'.json')).write_text(json.dumps(dict(cases=results,limits=limits,metrics=metrics,counts=counts),indent=1))
    assert limits['own']>=.19 and limits['leash']<=1.35 and min(limits['blade'],limits['spear'])>.07 and limits['lowered']>.15
    assert limits['step']<=.16 and limits['baseStep']<=.10001 and limits['poleY']<=.08001
    assert metrics['peer']>.19 and metrics['weapon']>.07 and metrics['boot']>.05
    assert metrics['openPlant']<.006 and metrics['soleError']<.00001
    for role in ['vanguard','lancer']:
        with zipfile.ZipFile(out/(clock+'-'+role+'.zip'),'w') as z:
            for k in cases:
                if k.startswith(role):
                    for tag in 'AB':
                        f=Path('dist/sealed')/clock/(k+tag+'.gz')
                        z.write(f,f.name)

if __name__=='__main__':
    for clock in ([sys.argv[1]] if sys.argv[1:] else clocks):check(clock,sys.argv[2:])
