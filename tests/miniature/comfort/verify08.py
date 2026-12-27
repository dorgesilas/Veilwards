"""Enforce display limits separately from the canonical comparator and inherited tests."""
import csv, shutil, sys
from replay08 import dst, work, trials, clocks

def table(file):
    return list(csv.DictReader(file.open()))
def verify(c):
    rows=table(work/f'{c}-summary.csv')
    assert len(rows)==len(trials()) and {r['key'] for r in rows}==set(trials())
    for q in rows:
        for k in 'strikeGap tipLoss moveB drift badFoot'.split():assert float(q[k])==0,(q,k)
        for k,limit in dict(own=.19,weapon=.07,lowered=.15,peer=.19,boot=.05).items():
            assert float(q[k])>limit,(q,k)
        for k,limit in dict(peakB=.16,leash=1.35001).items():assert float(q[k])<=limit,(q,k)
    for k in ('rows','hits','protected','translated','strike','standing','moveA','moveB','sweeps'):
        print(k,sum(int(q[k]) for q in rows))
    for k in ('peakA','peakB','changedStep','handoff','leash','holdDrift','own','ally','weapon','lowered','peer','boot'):
        metric=max if k in ('peakA','peakB','changedStep','handoff','leash','holdDrift') else min
        print(k,*metric((float(r[k]),r['key']) for r in rows))
    feet=table(dst/f'support-{c}.csv')
    assert len(feet)==2*len(rows)
    for build in 'AB':
        samples=[q for q in feet if q['build']==build]
        for k in ('open','committed','stepIn','late','settled','support'):
            print(build,k,sum(int(q[k]) for q in samples))
        for k in ('openDrift','sole','plant','baseStep','windup','idleBoot'):
            print(build,k,*max((float(r[k]),r['case']) for r in samples))
        for q in samples:
            assert int(q['late'])==0 and float(q['baseStep'])<=.10001,(q,'base')
            assert float(q['openDrift'])<.006 and float(q['sole'])<.00001,(q,'support')
            assert float(q['idleBoot'])<.00001,q
    a,b=[table(work/f'interrupt{c}{i}.csv') for i in (0,1)]
    assert len(a)==len(b)==96
    for x,y in zip(a,b):
        for k in ('role','x','z','tick','strongTipGap'):assert x[k]==y[k],(x,y)
        for k in ('reachShift','movingPlant'):assert float(y[k])==0,y
        assert float(y['largestStep'])<=.16
    for k,limit in [('own',.19),('weapon',.07),('lowered',.15)]:
        close=[(x,y) for x,y in zip(a,b) if float(y[k])<limit]
        print('interrupt',k,len(close),min(float(y[k]) for y in b))
        assert all(float(y[k])>=float(x[k]) for x,y in close)
    print('positiveSwingShift',max(float(q['positiveSwingShift']) for q in b))
    for suffix in ('-summary.csv','-timeline.csv.gz'):
        shutil.copy(work/(c+suffix),dst)
    for i in (0,1):shutil.copy(work/f'interrupt{c}{i}.csv',dst)
if __name__=='__main__':
    for c in sys.argv[1:] or clocks:
        print('clock',c)
        verify(c)
