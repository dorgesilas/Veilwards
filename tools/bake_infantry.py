"""C01 reviewed topology recipe and joint closures. Run after prepare_soldier.py inspection."""
import argparse
import json
from pathlib import Path
from collections import Counter
import numpy as np
import prepare_soldier as prep

OUT = Path(__file__).resolve().parents[1]/'src/experiments/infantry'
# Closed shoulder pads are separate islands in the source, retained on the tunic.
PADS = (72, 440)


def recipe(mesh, inv):
    p, faces, _, colors, _, _ = mesh
    pads = set(PADS)
    while True:
        new = pads.union(*(inv['faces'][i]['adjacent'] for i in pads))
        if new == pads:
            break
        pads = new
    assert len(pads) == 24
    labels = []
    for i, tri in enumerate(p[faces]):
        x, y, z = tri.mean(0)
        r, green, b = colors[i]
        side = 'right' if x < 0 else 'left'
        section, role, shade = 'body', 'fixed', 'main'
        if y < -.10 and min(tri[:,1]) < -.15:
            section = side + '_leg'
        elif i not in pads and abs(x) > .115 and y > -.05 and max(abs(tri[:,0])) > .125:
            section = side + '_arm'
        if section.endswith('arm') and r > .12:
            role, shade = 'mitts', 'dark' if x < 0 else 'main'
        elif section == 'body' and y > .333 and abs(x) < .06:
            role, shade = 'head', 'exposed'
        elif b > 1.5*r and b > .045:
            role = 'uniform'
            shade = 'light' if i in pads else 'dark' if y < -.06 or b < .085 else 'main'
        labels.append([section, role, shade])
    return dict(sourceSha256=prep.SOURCE, up=[0,1,0], forward=[0,0,1],
                groundOrigin=[0,float(p[:,1].min()),0], rightHandGrip=[-.242,-.006,.015],
                handScale={'right_arm':[1.85,1.40,1.75],'left_arm':[1.18,1.15,1.18]},
                pivots={'body':[0,0,0], 'right_leg':[-.072,-.087,0], 'left_leg':[.072,-.087,0],
                        'right_arm':[-.123,.267,-.017], 'left_arm':[.123,.267,-.017]}, labels=labels)


def close(mesh, asset, *, figurine=False):
    p, faces = mesh[:2]
    world = (p-[0,p[:,1].min(),0])/asset['sourceHeight']
    repairs = []
    for part in asset['parts']:
        name = part['name']
        pivot = np.array(part['pivot'])
        # Directed boundary loops in welded position space. Preserve UV and normal splits in records.
        edges = {}
        for tri in faces[part['sourceFaces']]:
            a,b,c = map(tuple,world[tri])
            for u,v in ((a,b),(b,c),(c,a)):
                if (v,u) in edges:
                    del edges[v,u]
                else:
                    edges[u,v] = True
        ring = dict(edges.keys())
        assert len(ring) == len(edges)
        while ring:
            loop = [min(ring)]
            while (nxt := ring.pop(loop[-1])) != loop[0]:
                loop.append(nxt)
            root = np.array(loop)
            center = root.mean(0)
            arm = center[1] > .6
            assert len(loop) == (6 if figurine else 4 if arm else 5)
            side = np.sign(center[0])
            if figurine:
                # The replacement has intact, closed leg islands underneath the tunic.
                assert arm
                shift = np.array([side*.039, -.012, 0]) if name=='body' else np.array([-side*.035, .026, 0])
                rgb, role = [.92]*3, 'uniform'
            elif arm:
                shift = np.array([side*(.046 if name=='body' else -.046),0,0])
                rgb, role = [.84]*3, 'uniform'
            else:
                shift = np.array([0,-.019 if name=='body' else .046,0])
                rgb, role = [.030,.033,.035], 'fixed'
            # Taper an overlapping cuff and close its far end. Reverse each source boundary edge.
            tip = center + shift + (root-center)*(.70 if name=='body' else .90)
            count = 0
            for j,a in enumerate(root):
                k=(j+1)%len(root)
                for x,y,z in [(root[k],a,tip[j]),(root[k],tip[j],tip[k]),(tip[k],tip[j],center+shift)]:
                    normal = np.cross(y-x,z-x)
                    normal /= np.linalg.norm(normal)
                    for vertex in (x,y,z):
                        part['indices'].append(len(part['records']))
                        part['records'].append([*(vertex-pivot),*normal,*rgb,prep.ROLES.index(role),0])
                    count += 1
            repairs.append(dict(section=name, ring=len(loop), offset=shift.tolist(), triangles=count))
            part['triangles'] += count
            asset['addedTriangles'] += count
            asset['triangles'] += count
        # Weld exact packed records only when their color roles and normals also agree.
        # Suppress tiny PNG variations while retaining the authored luminance steps.
        for row in part['records']:
            step = .005 if row[9] == 0 else .05
            row[6:9] = [round(v / step) * step for v in row[6:9]]
        keys, records, indices = {}, [], []
        for j in part['indices']:
            row = [round(float(x),7) for x in part['records'][j][:9]] + part['records'][j][9:]
            key = tuple(row)
            if key not in keys:
                keys[key]=len(records)
                records.append(row)
            indices.append(keys[key])
        part['records'],part['indices'] = records,indices
        part['sourceTriangles'] = len(part.pop('sourceFaces'))
        # Validate geometric closure on the final rounded records, including original UV seams.
        xyz = np.array(records)[:,:3]
        pts = [tuple(v) for v in np.round(xyz,5)]
        directed = Counter()
        for a,b,c in np.array(indices).reshape(-1,3):
            for u,v in ((a,b),(b,c),(c,a)):
                directed[pts[u],pts[v]] += 1
        assert all(n == 1 and directed[v,u] == 1 for (u,v),n in directed.items()), name
    assert (len(repairs),asset['triangles']) == ((4,680) if figurine else (8,672))
    return repairs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('original', type=Path)
    args = ap.parse_args()
    raw = prep.read_original(args.original)
    mesh = prep.inspect(raw)
    assert (len(mesh[0]),len(mesh[1])) == prep.COUNTS
    inv = prep.inventory(mesh)
    settings = recipe(mesh,inv)
    # The authored mitt fits inside the existing refined hilt. Expand only hand
    # vertices (including the shared cuff), and keep all original face indices.
    pos,tri,normals,*rest = mesh
    pos=pos.copy()
    normals=normals.copy()
    for side,scale in settings['handScale'].items():
        use=[i for i,(piece,role,_) in enumerate(settings['labels']) if piece==side and role=='mitts']
        points=np.unique(tri[use])
        center=np.array([-.244 if side=='right_arm' else .244,-.006,.029])
        pos[points]=center+(pos[points]-center)*scale
        normals[points]/=scale
        normals[points]/=np.linalg.norm(normals[points],axis=1)[:,None]
    mesh=(pos,tri,normals,*rest)
    asset = prep.bake(mesh,settings)
    repairs = close(mesh,asset)
    asset['stage']='C01'
    def write(name, obj):
        data = (json.dumps(obj, sort_keys=True, allow_nan=False, indent=2 if name=='manifest' else None,
                           separators=(',',':'))+'\n').encode()
        (OUT/(name+'.json')).write_bytes(data)
        return prep.digest(data)
    manifest = dict(originalSha256=prep.digest(raw), originalBytes=len(raw), sourceVertices=len(mesh[0]),
                    pngSha256=inv['pngSha256'], originalTriangles=len(mesh[1]), triangles=asset['triangles'],
                    versions=dict(numpy=np.__version__,pillow=prep.pillow_version),
                    tools={x.name:prep.digest(x.read_bytes()) for x in [Path(__file__),Path(prep.__file__)]},
                    recipeSha256=write('recipe',settings), modelSha256=write('soldier',asset), repairs=repairs,
                    sections=[dict(name=x['name'],triangles=x['triangles'],source=x['sourceTriangles'],
                                   vertices=len(x['records']),pivot=x['pivot'],sole=x.get('sole'),grip=x.get('grip'))
                              for x in asset['parts']],
                    originalRegions=Counter(x[1] for x in settings['labels']))
    print(write('manifest',manifest),manifest['originalRegions'])
    for s in manifest['sections']:
        print(s['name'],s['source'],s['triangles'],s['vertices'])

if __name__=='__main__':
    main()
