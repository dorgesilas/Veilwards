#!/usr/bin/env python3
"""Maintenance-only regression cases; frozen game suites are accounted separately."""
import sys
sys.dont_write_bytecode = True
import ast
import io
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import zipfile
from m1_core import ROOT, IDS, M1Error, sha
from archive_store import check_object


class MaintenanceM1(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base_temp = tempfile.TemporaryDirectory(prefix='veilwards-m1-good-')
        cls.good = Path(cls.base_temp.name) / 'kit'
        shutil.copytree(ROOT, cls.good)
        cls.workflow = []
        for key in IDS:
            for script in ('build.py', 'tools/verify.py'):
                cmd = [sys.executable, '-B', script, '--source', key]
                result = subprocess.run(cmd, cwd=cls.good, capture_output=True, text=True, timeout=180)
                if result.returncode:
                    raise RuntimeError(result.stdout + result.stderr)
                cls.workflow.append(result.stdout.strip())
        print('\nM1 positive workflow: ' + ' | '.join(cls.workflow), flush=True)

    @classmethod
    def tearDownClass(cls):
        cls.base_temp.cleanup()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='veilwards-m1-case-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / 'kit'
        shutil.copytree(self.good, self.root)

    def run_cli(self, script, *args, optimized=False):
        return subprocess.run([sys.executable, '-B', *(['-O'] if optimized else []), script, *map(str, args)],
                              cwd=self.root, capture_output=True, text=True, timeout=180)

    def rejected(self, code, script='build.py', args=('--source', 'cf-batch1'), optimized=False):
        result = self.run_cli(script, *args, optimized=optimized)
        self.assertNotEqual(result.returncode, 0, result.stdout)
        self.assertIn(code, result.stderr)
        return result

    def candidate(self, rel):
        return self.root / 'versions/cf-batch1' / rel

    def alter_index(self, change):
        path = self.root / 'RELEASE_INDEX.json'
        index = json.loads(path.read_text())
        change(index)
        path.write_text(json.dumps(index))

    def package_args(self):
        return ('--output', Path(self.temp.name) / 'candidate.zip')

    def test_01_both_profiles_verify_with_exact_existing_counts(self):
        for key, count in [('v4451', 403), ('cf-batch1', 447)]:
            receipt = json.loads((self.root / f'verification/{key}/receipt.json').read_text())
            self.assertEqual(receipt['test_counts']['pass'], count)
            self.assertEqual(receipt['test_counts']['fail'], 0)
            self.assertEqual(receipt['test_counts']['skipped'], 0)

    def test_02_verified_package_has_exact_game_bytes_and_no_recovery_archives(self):
        args = self.package_args()
        result = self.run_cli('tools/package_release.py', *args)
        self.assertEqual(result.returncode, 0, result.stderr)
        index = json.loads((self.root / 'RELEASE_INDEX.json').read_text())
        with zipfile.ZipFile(args[1]) as archive:
            self.assertFalse(any('Recovery_Kit' in Path(n).name and n.endswith('.zip') for n in archive.namelist()))
            for key in IDS:
                for name, ref in index['profiles'][key]['artifacts'].items():
                    self.assertEqual(sha(archive.read(f'Veilwards_Maintenance_M11_Candidate/versions/{key}/dist/{name}')), ref['sha256'])

    def test_03_explicit_source_required(self):
        self.rejected('--source', args=())

    def test_04_unknown_profile(self):
        self.rejected('invalid choice', args=('--source', 'latest'))

    def test_05_wrong_filename_even_with_ten_parts(self):
        old = self.candidate('src/engine/01_scene_assets_and_unit_meshes.part')
        old.rename(old.with_name('01_old_scene.part'))
        self.rejected('E_INPUT_SET')

    def test_06_missing_engine_input(self):
        self.candidate('src/engine/08_game_loop_and_boot.part').unlink()
        self.rejected('E_INPUT_SET')

    def test_07_extra_engine_input(self):
        self.candidate('src/engine/09_old.part').write_text('historical source')
        self.rejected('E_INPUT_SET')

    def test_08_missing_css(self):
        self.candidate('src/styles.css').unlink()
        self.rejected('E_INPUT_SET')

    def test_09_extra_nonengine_source(self):
        self.candidate('src/old_game.mjs').write_text('old')
        self.rejected('E_INPUT_SET')

    def test_10_mixed_source_from_approved_profile(self):
        rel = 'src/engine/03_pathfinding_ai_and_combat.part'
        shutil.copyfile(self.root / 'versions/v4451' / rel, self.candidate(rel))
        self.rejected('E_SOURCE_HASH')

    def test_11_modified_source_hash(self):
        path = self.candidate('src/styles.css')
        path.write_bytes(path.read_bytes() + b'\n')
        self.rejected('E_SOURCE_HASH')

    def test_12_candidate_title_cannot_use_baseline_label(self):
        path = self.candidate('src/index.template.html')
        path.write_text(path.read_text().replace('Batch 1 Development Candidate', 'v4.45.1'))
        self.rejected('E_LABEL')

    def test_13_candidate_brand_required(self):
        path = self.candidate('src/index.template.html')
        path.write_text(path.read_text().replace('CF BATCH 1 · CANDIDATE', 'ROGUELITE · BUILD 4.45.1'))
        self.rejected('E_LABEL')

    def test_14_ordered_allowlist_cannot_be_reordered(self):
        self.alter_index(lambda x: x['profiles']['cf-batch1']['engine_order'].reverse())
        self.rejected('E_ENGINE_ORDER')

    def test_15_incorrect_role(self):
        self.alter_index(lambda x: x['profiles']['cf-batch1'].update(role='official_release'))
        self.rejected('E_IDENTITY')

    def test_16_candidate_cannot_be_latest_approved(self):
        self.alter_index(lambda x: x.update(latest_approved_release='cf-batch1'))
        self.rejected('E_IDENTITY')

    def test_17_wrong_hash_in_index(self):
        self.alter_index(lambda x: x['profiles']['cf-batch1']['inputs'].update({'src/styles.css': '0'*64}))
        self.rejected('E_SOURCE_HASH')

    def test_18_archived_manifest_tampering(self):
        path = self.root / 'archive/cf-batch1/RELEASE_MANIFEST_BATCH1.json'
        path.write_bytes(path.read_bytes()+b'\n')
        self.rejected('E_ORIGIN_HASH')

    def test_19_wrong_protocol_identifier(self):
        self.alter_index(lambda x: x['profiles']['cf-batch1'].update(protocol=439))
        self.rejected('E_PROTOCOL')

    def test_20_stale_solo_distribution(self):
        path = self.candidate('dist/Veilwards_Combat_Foundations_Batch1_Solo.html')
        path.write_bytes(path.read_bytes()+b'\n')
        self.rejected('E_ARTIFACT_HASH', 'tools/verify.py')

    def test_21_missing_distribution(self):
        self.candidate('dist/game3d.mjs').unlink()
        self.rejected('E_ARTIFACT_SET', 'tools/verify.py')

    def test_22_unapproved_old_distribution(self):
        self.candidate('dist/Veilwards_v431.html').write_text('old')
        self.rejected('E_UNEXPECTED')

    def test_23_unapproved_root_source(self):
        (self.root/'old_engine.js').write_text('old')
        self.rejected('E_UNEXPECTED')

    def test_24_source_symlink_is_rejected(self):
        path = self.candidate('src/styles.css')
        data = path.read_bytes(); path.unlink()
        target = Path(self.temp.name)/'same.css'; target.write_bytes(data)
        path.symlink_to(target)
        self.rejected('E_SYMLINK')

    def test_25_packaging_without_verification(self):
        (self.root/'verification/cf-batch1/receipt.json').unlink()
        self.rejected('E_VERIFICATION_REQUIRED','tools/package_release.py',self.package_args())

    def test_26_packaging_rejects_tampered_evidence(self):
        (self.root/'verification/cf-batch1/regression.tap').write_text('# tests 447\n# pass 447\n')
        self.rejected('E_EVIDENCE_HASH','tools/package_release.py',self.package_args())

    def test_27_packaging_rechecks_artifact_after_verification(self):
        self.candidate('dist/game3d.mjs').write_text('stale distribution')
        self.rejected('E_ARTIFACT_HASH','tools/package_release.py',self.package_args())

    def test_28_packaging_rechecks_source_after_verification(self):
        self.candidate('src/styles.css').write_text('stale source')
        self.rejected('E_SOURCE_HASH','tools/package_release.py',self.package_args())

    def test_29_receipt_for_wrong_source(self):
        path = self.root/'verification/cf-batch1/receipt.json'
        j=json.loads(path.read_text()); j['source_id']='0'*64; path.write_text(json.dumps(j))
        self.rejected('E_RECEIPT_STALE','tools/package_release.py',self.package_args())

    def test_30_build_invalidates_old_receipt(self):
        self.assertEqual(self.run_cli('build.py','--source','cf-batch1').returncode,0)
        self.rejected('E_VERIFICATION_REQUIRED','tools/package_release.py',self.package_args())

    def test_31_optimized_python_rejects_corrupt_source(self):
        self.candidate('src/styles.css').write_text('bad')
        self.rejected('E_SOURCE_HASH',optimized=True)

    def test_32_optimized_python_requires_verification(self):
        (self.root/'verification/cf-batch1/receipt.json').unlink()
        self.rejected('E_VERIFICATION_REQUIRED','tools/package_release.py',self.package_args(),optimized=True)

    def test_33_active_python_has_no_disablable_assertions(self):
        paths=[self.root/'build.py',*sorted((self.root/'tools').glob('*.py'))]
        for path in paths:
            self.assertFalse(any(isinstance(node,ast.Assert) for node in ast.walk(ast.parse(path.read_text()))),path.name)

    def test_34_sealed_document_tampering(self):
        (self.root/'CURRENT_STATE.md').write_text('outdated version')
        self.rejected('E_PAYLOAD_HASH')

    def test_35_archive_store_cannot_be_nested(self):
        self.rejected('E_ARCHIVE_STORE','tools/archive_store.py',('--store',self.root/'rollback','--verify'))

    def test_36_missing_archive_store_object(self):
        self.rejected('E_ARCHIVE_MISSING','tools/archive_store.py',('--store',Path(self.temp.name)/'store','--verify'))

    def test_37_bad_archive_object_rejected(self):
        store=Path(self.temp.name)/'store';store.mkdir()
        ref=json.loads((self.root/'ARCHIVE_INDEX.json').read_text())['archives'][0]
        (store/ref['object_name']).write_bytes(b'bad zip')
        self.rejected('E_ARCHIVE_HASH','tools/archive_store.py',('--store',store,'--verify'))

    def test_38_archive_validation_accepts_valid_and_rejects_unsafe_paths(self):
        for name, valid in [('root/file.txt',True),('../escape.txt',False)]:
            stream=io.BytesIO()
            with zipfile.ZipFile(stream,'w') as archive: archive.writestr(name,b'original')
            data=stream.getvalue(); ref={'size_bytes':len(data),'sha256':sha(data),'file_name':'fixture.zip'}
            if valid: check_object(data,ref)
            else:
                with self.assertRaisesRegex(M1Error,'E_ARCHIVE_PATH'): check_object(data,ref)

    def test_39_output_cannot_be_inside_workspace(self):
        self.rejected('E_OUTPUT_PATH','tools/package_release.py',('--output',self.root/'kit.zip'))

    def test_40_changed_regression_script_is_rejected(self):
        path=self.candidate('tools/regression.test.mjs');path.write_bytes(path.read_bytes()+b'\n')
        self.rejected('E_TEST_HASH')


if __name__ == '__main__':
    unittest.main(verbosity=2)
