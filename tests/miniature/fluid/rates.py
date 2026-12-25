"""Additional aligned frames in the two repeat clocks at common simulation times."""
from check import *
import tempfile
# Reuse the same crop, captions and submitted-matrix assertions.
frame=Path('tests/miniature/fluid/frames.py').read_text().split('with browser(),')[0]
exec(frame)
series={'jog':[2*i for i in (54,70,88,98,118,230)],
        'march45':[2*i for i in (27,30,34,37,44,165)]}
with browser(),tempfile.TemporaryDirectory() as tmp:
    traceDir=Path(tmp)
    for clock,dt in [('20','.02'),('variable','(rows.length%2?.012:.028)')]:
        version='C04-'+clock
        src=(base.script()+observe).replace('miniatureStep(.04)','miniatureStep('+dt+')')
        page,js=lab.open_page(source,(720,540),script=src)
        for role in ['vanguard','lancer']:
            for name in series:
                key=role+'-'+name
                rows=run(js,key,clock)
                from math import dist
                def offset(i,j):
                    r=rows[i]
                    return [a-b for a,b in zip(xy(r['members'][j]),r['root'][:2])]
                if name=='jog':
                    z=[r['members'][1]['off'][1] for r in rows]
                    dz=sum(abs(z[i]-z[i-1]) for i in range(131,267))
                    assert dz<.3
                    print(clock,key,'ID1 cumulative depth',dz)
                else:
                    rms=max((sum(dist(offset(56,j),offset(i,j))**2 for j in range(5))/5)**.5
                            for i in range(56,75) if rows[i]['root'][:2]==rows[56]['root'][:2])
                    print(clock,key,'max pre-translation RMS',rms)
                    assert rms<.1
                with gzip.open(traceDir/(key+'.json.gz'),'wt') as f:json.dump(rows,f)
                for view in ['RTS','detail']:
                    print(version,end=' ')
                    capture(page,js,key,view,traceDir)
        page.close()
