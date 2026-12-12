"""A blue triangle strip exercises conversion without impersonating the Soldier."""
from io import BytesIO
import json
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from contextlib import redirect_stdout
from io import StringIO

import numpy as np
from PIL import Image

from tools import prepare_soldier as prep


def strip():
    binary = bytearray()
    views = []

    def append(data, **extras):
        views.append(dict(buffer=0, byteOffset=len(binary), byteLength=len(data), **extras))
        binary.extend(data)
        binary.extend(b'\0' * (-len(binary) % 4))
        return len(views) - 1

    vertices = [(x, y, 0, .5, .5) for x in range(4) for y in (0, 1)]
    vertices.append((1, 0, 0, .6, .5))  # UV seam
    append(b''.join(struct.pack('<5f', *v) for v in vertices), byteStride=20)
    append(struct.pack('<18H', 0,2,1, 1,2,3, 8,4,3, 3,4,5, 4,6,5, 5,6,7))
    image = BytesIO()
    Image.new('RGB', (2, 2), (0, 0, 255)).save(image, format='PNG')
    tex = append(image.getvalue())
    doc = dict(asset={'version': '2.0'}, scenes=[dict(nodes=[0])],
               nodes=[dict(translation=[1,0,0], children=[1]), dict(mesh=0, scale=[2,2,2])],
               meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, TEXCOORD_0=1), indices=2, material=0)])],
               materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))],
               textures=[dict(source=0)], images=[dict(bufferView=tex, mimeType='image/png')],
               accessors=[dict(bufferView=0, count=9, type='VEC3', componentType=5126),
                          dict(bufferView=0, count=9, type='VEC2', componentType=5126, byteOffset=12),
                          dict(bufferView=1, count=18, type='SCALAR', componentType=5123)],
               bufferViews=views, buffers=[dict(byteLength=len(binary))])
    raw = json.dumps(doc).encode()
    raw += b' ' * (-len(raw) % 4)
    return (struct.pack('<4sIII4s', b'glTF', 2, 28+len(raw)+len(binary), len(raw), b'JSON') +
            raw + struct.pack('<I4s', len(binary), b'BIN\0') + binary)


class Pipeline(unittest.TestCase):
    def setUp(self):
        self.data = strip()
        self.mesh = prep.inspect(self.data)
        self.recipe = dict(up=[0,1,0], forward=[0,0,1], groundOrigin=[1,0,0],
                           pivots=dict.fromkeys(prep.SECTIONS, [3,1,0]), rightHandGrip=[5,0,0],
                           labels=[['body','uniform','main'], ['body','uniform','main'],
                                   ['right_leg','fixed','main'], ['right_arm','mitts','dark'],
                                   ['left_leg','fixed','main'], ['left_arm','uniform','light']])

    def test_identity_rejects_wrong_file_without_writing(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp)/'raw.glb'
            for value in (self.data, bytes(prep.SIZE)):
                path.write_bytes(value)
                with self.assertRaisesRegex(ValueError, 'Original GLB required'):
                    prep.read_original(path)
                self.assertEqual(path.read_bytes(), value)

    def test_truncated_glb_and_bad_stride(self):
        with self.assertRaises(ValueError):
            prep.inspect(self.data[:-4])
        doc, buf = prep.unpack(self.data)
        doc['bufferViews'][0]['byteStride'] = 4
        with self.assertRaises(ValueError):
            prep.attribute(doc, buf, 0, 'VEC3')

    def test_seam_adjacency_and_transform(self):
        inventory = prep.inventory(self.mesh)
        self.assertEqual(inventory['vertices'][7], [7,2,0])
        self.assertEqual(inventory['faces'][1]['adjacent'], [0,2])
        self.assertEqual(inventory['boundaryEdges'], 8)
        self.assertEqual(inventory['faces'][2]['linearRGB'], [0,0,1])

    def test_normalized_sections(self):
        result = prep.bake(self.mesh, self.recipe)
        self.assertEqual(result['triangles'], 6)
        self.assertEqual(sum(p['triangles'] for p in result['parts']), 6)
        body, leg, arm, other, _ = result['parts']
        self.assertEqual(len(body['records']), 4)
        self.assertEqual(body['records'][0][3:9], [0,0,1,1,1,1])
        self.assertEqual(leg['records'][0][6:9], [0,0,1])
        self.assertEqual(arm['grip'], [1,-.5,0])
        for part in (leg, other):
            self.assertTrue(all(p[1] + part['pivot'][1] == 0 for p in part['sole']))
        for part in result['parts']:
            actual = np.array(part['records'])[part['indices'], :3] + part['pivot']
            expected = self.mesh[0][self.mesh[1][part['sourceFaces']]].reshape(-1,3)
            np.testing.assert_allclose(actual * 2 + [1,0,0], expected)
        self.assertEqual(json.dumps(result, allow_nan=False), json.dumps(prep.bake(self.mesh, self.recipe)))

    def test_output_receipts_on_synthetic_input(self):
        # Exercise the writer separately. Production has no fixture or override flag.
        with TemporaryDirectory() as tmp, redirect_stdout(StringIO()):
            root = Path(tmp)
            source = root/'strip.glb'
            source.write_bytes(self.data)
            out = root/'baked'
            recipe = root/'recipe.json'
            recipe.write_text(json.dumps(self.recipe | {'sourceSha256': prep.digest(self.data)}))
            args = ['prepare_soldier', str(source), str(out), '--recipe', str(recipe)]
            with patch.object(prep, 'SOURCE', prep.digest(self.data)), patch.object(prep, 'SIZE', len(self.data)), \
                    patch.object(prep, 'COUNTS', (9, 6)), patch('sys.argv', args):
                prep.main()
                with self.assertRaises(FileExistsError):
                    prep.main()
            self.assertEqual(source.read_bytes(), self.data)
            manifest = json.loads((out/'manifest.json').read_text())
            for file, sha in manifest['outputs'].items():
                self.assertEqual(prep.digest((out/file).read_bytes()), sha)
            self.assertEqual(json.loads((out/'joint-review.json').read_text()), [[1,2],[2,3],[3,4],[4,5]])

    def test_role_boundary_preserved(self):
        self.recipe['labels'][1] = ['body','head','exposed']
        body = prep.bake(self.mesh, self.recipe)['parts'][0]
        self.assertEqual(len(body['records']), 6)
        self.assertEqual(body['records'][-1][-2:], [prep.ROLES.index('head'), prep.SHADES.index('exposed')])

    def test_reject_unreviewed_metadata(self):
        for change in (dict(up=[0,0,1]), dict(groundOrigin=[0,1,0]), dict(labels=[]),
                       dict(labels=[['body','uniform','exposed']]*6), dict(rightHandGrip=None)):
            with self.subTest(change=change), self.assertRaises(ValueError):
                prep.bake(self.mesh, self.recipe | change)


if __name__ == '__main__':
    unittest.main()
