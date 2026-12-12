"""Check the 20 imported geometry variants using C01 component matching."""
from pathlib import Path
import sys, json
import numpy as np

repo = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(repo/'tools'))
from prepare_enemy_model import read_glb
from prepare_nature import components, BUDGETS, digest

root = repo/'src/experiments/nature/meshy'
m = json.loads((root/'manifest.json').read_text())
rows = {}
trees = {}
for name, tiers in m['variants'].items():
    for k, v in tiers.items():
        raw = (root/v['file']).read_bytes()
        assert digest(raw) == v['sha256']
        doc, data = read_glb(raw)
        assert not doc.get('textures') and not doc.get('images')
        attrs = doc['meshes'][0]['primitives'][0]['attributes']
        def values(attr, size):
            a = doc['accessors'][attrs[attr]]
            buf = doc['bufferViews'][a['bufferView']]
            assert a['type'] == 'VEC'+str(size) and a['componentType'] == 5126
            return np.frombuffer(data, '<f4', a['count']*size, buf['byteOffset']).reshape(-1, 3, size)
        pos = values('POSITION', 3)
        col = values('COLOR_0', 4)
        assert len(pos) == len(col) == v['triangles'] and np.isfinite(pos).all() and pos[:,:,1].min() == 0
        assert (col[:,:,3] == 1).all() and (col == col[:,:1]).all() and (col >= 0).all() and (col <= 1).all()
        cat = 'rock' if name.startswith('rock') else 'tree'
        assert k == 'reference' or len(pos) <= BUDGETS[cat][['low','medium','high'].index(k)]
        n = int(components(pos.astype(float))[-1])
        assert n == (1 if cat == 'rock' else 3)
        rows[v['file']] = dict(triangles=len(pos), components=n, colors=len(np.unique(col[:,0,:3],axis=0)),
                               ground=float(pos[:,:,1].min()), opaque=True, images=0)
        if k == 'reference' and cat == 'tree':
            trees[name] = pos
before, after = trees['treeBefore'], trees['tree']
foot = before[:,:,1] < 0.25
assert np.allclose(before[foot], after[foot])
assert np.ptp(after[:,:,2]) > 1.75*np.ptp(before[:,:,2])
assert len(rows) == 20
print(json.dumps(rows,indent=2))
