"""Prepare P03 colour and shape corrections from the accepted P02 GLBs only."""
import json
import struct
from pathlib import Path

import numpy as np
from prepare_nature import components, digest, encode_glb, rgb

ROOT = Path(__file__).resolve().parents[1] / "src/experiments/nature"
BASE = ROOT / "meshy"


def refine(raw):
    size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+size])
    payload = raw[28+size:]
    def array(i, width):
        v = doc['bufferViews'][i]
        return np.frombuffer(payload, '<f4', count=v['byteLength']//4,
                             offset=v['byteOffset']).reshape(-1, width).astype(float)

    t = array(0, 3).reshape(-1, 3, 3)
    linear = array(2, 4)[::3, :3]
    color = np.where(linear <= .0031308, linear*12.92, 1.055*linear**(1/2.4)-.055)
    _, _, indices, count = components(t)
    if count != 3:
        raise ValueError(f'Expected two crowns and one trunk, found {count} components')
    wood = indices[t.min(axis=1)[:, 1].argmin()]
    for i in range(count):
        if i == wood:
            continue
        mask = indices == i
        p = t[mask]
        mid = (p.min((0, 1)) + p.max((0, 1))) * .5
        large = np.ptp(p[:, :, 0]) > 1.5
        # Ease back protruding lobes around their own centres. Keep the branch
        # roots seated, spread upper foliage and lift the subordinate crown.
        dx, y, dz = (p-mid).transpose(2, 0, 1)
        lift = np.clip((y+.48)*1.06, 0, 1)
        weight = np.clip(abs(dz)/(.99 if large else .83), 0, 1)
        p[:, :, 2] -= dz*weight*(.21 if large else .30)
        p[:, :, 2] += lift*(.085 if large else -.075)
        p[:, :, 0] += dx*(.055 if large else .10)*lift
        p[:, :, 1] += (.075 if not large else .027)*lift*(1-weight)
        t[mask] = p
        # Transfer broad green bands from the local oak, retaining the imported
        # light/dark ordering. No upper foliage tint is applied to the wood.
        value = color[mask, 1]*255
        k = np.clip((value-56)/88, 0, 1)[:, None]
        k = np.clip(.88*k+.12*lift.mean(axis=1)[:, None], 0, 1)
        color[mask] = rgb('446941')*(1-k)+rgb('89ab59')*k
    return t, color


def main():
    out = ROOT/'grove'
    out.mkdir(exist_ok=True)
    data = json.loads((BASE/'manifest.json').read_text())
    entries = {}
    for tier, source in data['variants']['tree'].items():
        raw = (BASE/source['file']).read_bytes()
        if digest(raw) != source['sha256']:
            raise ValueError('Unexpected C02 derivative')
        t, color = refine(raw)
        name = 'grove-'+tier
        buf = encode_glb(name, t, color)
        (out/(name+'.glb')).write_bytes(buf)
        entries[tier] = dict(file=name+'.glb', origin=source['sha256'], sha256=digest(buf),
                             triangles=len(t), dimensions=np.ptp(t, axis=(0,1)).round(5).tolist(), bytes=len(buf))
        print(tier, entries[tier]['dimensions'])
    info = dict(units='tile', axes=data['axes'], pivot='P02 trunk foot, Y=0',
                material='opaque linear COLOR_0, flat face normals, no maps', variants={'grove':entries})
    (out/'manifest.json').write_text(json.dumps(info, indent=2)+'\n')


if __name__ == '__main__':
    main()
