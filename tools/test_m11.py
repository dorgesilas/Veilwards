#!/usr/bin/env python3
"""Disposable registration lifecycle and failure tests; never creates a real game candidate."""
import sys
sys.dont_write_bytecode = True
import argparse
import ast
import copy
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import zipfile
from m1_core import ROOT, sha

PARENT_ARCHIVE = None
EVIDENCE_OUTPUT = None


def run(root, script, *args, optimized=False):
    return subprocess.run([sys.executable, '-B', *(['-O'] if optimized else []), script, *map(str, args)],
                          cwd=root, capture_output=True, text=True, timeout=180)


def success(root, script, *args):
    result = run(root, script, *args)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)
    return result.stdout.strip()


def json_write(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')


def draft(root, temp, key, parent='cf-batch1', archive=None):
    archive = archive or PARENT_ARCHIVE
    workspace = temp / (key + '-draft')
    success(root, 'tools/candidate.py', 'start', '--parent', parent, '--parent-archive', archive,
            '--id', key, '--label', 'M11 Disposable ' + key, '--workspace', workspace)
    request = json.loads((workspace / 'CANDIDATE_REQUEST.json').read_text())
    old = json.loads((root / 'RELEASE_INDEX.json').read_text())['profiles'][parent]
    template = workspace / 'src/index.template.html'
    text = template.read_text().replace(old['labels']['template_title'], request['labels']['template_title']).replace(old['labels']['template_brand'], request['labels']['template_brand'])
    template.write_text(text)
    boot = workspace / 'src/engine/08_game_loop_and_boot.part'
    import re
    boot.write_text(re.sub(r"brand.textContent='[^']+'", "brand.textContent='" + request['labels']['solo_brand'] + "'", boot.read_text()))
    auth = {'schema': 1, 'candidate_id': key, 'parent_source_id': old['source_id'],
            'parent_archive_sha256': request['parent']['archive']['sha256'],
            'authorized_by': 'M1.1 disposable fixture authorization', 'reference': 'User M1.1 Required tests; no real Batch2',
            'scope': 'Disposable labels and callback regression fixtures only; no gameplay changes.',
            'permitted_paths': ['src/index.template.html', 'src/engine/08_game_loop_and_boot.part', 'tools/regression.test.mjs'],
            'modified_tests': {}, 'changed_test_files': {}}
    auth_path = temp / (key + '-authorization.json'); json_write(auth_path, auth)
    return workspace, auth_path


def proposal(root, temp, workspace, auth, archive=None):
    path = temp / (workspace.name + '-proposal.json')
    success(root, 'tools/candidate.py', 'prepare', '--workspace', workspace, '--authorization', auth,
            '--parent-archive', archive or PARENT_ARCHIVE, '--proposal', path)
    return path


def register(root, workspace, proposed, destination, archive=None):
    return success(root, 'tools/candidate.py', 'register', '--workspace', workspace, '--proposal', proposed,
                   '--proposal-sha256', sha(proposed.read_bytes()), '--parent-archive', archive or PARENT_ARCHIVE,
                   '--destination', destination)


class MaintenanceM11(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not PARENT_ARCHIVE or not PARENT_ARCHIVE.is_file():
            raise RuntimeError('Exact Batch1 Recovery ZIP required: --parent-archive /path/to/original.zip (no tests skipped)')
        cls.temp = tempfile.TemporaryDirectory(prefix='veilwards-m11-suite-')
        cls.top = Path(cls.temp.name)
        cls.base = cls.top / 'base'; shutil.copytree(ROOT, cls.base)
        cls.log = []
        def verify_all(root):
            cls.log.append(success(root, 'build.py', '--all'))
            cls.log.append(success(root, 'tools/verify.py', '--all'))
        verify_all(cls.base)
        work, auth = draft(cls.base, cls.top, 'fixture-alpha')
        test = work / 'tools/regression.test.mjs'
        cls.alpha_test = "test('M11 alpha actual reset callback',()=>{const h=makeHarness();h.api.reset();assert.equal(h.api.getState().phase,'combat');});"
        test.write_text(test.read_text() + '\n' + cls.alpha_test + '\n')
        p = proposal(cls.base, cls.top, work, auth)
        cls.alpha = cls.top / 'alpha'
        cls.log.append(register(cls.base, work, p, cls.alpha))
        cls.registration_had_no_receipt = not (cls.alpha / 'verification/fixture-alpha/receipt.json').exists()
        verify_all(cls.alpha)
        cls.alpha_zip = cls.top / 'Veilwards_fixture-alpha.zip'
        cls.log.append(success(cls.alpha, 'tools/package_release.py', '--source', 'fixture-alpha', '--output', cls.alpha_zip))
        work, auth = draft(cls.alpha, cls.top, 'fixture-beta', 'fixture-alpha', cls.alpha_zip)
        test = work / 'tools/regression.test.mjs'
        replacement = cls.alpha_test.replace("assert.equal(h.api.getState().phase,'combat');", "assert.equal(h.api.getState().phase,'combat');assert.equal(h.api.getState().squads.length,0);")
        test.write_text(test.read_text().replace(cls.alpha_test, replacement) + "\ntest('M11 beta repeated actual reset callback',()=>{const h=makeHarness();h.api.reset();h.api.reset();assert.equal(h.api.getState().phase,'combat');});\n")
        a = json.loads(auth.read_text()); a['modified_tests'] = {'M11 alpha actual reset callback': 'Add an assertion for the empty squad array after reset.'}; json_write(auth,a)
        p = proposal(cls.alpha, cls.top, work, auth, cls.alpha_zip)
        cls.beta = cls.top / 'beta';cls.log.append(register(cls.alpha, work, p, cls.beta, cls.alpha_zip))
        verify_all(cls.beta)
        cls.beta_zip = cls.top / 'Veilwards_fixture-beta.zip'
        cls.log.append(success(cls.beta, 'tools/package_release.py', '--source', 'fixture-beta', '--output', cls.beta_zip))
        cls.recovered = cls.top / 'recovered'
        with zipfile.ZipFile(cls.beta_zip) as z:z.extractall(cls.recovered)
        cls.recovered = cls.recovered / 'Veilwards_fixture-beta_Development_Candidate'
        verify_all(cls.recovered)
        cls.log.append(success(cls.recovered, 'tools/package_release.py', '--source', 'fixture-beta', '--output', cls.top/'recovered-package.zip'))
        cls.evidence = {'fixture_only': True, 'base_profiles': ['v4451','cf-batch1'],
                        'registered_only_in_disposable_workspaces': ['fixture-alpha','fixture-beta'],
                        'expected_regression_counts': {'v4451':403,'cf-batch1':447,'fixture-alpha':448,'fixture-beta':449},
                        'alpha_new_tests':1,'beta_new_tests':1,'beta_adapted_tests':1,
                        'registration_created_no_receipt':cls.registration_had_no_receipt,
                        'clean_extraction_verified':True,'workflow_log':cls.log}
        registered_index = json.loads((cls.beta / 'RELEASE_INDEX.json').read_text())
        cls.evidence['registered_profiles'] = {key: {field: registered_index['profiles'][key][field]
            for field in ('source_id', 'parent', 'changes', 'test_accounting', 'artifacts', 'build_recipe_sha256')}
            for key in ('fixture-alpha', 'fixture-beta')}
        cls.evidence['verified_receipts'] = {key: json.loads((cls.beta / f'verification/{key}/receipt.json').read_text())
                                             for key in registered_index['profiles']}
        print('\nM1.1 disposable lifecycle: Batch1 → fixture-alpha(448) → fixture-beta(449) → clean recovery; original 403/447 suites pass.',flush=True)

    @classmethod
    def tearDownClass(cls):
        if EVIDENCE_OUTPUT:
            EVIDENCE_OUTPUT.write_text(json.dumps(cls.evidence,indent=2)+'\n')
        cls.temp.cleanup()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='veilwards-m11-case-');self.addCleanup(self.temp.cleanup)
        self.top = Path(self.temp.name);self.root = self.top/'base';shutil.copytree(self.base,self.root)

    def reject(self, code, root, script, *args, optimized=False):
        p=run(root,script,*args,optimized=optimized)
        self.assertNotEqual(p.returncode,0,p.stdout);self.assertIn(code,p.stderr)
        return p

    def new(self):
        return draft(self.root,self.top,'fixture-rejected')

    def prepare_reject(self, code, work, auth, root=None, archive=None):
        return self.reject(code,root or self.root,'tools/candidate.py','prepare','--workspace',work,'--authorization',auth,
                           '--parent-archive',archive or PARENT_ARCHIVE,'--proposal',self.top/'must-not-register.json')

    def test_01_registration_is_not_test_success(self):
        self.assertTrue(self.registration_had_no_receipt)

    def test_02_new_candidate_and_reusable_second_generation(self):
        idx=json.loads((self.beta/'RELEASE_INDEX.json').read_text())
        self.assertEqual(idx['profiles']['fixture-beta']['parent']['id'],'fixture-alpha')
        self.assertEqual(idx['profiles']['fixture-alpha']['parent']['id'],'cf-batch1')
        self.assertEqual(idx['latest_approved_release'],'v4451')
        self.assertEqual(idx['profiles']['cf-batch1']['role'],'development_candidate')
        self.assertEqual(idx['profiles']['fixture-beta']['test_accounting']['total'],449)
        self.assertEqual(len(idx['profiles']['fixture-beta']['test_accounting']['adapted']),1)

    def test_03_package_and_clean_recovery_exclude_old_kits(self):
        with zipfile.ZipFile(self.beta_zip) as z:
            self.assertFalse(any('Recovery_Kit' in Path(n).name and n.endswith('.zip') for n in z.namelist()))
        self.assertTrue((self.recovered/'verification/fixture-beta/receipt.json').is_file())

    def test_04_unregistered_source_change_rejected(self):
        p=self.root/'versions/cf-batch1/src/styles.css';p.write_bytes(p.read_bytes()+b'\n')
        self.reject('E_SOURCE_HASH',self.root,'build.py','--source','cf-batch1')

    def test_05_unauthorized_draft_source_change(self):
        w,a=self.new();p=w/'src/styles.css';p.write_bytes(p.read_bytes()+b'\n')
        self.prepare_reject('E_UNAUTHORIZED_CHANGE',w,a)

    def test_06_wrong_parent_identity(self):
        w,a=self.new();p=w/'CANDIDATE_REQUEST.json';j=json.loads(p.read_text());j['parent']['source_id']='0'*64;json_write(p,j)
        self.prepare_reject('E_PARENT',w,a)

    def test_07_wrong_parent_archive(self):
        w,a=self.new();bad=self.top/'bad.zip';bad.write_bytes(b'not the parent')
        self.prepare_reject('E_PARENT_ARCHIVE',w,a,archive=bad)

    def test_08_wrong_candidate_title(self):
        w,a=self.new();p=w/'src/index.template.html';p.write_text(p.read_text().replace('Development Candidate','Release'))
        self.prepare_reject('E_LABEL',w,a)

    def test_09_old_runtime_solo_label(self):
        w,a=self.new();p=w/'src/engine/08_game_loop_and_boot.part';p.write_bytes((self.root/'versions/cf-batch1/src/engine/08_game_loop_and_boot.part').read_bytes())
        self.prepare_reject('E_LABEL',w,a)

    def test_10_official_role_metadata_rejected(self):
        w,a=self.new();p=w/'CANDIDATE_REQUEST.json';j=json.loads(p.read_text());j['role']='official_release';json_write(p,j)
        self.prepare_reject('E_METADATA',w,a)

    def test_11_missing_authorization_scope(self):
        w,a=self.new();j=json.loads(a.read_text());j['scope']='';json_write(a,j)
        self.prepare_reject('E_AUTHORIZATION',w,a)

    def test_12_missing_mandatory_parent_test(self):
        w,a=draft(self.alpha,self.top,'fixture-remove','fixture-alpha',self.alpha_zip)
        p=w/'tools/regression.test.mjs';p.write_text(p.read_text().replace(self.alpha_test,''))
        self.prepare_reject('E_TEST_COVERAGE',w,a,root=self.alpha,archive=self.alpha_zip)

    def test_13_silent_test_modification(self):
        w,a=draft(self.alpha,self.top,'fixture-adapt','fixture-alpha',self.alpha_zip)
        p=w/'tools/regression.test.mjs';p.write_text(p.read_text().replace(self.alpha_test,self.alpha_test.replace("'combat'","'combat' /* fixture */")))
        self.prepare_reject('E_TEST_ACCOUNTING',w,a,root=self.alpha,archive=self.alpha_zip)

    def test_14_changed_inventory_generator(self):
        w,a=self.new();p=w/'tools/test_inventory.mjs';p.write_bytes(p.read_bytes()+b'\n')
        self.prepare_reject('E_UNAUTHORIZED_CHANGE',w,a)

    def test_15_stale_proposal_after_source_change(self):
        w,a=self.new();p=proposal(self.root,self.top,w,a);f=w/'src/index.template.html';f.write_bytes(f.read_bytes()+b'\n')
        self.reject('E_STALE_PROPOSAL',self.root,'tools/candidate.py','register','--workspace',w,'--proposal',p,'--proposal-sha256',sha(p.read_bytes()),'--parent-archive',PARENT_ARCHIVE,'--destination',self.top/'new')

    def test_16_wrong_proposal_hash(self):
        w,a=self.new();p=proposal(self.root,self.top,w,a)
        self.reject('E_PROPOSAL_HASH',self.root,'tools/candidate.py','register','--workspace',w,'--proposal',p,'--proposal-sha256','0'*64,'--parent-archive',PARENT_ARCHIVE,'--destination',self.top/'new')

    def test_17_missing_receipt_cannot_package_registered_candidate(self):
        r=self.top/'registered';shutil.copytree(self.beta,r);(r/'verification/fixture-beta/receipt.json').unlink()
        self.reject('E_VERIFICATION_REQUIRED',r,'tools/package_release.py','--source','fixture-beta','--output',self.top/'bad.zip')

    def test_18_stale_receipt_source_identity(self):
        p=self.root/'verification/cf-batch1/receipt.json';j=json.loads(p.read_text());j['source_id']='0'*64;json_write(p,j)
        self.reject('E_RECEIPT_STALE',self.root,'tools/package_release.py','--output',self.top/'bad.zip')

    def test_19_tools_changed_after_verification(self):
        p=self.root/'tools/candidate.py';p.write_bytes(p.read_bytes()+b'\n')
        self.reject('E_PAYLOAD_HASH',self.root,'tools/package_release.py','--output',self.top/'bad.zip')

    def test_20_tests_changed_after_verification(self):
        p=self.root/'versions/cf-batch1/tools/regression.test.mjs';p.write_bytes(p.read_bytes()+b'\n')
        self.reject('E_TEST_HASH',self.root,'tools/package_release.py','--output',self.top/'bad.zip')

    def test_21_artifacts_changed_after_verification(self):
        (self.root/'versions/cf-batch1/dist/game3d.mjs').write_text('stale')
        self.reject('E_ARTIFACT_HASH',self.root,'tools/package_release.py','--output',self.top/'bad.zip')

    def test_22_extra_draft_input(self):
        w,a=self.new();(w/'src/unapproved.mjs').write_text('extra')
        self.prepare_reject('E_DRAFT_SET',w,a)

    def test_23_missing_draft_input(self):
        w,a=self.new();(w/'src/styles.css').unlink()
        self.prepare_reject('E_DRAFT_SET',w,a)

    def test_24_duplicate_identity_cannot_start(self):
        self.reject('E_CANDIDATE_ID',self.root,'tools/candidate.py','start','--parent','cf-batch1','--parent-archive',PARENT_ARCHIVE,'--id','cf-batch1','--label','Duplicate','--workspace',self.top/'duplicate')

    def test_25_safe_activation_preserves_manifests_and_official_status(self):
        decision=self.top/'decision.json';json_write(decision,{'authorized_by':'fixture','reference':'M1.1 test','reason':'Activate only a disposable development profile'})
        dest=self.top/'active';success(self.beta,'tools/candidate.py','activate','--source','fixture-beta','--decision',decision,'--destination',dest)
        j=json.loads((dest/'RELEASE_INDEX.json').read_text())
        self.assertEqual(j['current_development_candidate'],'fixture-beta');self.assertEqual(j['latest_approved_release'],'v4451')
        self.assertFalse((dest/'verification/fixture-beta/receipt.json').exists())
        for p in (self.beta/'registry').rglob('*.json'):self.assertEqual(p.read_bytes(),(dest/p.relative_to(self.beta)).read_bytes())

    def test_26_maintenance_adoption_does_not_accept_or_promote_game(self):
        d=self.top/'decision.json';json_write(d,{'authorized_by':'fixture','reference':'M1.1 test','reason':'Disposable adoption only'})
        dest=self.top/'adopted';success(self.beta,'tools/candidate.py','adopt','--decision',d,'--destination',dest)
        j=json.loads((dest/'RELEASE_INDEX.json').read_text());self.assertEqual(j['maintenance_adoption'],'adopted')
        self.assertEqual(j['profiles']['cf-batch1']['role'],'development_candidate');self.assertEqual(j['latest_approved_release'],'v4451')

    def test_27_activation_cannot_promote_official_release(self):
        d=self.top/'decision.json';json_write(d,{'authorized_by':'fixture','reference':'test','reason':'Must fail'})
        self.reject('E_IDENTITY',self.root,'tools/candidate.py','activate','--source','v4451','--decision',d,'--destination',self.top/'bad')

    def test_28_unverified_parent_cannot_start(self):
        (self.root/'verification/cf-batch1/receipt.json').unlink()
        self.reject('E_VERIFICATION_REQUIRED',self.root,'tools/candidate.py','start','--parent','cf-batch1','--parent-archive',PARENT_ARCHIVE,'--id','fixture-none','--label','Unverified','--workspace',self.top/'no')

    def test_29_optimized_execution_keeps_authorization_gate(self):
        w,a=self.new();j=json.loads(a.read_text());j['scope']='';json_write(a,j)
        self.reject('E_AUTHORIZATION',self.root,'tools/candidate.py','prepare','--workspace',w,'--authorization',a,'--parent-archive',PARENT_ARCHIVE,'--proposal',self.top/'p.json',optimized=True)

    def test_30_active_tools_have_no_python_assert_statements(self):
        for path in [ROOT/'build.py',*list((ROOT/'tools').glob('*.py'))]:
            self.assertFalse(any(isinstance(n,ast.Assert) for n in ast.walk(ast.parse(path.read_text()))),path.name)

    def test_31_failed_game_test_never_creates_receipt(self):
        w,a=self.new();f=w/'tools/regression.test.mjs'
        f.write_text(f.read_text()+"\ntest('M11 intentional failing fixture',()=>{assert.equal(1,2);});\n")
        p=proposal(self.root,self.top,w,a);dest=self.top/'failed';register(self.root,w,p,dest)
        success(dest,'build.py','--all')
        self.reject('E_TEST_FAILURE',dest,'tools/verify.py','--source','fixture-rejected')
        self.assertFalse((dest/'verification/fixture-rejected/receipt.json').exists())

    def test_32_skipped_game_test_never_creates_receipt(self):
        w,a=self.new();f=w/'tools/regression.test.mjs'
        f.write_text(f.read_text()+"\ntest('M11 intentional skipped fixture',{skip:true},()=>{});\n")
        p=proposal(self.root,self.top,w,a);dest=self.top/'skipped';register(self.root,w,p,dest)
        success(dest,'build.py','--all')
        self.reject('E_TEST_COUNT',dest,'tools/verify.py','--source','fixture-rejected')
        self.assertFalse((dest/'verification/fixture-rejected/receipt.json').exists())

    def test_33_direct_state_edit_cannot_replace_transition(self):
        p=self.root/'RELEASE_INDEX.json';j=json.loads(p.read_text());j['maintenance_adoption']='pending_user_review' if j['maintenance_adoption']=='adopted' else 'adopted';json_write(p,j)
        self.reject('E_HISTORY',self.root,'tools/verify.py','--check-static')

    def test_34_invalid_timestamp_has_explicit_metadata_diagnostic(self):
        w,a=self.new();p=w/'CANDIDATE_REQUEST.json';j=json.loads(p.read_text());j['zip_timestamp']=[2026,99,1,0,0,0];json_write(p,j)
        self.prepare_reject('E_METADATA',w,a)

    def test_35_protocol_source_cannot_disagree_with_metadata(self):
        w,a=self.new();p=w/'src/engine/06_multiplayer_transport_and_sync.part'
        p.write_text(p.read_text().replace('const PROTOCOL=438;','const PROTOCOL=439;'))
        j=json.loads(a.read_text());j['permitted_paths'].append('src/engine/06_multiplayer_transport_and_sync.part');json_write(a,j)
        self.prepare_reject('E_PROTOCOL',w,a)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(add_help=False)
    parser.add_argument('--parent-archive',required=True,type=Path)
    parser.add_argument('--evidence',type=Path)
    args,remaining=parser.parse_known_args();PARENT_ARCHIVE=args.parent_archive.resolve();EVIDENCE_OUTPUT=args.evidence
    unittest.main(argv=[sys.argv[0],*remaining],verbosity=2)
