"""Prepare the owner-supplied C02 figurine with the C01 inspection, bake and weld steps."""
import argparse
from collections import Counter
import json
from pathlib import Path
from io import BytesIO

import numpy as np
from PIL import Image

import prepare_soldier as prep
from bake_infantry import OUT, close

SOURCE = '0eff72596cb5e235412202879144d9c31b0bc906ff2d8d2d7d3b86b1ea55dc46'
DEST = OUT/'c02'


def components(inv):
    remaining = set(range(len(inv['faces'])))
    while remaining:
        queue = [min(remaining)]
        component = set()
        while queue:
            i = queue.pop()
            if i in remaining:
                component.add(i)
                remaining.remove(i)
                queue.extend(inv['faces'][i]['adjacent'])
        yield sorted(component)


def prepare(raw):
    prep.require(len(raw)==2382060 and prep.digest(raw)==SOURCE, 'Unexpected C02 original')
    doc, buf = prep.unpack(raw)
    mesh = prep.inspect(raw)
    p, faces, normals, colors, _, png = mesh
    prep.require(len(p)==516 and len(faces)==608 and normals is not None,'Unexpected geometry')
    inv = prep.inventory(mesh)
    prep.require(not inv['boundaryEdges'] and not inv['nonmanifoldEdges'], 'Invalid source edges')
    image, = doc['images']
    material, = doc['materials']
    with Image.open(BytesIO(prep.view(doc,buf,image['bufferView']))) as texture:
        texture.verify()
        dimensions = texture.size
    groups = []
    labels = [None]*len(faces)
    for ids in components(inv):
        tri = p[faces[ids]]
        lo,hi = tri.min(axis=(0,1)),tri.max(axis=(0,1))
        kind = ('left_leg' if lo[0]>0 else 'right_leg') if hi[1]<-.18 else 'buckle' if lo[2]>.08 else 'upper'
        groups.append(dict(component=kind, triangles=len(ids), bounds=[lo.tolist(),hi.tolist()],
                           positionCount=len(np.unique(tri.reshape(-1,3),axis=0))))
        for i in ids:
            points=p[faces[i]]
            x,y,z=points.mean(0)
            r,g,b=colors[i]
            part,role,shade='body','fixed','main'
            if kind.endswith('_leg'):
                part=kind
            elif kind=='upper':
                # The long sleeve triangles reach the cuff. Cut at their six-edge shoulder ring.
                if np.abs(points[:,0]).max()>.190:
                    part='right_arm' if x<0 else 'left_arm'
                    if r>.20:
                        role,shade='mitts','dark' if x<0 else 'main'
                elif y>.19 and r>.40:
                    role,shade='head','exposed'
                if b>.15 and b>r*2:
                    role='uniform'
                    shade='light' if y>.125 else 'dark' if y<-.19 or (part.endswith('arm') and y<-.04) else 'main'
            labels[i]=[part,role,shade]
    assert {a['component']:a['triangles'] for a in groups}==dict(upper=372,right_leg=100,left_leg=100,buckle=36)
    recipe=dict(sourceSha256=SOURCE, up=[0,1,0],forward=[0,0,1],groundOrigin=[0,float(p[:,1].min()),-.016],
                pivots={'body':[0,0,-.016],'right_arm':[-.135,.126,-.016],'left_arm':[.135,.126,-.016],
                        'right_leg':[-.080,-.229,-.016],'left_leg':[.080,-.229,-.016]},
                rightHandGrip=[-.273,-.110,-.022],labels=labels)
    asset=prep.bake(mesh,recipe)
    # close() welds in ground-relative space. Match the horizontal origin used above.
    centered=(p-[0,0,-.016],*mesh[1:])
    repairs=close(centered,asset,figurine=True)
    asset['stage']='C02'
    manifest=dict(originalSha256=SOURCE,originalBytes=len(raw),sourceVertices=len(p),originalTriangles=len(faces),
                  sourceComponents=groups,boundaryEdges=inv['boundaryEdges'],nonmanifoldEdges=inv['nonmanifoldEdges'],
                  material=material, pngSha256=png, pngSize=dimensions,repairs=repairs,
                  tools={x.name:prep.digest(x.read_bytes()) for x in [Path(__file__),Path(prep.__file__),Path(__file__).with_name('bake_infantry.py')]},
                  versions=dict(numpy=np.__version__,pillow=prep.pillow_version),
                  triangles=asset['triangles'],originalRegions=Counter(l[1] for l in labels),sections=[])
    for part in asset['parts']:
        vertices=len(part['records'])
        manifest['sections'].append(dict(name=part['name'],source=part['sourceTriangles'],vertices=vertices,
            triangles=part['triangles'],geometryBytes=vertices*37+len(part['indices'])*2,
            pivot=part['pivot'],grip=part.get('grip'),sole=part.get('sole')))
    return asset,recipe,manifest


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('original',type=Path)
    args=parser.parse_args()
    asset,recipe,manifest=prepare(args.original.read_bytes())
    DEST.mkdir(exist_ok=True)
    for name,obj in [('soldier',asset),('recipe',recipe),('manifest',manifest)]:
        data=(json.dumps(obj,allow_nan=False,sort_keys=True,indent=2 if name=='manifest' else None,
                         separators=(',',':'))+'\n').encode()
        (DEST/(name+'.json')).write_bytes(data)
        if name!='manifest':
            manifest['modelSha256' if name=='soldier' else 'recipeSha256']=prep.digest(data)
        print(name,prep.digest(data))
    print(manifest['originalRegions'])
    for part in manifest['sections']:
        print(part['name'],part['source'],part['triangles'],part['vertices'],part['geometryBytes'])

if __name__=='__main__':
    main()
