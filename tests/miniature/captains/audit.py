"""Check current measurements without rewriting any upstream gate."""
import ast,json
from pathlib import Path
d=Path('evidence/P-VIS-03-P03-C08')
def rows(file):
    return [json.loads(line) for line in (d/file).read_text().splitlines()]
motion=[m['summary'] for m in json.loads((d/'P03-C08-motion.json').read_text())]
assert len(motion)==12
for r in motion:
    assert r['maxAngle']<=37.5 and r['maxStep']<.16 and r['maxReturn']<=.85 and r['late']<.001 and r['expanded']>0
print('Maximum angle, step, return',*(max(r[k] for r in motion) for k in ['maxAngle','maxStep','maxReturn']))
guards=[line for line in (d/'c07.txt').read_text().splitlines() if line.startswith('40-')]
assert len(guards)==8
for line in guards:
    r=ast.literal_eval(line[line.index('{'):])
    assert r['peer']>.19 and r['weapon']>.07 and r['lowered']>.15 and r['boot']>.05
    assert r['step']<=.16 and r['ground']==0 and r['plant']<1e-6
for r in json.loads((d/'P03-C08-park.json').read_text()):
    assert not r['outsideClaims'] and not r['advance']
    assert all(not m[3] for ms,z,az,gap,legal,hp,poses,n in r['frames'] if not legal for m in poses)
    assert any(g[0]>14 and g[4]=='emit' and g[-1] for g in r['gates'])
print('C07 guard sweeps and C08 parked re-entry passed')
cost=rows('stress.jsonl')
assert len(cost)==16
for r in cost:
    assert r['bodies']==r['visible']==200 and not any([r['paths'],r['stats']['drops'],r['stats']['bowDrops']])
    print(r['tag'],r['mode'],r['cpu'],r['calls'],r['tris'],r['arrows'],r['simul'])
print('Peak sampled heap and maximum post-GC heap',max(max(r['heap']) for r in cost),max(r['heap'][-1] for r in cost))
