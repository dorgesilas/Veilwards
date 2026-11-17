"""Fail-closed frozen reproduction and controlled candidate identities (stdlib only)."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
IDS = ('v4451', 'cf-batch1')
ENGINE = tuple('src/engine/' + name for name in (
    '01_scene_assets_and_unit_meshes.part', '02_terrain_state_draft_and_shop.part',
    '03_pathfinding_ai_and_combat.part', '03a_combat_effects_and_upgrade_registry.part',
    '04_world_camera_and_rendering.part', '05_ui_input_and_screen_flow.part',
    '06_multiplayer_transport_and_sync.part', '07_run_controller_and_encounters.part',
    '07b_training_ground.part', '08_game_loop_and_boot.part'))
INPUTS = set(ENGINE) | {'src/index.template.html', 'src/styles.css', 'src/p2p_transport.mjs'}
EVIDENCE = ('build.json', 'regression.tap', 'inventory.json', 'receipt.json')


class M1Error(Exception):
    pass


def require(condition, code, detail):
    if not condition:
        raise M1Error(f'{code}: {detail}')


def sha(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':')).encode()


def load(path):
    require(path.is_file(), 'E_MISSING', str(path.relative_to(ROOT)))
    try:
        return json.loads(path.read_bytes())
    except (ValueError, UnicodeError) as error:
        raise M1Error(f'E_JSON: {path.name}: {error}') from error


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, sort_keys=True) + '\n', encoding='utf-8')


def source_dir(key):
    return ROOT / 'versions' / key


def generated_paths(index):
    allowed = set()
    for key, profile in index['profiles'].items():
        allowed.update(f'versions/{key}/dist/{name}' for name in profile['artifacts'])
        allowed.update(f'verification/{key}/{name}' for name in EVIDENCE)
        allowed.update(f'verification/{key}/{c["name"]}.json' for c in profile.get('comparisons', []))
    allowed.add('verification/m1/unittest.log')
    allowed.add('verification/m11/unittest.log')
    allowed.add('verification/m11/evidence.json')
    return allowed


def inventory_files():
    files = set()
    for folder, dirs, names in os.walk(ROOT, followlinks=False):
        for name in dirs + names:
            path = Path(folder) / name
            require(not path.is_symlink(), 'E_SYMLINK', str(path.relative_to(ROOT)))
        for name in names:
            path = Path(folder) / name
            files.add(path.relative_to(ROOT).as_posix())
    return files


def check_static():
    """Check source-specific diagnostics first, then the sealed entire payload."""
    seal = load(ROOT / 'M1_MANIFEST.json')
    index = load(ROOT / 'RELEASE_INDEX.json')
    require(index.get('schema') == 2 and set(IDS) <= set(index.get('profiles', {})),
            'E_INDEX', 'schema 2 and both immutable original profiles required')
    require(index.get('latest_approved_release') in index['profiles'] and index['profiles'][index['latest_approved_release']]['role'] == 'official_release' and
            index.get('current_development_candidate') in index['profiles'] and
            index['profiles'][index['current_development_candidate']]['role'] == 'development_candidate' and
            index.get('maintenance_adoption') in ('pending_user_review', 'adopted'),
            'E_IDENTITY', 'official pointer must identify a validated release; active pointer must be a registered candidate')
    for key, p in index['profiles'].items():
        require(re.fullmatch(r'[a-z][a-z0-9-]{2,47}', key) is not None and p.get('id') == key,
                'E_IDENTITY', f'{key}: unsafe or inconsistent profile ID')
        expected_role = 'official_release' if key == 'v4451' or p.get('kind') == 'promoted' else 'development_candidate'
        require(p.get('role') == expected_role, 'E_IDENTITY', f'{key}: wrong release/candidate role')
        if key in IDS:
            require(p.get('kind') == 'frozen' and p.get('label') == ('v4.45.1' if key == 'v4451' else 'Combat Foundations Batch 1'),
                    'E_IDENTITY', f'{key}: immutable original identity')
        else:
            require(p.get('kind') in ('registered','promoted'), 'E_REGISTRATION_REQUIRED', key)
        require(tuple(p.get('engine_order', [])) == ENGINE, 'E_ENGINE_ORDER', f'{key}: exact ordered ten filenames required')
        require(set(p.get('inputs', {})) == INPUTS, 'E_INPUT_SET', f'{key}: expected exactly 13 source inputs')
        actual = {f.relative_to(source_dir(key)).as_posix() for f in (source_dir(key) / 'src').rglob('*') if f.is_file()}
        require(actual == INPUTS, 'E_INPUT_SET', f'{key}: missing={sorted(INPUTS-actual)}, unexpected={sorted(actual-INPUTS)}')
        template = (source_dir(key) / 'src/index.template.html').read_text(encoding='utf-8')
        # Positive required labels. Never normalize candidate text to release text.
        for label in ('template_title', 'template_brand'):
            require(template.count(p['labels'][label]) == 1, 'E_LABEL', f'{key}: explicit {label} missing or repeated')
        for rel, expected in p['inputs'].items():
            require(sha((source_dir(key) / rel).read_bytes()) == expected,
                    'E_SOURCE_HASH', f'{key}/{rel}: differs from frozen source')
        if key in IDS:
            for field in ('original_manifest', 'original_build'):
                ref = p[field]
                require(sha((ROOT / ref['path']).read_bytes()) == ref['sha256'], 'E_ORIGIN_HASH', f'{key}: {field}')
            original = load(ROOT / p['original_manifest']['path'])
            require((original.get('release') == 'v4.45.1') if key == 'v4451' else
                    (original.get('official_release') is False and original.get('source_baseline') == 'v4.45.1' and
                     original.get('candidate') == 'Combat Foundations Batch1 Development Candidate'),
                    'E_ORIGIN_IDENTITY', f'{key}: original release/candidate metadata')
            for rel, expected in p['inputs'].items():
                require(original['source_checksums'][rel]['sha256'] == expected, 'E_ORIGIN_BINDING', f'{key}: {rel}')
            require(original['current_release_checksums'] == p['artifacts'], 'E_ORIGIN_BINDING', f'{key}: artifacts differ from original manifest')
            require(p['tests'] == (403 if key == 'v4451' else 447), 'E_TEST_COUNT', key)
            identity = {'inputs': p['inputs'], 'original_build_sha256': p['original_build']['sha256'],
                        'regression_sha256': p['regression_sha256']}
            require(sha(canonical(identity)) == p['source_id'], 'E_SOURCE_ID', key)
        else:
            if p['kind'] == 'promoted':
                from promotion import validate_release
                validate_release(key,p,index)
            else:
                from registration import validate_registered
                validate_registered(key, p, index)
        require(p['protocol'] == 438 and p['wireVersion'] == 10 and p['checkpoint_schema'] == 2,
                'E_PROTOCOL', f'{key}: protocol=438, wire=10, checkpoint=2 required')
        require(sha((source_dir(key) / 'tools/regression.test.mjs').read_bytes()) == p['regression_sha256'],
                'E_TEST_HASH', key)
        for rel, digest in p['test_bundle'].items():
            require((source_dir(key) / rel).is_file() and sha((source_dir(key) / rel).read_bytes()) == digest,
                    'E_TEST_HASH', f'{key}: {rel}')
        require(load(ROOT / f'registry/profiles/{key}.json') == p, 'E_PROFILE_MANIFEST', key)
    from registration import validate_history
    validate_history(index)
    require(seal.get('schema') == 1 and isinstance(seal.get('payload'), dict), 'E_SEAL', 'invalid M1 manifest')
    payload = seal['payload']
    require(sha(canonical(payload)) == seal.get('toolchain_id'), 'E_SEAL', 'payload digest mismatch')
    files = inventory_files()
    expected = set(payload) | {'M1_MANIFEST.json'}
    require(not expected - files, 'E_MISSING', ', '.join(sorted(expected-files)))
    allowed = expected | generated_paths(index)
    require(not files - allowed, 'E_UNEXPECTED', ', '.join(sorted(files-allowed)))
    for rel, digest in payload.items():
        require(not Path(rel).is_absolute() and '..' not in Path(rel).parts,
                'E_PATH', rel)
        require(sha((ROOT / rel).read_bytes()) == digest, 'E_PAYLOAD_HASH', rel)
    return index, seal


def binding(key, index, seal):
    return {'profile': key, 'source_id': index['profiles'][key]['source_id'],
            'toolchain_id': seal['toolchain_id'], 'release_index_sha256': sha((ROOT / 'RELEASE_INDEX.json').read_bytes())}


def render(key, profile, root=None, *, staged=False):
    root = root or source_dir(key)
    # Execute the preserved renderer for exact historical profiles, after
    # checking its complete original recipe identity. New profiles use this recipe.
    from registration import legacy_recipe
    preserved = legacy_recipe(profile)
    if preserved:
        from historical_recipe import render_isolated
        return render_isolated(preserved[1],key,profile,root,staged)
    js = ''.join((root / rel).read_text(encoding='utf-8') for rel in ENGINE)
    template = (root / 'src/index.template.html').read_text(encoding='utf-8')
    require(template.count('{{INLINE_CSS}}') == 1, 'E_TEMPLATE', 'expected one CSS insertion point')
    html = template.replace('{{INLINE_CSS}}', (root / 'src/styles.css').read_text(encoding='utf-8'))
    bridge = (root / 'src/p2p_transport.mjs').read_text(encoding='utf-8')
    tag = '<script type="module" src="game3d.mjs"></script>'
    require(html.count(tag) == 1, 'E_TEMPLATE', 'expected one engine script tag')
    solo = html.replace(tag, "<script>window.VEILWARDS_BUILD_MODE='solo';</script>\n<script type=\"module\">\n" + js + '\n</script>')
    data = {'index.html': html.encode(), 'game3d.mjs': js.encode(), 'p2p_transport.mjs': bridge.encode()}
    solo_name = next(n for n in profile['artifacts'] if n.endswith('_Solo.html'))
    zip_name = next(n for n in profile['artifacts'] if n.endswith('.zip'))
    data[solo_name] = solo.encode()
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as output:
        for name in ('index.html', 'game3d.mjs', 'p2p_transport.mjs'):
            info = zipfile.ZipInfo(name, date_time=tuple(profile['zip_timestamp']))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            output.writestr(info, data[name], compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    data[zip_name] = buffer.getvalue()
    if not staged:
        check_artifact_bytes(data, profile)
    return data


def check_artifact_bytes(data, profile):
    require(set(data) == set(profile['artifacts']), 'E_ARTIFACT_SET', 'exact five output files required')
    for name, content in data.items():
        ref = profile['artifacts'][name]
        require(len(content) == ref['size_bytes'] and sha(content) == ref['sha256'],
                'E_ARTIFACT_HASH', f'{name}: stale or mismatched distribution')
    zip_name = next(n for n in data if n.endswith('.zip'))
    with zipfile.ZipFile(io.BytesIO(data[zip_name])) as archive:
        require(archive.namelist() == ['index.html', 'game3d.mjs', 'p2p_transport.mjs'], 'E_ZIP_LAYOUT', zip_name)
        for name in archive.namelist():
            require(archive.read(name) == data[name], 'E_ZIP_PARITY', name)


def read_artifacts(key, profile):
    folder = source_dir(key) / 'dist'
    require(folder.is_dir(), 'E_DIST_MISSING', f'{key}: run build.py --source {key}')
    actual = {f.name for f in folder.iterdir() if f.is_file()}
    require(actual == set(profile['artifacts']), 'E_ARTIFACT_SET', f'{key}: missing={sorted(set(profile["artifacts"])-actual)}, unexpected={sorted(actual-set(profile["artifacts"]))}')
    data = {name: (folder / name).read_bytes() for name in profile['artifacts']}
    check_artifact_bytes(data, profile)
    require(data == render(key, profile), 'E_REBUILD', key)
    return data


def build(key):
    index, seal = check_static()
    p = index['profiles'][key]
    data = render(key, p)  # verify all staged bytes before writing distributions
    folder = source_dir(key) / 'dist'
    folder.mkdir(exist_ok=True)
    for name, content in data.items():
        (folder / name).write_bytes(content)
    evidence = ROOT / 'verification' / key
    evidence.mkdir(parents=True, exist_ok=True)
    (evidence / 'receipt.json').unlink(missing_ok=True)
    record = dict(binding(key, index, seal), artifacts=p['artifacts'], status='built_not_verified')
    write_json(evidence / 'build.json', record)
    print(f'BUILT {key}: five artifacts match the registered manifest. Verification still required.')


def run_node(args):
    try:
        result = subprocess.run(['node', *map(str, args)], cwd=ROOT, capture_output=True, timeout=120)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise M1Error(f'E_TEST_RUNNER: {error}') from error
    require(result.returncode == 0, 'E_TEST_FAILURE', (result.stderr + result.stdout).decode(errors='replace')[-5000:])
    return result.stdout


def tap_counts(tap):
    text = tap.decode()
    counts = {}
    for field in ('tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
        found = re.findall(r'^# ' + field + r' (\d+)\s*$', text, re.M)
        require(len(found) == 1, 'E_TAP', f'exactly one {field} summary required')
        counts[field] = int(found[0])
    return counts


def verify(key):
    index, seal = check_static()
    p = index['profiles'][key]
    evidence = ROOT / 'verification' / key
    evidence.mkdir(parents=True, exist_ok=True)
    (evidence / 'receipt.json').unlink(missing_ok=True)
    read_artifacts(key, p)
    build_record = load(evidence / 'build.json')
    require(build_record == dict(binding(key, index, seal), artifacts=p['artifacts'], status='built_not_verified'),
            'E_BUILD_RECORD', f'{key}: rebuild with the current M1 toolchain')
    test_file = source_dir(key) / 'tools/regression.test.mjs'
    inventory_data = run_node([source_dir(key) / 'tools/test_inventory.mjs', test_file, source_dir(key)])
    inventory = json.loads(inventory_data)
    require(inventory == p['inventory'] and len(inventory) == p['tests'] and len({x['name'] for x in inventory}) == p['tests'],
            'E_TEST_INVENTORY', key)
    tap = run_node(['--test', '--test-reporter=tap', test_file])
    counts = tap_counts(tap)
    require(counts == {'tests': p['tests'], 'pass': p['tests'], 'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}, 'E_TEST_COUNT', str(counts))
    extras = {}
    for c in p.get('comparisons', []):
        comparison = run_node([source_dir(key) / c['script'], source_dir(c['baseline'])])
        expected = load(source_dir(key) / c['expected'])
        require(json.loads(comparison) == expected, 'E_NUMERICAL_COMPARISON', 'Batch1 scenarios differ from archived evidence')
        (evidence / (c['name'] + '.json')).write_bytes(comparison)
        extras[c['name'] + '.json'] = sha(comparison)
    # Recheck source and output identity after executing the frozen test callbacks.
    after_index, after_seal = check_static()
    require(binding(key, index, seal) == binding(key, after_index, after_seal), 'E_CHANGED_DURING_VERIFY', key)
    read_artifacts(key, p)
    (evidence / 'regression.tap').write_bytes(tap)
    (evidence / 'inventory.json').write_bytes(inventory_data)
    receipt = dict(binding(key, index, seal), status='verified', artifacts=p['artifacts'],
                   regression_sha256=p['regression_sha256'], test_counts=counts,
                   evidence_sha256=dict(extras, **{'regression.tap': sha(tap), 'inventory.json': sha(inventory_data),
                       'build.json': sha((evidence / 'build.json').read_bytes())}))
    write_json(evidence / 'receipt.json', receipt)
    print(f'VERIFIED {key}: {p["tests"]}/{p["tests"]} existing game tests pass; exact source/build identity confirmed.')


def check_receipt(key, index, seal):
    p = index['profiles'][key]
    folder = ROOT / 'verification' / key
    require((folder / 'receipt.json').is_file(), 'E_VERIFICATION_REQUIRED', f'{key}: run tools/verify.py --source {key}')
    receipt = load(folder / 'receipt.json')
    for name, value in dict(binding(key, index, seal), status='verified', artifacts=p['artifacts'], regression_sha256=p['regression_sha256']).items():
        require(receipt.get(name) == value, 'E_RECEIPT_STALE', f'{key}: {name}')
    require(receipt.get('test_counts') == {'tests': p['tests'], 'pass': p['tests'], 'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}, 'E_RECEIPT_TESTS', key)
    expected_names = {'build.json', 'regression.tap', 'inventory.json'} | {c['name'] + '.json' for c in p.get('comparisons', [])}
    require(set(receipt.get('evidence_sha256', {})) == expected_names, 'E_RECEIPT_EVIDENCE', key)
    for name, digest in receipt['evidence_sha256'].items():
        path = folder / name
        require(path.is_file() and sha(path.read_bytes()) == digest, 'E_EVIDENCE_HASH', f'{key}: {name}')
    require(tap_counts((folder / 'regression.tap').read_bytes()) == receipt['test_counts'], 'E_RECEIPT_TESTS', key)
    require(load(folder / 'build.json') == dict(binding(key, index, seal), artifacts=p['artifacts'], status='built_not_verified'), 'E_BUILD_RECORD', key)
    read_artifacts(key, p)
    return receipt


def package(output, selected=None):
    output = output.resolve()
    require(not output.is_relative_to(ROOT), 'E_OUTPUT_PATH', 'package outside the maintenance workspace')
    require(not output.exists(), 'E_OUTPUT_EXISTS', str(output))
    index, seal = check_static()
    verified_receipts = {key: check_receipt(key, index, seal) for key in index['profiles']}
    prefix = index['profiles'][selected]['package_root'] if selected and index['profiles'][selected]['kind'] in ('registered','promoted') else 'Veilwards_Maintenance_M11_Candidate'
    names = set(seal['payload']) | {'M1_MANIFEST.json'} | generated_paths(index)
    # Capture only validated inventory; never recursively package arbitrary workspace contents.
    contents = {name: (ROOT / name).read_bytes() for name in names if (ROOT / name).is_file()}
    require(json.loads(contents['M1_MANIFEST.json']) == seal and json.loads(contents['RELEASE_INDEX.json']) == index,
            'E_CHANGED_DURING_PACKAGE', 'manifest or release index')
    for name, digest in seal['payload'].items():
        require(sha(contents[name]) == digest, 'E_CHANGED_DURING_PACKAGE', name)
    for key in index['profiles']:
        p = index['profiles'][key]
        check_artifact_bytes({name: contents[f'versions/{key}/dist/{name}'] for name in p['artifacts']}, p)
        receipt = json.loads(contents[f'verification/{key}/receipt.json'])
        require(receipt == verified_receipts[key], 'E_CHANGED_DURING_PACKAGE', f'{key}: receipt')
        for name, digest in receipt['evidence_sha256'].items():
            require(sha(contents[f'verification/{key}/{name}']) == digest, 'E_CHANGED_DURING_PACKAGE', f'{key}: {name}')
    require(not any('Recovery_Kit' in Path(n).name and n.endswith('.zip') for n in contents), 'E_NESTED_RECOVERY', 'Recovery ZIPs must be independently stored')
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='m1-package-', suffix='.zip', dir=output.parent)
    os.close(fd)
    try:
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for name, content in sorted(contents.items()):
                info = zipfile.ZipInfo(prefix + '/' + name, date_time=(2026, 11, 12, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                archive.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        os.replace(tmp, output)
    finally:
        Path(tmp).unlink(missing_ok=True)
    print(f'PACKAGED verified {selected or "Maintenance M1.1"}: {output.name}; sha256={sha(output.read_bytes())}')


def main(action):
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    profiles = load(ROOT / 'RELEASE_INDEX.json')['profiles']
    if action in ('build', 'verify'):
        group = parser.add_mutually_exclusive_group(required=True)
        group.add_argument('--source', choices=profiles)
        group.add_argument('--all', action='store_true')
        if action == 'verify':
            group.add_argument('--check-static', action='store_true')
    else:
        parser.add_argument('--output', required=True, type=Path)
        parser.add_argument('--source', choices=profiles)
    args = parser.parse_args()
    try:
        if action == 'verify' and args.check_static:
            check_static()
            print('STATIC VERIFIED; no game-test receipt issued.')
        elif action == 'build':
            for key in profiles if args.all else [args.source]:
                build(key)
        elif action == 'verify':
            for key in profiles if args.all else [args.source]:
                verify(key)
        else:
            package(args.output, args.source)
    except (M1Error, OSError, KeyError, TypeError, ValueError, zipfile.BadZipFile) as error:
        print(f'M1 FAILED: {error}', file=sys.stderr)
        return 1
    return 0
