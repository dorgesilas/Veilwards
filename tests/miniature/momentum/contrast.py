"""Find visual clearance minima, turn lag and hit differences at equal timestamps."""
from trial import *
from math import dist,remainder,tau,atan2,degrees
def compare(clock):
    notes={}
    with lzma.open(out/(clock+'.jsonl.xz'),'rb') as f:
        for key in cases:
            pair=[json.loads(next(f).split(b'\t',1)[1]) for _ in range(2)]
            rec=notes[key]={'clearance':[], 'changes':[], 'maxLagTravel':[]}
            for rows in pair:
                low=(100,None)
                lag=peak=0
                for i,r in enumerate(rows):
                    if r['hit'] and r['targets']:
                        for h in r['hit']:
                            assert any(e[0]==h[2] and e[4]<=r['bounds'][0]+.001001 for e in r['targets']) or h[5]<=0
                    for m in r['members']:
                        for p in r['peer']:low=min(low,(dist(m['root'][12:15:2],p),i))
                    if not i:continue
                    prev=rows[i-1]
                    x,z=[a-b for a,b in zip(r['root'][:2],prev['root'][:2])]
                    if x or z:
                        diff=max(abs(degrees(remainder(atan2(x,z)-m['heading'],tau))) for m in r['members'])
                        lag=lag+dist([x,z],[0,0]) if diff>45 else 0
                        peak=max(peak,lag)
                rec['clearance'].append(low)
                rec['maxLagTravel'].append(peak)
            for i,(a,b) in enumerate(zip(*pair)):
                if a['hit']!=b['hit']:
                    rec['changes'].append([i,a['t'],*[[r['root'][:2],r['root'][9],r['eligible'],r['targets'],r['hit']] for r in [a,b]]])
    (out/(clock+'-contrast.json')).write_text(json.dumps(notes,indent=1))
    for j in range(2):
        print(clock,j,sorted((r['clearance'][j],k)for k,r in notes.items())[:3],flush=True)
for clock in sys.argv[1:] or clocks:compare(clock)
