#!/usr/bin/env python3
"""Verify the bounded candidate, reproducibility, tests, preservation and rollback."""
from pathlib import Path
import hashlib,json,subprocess,re,zipfile,tempfile,shutil,sys
root=Path(__file__).resolve().parent.parent
manifest=json.loads((root/'RELEASE_MANIFEST_BATCH1.json').read_text())
required=['START_HERE_BATCH1.md','AI_HANDOFF_BATCH1.md','ARCHITECTURE_BATCH1.md','CHANGELOG_BATCH1.md','TEST_RESULTS_BATCH1.md','BATCH1_DOCUMENT_RECONCILIATION.md','COMBAT_FOUNDATIONS_ORIGINAL_HANDOFF.md','COMBAT_FOUNDATIONS_BATCH1_AUTHORIZATION.md','Veilwards_Combat_Foundations_Consolidated_Draft_v0_3.md','Veilwards_v4451_Combat_Foundations_Integration_Audit.md','REGRESSION_BATCH1.tap','BROWSER_SMOKE_BATCH1.log','RELEASE_VERIFICATION_BATCH1.log','BATCH1_NUMERICAL_COMPARISON.json','SOURCE_DIFF_BATCH1.patch','CODEX_AUDIT_v438.md','AI_HANDOFF_v438.md']
for n in required:assert (root/'docs'/n).is_file() and (root/'docs'/n).stat().st_size>0,'missing '+n
assert manifest['official_release'] is False and manifest['verified_tests']==447

def check(p,record):
 data=p.read_bytes();assert len(data)==record['size_bytes'] and hashlib.sha256(data).hexdigest()==record['sha256'],f'hash mismatch:{p}'
for n,v in manifest['source_checksums'].items():check(root/n,v)
for n,v in manifest['current_release_checksums'].items():check(root/'dist'/n,v)
for n,v in manifest['rollback_checksums'].items():check(root/'rollback/v4.45.1'/n,v)
with zipfile.ZipFile(root/'dist/Veilwards_Combat_Foundations_Batch1_Itch_Multiplayer.zip') as z:
 assert sorted(z.namelist())==['game3d.mjs','index.html','p2p_transport.mjs']
 for n in z.namelist():assert z.read(n)==(root/'dist'/n).read_bytes()
archive=root/'rollback/v4.45.1/Veilwards_v4451_Complete_Recovery_Kit.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3'
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 prefix='Veilwards_Recovery_Kit_v4451/'
 for n in ['Veilwards_v4451_Solo.html','Veilwards_v4451_Itch_Multiplayer.zip']:assert z.read(prefix+'dist/'+n)==(root/'rollback/v4.45.1'/n).read_bytes()
 assert z.read(prefix+'RELEASE_MANIFEST_v4451.json')==(root/'rollback/v4.45.1/RELEASE_MANIFEST_v4451.json').read_bytes()
 def old(name):return z.read(prefix+name).decode()
 def current(name):return (root/name).read_text()
 for n in ['01_scene_assets_and_unit_meshes.part','04_world_camera_and_rendering.part','06_multiplayer_transport_and_sync.part','07_run_controller_and_encounters.part']:
  name='src/engine/'+n;assert old(name)==current(name),'protected system changed:'+n
 for n in ['src/styles.css','src/p2p_transport.mjs']:assert old(n)==current(n),'protected system changed:'+n
 # Whole-part equality after removing ONLY the new ATK profile/offensive promotion.
 n='src/engine/02_terrain_state_draft_and_shop.part';a=old(n);b=current(n)
 extra="// ATK shares only; HP reserves/recovery remain a separate later batch.\nconst COMBAT_ATK_PROFILE=Object.freeze({warbandHero:.60,warbandSoldier:.10,warbandMaxSoldiers:4,regimentMaxModels:5});\n"
 assert b.replace(extra,'').replace('unit.damage*=1.16;','unit.damage=Math.round(unit.damage*1.16);')==a,'02 controls, data, HP or economy changed'
 n='src/engine/07b_training_ground.part';assert current(n).replace('unit.damage*=count===3?1.16:1.35;','unit.damage=Math.round(unit.damage*(count===3?1.16:1.35));')==old(n),'Training behavior changed beyond offensive precision'
 n='src/engine/08_game_loop_and_boot.part';assert current(n).replace('SOLO · CF BATCH 1 CANDIDATE','ROGUELITE · SOLO 4.45.1')==old(n),'frame/boot changed beyond candidate label'
 n='src/index.template.html';assert current(n).replace('Veilwards Combat Foundations — Batch 1 Development Candidate (v4.45.1 baseline)','Veilwards — Eight Groups &amp; Smart Roster Insertion v4.45.1').replace('CF BATCH 1 · CANDIDATE','ROGUELITE · BUILD 4.45.1')==old(n),'template changed beyond candidate label'
 def section(s,start,end):return s[s.index(start):s.index(end,s.index(start))]
 n='src/engine/05_ui_input_and_screen_flow.part';a=old(n);b=current(n)
 assert a[:a.index('const REWARD_INFO=')]==b[:b.index('const REWARD_INFO=')],'HUD/input/selection/order dispatch changed'
 assert a[a.index('function renderRewardScreen'):]==b[b.index('function renderRewardScreen'):],'reward/acquired/shop behavior changed'
 n='src/engine/03_pathfinding_ai_and_combat.part';a=old(n);b=current(n)
 assert a[:a.index('function phase2ResolveLoneSpin')]==b[:b.index('function phase2ResolveLoneSpin')],'pathfinding/AI/physics/skill-start timing changed'
 assert section(a,'function phase2UpdateLoneCast','// Use the existing stable squad damage')==section(b,'function phase2UpdateLoneCast','// Pure effective inputs'),'windup/rechecks/cast lifecycle changed'
 assert section(a,'function phase2RegimentHasBackup','function coordinateSingleAttack')==section(b,'function phase2RegimentHasBackup','function coordinateSingleAttack'),'reach/coordination eligibility changed'
 assert section(a,'function phase2UpdateSecondaryArrows','// Wren\'s fifth')==section(b,'function phase2UpdateSecondaryArrows','// Wren\'s fifth'),'delayed-arrow timing or target validity changed'
 assert section(a,'function applyManualTarget','function update(dt)')==section(b,'function applyManualTarget','function update(dt)'),'manual targeting/tactical orders/movement/spawn changed'
 assert section(a,'function update(dt)','  if(s.attack<=0')==section(b,'function update(dt)','  if(s.attack<=0'),'healing or update ordering changed'
 assert a[a.index(' else travel(e,t,dt)'):]==b[b.index(' else travel(e,t,dt)'):],'encounter/end behavior changed'
 n='src/engine/03a_combat_effects_and_upgrade_registry.part';a=old(n);b=current(n)
 assert a[:a.index('function beginCombatAction')]==b[:b.index('function beginCombatAction')],'event registry or recursion protection changed'
 assert section(a,'function resolveCombatAllyHit','// v4.34:')==section(b,'function resolveCombatAllyHit','// v4.34:'),'HP/casualties/upgrades/regen/Kael semantics changed'
 assert section(a,"// v4.38: Mira",'// All eligible enemies')==section(b,"// v4.38: Mira",'// All eligible enemies'),'Mira healing changed'
 for name in z.namelist():
  rel=name.removeprefix(prefix)
  if name.endswith('/') or not rel.startswith(('docs/','reference/')):continue
  data=z.read(name);p=root/rel;assert p.is_file(),'missing history:'+rel
  if rel=='docs/RECOVERY_HANDOFF.md':assert p.read_bytes().endswith(data)
  else:assert p.read_bytes()==data,'historical material rewritten:'+rel
 assert (root/'README.md').read_bytes().endswith(z.read(prefix+'README.md'))
 old_tests=z.read(prefix+'tools/regression.test.mjs')
 with tempfile.TemporaryDirectory() as d:
  p=Path(d);f=p/'old.mjs';f.write_bytes(old_tests)
  def inventory(f):return json.loads(subprocess.check_output(['node',str(root/'tools/test_inventory.mjs'),str(f),str(root)]))
  before,after=inventory(f),inventory(root/'tools/regression.test.mjs');assert len(before)==403 and len(after)==447
  changed=[i+1 for i,(x,y) in enumerate(zip(before,after)) if x!=y]
  assert changed==[130,138,177,178,179,197,215,216,217,218,220,221,226],f'unexpected retained test edits:{changed}'
  assert all(x['name'].startswith('CF Batch1 ') for x in after[403:]) and len({x['name'] for x in after})==447
  # Re-run both real source versions for the required before/after report.
  baseline=p/'baseline';baseline.mkdir();z.extractall(baseline)
  comparison=json.loads(subprocess.check_output(['node',str(root/'tools/compare_batch1.mjs'),str(baseline/'Veilwards_Recovery_Kit_v4451')]))
  assert comparison==json.loads((root/'docs/BATCH1_NUMERICAL_COMPARISON.json').read_text()),'numerical comparison not reproducible'
assert len(list((root/'src/engine').glob('*.part')))==10
for n in ['game3d.mjs','p2p_transport.mjs']:subprocess.run(['node','--check',str(root/'dist'/n)],check=True)
run=subprocess.run(['node','--test','--test-reporter=tap',str(root/'tools/regression.test.mjs')],capture_output=True,text=True)
if run.returncode:print(run.stdout);print(run.stderr,file=sys.stderr);raise SystemExit(run.returncode)
for k,v in [('tests',447),('pass',447),('fail',0),('skipped',0),('cancelled',0)]:assert re.search(rf'(?m)^# {k} {v}$',run.stdout),f'unexpected {k}'
with tempfile.TemporaryDirectory() as d:
 p=Path(d);shutil.copy2(root/'build.py',p/'build.py');shutil.copytree(root/'src',p/'src');subprocess.run([sys.executable,str(p/'build.py')],check=True,capture_output=True)
 for n in manifest['current_release_checksums']:assert (p/'dist'/n).read_bytes()==(root/'dist'/n).read_bytes(),'source/output mismatch:'+n
print('PASS: Batch1 candidate447/447 (403 retained,13 mathematically adapted;44 new); exact rebuild/ZIP parity, numerical comparison, protected controls/movement/HP/network/history and immutable v4451 rollback. Physical Android/live WebRTC unverified.')
