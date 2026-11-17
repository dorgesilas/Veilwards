#!/usr/bin/env python3
"""Create the unnumbered Combat Foundations Batch1 candidate manifest."""
from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parent.parent
def info(p):
 data=p.read_bytes();return {'size_bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
files=[p for d in ['src','docs','tools','reference'] for p in (root/d).rglob('*') if p.is_file() and '__pycache__' not in p.parts]+[root/'build.py',root/'README.md']
names=['index.html','game3d.mjs','p2p_transport.mjs','Veilwards_Combat_Foundations_Batch1_Solo.html','Veilwards_Combat_Foundations_Batch1_Itch_Multiplayer.zip']
m={'candidate':'Combat Foundations Batch1 Development Candidate','official_release':False,'source_baseline':'v4.45.1','verified_tests':447,'existing_tests':403,'updated_existing_tests':13,'new_tests':44,'protocol':438,'wireVersion':10,'checkpoint_schema':2,
 'current_release_checksums':{n:info(root/'dist'/n) for n in names},
 'rollback_checksums':{p.name:info(p) for p in sorted((root/'rollback/v4.45.1').iterdir()) if p.is_file()},
 'source_checksums':{p.relative_to(root).as_posix():info(p) for p in sorted(files)},
 'notes':'Reconciled v0.3, original handoff plus current authorization and audit Section E before production edits. Shared precise combined ATK, 60/10 Warband shares, linear Regiment casualties, effective modifier inputs, offensive release snapshots, corrected Backup and previews. Existing ranks/fixed skills/timing/control functions/HP/lifecycle/physics/protocol preserved. No numbered public release, no Batch2. Physical Android/live WebRTC remain unverified including v440 F3.'}
(root/'RELEASE_MANIFEST_BATCH1.json').write_text(json.dumps(m,indent=2)+'\n');print('Created RELEASE_MANIFEST_BATCH1.json')
