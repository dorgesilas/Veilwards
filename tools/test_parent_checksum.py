"""Disposable, end-to-end M1.1 checksum correction coverage; never registers real gameplay."""
import sys
sys.dont_write_bytecode=True
import hashlib,json,os,shutil,subprocess,tempfile,unittest,zipfile
from pathlib import Path
ROOT=Path(os.environ['VEILWARDS_CORRECTED_TOOLKIT']).resolve()
PARENT=Path(os.environ['VEILWARDS_PARENT_RECOVERY']).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()

def run(root,*args):
 return subprocess.run([sys.executable,'-B',*map(str,args)],cwd=root,capture_output=True,text=True)
def ok(root,*args):
 p=run(root,*args)
 if p.returncode:raise RuntimeError(p.stdout+p.stderr)
 return p.stdout

def write(p,j):p.write_text(json.dumps(j,indent=2,sort_keys=True)+'\n')

class ChecksumCorrection(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.temp=tempfile.TemporaryDirectory(prefix='checksum-lifecycle-');cls.top=Path(cls.temp.name)
  cls.root=cls.top/'toolkit';shutil.copytree(ROOT,cls.root)
  cls.work=cls.top/'draft';cls.archive=cls.top/PARENT.name;shutil.copyfile(PARENT,cls.archive)
  ok(cls.root,'tools/candidate.py','start','--parent','training-damage-tools-02','--id','checksum-fixture-alpha','--label','Checksum Fixture Alpha','--parent-archive',cls.archive,'--workspace',cls.work)
  cls.req=json.loads((cls.work/'CANDIDATE_REQUEST.json').read_bytes())
  old=json.loads((cls.root/'registry/profiles/training-damage-tools-02.json').read_bytes())
  for rel in ['src/index.template.html','src/engine/08_game_loop_and_boot.part']:
   p=cls.work/rel;s=p.read_text()
   for key,value in cls.req['labels'].items():s=s.replace(old['labels'][key],value)
   p.write_text(s)
  cls.auth=cls.top/'auth.json'
  write(cls.auth,{'schema':1,'candidate_id':cls.req['id'],'parent_source_id':old['source_id'],'parent_archive_sha256':sha(cls.archive.read_bytes()),'authorized_by':'Veilwards owner','reference':'Authorized disposable parent-checksum regression','scope':'Labels-only fixture, no gameplay edits; full inherited tests required.','permitted_paths':['src/index.template.html','src/engine/08_game_loop_and_boot.part'],'modified_tests':{},'changed_test_files':{}})
  cls.proposal=cls.top/'proposal.json'
  ok(cls.root,'tools/candidate.py','prepare','--workspace',cls.work,'--authorization',cls.auth,'--parent-archive',cls.archive,'--proposal',cls.proposal)
  cls.child=cls.top/'child';ok(cls.root,'tools/candidate.py','register','--workspace',cls.work,'--proposal',cls.proposal,'--proposal-sha256',sha(cls.proposal.read_bytes()),'--parent-archive',cls.archive,'--destination',cls.child)
  cls.no_receipt_after_registration=not (cls.child/'verification/checksum-fixture-alpha/receipt.json').exists()
  ok(cls.child,'build.py','--all');ok(cls.child,'tools/verify.py','--all')
  cls.package=cls.top/'child.zip';ok(cls.child,'tools/package_release.py','--source','checksum-fixture-alpha','--output',cls.package)
  with zipfile.ZipFile(cls.package) as z:z.extractall(cls.top/'recovery')
  cls.recovered=cls.top/'recovery/Veilwards_checksum-fixture-alpha_Development_Candidate'
  ok(cls.recovered,'build.py','--all');ok(cls.recovered,'tools/verify.py','--all')
  cls.next=cls.top/'next';ok(cls.recovered,'tools/candidate.py','start','--parent','checksum-fixture-alpha','--id','checksum-fixture-beta','--label','Checksum Fixture Beta','--parent-archive',cls.package,'--workspace',cls.next)
 @classmethod
 def tearDownClass(cls):cls.temp.cleanup()
 def test_01_real_zip_sha_and_object_name(self):
  digest=sha(self.archive.read_bytes());self.assertEqual(self.req['parent']['archive']['sha256'],digest);self.assertEqual(self.req['parent']['archive']['object_name'],digest+'.zip')
 def test_02_new_profile_uses_new_recipe_and_preserves_parent(self):
  profile=json.loads((self.child/'registry/profiles/checksum-fixture-alpha.json').read_bytes());old=json.loads((self.root/'registry/profiles/training-damage-tools-02.json').read_bytes())
  self.assertNotEqual(profile['build_recipe_sha256'],old['build_recipe_sha256']);self.assertTrue(self.no_receipt_after_registration)
  self.assertEqual((self.root/'registry/profiles/training-damage-tools-02.json').read_bytes(),(self.child/'registry/profiles/training-damage-tools-02.json').read_bytes())
 def test_03_existing_artifacts_reproduced_under_historical_recipes(self):
  index=json.loads((self.root/'RELEASE_INDEX.json').read_bytes())
  for key,p in index['profiles'].items():
   for name,h in p['artifacts'].items():self.assertEqual(sha((self.child/'versions'/key/'dist'/name).read_bytes()),h['sha256'])
 def test_04_changed_zip_after_start_is_rejected(self):
  with tempfile.TemporaryDirectory() as t:
   modified=Path(t)/self.archive.name;modified.write_bytes(self.archive.read_bytes()+b'changed container bytes')
   p=run(self.root,'tools/candidate.py','prepare','--workspace',self.work,'--authorization',self.auth,'--parent-archive',modified,'--proposal',Path(t)/'proposal.json')
   self.assertNotEqual(p.returncode,0);self.assertIn('E_PARENT_ARCHIVE',p.stderr)
 def test_05_tampered_parent_source_is_rejected(self):
  with tempfile.TemporaryDirectory() as t:
   modified=Path(t)/self.archive.name
   with zipfile.ZipFile(self.archive) as old,zipfile.ZipFile(modified,'w') as new:
    for n in old.namelist():new.writestr(n,old.read(n)+(b'\n// changed' if n.endswith('versions/training-damage-tools-02/src/engine/03_pathfinding_ai_and_combat.part') else b''))
   p=run(self.root,'tools/candidate.py','start','--parent','training-damage-tools-02','--id','bad-parent-fixture','--label','Invalid parent fixture','--parent-archive',modified,'--workspace',Path(t)/'draft')
   self.assertNotEqual(p.returncode,0);self.assertIn('E_PARENT_ARCHIVE',p.stderr)
 def test_06_unknown_archive_recipe_is_rejected(self):
  with tempfile.TemporaryDirectory() as t:
   copy=Path(t)/'toolkit';shutil.copytree(self.root,copy)
   compat=json.loads((copy/'compat/recipe_compatibility.json').read_bytes());rid=compat['legacy_recipe_id'];f=copy/'compat/recipes'/rid/'tools/m1_core.py';f.write_bytes(f.read_bytes()+b'\n# changed historical recipe\n')
   p=run(copy,'tools/verify.py','--check-static');self.assertNotEqual(p.returncode,0);self.assertIn('E_RECIPE_HASH',p.stderr)
 def test_07_modified_current_recipe_fails_closed(self):
  with tempfile.TemporaryDirectory() as t:
   copy=Path(t)/'toolkit';shutil.copytree(self.child,copy);f=copy/'tools/registration.py';f.write_bytes(f.read_bytes()+b'\n# changed current recipe\n')
   p=run(copy,'tools/verify.py','--check-static');self.assertNotEqual(p.returncode,0);self.assertIn('E_RECIPE',p.stderr)
 def test_08_successor_uses_true_parent_checksum_after_clean_recovery(self):
  req=json.loads((self.next/'CANDIDATE_REQUEST.json').read_bytes());self.assertEqual(req['parent']['archive']['sha256'],sha(self.package.read_bytes()))
 def test_09_package_requires_receipt(self):
  with tempfile.TemporaryDirectory() as t:
   copy=Path(t)/'toolkit';shutil.copytree(self.child,copy);(copy/'verification/checksum-fixture-alpha/receipt.json').unlink()
   p=run(copy,'tools/package_release.py','--source','checksum-fixture-alpha','--output',Path(t)/'not-verified.zip');self.assertNotEqual(p.returncode,0);self.assertIn('E_VERIFICATION_REQUIRED',p.stderr)
 def test_10_incorrect_recorded_parent_checksum_is_rejected(self):
  with tempfile.TemporaryDirectory() as t:
   draft=Path(t)/'draft';shutil.copytree(self.work,draft);p=draft/'CANDIDATE_REQUEST.json';request=json.loads(p.read_bytes());request['parent']['archive']['sha256']='0'*64;write(p,request)
   result=run(self.root,'tools/candidate.py','prepare','--workspace',draft,'--authorization',self.auth,'--parent-archive',self.archive,'--proposal',Path(t)/'proposal.json')
   self.assertNotEqual(result.returncode,0);self.assertIn('E_PARENT_ARCHIVE',result.stderr)
 def test_11_parent_archive_with_unknown_resealed_recipe_is_rejected(self):
  with tempfile.TemporaryDirectory() as t:
   modified=Path(t)/self.archive.name
   with zipfile.ZipFile(self.archive) as z:files={n:z.read(n) for n in z.namelist()}
   prefix=next(iter(files)).split('/')[0]+'/';rel='tools/m1_core.py';files[prefix+rel]+=b'\n# unknown archive recipe\n'
   seal=json.loads(files[prefix+'M1_MANIFEST.json']);seal['payload'][rel]=sha(files[prefix+rel]);seal['toolchain_id']=sha(json.dumps(seal['payload'],sort_keys=True,separators=(',',':')).encode());files[prefix+'M1_MANIFEST.json']=(json.dumps(seal,sort_keys=True,indent=2)+'\n').encode()
   with zipfile.ZipFile(modified,'w') as z:
    for n,data in files.items():z.writestr(n,data)
   result=run(self.root,'tools/candidate.py','start','--parent','training-damage-tools-02','--id','unknown-recipe-fixture','--label','Unknown recipe fixture','--parent-archive',modified,'--workspace',Path(t)/'draft')
   self.assertNotEqual(result.returncode,0);self.assertIn('parent build-recipe files differ',result.stderr)
 def test_12_new_profile_cannot_claim_the_preserved_recipe(self):
  with tempfile.TemporaryDirectory() as t:
   copy=Path(t)/'toolkit';shutil.copytree(self.child,copy);index=json.loads((copy/'RELEASE_INDEX.json').read_bytes());p=index['profiles']['checksum-fixture-alpha'];compat=json.loads((copy/'compat/recipe_compatibility.json').read_bytes());p['build_recipe_sha256']=compat['legacy_recipe_id'];p['source_id']=sha(json.dumps({k:v for k,v in p.items() if k!='source_id'},sort_keys=True,separators=(',',':')).encode());write(copy/'RELEASE_INDEX.json',index);write(copy/'registry/profiles/checksum-fixture-alpha.json',p)
   result=run(copy,'tools/verify.py','--check-static');self.assertNotEqual(result.returncode,0);self.assertIn('E_RECIPE',result.stderr)

if __name__=='__main__':unittest.main(verbosity=2)
