"""Adapt the verified C02 vertex-color archive to C01's tile and geometry budgets."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np

from prepare_enemy_model import read_accessor, read_glb
from prepare_nature import BUDGETS, LEVELS, LIB, SOURCE, digest, reduce_mesh, save

ARCHIVE_HASH = '23bd96e388e618a008f074469ecd02defac06b4f03847032eded7eb675b5802a'


def load_variant(archive, entry):
    raw = archive.read('geometry/' + entry['name'])
    if digest(raw) != entry['sha256']:
        raise ValueError(entry['name'])
    doc, data = read_glb(raw)
    primitive, = doc['meshes'][0]['primitives']
    attrs = primitive['attributes']
    points = np.array(read_accessor(doc, data, attrs['POSITION'], 'VEC3')).reshape(-1, 3, 3)
    colors = np.array(read_accessor(doc, data, attrs['COLOR_0'], 'VEC3')).reshape(-1, 3, 3)
    if len(points) != entry['triangles'] or not np.all(colors == colors[:, :1]):
        raise ValueError('Expected one opaque color per triangle')
    # save() takes sRGB and writes linear RGBA. Preserve the original linear bake.
    rgb = colors[:, 0]
    srgb = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - .055)
    return points, srgb


def import_variants(path, out):
    if digest(path.read_bytes()) != ARCHIVE_HASH:
        raise ValueError('Expected the verified C02 prepared asset archive')
    out.mkdir(parents=True, exist_ok=True)
    with ZipFile(path) as archive:
        manifest = json.loads(archive.read('manifest.json'))
        inputs = {entry['name']: entry for entry in manifest['geometry']}
        meta = dict(units='tile', axes='Y up, X width, Z depth', archiveSha256=ARCHIVE_HASH,
                    sources=manifest['sources'], variants={})
        names = {'rock0': 'rock-1', 'rock1': 'rock-2', 'rock2': 'rock-3',
                 'tree': 'tree', 'treeBefore': 'tree-original'}
        for key, prefix in names.items():
            category = 'rock' if key.startswith('rock') else 'tree'
            source = meta['sources'][SOURCE[category][0]]
            unit = 1.25 if category == 'rock' else 2.65
            full = prefix + ('.glb' if key == 'treeBefore' else '-full.glb')
            original = load_variant(archive, inputs[full])
            span = float(np.ptp(original[0], axis=(0, 1)).max())
            for level, budget in zip(LEVELS + ['reference'], BUDGETS[category] + [None]):
                filename = f'{prefix}-{level}.glb'
                if filename not in inputs:
                    filename = full
                mesh = original if filename == full else load_variant(archive, inputs[filename])
                if budget and len(mesh[0]) > budget:
                    mesh = reduce_mesh(mesh, budget)
                save(out, meta, key, level, mesh, source, unit, span)
                info = meta['variants'][key][level]
                info['preparedFile'] = filename
                info['preparedSha256'] = inputs[filename]['sha256']
        (out / 'manifest.json').write_text(json.dumps(meta, indent=2) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--out', type=Path, default=LIB.parent / 'meshy')
    options = parser.parse_args()
    import_variants(options.archive, options.out)
