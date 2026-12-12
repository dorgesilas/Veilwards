"""Exercise the importer with synthetic, textured solids in a private temporary folder."""
import json
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

import numpy as np
import trimesh
from PIL import Image
from scipy.spatial import ConvexHull
import prepare_nature as prep
from pack_nature import pack


def fixture(n,offset,depth=1):
    i=np.arange(n)
    y=(i+.5)*2/n-1
    angle=i*np.pi*(3-np.sqrt(5))
    p=np.stack([np.sqrt(1-y*y)*np.cos(angle),y,depth*np.sqrt(1-y*y)*np.sin(angle)],axis=1)
    h=ConvexHull(p)
    f=h.simplices.copy()
    tri=p[f]
    flip=(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])*h.equations[:,:3]).sum(1)<0
    f[flip]=f[flip,::-1]
    img=Image.new('RGB',(8,8),'#72884a')
    img.paste('#8b5637',(0,4,8,8))
    uv=p[:,:2]*.49+.5
    return trimesh.Trimesh(p+[offset,0,0],f,process=False,
        visual=trimesh.visual.texture.TextureVisuals(uv=uv,image=img))


with tempfile.TemporaryDirectory() as d:
    folder=Path(d)
    print('SYNTHETIC FIXTURES ONLY. These hashes are temporary test data.')
    for key,meshes in [('tree',[fixture(510,0,.44)]),('rock',[fixture(148,i*3) for i in range(3)]),
                       ('bush',[fixture(250598,0)])]:
        trimesh.Scene(meshes).export(str(folder/prep.SOURCE[key][0]))
    out=folder/'library'
    with patch.object(sys,'argv',['test','--sources',d,'--out',str(out)]):
        prep.main()
    manifest=json.loads((out/'manifest.json').read_text())
    assert manifest['rockComponents']==[292]*3
    v=manifest['variants']
    assert v['tree']['reference']['dimensions'][2]>1.9*v['treeBefore']['reference']['dimensions'][2]
    assert max(m['triangles'] for m in v['bushSource'].values())<=850
    assert 'reference' not in v['bushSource']
    assert 'bushSource' in pack(out)
    for key,levels in v.items():
        for meta in levels.values():
            m=trimesh.load_mesh(out/meta['file'],process=False)
            assert np.isclose(m.bounds[0,1],0)
            assert len(m.faces)==meta['triangles']
            raw=(out/meta["file"]).read_bytes()
            rgba=np.frombuffer(raw[-len(m.faces)*48:],dtype="<f4").reshape(-1,4)
            assert np.ptp(rgba[:,1])>0 and np.all(rgba[:,3]==1)
    print('PASS / synthetic import, separation, deformation, decimation, pigments, ground, runtime pack')
