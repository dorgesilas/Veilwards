"""Publish matched distributions without conflating readback, frame cadence and CPU."""
import json,csv
from statistics import median,quantiles
from pathlib import Path
dst=Path('evidence/P-VIS-03-P02-C08/candidate')
def read(name):return json.loads((dst/(name+'.json')).read_text())
jobs='steady arrival idle reverse fight traffic'.split()
builds=(5,6,8)
def stats(values):
    q=list(values)
    return f"{median(q):.2f} / {quantiles(q,n=20,method='inclusive')[18]:.2f}"
cpu,repeated,render,heap,events=map(read,['cpu','repeat','render','heap','gc'])
pace=list(csv.DictReader((dst/'pace.csv').open()))
print('### CPU and frame cadence\n')
print('All times are median / p95 milliseconds. CPU shows viewer preparation and unit drawing only. Loop adds simulation and the remaining CPU work of the first run. Readback forces pixel completion. Cadence measures the intervals between browser animation callbacks in a separate run.\n')
print('| Job | Build | CPU | Repeat CPU | Loop | Readback | Cadence | Calls | Triangles |')
print('|---|---|---|---|---|---|---|---|---|')
def span(ns):
    low,high=min(ns),max(ns)
    return str(low) if low==high else f'{low}–{high}'
for job in jobs:
    for i,n in enumerate(builds):
        frames=render[job][i]
        assert [r[2:] for r in frames]==[r[2:] for r in render[job][0]]
        samples=[float(r['wall']) for r in pace if r['job']==job and int(r['build'])==n]
        assert len(samples)==(72 if job=='arrival' else 28)
        def timing(data,col=0):return stats(r[col] for r in data[job][i])
        print('|',job,'| C0'+str(n),'|',timing(cpu),'|',timing(repeated),'|',timing(cpu,1),'|',timing(render,1),'|',stats(samples),'|',span([r[2] for r in frames]),'|',span([r[3] for r in frames]),'|')
print('\n### Allocation samples and garbage collection\n')
print('Approximate sampled bytes per four jobs, including setup and warm-up. The three function columns give C08 self samples. The last column sums traced GC durations in a separate run.\n')
print('| Job | Build | Bytes | Admission | Moving anchors | Placement | Minor | Major | GC ms |')
print('|---|---|---|---|---|---|---|---|---|')
for job in jobs:
    for i,n in enumerate(builds):
        total,own=heap[job][i]
        gc=events[str(n)][job]
        print('|',job,'| C0'+str(n),'|',f'{total:,}','|',' | '.join(str(own.get(f,0)) if n==8 else '—' for f in ('keepFormation','walkAnchors','placeAnchor')),'|',sum(e['name']=='MinorGC' for e in gc),'|',sum(e['name']=='MajorGC' for e in gc),'|',round(sum(e['dur'] for e in gc)/1000,2),'|')
