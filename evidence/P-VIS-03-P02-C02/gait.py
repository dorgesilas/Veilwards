"""Distance clock against measured world travel, including turn and recovery."""
import json,gzip,math
d=json.load(gzip.open('parity.json.gz'))
walk=rest=rerender=0
for name,seq in list(d.items())[1:]:
    rerender+=sum(bool(r.get('rechecked')) for r in seq)
    for a,b in zip(seq,seq[1:]):
        for m,n in zip(a['members'],b['members']):
            v,w=m['visible'],n['visible']
            speed=math.dist(v[:2],w[:2])/(b['t']-a['t'])
            phase=(v[3]+10*min(2.5,speed)*(b['t']-a['t']) if speed>.14 else v[3])%math.tau
            assert abs(phase-w[3])<.00001
            assert abs(w[4])<=.054
            if speed>.14:walk+=1
            else:rest+=1
    if name in ['vanguard','early','lancer','repeat','lane','right']:
        j=next(i for i,r in enumerate(seq) if i>10 and r['cmd'])
        print(name,'ticks of first station movement',
              [next(i for i in range(j,len(seq)) if math.dist(seq[i]['members'][k]['visible'][:2],seq[j-1]['members'][k]['visible'][:2])>.002) for k in range(5)])
print('moving, stationary/below threshold, repeated fixed samples',walk,rest,rerender)
