"""Derive compact runtime buffers only from the opaque offline library."""
from base64 import b64encode
import hashlib
import json
import struct


def read_library(library):
    manifest=json.loads((library/'manifest.json').read_text())
    buffers={}
    for name,levels in manifest['variants'].items():
        buffers[name]={}
        for tier,meta in levels.items():
            raw=(library/meta['file']).read_bytes()
            if hashlib.sha256(raw).hexdigest()!=meta['sha256']:
                raise ValueError(f"Changed library file {meta['file']}")
            length=struct.unpack_from('<I',raw,12)[0]
            doc=json.loads(raw[20:20+length])
            data=raw[28+length:]
            count=doc['accessors'][0]['count']
            if count!=meta['triangles']*3 or len(data)!=count*40 or doc.get('textures'):
                raise ValueError("Expect the flat, untextured prepare_nature.py layout")
            if name.startswith('bush') and (count>850*3 or tier=='reference'):
                raise ValueError("Unsimplified bush forbidden")
            start=doc['bufferViews'][2]['byteOffset']
            colors=bytes(round(min(max(x,0),1)*255) for j in range(0,count,3)
                         for x in struct.unpack_from('<fff',data,start+j*16))
            buffers[name][tier]=[b64encode(data[:count*12]).decode(),b64encode(colors).decode()]
    return buffers


def pack(library, imported=None, grove=None):
    buffers = read_library(library)
    if imported is not None:
        variants = read_library(imported)
        if set(variants) != {'tree', 'treeBefore', 'rock0', 'rock1', 'rock2'}:
            raise ValueError('Incomplete Meshy comparison set')
        for name, tiers in variants.items():
            if set(tiers) != {'low', 'medium', 'high', 'reference'}:
                raise ValueError(f'Incomplete geometry tiers for {name}')
            buffers['local_' + name] = buffers[name]
            buffers[name] = tiers
    if grove is not None:
        corrected = read_library(grove)
        if set(corrected) != {'grove'} or set(corrected['grove']) != set(buffers['tree']):
            raise ValueError('Incomplete P03 tree')
        # Full-source comparison always uses the C02 reference.
        del corrected['grove']['reference']
        buffers.update(corrected)
    return 'const natureData='+json.dumps(buffers,separators=(',',':'))+';\n'
