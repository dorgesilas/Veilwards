"""P-VIS-02-P01-C01 offline GLB inspection and intermediate bake. No game imports."""
import argparse
from collections import defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import struct
from statistics import median

import numpy as np
from PIL import Image, __version__ as pillow_version

SOURCE = '279307f8f920986f56c433900f7d7e7429468bfa6419be85da2848c1f01a1110'
SIZE = 2075244
COUNTS = (464, 564)
SECTIONS = ('body', 'right_leg', 'right_arm', 'left_leg', 'left_arm')
ROLES = ('fixed', 'uniform', 'head', 'mitts', 'helmet')
SHADES = ('main', 'dark', 'light', 'exposed')


def require(ok, why):
    if not ok:
        raise ValueError(why)


def digest(data):
    return sha256(data).hexdigest()


def read_original(path):
    data = path.read_bytes()
    require(len(data) == SIZE and digest(data) == SOURCE,
            f'Original GLB required. Received {len(data)} bytes, SHA-256 {digest(data)}')
    return data


def unpack(data):
    require(len(data) >= 12 and struct.unpack_from('<4sII', data) == (b'glTF', 2, len(data)), 'Bad GLB header')
    pos = 12
    chunks = []
    for tag in (b'JSON', b'BIN\0'):
        require(pos + 8 <= len(data), 'Missing GLB chunk')
        size, kind = struct.unpack_from('<I4s', data, pos)
        pos += 8
        require(kind == tag and size % 4 == 0 and pos + size <= len(data), 'Invalid GLB chunk')
        chunks.append(data[pos:pos + size])
        pos += size
    require(pos == len(data), 'Unexpected GLB chunks')
    doc, buf = json.loads(chunks[0]), chunks[1]
    buffer, = doc['buffers']
    require('uri' not in buffer and 0 <= len(buf) - buffer['byteLength'] <= 3, 'Expected embedded buffer')
    return doc, buf[:buffer['byteLength']]


def view(doc, buf, index):
    v = doc['bufferViews'][index]
    start, size = v.get('byteOffset', 0), v['byteLength']
    require(index >= 0 and v['buffer'] == 0 and start >= 0 and size > 0 and start + size <= len(buf),
            'Invalid buffer view')
    return memoryview(buf)[start:start + size]


def attribute(doc, buf, index, kind):
    a = doc['accessors'][index]
    require(index >= 0 and a['type'] == kind and 'sparse' not in a, 'Invalid or sparse attribute')
    v = a['bufferView']
    raw = view(doc, buf, v)
    component = a['componentType']
    dt = np.dtype({5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[component])
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[kind]
    size = width * dt.itemsize
    n, offset = a['count'], a.get('byteOffset', 0)
    stride = doc['bufferViews'][v].get('byteStride', size)
    require(n > 0 and offset >= 0 and stride >= size and offset + (n-1)*stride + size <= len(raw),
            'Invalid attribute range')
    values = np.ndarray((n, width), dt, raw, offset, (stride, dt.itemsize))
    if kind == 'SCALAR':
        require(component != 5126 and not a.get('normalized'), 'Invalid indices')
        return values.ravel().astype(int)
    require(np.isfinite(values).all(), 'Nonfinite attribute')
    if component == 5126 and not a.get('normalized'):
        return values.astype(float)
    require(kind == 'VEC2' and component in (5121, 5123) and a.get('normalized'), 'Unsupported vector format')
    return values / np.iinfo(dt).max


def mesh_transform(doc):
    transforms = []

    def visit(i, parent, ancestors):
        require(i not in ancestors, 'Scene cycle')
        node = doc['nodes'][i]
        if 'matrix' in node:
            local = np.array(node['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = node.get('rotation', [0, 0, 0, 1])
            skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
            local = np.eye(4)
            local[:3, :3] = (np.eye(3) + 2*w*skew + 2*skew@skew) @ np.diag(node.get('scale', [1]*3))
            local[:3, 3] = node.get('translation', [0]*3)
        world = parent @ local
        if 'mesh' in node:
            require(node['mesh'] == 0 and 'skin' not in node, 'Unexpected mesh or skin')
            transforms.append(world)
        for child in node.get('children', []):
            visit(child, world, ancestors | {i})

    for root in doc['scenes'][doc.get('scene', 0)]['nodes']:
        visit(root, np.eye(4), set())
    transform, = transforms
    require(np.isfinite(transform).all() and abs(np.linalg.det(transform[:3, :3])) > 1e-12, 'Singular transform')
    return transform


def face_colors(doc, buf, primitive, uv, faces):
    pbr = doc['materials'][primitive['material']]['pbrMetallicRoughness']
    info = pbr['baseColorTexture']
    require(not info.get('texCoord', 0) and not info.get('extensions'), 'Review UV transform or set')
    texture = doc['textures'][info['index']]
    sampler = doc['samplers'][texture['sampler']] if 'sampler' in texture else {}
    src = doc['images'][texture['source']]
    png = view(doc, buf, src['bufferView'])
    with Image.open(BytesIO(png)) as image:
        require(image.format == 'PNG', 'Expected embedded PNG')
        pixels = np.asarray(image.convert('RGBA'))
    # Interior probes avoid sampling the texture atlas exactly on UV seams.
    bary = np.array([[1/3]*3, [.6,.2,.2], [.2,.6,.2], [.2,.2,.6]])
    probes = bary @ uv[faces]
    for i, key in enumerate(('wrapS', 'wrapT')):
        mode = sampler.get(key, 10497)
        a = probes[..., i]
        if mode == 10497:
            a %= 1
        elif mode == 33648:
            a[:] = 1 - abs(a % 2 - 1)
        else:
            require(mode == 33071, 'Unsupported texture wrap mode')
    wh = np.array(pixels.shape[1::-1])
    xy = np.clip(np.floor(probes * wh).astype(int), 0, wh - 1)
    samples = pixels[xy[..., 1], xy[..., 0]] / 255
    factor = np.array(pbr.get('baseColorFactor', [1]*4))
    require(np.all(samples[..., 3]*factor[3] >= .999), 'Review transparency before discarding alpha')
    rgb = samples[..., :3]
    linear = np.where(rgb <= .04045, rgb/12.92, ((rgb+.055)/1.055)**2.4)*factor[:3]
    return np.median(linear, axis=1), np.ptp(linear, axis=1).max(axis=1), digest(png)


def inspect(data):
    doc, buf = unpack(data)
    require(not any(doc.get(k) for k in ('skins', 'animations', 'extensionsRequired')), 'Review rig or extensions')
    mesh, = doc['meshes']
    prim, = mesh['primitives']
    attr = prim['attributes']
    require(prim.get('mode', 4) == 4 and not prim.get('targets') and
            not any(s.startswith('COLOR_') for s in attr), 'Expected uncolored rigid triangles')
    pos = attribute(doc, buf, attr['POSITION'], 'VEC3')
    uv = attribute(doc, buf, attr['TEXCOORD_0'], 'VEC2')
    idx = attribute(doc, buf, prim['indices'], 'SCALAR')
    require(len(pos) == len(uv) and idx.max() < len(pos) and len(idx) % 3 == 0, 'Invalid topology')
    matrix = mesh_transform(doc)
    pos = pos @ matrix[:3, :3].T + matrix[:3, 3]
    faces = idx.reshape(-1, 3)
    if np.linalg.det(matrix[:3, :3]) < 0:
        faces = faces[:, ::-1]
    normals = None
    if 'NORMAL' in attr:
        normals = attribute(doc, buf, attr['NORMAL'], 'VEC3') @ np.linalg.inv(matrix[:3, :3])
        lengths = np.linalg.norm(normals, axis=1)
        require(len(normals) == len(pos) and np.all(lengths > 0), 'Review invalid source normals')
        normals /= lengths[:, None]
    colors, spread, png = face_colors(doc, buf, prim, uv, faces)
    return pos, faces, normals, colors, spread, png


def inventory(mesh):
    pos, faces, normals, colors, spread, png = mesh
    # Exact position IDs detect shared edges even where UV islands split vertices.
    _, welded = np.unique(pos, axis=0, return_inverse=True)
    edges = defaultdict(list)
    for i, triangle in enumerate(welded.reshape(-1)[faces]):
        for a, b in zip(triangle, np.roll(triangle, 1)):
            edges[tuple(sorted((int(a), int(b))))].append(i)
    neighbors = [set() for _ in faces]
    for members in edges.values():
        for i in members:
            neighbors[i].update(set(members) - {i})
    return dict(pngSha256=png, vertices=pos.tolist(), sourceNormals=normals is not None,
                boundaryEdges=sum(len(x) == 1 for x in edges.values()),
                nonmanifoldEdges=sum(len(x) > 2 for x in edges.values()),
                faces=[dict(id=i, indices=t.tolist(), adjacent=sorted(neighbors[i]),
                            linearRGB=colors[i].tolist(), sampleSpread=float(spread[i]))
                       for i, t in enumerate(faces)])


def vector(value):
    v = np.asarray(value, float)
    require(v.shape == (3,) and np.isfinite(v).all(), 'Expected three finite coordinates')
    return v


def bake(mesh, recipe):
    pos, faces, normals, colors, _, _ = mesh
    up, forward = (vector(recipe[k]) for k in ('up', 'forward'))
    basis = np.array([np.cross(up, forward), up, forward])
    require(np.allclose(basis @ basis.T, np.eye(3), atol=1e-7, rtol=0), 'Use orthogonal unit axes')
    origin = vector(recipe['groundOrigin'])
    height = float(((pos[faces] - origin) @ up).max())
    require(height > 0, 'Crown must be above the ground')

    def point(v):
        return ((vector(v) - origin) @ basis.T) / height

    world = (pos - origin) @ basis.T / height
    require(abs(world[faces, 1].min()) < 1e-5, 'Origin must be on ground plane')
    labels = recipe['labels']
    require(len(labels) == len(faces), 'Label every triangle in source order')
    groups = defaultdict(list)
    luma = colors @ [.2126, .7152, .0722]
    tones = defaultdict(list)
    for i, label in enumerate(labels):
        require(isinstance(label, list) and len(label) == 3, f'Unreviewed face {i}')
        section, role, shade = label
        require(section in SECTIONS and role in ROLES and shade in SHADES, f'Invalid face label {i}')
        require((shade != 'exposed' or role == 'head') and (role != 'fixed' or shade == 'main'),
                f'Invalid shade on face {i}')
        groups[section].append(i)
        tones[role, shade].append(luma[i])
    require(set(groups) == set(SECTIONS), 'All five sections must have faces')
    refs = {k: max(median(values), 1e-6) for k, values in tones.items()}
    parts = []
    for name in SECTIONS:
        pivot = point(recipe['pivots'][name])
        records, indices, seen = [], [], {}
        for i in groups[name]:
            _, role, shade = labels[i]
            a, b, c = world[faces[i]]
            flat = np.cross(b-a, c-a)
            length = np.linalg.norm(flat)
            require(length > 1e-14, f'Degenerate face {i}')
            gain = np.clip(luma[i]/refs[role, shade], .70, 1.25)
            rgb = colors[i] if role == 'fixed' else [gain]*3
            for j in faces[i]:
                normal = normals[j] @ basis.T if normals is not None else flat/length
                # Opposite edge directions can give identical normals with signed zeros.
                values = tuple(0.0 if x == 0 else x for x in (*(world[j] - pivot), *normal, *rgb))
                key = struct.pack('<9fBB', *values, ROLES.index(role), SHADES.index(shade))
                if key not in seen:
                    seen[key] = len(records)
                    records.append(list(struct.unpack('<9fBB', key)))
                indices.append(seen[key])
        part = dict(name=name, pivot=pivot.tolist(), records=records, indices=indices,
                    sourceFaces=groups[name], triangles=len(indices)//3)
        if name.endswith('_leg'):
            sole = sorted({tuple(r[:3]) for r in records if r[1]+pivot[1] < .075})
            require(sole, f'No sole samples on {name}')
            part['sole'] = sole
        if name == 'right_arm':
            part['grip'] = (point(recipe['rightHandGrip']) - pivot).tolist()
        parts.append(part)
    return dict(stage='unverified intermediate', axes=['left', 'up', 'forward'], sourceHeight=height,
                roles=ROLES, shades=SHADES, triangles=len(faces), addedTriangles=0, parts=parts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('out', type=Path, help='New output directory')
    parser.add_argument('--recipe', type=Path)
    args = parser.parse_args()
    data = read_original(args.source)
    mesh = inspect(data)
    require((len(mesh[0]), len(mesh[1])) == COUNTS, 'Unexpected original mesh counts')
    result = {'inventory.json': inventory(mesh)}
    manifest = dict(sourceSha256=digest(data), sourceBytes=len(data), toolSha256=digest(Path(__file__).read_bytes()),
                    numpy=np.__version__, pillow=pillow_version, outputs={})
    if args.recipe:
        raw = args.recipe.read_bytes()
        recipe = json.loads(raw)
        require(recipe['sourceSha256'] == SOURCE, 'Recipe source mismatch')
        manifest['recipeSha256'] = digest(raw)
        result['intermediate.json'] = bake(mesh, recipe)
        labels = recipe['labels']
        # Shared edges need inspection under motion even when the rest pose is watertight.
        result['joint-review.json'] = [
            [face['id'], adj] for face in result['inventory.json']['faces'] for adj in face['adjacent']
            if face['id'] < adj and labels[face['id']][0] != labels[adj][0]
        ]
        result['recipe.json'] = recipe
    else:
        result['recipe.json'] = dict(sourceSha256=SOURCE, up=None, forward=None, groundOrigin=None,
                                     rightHandGrip=None, pivots=dict.fromkeys(SECTIONS),
                                     labels=[None]*len(mesh[1]))
    args.out.mkdir(parents=True, exist_ok=False)
    for name, obj in [*result.items(), ('manifest.json', manifest)]:
        payload = (json.dumps(obj, allow_nan=False, sort_keys=True, indent=2)+'\n').encode()
        (args.out / name).write_bytes(payload)
        if name != 'manifest.json':
            manifest['outputs'][name] = digest(payload)
        print(digest(payload), name)


if __name__ == '__main__':
    main()
