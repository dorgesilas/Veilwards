"""Verify schedule-matched canonical and cue records including RNG. Also quantify the baseline differences between schedules."""
from replay08 import *
from zipfile import ZipFile
import csv
with (dst/'draws.csv').open('w') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['set','clock','case','rows','sha256_of_uncompressed_pair'])
    for kind in ['orders','stress']:
        for c in clocks:
            with ZipFile(work/f'{c}-{kind}.zip') as z:
                def get(key):
                    a,b=[gzip.decompress(z.read(key+n+'.gz')) for n in 'AB']
                    assert a==b
                    rows=json.loads(a)
                    w.writerow([kind,c,key,len(rows.get('rows',[]) if isinstance(rows,dict) else rows),hashlib.sha256(a).hexdigest()])
                    return rows
                for role in ('vanguard','lancer'):
                    reference=get(role+'always')
                    for mode in ('skip','none','repeat'):
                        rows=get(role+mode)
                        assert len(reference)==len(rows)
                        different=[i for i,(x,y) in enumerate(zip(reference,rows)) if x[0]!=y[0]]
                        print(kind,c,role,mode,'cross-mode differences in both builds',len(different))
                if kind=='orders':
                    for key in 'excluded cost queue attackMove defend manual passage block duel mixed crowd'.split():get(key)
            print(c,kind,'passed',flush=True)
