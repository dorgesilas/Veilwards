"""Offline ENV-01 library builder. Local studies and owner GLBs have distinct provenance."""
from pathlib import Path
import argparse
import hashlib
import json
import struct
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "src/experiments/nature/library"
SOURCE = {
    'rock': ('Meshy_AI_LowPolyFantasyBoulder_20261212_texture.glb', 876),
    'tree': ('Meshy_AI_Volumetric_Low_Poly_Tree_3D_20261212_texture.glb', 1016),
    'bush': ('Meshy_AI_Low_Poly_Bush_MultiView_20261212_texture.glb', 501192)
}
LEVELS = ['low','medium','high']
BUDGETS = {'tree':[150,400,1000], 'rock':[80,200,400], 'bush':[100,300,800]}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def rgb(hexcode):
    return np.array(list(bytes.fromhex(hexcode)))/255.


def linear(c):
    return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)


def join(parts):
    return tuple(np.concatenate(a) for a in zip(*parts))


def poly(center, radii, n, tint, seed, stone=False):
    """Sample an asymmetric solid directly at the target resolution."""
    rng = np.random.default_rng(seed)
    i = np.arange(n)
    y = (i+.5)*2/n-1
    a = i*np.pi*(3-np.sqrt(5))+rng.uniform(-.19,.19,n)+seed
    p = np.stack([np.sqrt(1-y*y)*np.cos(a), y, np.sqrt(1-y*y)*np.sin(a)],axis=1)
    if stone:
        p = np.sign(p)*abs(p)**.69
        p[:,0] += .21*p[:,1]+.07*p[:,2]
        p[:,1] = np.clip(p[:,1],-.63,.82-.19*p[:,2]+.12*p[:,0])
    else:
        p[:,0] += .11*p[:,1]
    h = ConvexHull(p)
    faces = h.simplices.copy()
    tri = p[faces]
    normals = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    flip = (normals*h.equations[:,:3]).sum(1)<0
    faces[flip] = faces[flip,::-1]
    # Broad facet bands, with no transparent cutouts.
    if not stone:
        p *= 1+.044*np.sin(5*p[:,0:1]+3*p[:,1:2]+seed)+.032*np.cos(6*p[:,2:3]+seed)
    t = p[faces]
    shade = 1+.085*t.mean(axis=1)[:,1]+.04*np.sin(h.equations[:,0]*5+seed)
    return t*radii+center, np.clip(shade[:,None]*rgb(tint),0,1)


def limb(a,b,r1,r2,n):
    axis = np.subtract(b,a)
    axis /= np.linalg.norm(axis)
    u = np.cross(axis,[0.,0.,1.])
    u /= np.linalg.norm(u)
    v = np.cross(axis,u)
    angles = np.arange(n)*2*np.pi/n
    ring = np.cos(angles[:,None])*u+np.sin(angles[:,None])*v
    lo,hi = a+r1*ring,b+r2*ring
    t = []
    for i in range(n):
        j=(i+1)%n
        t.extend([[lo[i],lo[j],hi[j]],[lo[i],hi[j],hi[i]],[a,lo[j],lo[i]],[b,hi[i],hi[j]]])
    return np.array(t),np.tile(rgb('805d40'),(len(t),1))


def oak(q, narrow=False):
    # The bole is identical in the two silhouette studies. Only the upper forks
    # and crown masses move along the short axis.
    depth = .45 if narrow else 1
    n = [4,6,8][q]
    parts = [limb([0.,0.,0.],[.06,.92,0.],.185,.11,n),
             limb([.06,.91,0.],[-.095,1.86,.05],.12,.055,n)]
    for i in range(4):
        a=i*np.pi/2+.41
        parts.append(limb([.045,.69+i*.105,.0],[.63*np.cos(a),1.48+i*.065,.63*np.sin(a)*depth],
                          .085,.035,[3,4,5][q]))
    for i in range(6):
        a=i*np.pi/3+.33
        r=[.55,.52,.62,.55,.4,.53][i]
        parts.append(poly([r*np.cos(a),1.58+[.13,-.04,.04,.19,.13,.03][i],depth*r*np.sin(a)],
                          [.58,.55,depth*.59],[8,22,60][q],
                          ['629051','557e47','73984e','507b49','628446','84a250'][i],18+i))
    parts.append(poly([-.055,2.04,-.055*depth],[.79,.66,.74*depth],[11,33,78][q],'84a855',12))
    return join(parts)


def hedge(q):
    parts=[]
    for i,(x,y,z,r,tint) in enumerate([
        (.02,.26,.01,.43,'758b3e'),(-.29,.17,.03,.29,'466639'),
        (.24,.15,.13,.30,'537939'),(.14,.18,-.2,.28,'6a8339'),(-.12,.2,.23,.23,'879746')]):
        parts.append(poly([x,y,z],[r,r*.87,r*.91],[12,32,82][q],tint,66+i))
    return join(parts)


def geology(q,i):
    dims = [[.61,.46,.51],[.47,.62,.44],[.63,.29,.45]][i]
    t,c=poly(np.zeros(3),dims,[41,101,201][q],['979886','858b80','ada994'][i],i*7+2,True)
    # Distinct cut planes for the tall and slab studies.
    t[:,:,0] += (i-1)*.22*t[:,:,1]
    return t,c


def encode_glb(name,faces,srgb):
    """Single opaque, flat-shaded primitive. Each triangle keeps its own color."""
    a,b,c=faces.transpose(1,0,2)
    normal=np.cross(b-a,c-a)
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12)
    arrays=[faces.reshape(-1,3).astype('<f4'),normal.repeat(3,axis=0).astype('<f4'),
            np.column_stack([linear(srgb),np.ones(len(srgb))]).repeat(3,axis=0).astype('<f4')]
    data=bytearray()
    accessors,views=[],[]
    for i,array in enumerate(arrays):
        views.append(dict(buffer=0,byteOffset=len(data),byteLength=array.nbytes,target=34962))
        data.extend(array.tobytes())
        accessors.append(dict(bufferView=i,count=len(array),type='VEC4' if i==2 else 'VEC3',componentType=5126))
        if not i:
            accessors[0].update(min=array.min(0).tolist(),max=array.max(0).tolist())
    doc=dict(asset=dict(version="2.0",generator="Veilwards ENV-01-P02"),
             scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0)],
             meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,COLOR_0=2),material=0)])],
             materials=[dict(name="Paint",alphaMode="OPAQUE",pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1))],
             buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=accessors)
    desc=json.dumps(doc,separators=(',',':')).encode()
    desc+=b' '*(-len(desc)%4)
    return struct.pack('<4sIIII',b'glTF',2,28+len(desc)+len(data),len(desc),0x4e4f534a)+desc+struct.pack('<I4s',len(data),b'BIN\0')+data


def save(out,meta,key,level,geometry,origin,unit,reference=None):
    t,c=geometry
    t=t.copy()
    # Remove collapsed faces. Keep all tiers based on the same reference size.
    keep=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)>1e-10
    t,c=t[keep],c[keep]
    if not len(t) or not np.isfinite(t).all() or not np.isfinite(c).all():
        raise ValueError(key+' contains invalid geometry')
    if key.startswith('bush') and len(t)>850:
        raise ValueError('A high-poly bush cannot enter the runtime')
    lo,hi=t.min((0,1)),t.max((0,1))
    base=(lo+hi)/2
    base[1]=lo[1]
    if key.startswith('tree'):
        foot=t.reshape(-1,3)
        foot=foot[foot[:,1]<lo[1]+.055*(hi[1]-lo[1])]
        base[[0,2]]=np.median(foot[:,[0,2]],axis=0)
    t-=base
    t*=unit/(reference if reference else (hi-lo).max())
    binary=encode_glb(key+'-'+level,t,np.clip(c,0,1))
    filename=key+'-'+level+'.glb'
    (out/filename).write_bytes(binary)
    meta['variants'].setdefault(key,{})[level]=dict(file=filename,origin=origin,sha256=digest(binary),
        triangles=len(t),dimensions=np.ptp(t,axis=(0,1)).round(5).tolist(),bytes=len(binary))


def components(faces):
    xyz,refs=np.unique(faces.reshape(-1,3).round(6),return_inverse=True,axis=0)
    f=refs.reshape(-1,3)
    n=len(xyz)
    graph=coo_matrix((np.ones(f.size,dtype=np.uint8),(f.ravel(),f[:,[1,2,0]].ravel())),shape=(n,n))
    count,labels=connected_components(graph,directed=False)
    return xyz,f,labels[f[:,0]],count


def inspect(path,expected):
    import trimesh
    raw=path.read_bytes()
    magic,version,size,length,kind=struct.unpack_from('<4sIIII',raw)
    if magic!=b'glTF' or version!=2 or size!=len(raw) or kind!=0x4e4f534a:
        raise ValueError('Expected glTF 2.0 binary')
    doc=json.loads(raw[20:20+length])
    if any('uri' in entry for key in ('buffers','images') for entry in doc.get(key,[])):
        raise ValueError('Only self-contained binary assets accepted')
    scene=trimesh.load_scene(path,process=False)
    parts=[]
    for node in scene.graph.nodes_geometry:
        xf,name=scene.graph[node]
        m=scene.geometry[name].copy()
        m.apply_transform(xf)
        if not hasattr(m,'faces'):raise ValueError('Expected triangular geometry')
        if m.visual.kind=='texture':
            uv=m.visual.uv[m.faces]
            # Average three interior samples per face in UV space before welding seams.
            mid=uv.mean(1)
            mat=m.visual.material
            image=getattr(mat,'baseColorTexture',None)
            if image is None:image=getattr(mat,'image',None)
            if image is None:raise ValueError('Missing base color map')
            tex=np.asarray(image.convert('RGB'))
            c=np.zeros((len(mid),3))
            for corner in range(3):
                p=.42*uv[:,corner]+.58*mid
                c+=tex[((1-p[:,1])%1*len(tex)).astype(int),((p[:,0]%1)*tex.shape[1]).astype(int)]/765.
        elif m.visual.kind in ('vertex','face'):
            c=m.visual.face_colors[:,:3]/255.
        else:raise ValueError('No supported paint data')
        parts.append((m.triangles,c))
    t,c=join(parts)
    if len(t)!=expected:raise ValueError(f'{path.name} has {len(t)} triangles, expected {expected}. Verify revision.')
    info=dict(file=path.name,sha256=digest(raw),bytes=len(raw),triangles=len(t),vertices=sum(len(g.vertices) for g in scene.geometry.values()),
              dimensions=np.ptp(t,axis=(0,1)).tolist(),materials=len(doc.get('materials',[])),images=len(doc.get('images',[])),meshes=len(doc['meshes']))
    print(json.dumps(info))
    return (t,c),info


def reduce_mesh(mesh,budget):
    import fast_simplification
    t,c=mesh
    if len(t)<=budget:return t,c
    p,f,_,_=components(t)
    points,faces=fast_simplification.simplify(p.astype('float64'),f.astype('int32'),target_count=budget,agg=8)
    reduced=points[faces]
    if not 0<len(reduced)<=budget+4:raise ValueError(f'Inspect reduction to {budget} manually')
    idx=cKDTree(t.mean(1)).query(reduced.mean(1))[1]
    return reduced,c[idx]


def reshape_tree(mesh):
    t,c=mesh
    p=t.copy()
    lo,hi=p.min((0,1)),p.max((0,1))
    # Move branches and crown vertices continuously above the lower bole.
    up=np.clip(((p[:,:,1]-lo[1])/(hi[1]-lo[1])-.22)/.37,0,1)
    strength=up*up*(3-2*up)
    short=0 if (hi-lo)[0]<(hi-lo)[2] else 2
    mid=(hi[short]+lo[short])*.5
    factor=np.clip((hi-lo)[2-short]/(hi-lo)[short],1,2.3)
    p[:,:,short]+=(p[:,:,short]-mid)*(factor-1)*strength
    return p,c


def main():
    ap=argparse.ArgumentParser()
    source=ap.add_mutually_exclusive_group(required=True)
    source.add_argument('--studies',action='store_true')
    source.add_argument('--sources',type=Path)
    ap.add_argument('--out',type=Path,default=LIB)
    args=ap.parse_args()
    meta=dict(units='tile',axes='Y up, X width, Z depth',pivot='ground at y=0, centered XZ or trunk foot',
              material='opaque linear COLOR_0, flat face normals, no maps',sources={},variants={})
    out=args.out
    out.mkdir(parents=True,exist_ok=True)
    inputs={}
    if args.sources:
        for key,(filename,count) in SOURCE.items():
            inputs[key],meta['sources'][key]=inspect(args.sources/filename,count)
        t,c=inputs['rock']
        _,_,ids,count=components(t)
        labels=np.argsort(-np.bincount(ids))
        meta['rockComponents']=[int(np.sum(ids==i)) for i in labels]
        print('Connected rocks',meta['rockComponents'])
        if count<2:raise ValueError('Manually review connected boulder group')
        for rank,i in enumerate(labels):
            if np.sum(ids==i)<10:continue
            inputs['rock'+str(rank)]=(t[ids==i],c[ids==i])
        del inputs['rock']
        inputs['treeBefore']=inputs['tree']
        inputs['tree']=reshape_tree(inputs['tree'])
        inputs['bushSource']=inputs.pop('bush')
        for name,mesh in inputs.items():
            category=next(k for k in SOURCE if name.startswith(k))
            unit={'tree':2.65,'rock':1.25,'bush':1.1}[category]
            measure=float(np.ptp(mesh[0],axis=(0,1)).max())
            for level,target in zip(LEVELS,BUDGETS[category]):
                save(out,meta,name,level,reduce_mesh(mesh,target),meta['sources'][category]['sha256'],unit,measure)
            if category!='bush':
                save(out,meta,name,'reference',mesh,meta['sources'][category]['sha256'],unit,measure)
    for q,level in enumerate(LEVELS):
        save(out,meta,'bush',level,hedge(q),'Local angular foliage construction',1.1)
        if args.studies:
            for i in range(3):
                save(out,meta,'rock'+str(i),level,geology(q,i),'Local rock study',1.24)
            for name,flat in [('tree',False),('treeBefore',True)]:
                save(out,meta,name,level,oak(q,flat),'Local crown study',2.65)
    (out/'manifest.json').write_text(json.dumps(meta,indent=2)+'\n')
    for k,v in meta['variants'].items():print(k,{l:m['triangles'] for l,m in v.items()})

if __name__=='__main__':
    main()
