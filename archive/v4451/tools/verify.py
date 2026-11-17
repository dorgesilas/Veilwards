#!/usr/bin/env python3
"""Verify v4451 exact rebuilds, test inventory, hashes and untouched v445 rollback."""
from pathlib import Path
import hashlib,json,subprocess,re,zipfile,tempfile,shutil,sys
root=Path(__file__).resolve().parent.parent
manifest=json.loads((root/'RELEASE_MANIFEST_v4451.json').read_text())
for name in ['docs/START_HERE_v4451.md','docs/AI_HANDOFF_v4451.md','docs/CHANGELOG_v4451.md','docs/TEST_RESULTS_v4451.md','docs/REGRESSION_v4451.tap','docs/BROWSER_SMOKE_v4451.log','docs/RELEASE_VERIFICATION_v4451.log','docs/CODEX_AUDIT_v438.md','docs/AI_HANDOFF_v438.md','docs/ARCHITECTURE.md','docs/ADVANCED_CONTROLS_IMPLEMENTATION_PLAN.md','tools/browser_smoke_v4451.cjs','tools/browser_shortcuts_v4451.cjs','docs/BROWSER_SHORTCUT_COMPATIBILITY_v4451.md','docs/ARCHITECTURE_v4451.md','docs/BROWSER_SHORTCUT_PROBE_v4451.json']:
 assert (root/name).is_file() and (root/name).stat().st_size>0,f'missing recovery material: {name}'

def check(p,record):
 data=p.read_bytes()
 assert len(data)==record['size_bytes'],f'bad size: {p}'
 assert hashlib.sha256(data).hexdigest()==record['sha256'],f'bad SHA256: {p}'
for n,v in manifest['source_checksums'].items():check(root/n,v)
for n,v in manifest['current_release_checksums'].items():check(root/'dist'/n,v)
for n,v in manifest['rollback_checksums'].items():check(root/'rollback/v4.45'/n,v)
with zipfile.ZipFile(root/'dist/Veilwards_v4451_Itch_Multiplayer.zip') as z:
 assert sorted(z.namelist())==['game3d.mjs','index.html','p2p_transport.mjs']
 for n in z.namelist():assert z.read(n)==(root/'dist'/n).read_bytes()
archive=root/'rollback/v4.45/Veilwards_v445_Complete_Recovery_Kit.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='00fafc8e907afb81e0e51fecd0e23d106ab63ba4f6a5c85cb768984190b82d31'
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for n in ['Veilwards_v445_Solo.html','Veilwards_v445_Itch_Multiplayer.zip']:
  assert z.read('Veilwards_Recovery_Kit_v445/dist/'+n)==(root/'rollback/v4.45'/n).read_bytes()
 assert z.read('Veilwards_Recovery_Kit_v445/RELEASE_MANIFEST_v445.json')==(root/'rollback/v4.45/RELEASE_MANIFEST_v445.json').read_bytes()
 old=z.read('Veilwards_Recovery_Kit_v445/tools/regression.test.mjs')
 for name in z.namelist():
  relative=name.removeprefix('Veilwards_Recovery_Kit_v445/')
  if not relative.startswith(('docs/','reference/')) or name.endswith('/'):continue
  old_bytes=z.read(name);current=root/relative
  assert current.is_file(),f'missing historical material: {relative}'
  if relative=='docs/RECOVERY_HANDOFF.md':
   assert current.read_bytes().endswith(old_bytes),'historical recovery body rewritten'
  else:assert current.read_bytes()==old_bytes,f'historical material changed: {relative}'
 assert (root/'README.md').read_bytes().endswith(z.read('Veilwards_Recovery_Kit_v445/README.md')),'historical README body rewritten'

 for part in (root/'src/engine').glob('*.part'):
  if part.name.startswith(('02_','05_','08_')):continue
  name=part.relative_to(root).as_posix()
  assert z.read('Veilwards_Recovery_Kit_v445/'+name)==part.read_bytes(),f'preservation mismatch: {name}'
 assert z.read('Veilwards_Recovery_Kit_v445/src/p2p_transport.mjs')==(root/'src/p2p_transport.mjs').read_bytes()
 old_boot=z.read('Veilwards_Recovery_Kit_v445/src/engine/08_game_loop_and_boot.part').decode()
 expected_boot=old_boot.replace('groups:controlGroups.map(g=>[...g]),armed:', 'groups:controlGroups.map(g=>[...g]),roster:[...rosterOrder],armed:').replace('SOLO 4.45\'', 'SOLO 4.45.1\'')
 assert (root/'src/engine/08_game_loop_and_boot.part').read_text()==expected_boot,'frame/boot changed beyond diagnostic roster/version'

 before=z.read('Veilwards_Recovery_Kit_v445/src/engine/02_terrain_state_draft_and_shop.part').decode()
 after=(root/'src/engine/02_terrain_state_draft_and_shop.part').read_text()
 assert before[:before.index('const net=')]==after[:after.index('const net=')], 'stats/formations/movement profiles changed'
 assert before[before.index('function makeState'):]==after[after.index('function makeState'):], 'recruitment/economy/simulation state changed'
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'old.mjs';p.write_bytes(old)
 def inventory(f):return json.loads(subprocess.check_output(['node',str(root/'tools/test_inventory.mjs'),str(f),str(root)]))
 a,b=inventory(p),inventory(root/'tools/regression.test.mjs')
 assert len(a)==372 and len(b)==403
 changed=[i+1 for i,(x,y) in enumerate(zip(a,b)) if x!=y]
 assert changed==[2,4,6,53,68,91,110,111,112,113,338,339,340,346,349,350,370],f'unexpected existing-case changes: {changed}'
 assert all(x['name'].startswith('v4.45.1') for x in b[372:]),'expected 31 separately registered new cases'
 assert len({x['name'] for x in b})==403,'duplicate test names'
assert len(list((root/'src/engine').glob('*.part')))==10
for n in ['game3d.mjs','p2p_transport.mjs']:subprocess.run(['node','--check',str(root/'dist'/n)],check=True)
run=subprocess.run(['node','--test','--test-reporter=tap',str(root/'tools/regression.test.mjs')],capture_output=True,text=True)
if run.returncode:
 print(run.stdout);print(run.stderr,file=sys.stderr);raise SystemExit(run.returncode)
for key,value in [('tests',403),('pass',403),('fail',0),('skipped',0),('cancelled',0)]:
 assert re.search(rf'(?m)^# {key} {value}$',run.stdout),f'unexpected {key}'
with tempfile.TemporaryDirectory() as d:
 p=Path(d);shutil.copy2(root/'build.py',p/'build.py');shutil.copytree(root/'src',p/'src')
 subprocess.run([sys.executable,str(p/'build.py')],check=True,capture_output=True)
 for n in manifest['current_release_checksums']:assert (p/'dist'/n).read_bytes()==(root/'dist'/n).read_bytes(),f'source/output mismatch: {n}'
print('PASS: 403 tests (372 retained, 17 adapted; 31 new), source hashes, exact rebuild, ZIP parity and original v445 rollback. Physical Android/live WebRTC unverified.')
