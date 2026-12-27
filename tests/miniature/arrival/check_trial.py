"""Measure the raw experiment, including failures. Never omit a jump on release."""
from run_trial import OUT, clocks, schedules, position
import csv
import gzip
import json
import math
from pathlib import Path
from collections import Counter
from compare import sweep

REPORT = Path('evidence/P-VIS-03-P02-C08')

def load(clock,key):
    return [json.loads(gzip.decompress((OUT/f'{clock}-{key}-{n}.gz').read_bytes())) for n in range(2)]

def distance(m,n):
    return math.dist(position(m),position(n))

def locked(row,m):
    return (row['target'] is not None or m['lock'] or m['rank'] or m['committed']
            or m.get('active') or m.get('armed') is not None or m.get('facing') is not None
            or any(m['visible'][5:]) or 'pivot' in m)

def inspect(clock,key,a,b,log):
    assert len(a)==len(b)
    metrics = Counter(peer=10,weapon=10,boot=10)
    diff=protected=held=0
    maxgap=peak_a=peak_b=cost=0
    start_a=start_b=0
    release=0
    reason=set()
    for i,(r,q) in enumerate(zip(a,b)):
        tag=(clock,key,i)
        for field in r.keys()|q.keys():
            if field not in ('test','members'):assert r[field]==q[field],(tag,field)
        holding,why,travel=q['test']
        if why:reason.add(why)
        held+=int(holding)
        assert len(r['members'])==len(q['members'])
        gap=step_a=step_b=0
        for m,n in zip(r['members'],q['members']):
            for field in m.keys()|n.keys():
                if field not in ('root','boots','weapon','phaseSpeed'):
                    assert m[field]==n[field],(tag,m['id'],field)
            if locked(r,m) or not holding:
                assert all(m[k]==n[k] for k in ['root','boots','weapon']),(tag,m['id'],'protected')
                protected+=int(bool(locked(r,m)))
            assert m['root'][:12]==n['root'][:12],(tag,'orientation')
            gap=max(gap,distance(m,n))
            if not i:continue
            j=m['id']
            before=next((u for u in a[i-1]['members'] if u['id']==j),None)
            if not before:continue
            prior=next(u for u in b[i-1]['members'] if u['id']==j)
            step_a=max(step_a,distance(before,m))
            step_b=max(step_b,distance(prior,n))
            if holding:
                assert not n['ground'] and math.dist(position(n),q['root'][:2])<=1.35001
                if not travel:
                    assert distance(prior,n)<1e-6,(tag,'idle drift')
                    assert all(math.dist(u,v)<1e-6 for u,v in zip(prior['boots'],n['boots'])),(tag,'idle foot')
        if i and (holding or b[i-1]['test'][0]) and len(b[i-1]['members'])==len(q['members']):
            sweep(b[i-1]['members'],q['members'],key.startswith('lancer'),metrics)
            metrics['intervals']+=1
        if holding and not travel:
            start_a+=int(step_a>1e-6)
            start_b+=int(step_b>1e-6)
        if i and (holding or b[i-1]['test'][0]):
            cost=max(cost,step_b-step_a)
        if i and b[i-1]['test'][0] and not holding and why!='travel':
            release=max(release,step_b-step_a)
        peak_a=max(peak_a,step_a)
        peak_b=max(peak_b,step_b)
        maxgap=max(gap,maxgap)
        diff+=int(gap>1e-6)
        if log is not None:
            log.writerow([clock,key,i,round(q['t'],5),q['cmd'],q['target'],q['rest'],holding,why,
                          *[round(v,7) for v in (travel,gap,step_a,step_b)]])
    return dict(clock=clock,drill=key,rows=len(a),protectedMembers=protected,held=held,changed=diff,
        stationaryMovesA=start_a,stationaryMovesB=start_b,maxGap=maxgap,peakA=peak_a,peakB=peak_b,
        maxAddedGroupStep=cost,extraOnCut=release,events=' '.join(sorted(reason)),sweeps=metrics['intervals'],
        **{k:metrics[k] if metrics['intervals'] else '' for k in ['peer','weapon','boot']})

def main():
    REPORT.mkdir(exist_ok=True)
    results=[]
    with gzip.open(OUT/'timeline.csv.gz','wt') as f:
        log=csv.writer(f,lineterminator='\n')
        log.writerow('clock drill tick t command target rest held event travel gap stepA stepB'.split())
        for clock in clocks:
            for key,_ in schedules():
                row=inspect(clock,key,*load(clock,key),log)
                print(clock,key,row['held'],row['stationaryMovesA'],round(row['maxGap'],5),
                      round(row['maxAddedGroupStep'],5),row['events'],flush=True)
                case=key.split('-')[1]
                assert not row['stationaryMovesB']
                if case in ('rest45','open90','long','hold') or key=='vanguard-rest90':
                    assert row['held'] and row['stationaryMovesA'] and row['maxGap']>.09
                if case in ('straight','forward'):assert row['maxGap']<1e-6
                if case=='peel':assert row['maxGap']<1e-6
                results.append(row)
    with (REPORT/'results.csv').open('w') as f:
        table=csv.DictWriter(f,list(results[0]),lineterminator='\n')
        table.writeheader()
        for row in results:
            table.writerow({k:round(v,7) if isinstance(v,float) else v for k,v in row.items()})
    with (REPORT/'timeline.csv.gz').open('wb') as f:
        f.write(gzip.compress(gzip.decompress((OUT/'timeline.csv.gz').read_bytes()),mtime=0))
    print('Total rows',sum(q['rows'] for q in results))
    print('Protected poses',sum(q['protectedMembers'] for q in results))
    print('Max added step',max(q['maxAddedGroupStep'] for q in results))

if __name__=='__main__': main()
