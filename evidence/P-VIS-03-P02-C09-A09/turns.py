"""Locate the minimum sampled friendly blade distance on the failed turns."""
from check import view, gzip, json, Path

for mode in ['row','switch']:
    _,(_,frames),_=json.load(gzip.open(Path('dist/A09')/f'40-{mode}-vanguard.gz'))
    nearest=(10,)
    for start,end in zip(frames,frames[1:]):
        for t in [.25,.5,.75,1]:
            poses=[]
            for a,b in zip(start['members'],end['members']):
                poses.append({k:[x+(y-x)*t for x,y in zip(a[k],b[k])] for k in ('root','weapon')})
            for j,m in enumerate(poses):
                for k,n in enumerate(poses):
                    if j==k:continue
                    endpoints=[view.shaft(r['members'][j],r['members'][k],False) for r in (start,end)]
                    nearest=min(nearest,(view.shaft(m,n,False),round(start['t'],4),t,j,k,endpoints))
    print(mode,'minimum, frame start, fraction, actor, peer, endpoints',nearest)
