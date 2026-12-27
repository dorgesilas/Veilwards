"""Additional invariants and readable range, exposure and navigation summaries."""
from trial import *
from math import dist
from statistics import mean
from itertools import groupby

def summary(r,key):
    rows=r['rows']
    assert abs(rows[-1][0]-16)<1e-6
    last=rows[-1][1]
    assert all(u[4]==0 and not u[12] for u in last),(key,last)
    times=[round(t,4) for t,units,*_ in rows if any(u[4] or u[12] for u in units)]
    stages=[k for k,g in groupby(units[0][5] for _,units,*_ in rows)]
    if key=='defend':
        assert 'return' in stages and dist(last[0][:2],[7,6])<.025
    if key=='attackMove':assert 'engage' in stages and 'idle' in stages
    if key=='queue':assert last[0][:2]==[4,4]
    if key=='block':assert last[0][:2]==[4,10] and r['stats']['blocked']
    if key=='manual':assert last[0][11] and 'target' in stages
    if key=='passage':assert last[0][:2]==[11,5] and last[1][:2]==[6,5]
    overlap=leaders=blocked=stalls=inside=threat=0
    gap=100;spread=0;stamp=0
    for j,(t,units,enemies,hits,cpu) in enumerate(rows):
        dt=t-stamp;stamp=t
        spread=max(spread,max(u[1] for u in units)-min(u[1] for u in units))
        for i,u in enumerate(units):
            if u[9] and u[4] and key in ('mixed','crowd'):
                if sum(v[4]>0 and v[9]==u[9] for v in units)>1 and any(v[13]=='vanguard' and v[4]>0 for v in units):
                    assert u[2]<=1.160001,(key,t,u)
            if u[6]!=None and u[6]<1:overlap+=1
            if u[8]:leaders+=1
            if u[7]:blocked+=1
            if j and u[4] and u[:2]==rows[j-1][1][i][:2]:stalls+=dt
            if key=='duel' and i:continue
            for e in enemies:
                if e[2]<=0:continue
                d=dist(u[:2],e[:2]);gap=min(gap,d)
                if d<=u[15]+.001:inside+=dt
                if d<1.1:threat+=dt
    assert gap>=.75999,(key,gap)
    return dict(stages=stages,estimate=r['estimate'][0],lastRouteSample=times[-1] if times else None,
                spread=spread,slowed=overlap,leader=leaders,blocked=blocked,stationaryRouteSeconds=stalls,
                minGap=gap if gap<100 else None,rangeSeconds=inside,threatSeconds=threat,
                hp=last[0][10],hits=last[0][11],cpu=mean(q[4] for q in rows),stats=r['stats'])

for clock in clocks:
    result={}
    for file in sorted(out.glob(clock+'-*.json.gz')):
        key=file.name.split('-')[1].split('.')[0]
        result[key]=[summary(r,key) for r in json.load(gzip.open(file))]
    assert len(result)==10
    (out/(clock+'-orders.json')).write_text(json.dumps(result,indent=1))
    print(clock,'duel',result['duel'])
