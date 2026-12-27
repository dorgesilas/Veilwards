"""Measure the published pairs directly. Report inherited viewer mismatches independently."""
from trial import *
sys.path.insert(0,"tests/miniature/fluid")
import verify as viewer
from math import dist, degrees, atan2, remainder, tau
from collections import Counter
from itertools import groupby

def measure(rows,key,tag):
    cmds=[j-1 for j,r in enumerate(rows) if j and r['cmd']]
    def response(i):
        p=rows[i]
        def reach(d):
            return next((round(r['t']-p['t'],5) for r in rows[i+1:] if dist(p['root'][:2],r['root'][:2])>d),None)
        return [reach(1e-7),reach(.099999)]
    i=cmds[1] if len(cmds)>1 else 0
    start=rows[i]
    curve=[];events=[];peaks=[];idle=0
    for j in range(1,len(rows)):
        p,r=rows[j-1:j+1]
        dt=r['t']-p['t'];a,b=p['root'],r['root']
        x,z=b[0]-a[0],b[1]-a[1]
        speed=dist(a[:2],b[:2])/dt
        accel=(b[6]-a[6])/dt
        peaks.append(b[6])
        if tag and key.split('-')[1] in openCases:
            occ=r["sim"][int(key.startswith("lancer"))][-1]
            if occ<1:assert b[6]<=r["bounds"][1]*occ+1e-6
            assert accel<=2.60001 and (accel>=-5.00001 or (occ<1 and abs(b[6]-r["bounds"][1]*occ)<1e-7)),(key,j,accel)
            assert b[6]<=r['bounds'][1]+1e-6
            assert abs(remainder(b[2]-a[2],tau))<=dt*4.476,(key,j)
            # Inherited near-waypoint snap at distances below .025 tile.
            assert speed<=b[6]+1e-6 or (speed*dt<.025001 and b[5]<a[5]),(key,j,speed,b)
        if i<j and r['t']-start['t']<1.001:
            curve.append([round(v,6) for v in [r['t']-start['t'],x,z,speed,b[6],accel,degrees(b[2]),degrees(b[3])]])
        if r['cmd'] or r['hit'] or p['eligible']!=r['eligible'] or b[3]!=a[3] or p['target']!=r['target']:
            events.append([j,round(r['t'],4),r['cmd'],b[:7],r['targets'],r['eligible'],r['target'],r['hit']])
        if b[5] and not speed:idle+=dt
    end=next((round(r['t'],4) for r in rows[cmds[-1]+1:] if not r['root'][5]),None)
    return dict(response=response(i),last=response(cmds[-1]),peak=max(peaks),at=round(start['t'],4),before=start['root'][6],
                arrival=end,idle=round(idle,4),curve=curve,events=events,final=rows[-1]['root'][:2],
                hits=sum(len(r['hit']) for r in rows),rounded=[j for j in cmds if not rows[j+1]['root'][5]])
openCases='straight rest45 rest90 rest135 rest180 march45 march90 march135 reverse rapid spam reject shallow'.split()
def check(clock):
    counts=[Counter(),Counter()]
    limits=[dict.fromkeys(['own','allied','blade','spear','lowered'],10)|dict.fromkeys(['leash','step','baseStep','poleY'],0) for _ in counts]
    results={};failures=[]
    with lzma.open(out/(clock+'.jsonl.xz'),'rb') as f:
        for key in cases:
            case=key.split('-')[1]
            pair=results[key]=[]
            for tag in range(2):
                name,data=next(f).split(b'\t',1)
                assert name.decode()==key+('' if tag else '-old')+'.json.gz'
                rows=json.loads(data)
                r=measure(rows,key,tag)
                try:r['viewer']=viewer.inspect(rows,key,1 if clock=='40' else 2,counts[tag],limits[tag],True)
                except AssertionError as e:
                    failures.append([key,tag,e.__traceback__.tb_next.tb_lineno,str(e)])
                pair.append(r)
                if not tag:before=rows
                else:
                    assert len(rows)==len(before)
                    assert all((a['t'],a['cmd'])==(b['t'],b['cmd']) for a,b in zip(before,rows))
                    if case in ['straight','reject']:assert before==rows
                    if case in openCases:
                        assert pair[0]['final']==r['final'] and r['arrival'] is not None
                        if case=='reverse':
                            assert any(u[3]==0 and u[4]==0 for u in r['curve'] if u[0]<r['response'][0])
            if case in openCases:
                print(key,*[(p['response'],p['last'],p['arrival'],p['curve'][0][3]) for p in pair])
            if case in ('march45','march90'):assert pair[1]['response'][1]<pair[0]['response'][1]
        assert not f.read(1)
    for role in ('vanguard','lancer'):
        t=lambda c:results[role+'-'+c][1]['response'][1]
        assert t('march45')<t('rest45') and t('march45')<t('march90')<t('march135')<t('reverse')
    print(clock,counts,limits,failures)
    (out/(clock+'-analysis.json')).write_text(json.dumps(dict(results=results,counts=counts,limits=limits,failures=failures),separators=(',',':')))
if __name__=='__main__':
    for clock in sys.argv[1:] or clocks:check(clock)
