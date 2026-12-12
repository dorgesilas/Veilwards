"""P02 C01. Emit a sparse hem edit and independently usable closed helmet meshes."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import math

LAB = Path(__file__).resolve().parents[1]/'src/experiments/infantry'
BASE = '2f6d18552d24dbf3e8fa4cf0c24fd31222df0de8989ae7b039f3606c23e18c03'
DROP = .028
# World heights before scaling, lateral radii, depth radii. Front is +Z.
PROFILES = {
    'nasal': [(.858,.185,.162),(.893,.185,.162),(.898,.174,.151),
              (.964,.167,.143),(1.029,.120,.102)],
    'brim': [(.852,.223,.198),(.870,.223,.198),(.905,.175,.157),
             (.973,.165,.144),(1.024,.126,.107)],
}


def normal(a,b,c):
    u=[x-y for x,y in zip(b,a)]
    v=[x-y for x,y in zip(c,a)]
    n=[u[i-2]*v[i-1]-u[i-1]*v[i-2] for i in range(3)]
    length=math.hypot(*n)
    assert length>1e-10
    return [round(x/length,7) for x in n]


def validate(part):
    rows=part['records']
    pts=[tuple(round(v,5) for v in r[:3]) for r in rows]
    edges=Counter()
    for i in range(0,len(part['indices']),3):
        a,b,c=[pts[j] for j in part['indices'][i:i+3]]
        normal(a,b,c)
        edges.update([(a,b),(b,c),(c,a)])
    assert all(count==1 and edges[v,u]==1 for (u,v),count in edges.items()),part.get('name','helmet')
    return dict(triangles=len(part['indices'])//3,records=len(rows),
                bytes=len(rows)*37+len(part['indices'])*2)


def hem(body):
    # The only records below .25 are the ten vertices of the bottom ring.
    pts=[row[:3] for row in body['records']]
    ring={i for i,p in enumerate(pts) if p[1]+body['pivot'][1]<.25}
    assert len({tuple(pts[i]) for i in ring})==10
    original=pts.copy()
    for i in ring:
        x,y,z=pts[i]
        # Square off the diagonal corners above the boot collar. The lateral
        # and depth extrema move only 2.5% and 5% respectively.
        if abs(x)>.16:
            x*=1.025
        elif abs(x)>.1:
            x,z=math.copysign(.156,x),math.copysign(.098,z)
        else:
            x,z=math.copysign(.084,x),z*1.05
        pts[i]=[round(x,7),round(y-DROP,7),round(z,7)]
    # Rotate the imported smooth normals by the local change in face normals.
    # Only records sharing an edited triangle receive a new normal.
    normals={}
    for j in range(0,len(body['indices']),3):
        tri=body['indices'][j:j+3]
        if not ring.intersection(tri):
            continue
        before,after=[normal(*(mesh[i] for i in tri)) for mesh in (original,pts)]
        for i in tri:
            weights=normals.setdefault(i,[[],[]])
            weights[0].append(before)
            weights[1].append(after)
    edits=[]
    for i,(old,new) in sorted(normals.items()):
        a,b=[unit([sum(c) for c in zip(*values)]) for values in (old,new)]
        axis=cross(a,b)
        n=body['records'][i][3:6]
        first=cross(axis,n)
        second=cross(axis,first)
        denom=1+sum(x*y for x,y in zip(a,b))
        rotated=unit([x+y+z/denom for x,y,z in zip(n,first,second)])
        values=pts[i]+[round(v,7) for v in rotated]
        edits.append([i,*values])
        body['records'][i][:6]=values
    return edits


def unit(v):
    length=math.hypot(*v)
    return [x/length for x in v]


def cross(a,b):
    return [a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3)]


def helmet(name,profile):
    rows,indices,seen=[],[],{}
    def face(a,b,c,shade=0):
        n=normal(a,b,c)
        for point in (a,b,c):
            row=(*point,*n,1,1,1,4,shade)
            if row not in seen:
                seen[row]=len(rows)
                rows.append(row)
            indices.append(seen[row])
    # Decagon with the front edge centered on the nasal. Facets share vertices
    # only where their normals and Color Suite shade agree.
    angles=[math.radians(18+36*i) for i in range(10)]
    rings=[[(round(rx*math.sin(a),7),round(y-.5,7),round(rz*math.cos(a),7))
            for a in angles] for y,rx,rz in profile]
    for i in range(10):
        j=(i+1)%10
        face((0,rings[0][0][1],0),rings[0][j],rings[0][i],1)
        for k,shade in enumerate([1,2,0,0]):
            lower,upper=rings[k:k+2]
            face(lower[i],lower[j],upper[j],shade)
            face(lower[i],upper[j],upper[i],shade)
        face(rings[-1][i],rings[-1][j],(0,.572 if name=='nasal' else .552,0),2)
    if name=='nasal':
        # Short tapered block embedded into the front rim, clear of the face.
        bottom=[(-.021,.261,.132),(.021,.261,.132),(.021,.261,.166),(-.021,.261,.166)]
        top=[(-.029,.392,.134),(.029,.392,.134),(.029,.392,.164),(-.029,.392,.164)]
        for i in range(4):
            j=(i+1)%4
            face(bottom[i],top[i],top[j],1)
            face(bottom[i],top[j],bottom[j],1)
        for i in (1,2):
            face(bottom[0],bottom[i],bottom[i+1],1)
            face(top[0],top[i+1],top[i],1)
    return dict(records=rows,indices=indices)


def main():
    raw=(LAB/'c02/soldier.json').read_bytes()
    assert sha256(raw).hexdigest()==BASE
    source=json.loads(raw)
    body=source['parts'][0]
    assert source['roles'][4]=='helmet' and source['shades'][:3]==['main','dark','light']
    kit=dict(hem=hem(body),helmets={k:helmet(k,v) for k,v in PROFILES.items()})
    data=(json.dumps(kit,separators=(',',':'),sort_keys=True,allow_nan=False)+'\n').encode()
    parts={p['name']:validate(p) for p in source['parts']}
    manifest=dict(baseSha256=BASE,kitSha256=sha256(data).hexdigest(),
                  toolSha256=sha256(Path(__file__).read_bytes()).hexdigest(),
                  hem=dict(drop=DROP,lateral=1.025,depth=1.05,corner=[.156,.098],frontHalfWidth=.084,collar=.1855,original=.2415),
                  body=parts,profiles=PROFILES,helmets={k:validate(v) for k,v in kit['helmets'].items()})
    out=LAB/'p02'
    (out/'equipment.json').write_bytes(data)
    (out/'manifest.json').write_text(json.dumps(manifest,sort_keys=True,indent=2)+'\n')
    print(manifest['kitSha256'],manifest['helmets'],parts['body'])


if __name__=='__main__':
    main()
