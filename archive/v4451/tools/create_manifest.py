#!/usr/bin/env python3
"""Create the v4.45.1 candidate manifest AFTER build and tests; never edits rollback."""
from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parent.parent
def info(p):
 data=p.read_bytes();return {'size_bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
files=[p for d in ['src','docs','tools','reference'] for p in (root/d).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
files += [root/'build.py',root/'README.md']
m={'release':'v4.45.1','source_baseline':'v4.45','verified_tests':403,'existing_tests':372,'updated_existing_tests':17,'new_tests':31,'protocol':438,'wireVersion':10,
 'current_release_checksums':{p.name:info(p) for p in sorted((root/'dist').iterdir()) if p.name in ['index.html','game3d.mjs','p2p_transport.mjs','Veilwards_v4451_Solo.html','Veilwards_v4451_Itch_Multiplayer.zip']},
 'rollback_checksums':{p.name:info(p) for p in sorted((root/'rollback/v4.45').iterdir()) if p.is_file()},
 'source_checksums':{p.relative_to(root).as_posix():info(p) for p in sorted(files)},
 'notes':'Eight viewer-local control groups with dead-identity reservation, separate regiment-detachment automatic numbers, hidden empty buttons and compact Set/Add picker. Explicit rosterOrder; only new deployments insert by their lowest assigned group reference, preserving all existing relative order. Four deployment capacity unchanged. Protocol438/wire10/checkpoint2 unchanged. 372 retained tests (17 adapted), 31 new; physical Android/live WebRTC including inherited F3 gap unverified.'}
assert len(m['current_release_checksums'])==5
(root/'RELEASE_MANIFEST_v4451.json').write_text(json.dumps(m,indent=2)+'\n')
print('Created RELEASE_MANIFEST_v4451.json')
