"""Report matched runs, without treating a guard as a stroke."""
from replay import *
from collections import Counter, defaultdict
from math import hypot, dist, acos
import csv
def write(name,rows):
    with (out/(name+'.csv')).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
def pose(m):
    return m['root'][12:15:2]
def pitch(m):
    return acos(max(-1,min(1,m['weapon'][5])))
def phase(m):
    return 'active' if m['started'] else 'pending' if m.get('at') is not None else 'free'
def spread(points,a,b):
    vs=[x*a+z*b for x,z in points]
    return max(vs)-min(vs)
def investigate(key,tag,rows,fresh):
    clock,mode,role=key.split('-')
    spear=role=='lancer'
    stat=stats['stations' if fresh else 'inherited',role,tag]
    stat['updates']+=len(rows)
    old={}
    sign={}
    cues={};targets={}
    for i,r in enumerate(rows):
        if r['ledger']:
            cues[r['t']]=set();targets[r['t']]=r['ledger'][1]['targetId']
            stat['hits']+=1
        if fresh and clock=='40' and mode in ('left','right') and i in (117,145,170,235,405,472):
            e=r['enemies'][(r.get('target') or (2 if mode=='left' else 3))-1]
            a,b=e[2]-r['root'][1],r['root'][0]-e[1]
            a,b=a/hypot(a,b),b/hypot(a,b)
            ms=r['members']
            groups=[[m[k] for m in ms] for k in ['home','goal','base','anchor']]
            groups.extend([[pose(m) for m in ms],[[m['weapon'][j+8]+(.54 if spear else .306)*m['weapon'][j] for j in (4,6)] for m in ms]])
            widths.append(dict(key=key,tag=tag,t=round(r['t'],3),axis=e[0],**{k:round(spread(g,a,b),5) for k,g in zip(['home','goal','base','anchor','body','tip'],groups)}))
        for m in r['members']:
            j=m['id']
            prev=old.get(j)
            if m['started']:
                assert m.get('at') in cues and m['enemy']==targets[m['at']],(key,tag,i)
                actors=cues[m['at']]
                if j not in actors:
                    actors.add(j)
                    stat['starts']+=1
                    stat[f'slot{j}']+=1
            if prev:
                if prev['started'] or m['started']:
                    sign[j]=0
                else:
                    delta=pitch(m)-pitch(prev)
                    stat['maxPitch']=max(stat['maxPitch'],round(abs(delta),6))
                    stat['bigFolds']+=spear and prev['draw']-m['draw']>.7
                    if abs(delta)>.025:
                        stat['reversals']+=sign.get(j,0)*delta<0
                        sign[j]=delta
                if prev.get('at') is not None and not prev['started'] and m.get('at')!=prev['at']:
                    stat['cancelledPending']+=1
                if fresh and r['root'][:2]==rows[i-1]['root'][:2] and r.get('target') and r.get('target')==rows[i-1].get('target'):
                    e=r['enemies'][r['target']-1][1:]
                    x,z=r['root'][:2]
                    radial=lambda a:hypot(x+a['anchor'][0]-e[0],z+a['anchor'][1]-e[1])
                    if radial(prev)<=(3 if spear else 2):
                        stat['inward']+=max(0,radial(prev)-radial(m))
                        stat['goalChanges']+=dist(prev['goal'],m['goal'])>.035
            if fresh and mode=='tie' and j==0 and i>=len(rows)-60:
                assert m.get('lock')==prev.get('lock') and m.get('lock') in [2,3]
            if fresh and mode=='single' and prev and prev.get('lock')==1:assert m.get('lock')==1,(key,tag,i,j)
            if fresh and clock=='40' and mode in ['left','right']:
                ds=sorted((round(dist(pose(m),pos),5),k) for k,*pos in r['enemies'])
                blocked=m.get('blocked')
                trace.append(dict(key=key,tag=tag,t=round(r['t'],4),member=j,
                    x=pose(m)[0],z=pose(m)[1],nearest=ds[0][1],held=m.get('lock'),
                    distances=' '.join(str(d) for d,k in sorted(ds,key=lambda p:p[1])),
                    state=phase(m),cancel=prev is not None and prev.get('at') is not None and
                    m.get('at')!=prev['at'] and (not prev['started'] or r['t']<prev['end']),
                    cue=m.get('at'),enemy=m.get('enemy'),reason=m.get('reason'),
                    heading=m['heading'],yaw=m['visible'][2],swing=m['visible'][6],angle=m.get('angle'),
                    request=m['requested'],draw=m['draw'],pitch=pitch(m),opening=m.get('clamp'),
                    blockedBy=blocked,slide=m.get('slide'),contact=m.get('contact'),
                    goalX=m['goal'][0],goalZ=m['goal'][1],baseX=m['base'][0],baseZ=m['base'][1],
                    travel=dist(pose(m),pose(prev)) if prev else 0))
            old[j]=m
    for t,ids in cues.items():
        if not ids:print('silent',tag,key,round(t,4))
        stat['silent']+=not ids
        stat['actors'+str(len(ids))]+=1
out=Path('dist/A10')
stats=defaultdict(Counter)
widths=[];trace=[];station=[];failures=[]
for file in sorted(out.glob('*.gz')):
    key=file.stem
    data=json.load(gzip.open(file))
    fresh=len(data)==2
    if fresh:
        before,after=json.load(gzip.open(Path('dist/A09')/file.name)),data
    else:before,after,_=data
    assert before[0]==after[0] and len(before[1])==len(after[1]),key
    for r,q in zip(before[1],after[1]):
        assert all(r[k]==q[k] for k in ('t','ledger','paths','root','step','enemies')),key
        for a,b in zip(r['members'],q['members'],strict=True):
            assert a['id']==b['id']
            stat=stats['stations' if fresh else 'inherited',key.split('-')[-1],'A10']
            d=dist(a['base'],b['base'])
            stat['changedBases']+=d>1e-8
            stat['maxBaseDelta']=max(stat['maxBaseDelta'],round(d,6))
    for tag,(digest,rows) in [('A09',before),('A10',after)]:
        investigate(key,tag,rows,fresh)
        if fresh:
            m=metrics(rows,key.endswith('lancer'))
            station.append(dict(key=key,tag=tag,digest=bytes(digest).hex(),ticks=len(rows),paths=rows[-1]['paths'],**m))
            if tag=='A10' and (m['ground'] or m['plant']>1e-6 or m['step']>.16 or
               any(m[k]<=v for k,v in dict(peer=.19,boot=.05,weapon=.07,lowered=.15).items())):failures.append(key)
for k,s in sorted(stats.items()):
    if 'inward' in s:s['inward']=round(s['inward'],4)
    print(*k,dict(s))
write('stations',station)
write('widths',widths)
with gzip.open(out/'trace.csv.gz','wt',newline='') as f:
    w=csv.DictWriter(f,fieldnames=trace[0],lineterminator='\n')
    w.writeheader()
    for row in trace:w.writerow({k:round(v,6) if type(v)==float else v for k,v in row.items()})
for tag in ['A09','A10']:
    print('station minima',tag,{k:min(r[k] for r in station if r['tag']==tag) for k in ['peer','boot','weapon','lowered']})
print('station failures',failures)
assert len(station)==48 and not failures
