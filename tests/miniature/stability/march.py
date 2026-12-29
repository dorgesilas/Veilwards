"""Check the C03 trials on actual actors. Compare every sample before summarizing."""
import json
import math
from pathlib import Path

def source(tag,kind):
    return Path(f'dist/{tag}-{kind}.json')

for kind in ['rows','motion']:
    assert source('stage2',kind).read_bytes() == source('forced',kind).read_bytes()
assert Path('dist/stage1-authority.ndjson').read_bytes()==Path('dist/stage2-authority.ndjson').read_bytes()
results={}
for tag in ['stage1','stage2','mixed9']:
    data=json.loads(source(tag,'motion').read_text())
    traces=json.loads(source(tag,'rows').read_text())
    assert len(data)==len(traces)==84
    for trial,(role,clock,mode,rows) in zip(data,traces):
        assert all(o['ok'] for o in trial['orders'])
        if mode=='brake':
            assert len({tuple(r[1:3]) for r in rows if 1600<=r[0]<=2400})==1
        if mode=='aligned':
            assert rows[-1][1:3]==[7,11]
        if tag!='stage1' and mode in ('aligned','right'):
            assert trial['orders'][0]['root']==clock
        if mode in ('reverse','right'):
            assert rows[1][3]!=rows[0][3]
        for a,b in zip(rows,rows[1:]):
            assert math.dist(a[1:3],b[1:3])<=trial['maxSpeed']*(b[0]-a[0])/1000+1e-8
        trial['peakBodyStep']=max(math.dist(a[j:j+2],b[j:j+2]) for a,b in zip(rows,rows[1:]) for j in range(9,len(a),8))
        trial['minOccupancy']=min(r[7] for r in rows if r[7]!=None)
    print(tag,sum(len(t[3]) for t in traces),max(d['peakBodyStep'] for d in data),min(d['minOccupancy'] for d in data))
    results[tag]=data
Path('evidence/P-VIS-03-P03-C09/march.json').write_text(json.dumps(results,separators=(',',':'))+'\n')
