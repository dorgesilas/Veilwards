"""C08. Compare complete authority and logical records, then the actual translated rig."""
import csv, math, sys, gzip
from collections import Counter
from math import dist, hypot
from replay08 import *

def pos(m):
    return m['root'][12:15:2]

def inspect(clock,key,a,b,log=None):
    assert len(a)==len(b)
    spear=key.startswith('lancer')
    stat=Counter(rows=len(a),own=10,ally=10,weapon=10,lowered=10,boot=10,peer=10)
    def peak(k,v):
        if v>stat[k]: stat[k]=v
    old=False
    for i,(r,q) in enumerate(zip(a,b)):
        loc=(clock,key,i)
        for k in r:
            if k not in ('members','peer'):assert r[k]==q[k],(loc,k)
        assert len(r['members'])==len(q['members'])
        active=any(m['anchor'] for m in q['members'])
        tickgap=stepA=stepB=0
        stat['hits']+=len(q['hit'])
        for j,(m,n) in enumerate(zip(r['members'],q['members'])):
            for k in m.keys()|n.keys():
                if k not in ('root','weapon','boots','feet','phaseSpeed','anchor','pose','visible','ground'):
                    assert m[k]==n[k],(loc,j,k)
            assert m['visible'][:4]+m['visible'][5:]==n['visible'][:4]+n['visible'][5:],(loc,j,'cue')
            assert m['root'][:12]==n['root'][:12],(loc,j,'yaw')
            delta=[x-y for x,y in zip(n['root'][12:15],m['root'][12:15])]
            gap=hypot(delta[0],delta[2])
            tickgap=max(gap,tickgap)
            assert not n['ground'],(loc,j,'terrain')
            peak('leash',dist(pos(n),q['root'][:2]))
            stat['ally']=min(stat['ally'],*(dist(pos(n),p) for p in q['peer']))
            if n['lock'] or 'pivot' in n:
                stat['protected']+=1
                stat['translated']+=int(gap>1e-6)
                assert m['weapon'][:12]==n['weapon'][:12]
                assert m['pose'][:4]==n['pose'][:4] and m['visible']==n['visible'],(loc,j,'pose')
                for u,v in [(m['weapon'][12:15],n['weapon'][12:15]),*zip(m['boots'],n['boots'])]:
                    assert dist([x-y for x,y in zip(v,u)],delta)<2e-6,(loc,j,'relative')
                if abs(m['swing'])>=.8:
                    stat['strike']+=1
                    peak('strikeGap',gap)
                    if q['target']!=None:
                        _,x,z,*_=next(t for t in q['targets'] if t[0]==q['target'])
                        def tip(k):
                            w=k['weapon']
                            return dist([x,z],[w[12]+(.54 if spear else .306)*w[4],w[14]+(.54 if spear else .306)*w[6]])
                        peak('tipLoss',tip(n)-tip(m))
            if not n['anchor']:
                assert m['root']==n['root'] and m['weapon']==n['weapon'] and m['boots']==n['boots'],(loc,j,'unchanged')
            elif n['anchor'][2]:
                stat['standing']+=1
                if not n['lock'] and 'pivot' not in n:assert not any(n['pose'][1:4]),(loc,j,'standing')
            if gap>1e-6:
                for h,y,blocked in n['feet']:
                    if blocked or y<.00398 or y>.0261:stat['badFoot']+=1
            if i:
                prev=b[i-1]['members'][j]
                stepA=max(stepA,dist(pos(m),pos(a[i-1]['members'][j])))
                stepB=max(stepB,dist(pos(n),pos(prev)))
                if n['anchor'] and n['anchor'][2] and 'pivot' not in n and 'pivot' not in prev and not n['lock'] and not prev['lock']:
                    peak('drift',dist(pos(n),pos(prev)))
                if n['committed'] and n['anchor']:
                    peak('holdDrift',dist([x+y for x,y in zip(n['anchor'],q['root'])][:2],
                        [x+y for x,y in zip(prev['anchor'] or prev['off'],b[i-1]['root'])][:2]))
            for p in q['members']:
                if n is p:continue
                d=dist(pos(n),pos(p))
                stat['own']=min(stat['own'],d)
                if d<=1:
                    clear=view.shaft(n,p,spear)
                    stat['weapon']=min(stat['weapon'],clear)
                    if spear and n['visible'][5]>.99:stat['lowered']=min(stat['lowered'],clear)
        if i and (old or tickgap>1e-6) and len(b[i-1]['members'])==len(q['members']):
            sweep(b[i-1]['members'],q['members'],spear,stat)
            stat['sweeps']+=1
        if i and all(m['anchor'] and m['anchor'][2] for m in q['members']) and q['rest']:
            stat['moveA']+=int(stepA>1e-6)
            stat['moveB']+=int(stepB>1e-6)
        if i and q['cmd'] and old:
            peak('handoff',stepB)
        if old or tickgap>1e-6:peak('changedStep',stepB)
        if log is not None and (old or active or q['cmd'] or q['hit'] or q['remaps']):
            log.writerow([clock,key,i,round(q['t'],6),q['cmd'],q['target'],q['rest'],len(q['remaps']),int(active),
                          *[round(v,7) for v in (tickgap,stepA,stepB)]])
        peak('offset',tickgap)
        peak('peakA',stepA)
        peak('peakB',stepB)
        old=tickgap>1e-6
    return stat

fields='rows hits protected translated strike strikeGap tipLoss standing moveA moveB drift holdDrift offset peakA peakB changedStep handoff leash own ally weapon lowered sweeps peer boot badFoot'.split()
def run(clock,partial):
    with (work/(clock+'-summary.csv')).open('w') as f,gzip.open(work/(clock+'-timeline.csv.gz'),'wt') as g:
        table=csv.writer(f,lineterminator='\n')
        log=csv.writer(g,lineterminator='\n')
        table.writerow(['clock','key',*fields])
        log.writerow('clock drill tick t command target rest remaps anchor gap stepA stepB'.split())
        for key in trials():
            if partial and not path(clock,key,1).exists():continue
            r=inspect(clock,key,*load(clock,key),log)
            table.writerow([clock,key,*[round(r[k],7) for k in fields]])
            print(key,*[round(r[k],5) for k in 'offset changedStep strikeGap drift own weapon lowered boot badFoot'.split()],flush=True)

if __name__=='__main__':run(sys.argv[1],len(sys.argv)>2)
