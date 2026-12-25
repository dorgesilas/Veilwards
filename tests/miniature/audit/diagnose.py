"""Summarise the two failure windows and test alternate explanations."""
from analysis import *
from collections import Counter
summary=Counter()
def jumps(rows,j,t):
    return dist(step(rows[t-1],j)['offset'],step(rows[t],j)['offset'])
for key in cases:
    rows=load(key)
    for i,r in enumerate(rows):
        if not i:continue
        p=rows[i-1]
        audit=r['audit']
        if audit.get('rank'):
            k=audit['rank'];summary[k]+=1
            if which(r)!=which(p):summary[k+' changed']+=1
        if r['audit'].get('plan') and 'travelThreshold' in audit['causes'] and len(audit['causes'])==1:
            summary['threshold alone']+=1
        if r['hit']:
            assert r['observed'][0]==r['t']
            if r['hit'][0][2] in r['eligible'] and r['target']!=rows[i+1]['target']:
                print('last tick',key,i,'distance now,next',*[round(dist(z['root'][:2],z['sim'][-1][0][1:3]),5) for z in rows[i:i+2]],
                      'max swing',max(m['swing'] for t in rows[i:i+21] for m in t['members']))
        if p['target']!=r['target'] and p['target'] and not r['target']:
            summary['exits']+=1
        for j,m in enumerate(r['members']):
            if step(r,j).get('velocityBefore',0)>0 and not step(r,j)['velocity']:
                summary['speed zero']+=1
                if m['committed']:summary['zero while held']+=1
    if key.endswith('-jog'):
        print(key,'id1. tick, root, target, slot, contact, offsetZ, goalZ, velocity, goal jump, home distance, enemy distance')
        for i in [65,66,80,81,87,88,101,105,118,119,133]:
            r=rows[i];m=point(r,1);q=step(r,1)
            print(i,*map(fmt,r['root'][:2]),r['target'],m['slot'],q.get('aim'),*[round(x,4) for x in
                [m['off'][1],q['offset'][1],q['velocity'],jumps(rows,1,i),dist(m['home'],m['off']),dist(pos(m),r['sim'][-1][0][1:3])]])
        span=rows[65:134]
        print('ID1 total absolute local z / xz root / max reach / yield / lowest speedState',
              sum(abs(point(a,1)['off'][1]-point(b,1)['off'][1]) for a,b in zip(span,span[1:])),
              sum(dist(a['root'][:2],b['root'][:2]) for a,b in zip(span,span[1:])),
              max(abs(point(r,1)['swing']) for r in span),sum(yieldstep(r,1) for r in span),
              min(step(r,1)['velocity'] for r in span))
    if key.endswith(('-edge','-pocket','-inside','-combat')):
        print(key,'target transitions / max goal jump / max base change',[(i,r['target'],round(max(jumps(rows,j,i) for j in range(5)),3),
           round(max(dist(a['off'],b['off']) for a,b in zip(rows[i-1]['members'],r['members'])),3))
           for i,r in enumerate(rows) if i and rows[i-1]['target']!=r['target']])
    if key.endswith('-pocket'):
        seq=rows[72:370]
        print('pocket 72-369 target-relative distances',*[round(f(dist(r['root'][:2],r['sim'][-1][0][1:3]) for r in seq),4) for f in (min,max)],
            'contact sets',Counter(which(r) for r in seq),'assignments',sum(r['audit']['reassign'] for r in seq))
    if key.endswith('-late'):
        start=89 if key.startswith('vanguard') else 78
        print(key, 'hold start/end, free station tick, peak post-hold speed')
        for j in range(5):
            where=[i for i,r in enumerate(rows) if i>=start and point(r,j)['committed']]
            if where:print(j,min(where),max(where),max(i for i,r in enumerate(rows) if dist(point(r,j)['off'],point(r,j)['home'])>.01)+1,
                          max(point(r,j)['phaseSpeed'] for r in rows[max(where)+2:]))
    if key.endswith(('-march45','-rest45','-reverse','-quarter','-combat','-small','-march90','-rapid')):
        start=1 if 'rest' in key else next(i for i,r in enumerate(rows) if i>1 and r['cmd'])
        first=rows[start-1]
        end=next(i for i in range(start,len(rows)) if dist(first['root'][:2],rows[i]['root'][:2])>1e-6)
        print(key,'start, first translation, changes during pause',start,end,[i for i in range(start,end) if rows[i]['cmd']],
              'goal updates',[i for i in range(start,end) if max(jumps(rows,j,i) for j in range(5))>.001],
              'initial slots -> final',*[ [m['slot'] for m in r['members']] for r in [first,rows[end-1]]])
print(summary)
