"""Compare C10 with P04-C01 on identical rank input."""
import json,hashlib
from pathlib import Path

def compare(a,b,suffix):
    before,after=(Path('dist',tag+'-'+suffix).read_bytes() for tag in (a,b))
    assert before==after,(a,b,suffix)
    print(a,b,suffix,hashlib.sha256(before).hexdigest())

for a,b,slot in [('P03-C10','P04-C01',0)]:
    compare(a,b,'authority10')
    def samples(tag):
        frames=map(json.loads,Path('dist',tag+'-recovery').read_text().splitlines())
        return {(f['role'],f['clock'],f['ms']):f['rows'] for f in frames if f['mode']=='rank'}
    x,y=samples(a),samples(b)
    assert x.keys()==y.keys()
    for key in x:
        for u,v in zip(x[key],y[key],strict=True):
            for k in ('station','root','display','swing','target','phase','grips' if u['writer'].startswith('equip') else 'ready'):
                if k=="grips" and "Longbow" in u["writer"]:continue
                assert u.get(k)==v.get(k),(key,k)
    for c in (20,40,9):
        def wind(data):
            return min(rows[slot]['raw'] for (role,clock,t),rows in data.items()
                       if role=='vanguard' and c==clock and 480<=t<=600)
        print(a,c,'late raw pitch',wind(x),wind(y))
        assert wind(y)>=1.23
    def guard(data,start,end):
        return [rows[3]['guard'] for (role,c,t),rows in data.items()
                if role=='lancer' and c==40 and start<=t<=end]
    if slot==2:
        assert min(guard(x,2520,2680))<.5 and min(guard(y,2520,2680))==1
    else:
        assert min(guard(y,360,400))==0 # real peer still closes the shaft
        assert max(guard(y,440,600))<=.38
    for tag in (a,b):
        stats=json.loads(Path('dist',tag+'-replay.txt').read_text())
        assert stats['opens'] and stats['folds'] and stats['attacks']
        if tag==b:assert stats['redraw']<1e-6 and not stats['rebound'] and not stats['shaft']
        print(stats)
rows=list(map(json.loads,(Path(__file__).parent/'recovery.jsonl').read_text().splitlines()))
assert len(rows)==12
for r in rows:
    assert r['maxAngle']<=37.5 and r['maxStep']<.16 and r['maxReturn']<=.85 and r['late']<.001 and r['expanded']>0
print('Recovery passed',len(rows))
