"""Narrow, append-only registration transitions. No generic manifest refresh API."""
import copy
import datetime
import difflib
import io
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from m1_core import (ROOT, IDS, INPUTS, ENGINE, M1Error, require, sha, canonical, generated_paths,
                     load, write_json, check_static, check_receipt, source_dir, render, run_node)


def encoded(value):
    return (json.dumps(value, indent=2, sort_keys=True) + '\n').encode()


def recipe_id():
    return sha(canonical({n: sha((ROOT / n).read_bytes()) for n in
                         ('build.py', 'tools/m1_core.py', 'tools/registration.py', 'tools/candidate.py', 'tools/historical_recipe.py', 'tools/promotion.py')}))


def legacy_recipe(profile):
    """Only exact pre-correction profile manifests can use the preserved recipe."""
    from historical_recipe import preserved_context
    context = preserved_context(profile)
    if context:
        return context
    compat = load(ROOT / 'compat/recipe_compatibility.json')
    digest = compat['profiles'].get(profile['id'])
    if digest is None:
        return None
    require(digest == sha(encoded(profile)), 'E_RECIPE_PROFILE', profile['id'])
    rid = compat['legacy_recipe_id']
    require(re.fullmatch(r'[a-f0-9]{64}', rid) is not None, 'E_RECIPE', 'invalid legacy recipe ID')
    names = ('build.py', 'tools/m1_core.py', 'tools/registration.py', 'tools/candidate.py')
    require(set(compat['recipe_files']) == set(names), 'E_RECIPE', 'exact legacy recipe inputs required')
    folder = ROOT / 'compat/recipes' / rid
    actual = {n: sha((folder / n).read_bytes()) for n in names}
    require(actual == compat['recipe_files'] and sha(canonical(actual)) == rid,
            'E_RECIPE_HASH', 'preserved historical recipe differs')
    return rid, folder


def candidate_source_id(p):
    return sha(canonical({k: v for k, v in p.items() if k != 'source_id'}))


def labels(key, label):
    require(isinstance(label, str) and 3 <= len(label) <= 80 and
            not any(c in label for c in '<>&\'"\r\n'), 'E_LABEL', 'plain explicit candidate label required')
    return {'template_title': f'Veilwards — {label} — Development Candidate [{key}]',
            'template_brand': f'DEV CANDIDATE · {key}', 'solo_brand': f'SOLO · DEV CANDIDATE · {key}'}


def protocol_contract(bundle):
    network = bundle['src/engine/06_multiplayer_transport_and_sync.part'].decode()
    run = bundle['src/engine/07_run_controller_and_encounters.part'].decode()
    require(re.findall(r'const\s+PROTOCOL\s*=\s*(\d+)\s*;', network) == ['438'] and
            re.findall(r'wireVersion\s*:\s*(\d+)', network) == ['10'] and
            re.findall(r'packet\.wireVersion\s*!==\s*(\d+)', network) == ['10'] and
            re.findall(r'const\s+RUN_SCHEMA_VERSION\s*=\s*(\d+)\s*;', run) == ['2'],
            'E_PROTOCOL', 'protocol 438 / wire 10 / checkpoint 2 contract must remain; changes need a separate tooling checkpoint')


def validate_history(index):
    revision = index.get('revision')
    require(type(revision) is int and revision >= 0, 'E_HISTORY', 'invalid registry revision')
    old = None
    previous = None
    for number in range(revision + 1):
        path = ROOT / f'registry/events/{number:06d}.json'
        event = load(path)
        current = event['index']
        require(current['revision'] == number and event.get('previous_event_sha256') == previous,
                'E_HISTORY', f'broken event chain at {number}')
        if old is None:
            require(event['operation'] == 'genesis' and set(current['profiles']) == set(IDS) and
                    current['current_development_candidate'] == 'cf-batch1' and
                    current['maintenance_adoption'] == 'pending_user_review', 'E_HISTORY', 'invalid genesis')
        else:
            require(event.get('before_index_sha256') == sha(encoded(old)), 'E_HISTORY', 'wrong predecessor index')
            expected = copy.deepcopy(old)
            expected['revision'] = number
            operation = event['operation']
            if operation == 'register':
                key = event['profile']
                require(key not in old['profiles'] and key in current['profiles'], 'E_HISTORY', 'registration must append')
                expected['profiles'][key] = current['profiles'][key]
            elif operation == 'promote':
                key = event['profile']
                require(key not in old['profiles'] and current['profiles'][key]['kind'] == 'promoted', 'E_HISTORY', 'promotion must append a release')
                require(current['profiles'][key]['parent']['id'] in old['profiles'], 'E_HISTORY', 'promotion parent missing')
                expected['profiles'][key] = current['profiles'][key]
                expected['latest_approved_release'] = key
            elif operation == 'activate':
                key = event['profile']
                require(key in old['profiles'] and old['profiles'][key]['role'] == 'development_candidate',
                        'E_HISTORY', 'only a registered development candidate may be activated')
                expected['current_development_candidate'] = key
            elif operation == 'adopt':
                expected['maintenance_adoption'] = 'adopted'
            else:
                raise M1Error(f'E_HISTORY: unsupported transition {operation}')
            require(current == expected, 'E_HISTORY', 'transition changed unrelated or immutable state')
            require(isinstance(event.get('decision'), dict) and all(
                isinstance(event['decision'].get(f), str) and event['decision'][f].strip()
                for f in ('authorized_by', 'reference', 'reason')), 'E_AUTHORIZATION', 'decision record required')
        if old is None:
            require(current['latest_approved_release'] == 'v4451', 'E_HISTORY', 'original official identity')
        previous = sha(path.read_bytes())
        old = current
    require(old == index, 'E_HISTORY', 'current index differs from immutable last event')


def accounting(parent, inventory, authorization):
    old = {r['name']: r['bodyHash'] for r in parent['inventory']}
    new = {r['name']: r['bodyHash'] for r in inventory}
    require(len(new) == len(inventory), 'E_TEST_COVERAGE', 'duplicate test names')
    require(not old.keys() - new.keys(), 'E_TEST_COVERAGE', 'mandatory parent tests missing: ' + ', '.join(sorted(old.keys()-new.keys())))
    modified = sorted(n for n in old if old[n] != new[n])
    declared = authorization.get('modified_tests', {})
    require(isinstance(declared, dict) and set(modified) == set(declared) and
            all(isinstance(v, str) and v.strip() for v in declared.values()),
            'E_TEST_ACCOUNTING', 'every adapted callback requires its exact name and reason; no obsolete entries')
    return {'retained': len(old), 'adapted': modified, 'new': sorted(new.keys()-old.keys()),
            'total': len(new), 'removed': []}


def differences(parent, bundle):
    before = dict(parent['inputs'], **parent['test_bundle'])
    require(set(bundle) == set(before), 'E_DRAFT_SET', 'draft must contain exactly the inherited input/test files')
    rows = []
    patch = []
    for rel in sorted(before):
        old_data = (source_dir(parent['id']) / rel).read_bytes()
        data = bundle[rel]
        if data != old_data:
            rows.append({'path': rel, 'before_sha256': before[rel], 'after_sha256': sha(data)})
            patch.extend(difflib.unified_diff(old_data.decode('utf-8').splitlines(True),
                         data.decode('utf-8').splitlines(True), fromfile='parent/' + rel, tofile='candidate/' + rel))
    return rows, ''.join(patch).encode()


def authorization_check(auth, request, parent, rows):
    require(isinstance(auth, dict) and auth.get('schema') == 1 and auth.get('candidate_id') == request['id'] and
            auth.get('parent_source_id') == parent['source_id'] and
            auth.get('parent_archive_sha256') == request['parent']['archive']['sha256'],
            'E_AUTHORIZATION', 'authorization must identify candidate and exact parent source/archive')
    for f in ('authorized_by', 'reference', 'scope'):
        require(isinstance(auth.get(f), str) and auth[f].strip(), 'E_AUTHORIZATION', f'missing {f}')
    permitted = auth.get('permitted_paths')
    allowed = INPUTS | set(parent['test_bundle']) - {'tools/test_inventory.mjs'}
    require(isinstance(permitted, list) and len(permitted) == len(set(permitted)) and set(permitted) <= allowed,
            'E_AUTHORIZATION', 'literal input/test paths only; inventory tool is immutable; no wildcards')
    changed = {r['path'] for r in rows}
    require(changed <= set(permitted), 'E_UNAUTHORIZED_CHANGE', ', '.join(sorted(changed-set(permitted))))
    helper_changes = (changed & set(parent['test_bundle'])) - {'tools/regression.test.mjs'}
    reasons = auth.get('changed_test_files', {})
    require(isinstance(reasons, dict) and set(reasons) == helper_changes and
            all(isinstance(v, str) and v.strip() for v in reasons.values()),
            'E_TEST_ACCOUNTING', 'comparison/helper changes require exact file reasons')


def validate_registered(key, p, index):
    require(p['source_id'] == candidate_source_id(p), 'E_SOURCE_ID', key)
    preserved = legacy_recipe(p)
    expected_recipe = preserved[0] if preserved else recipe_id()
    require(p['build_recipe_sha256'] == expected_recipe, 'E_RECIPE', f'{key}: exact registered recipe required')
    require(p['labels'] == labels(key, p['label']), 'E_LABEL', key)
    boot = (source_dir(key) / 'src/engine/08_game_loop_and_boot.part').read_text()
    require(boot.count("brand.textContent='" + p['labels']['solo_brand'] + "'") == 1,
            'E_LABEL', f'{key}: explicit runtime Solo candidate label required')
    parent_ref = p['parent']
    require(parent_ref['id'] in index['profiles'], 'E_PARENT', key)
    parent = index['profiles'][parent_ref['id']]
    require(parent['source_id'] == parent_ref['source_id'] and
            sha(encoded(parent)) == parent_ref['manifest_sha256'], 'E_PARENT', key)
    prefix = f'registry/registrations/{key}/'
    auth = load(ROOT / (prefix + 'authorization.json'))
    proposal = load(ROOT / (prefix + 'proposal.json'))
    require(proposal['profile'] == p and sha(canonical(auth)) == p['authorization_sha256'], 'E_REGISTRATION', key)
    require(proposal['parent_receipt']['source_id'] == parent['source_id'] and
            proposal['parent_receipt']['status'] == 'verified' and
            proposal['parent_receipt']['test_counts']['pass'] == parent['tests'], 'E_PARENT', 'parent was not verified')
    bundle = {rel: (source_dir(key) / rel).read_bytes() for rel in set(p['inputs']) | set(p['test_bundle'])}
    protocol_contract(bundle)
    rows, patch = differences(parent, bundle)
    require(rows == p['changes'] and sha(patch) == p['diff_sha256'] and
            (ROOT / (prefix + 'SOURCE_DIFF.patch')).read_bytes() == patch, 'E_SOURCE_DIFF', key)
    authorization_check(auth, {'id': key, 'parent': parent_ref}, parent, rows)
    require(accounting(parent, p['inventory'], auth) == p['test_accounting'] and
            len(p['inventory']) == p['tests'], 'E_TEST_ACCOUNTING', key)
    require(p['comparisons'] == parent['comparisons'], 'E_TEST_COVERAGE', 'inherited comparison obligations cannot be removed')
    require(p['test_bundle']['tools/test_inventory.mjs'] == parent['test_bundle']['tools/test_inventory.mjs'],
            'E_TEST_HASH', 'inventory generator may not change during game candidate registration')
    require(p['package_root'] == f'Veilwards_{key}_Development_Candidate', 'E_IDENTITY', key)
    expected_names = {'index.html', 'game3d.mjs', 'p2p_transport.mjs', f'Veilwards_{key}_Solo.html', f'Veilwards_{key}_Itch_Multiplayer.zip'}
    require(set(p['artifacts']) == expected_names, 'E_IDENTITY', 'candidate artifact names must carry unique ID')


def parent_archive(path, parent):
    path = path.resolve()
    require(path.is_file() and not path.is_relative_to(ROOT), 'E_PARENT_ARCHIVE', 'parent archive must exist outside workspace')
    data = path.read_bytes()
    archive_digest = sha(data)
    if parent['kind'] == 'frozen':
        require(archive_digest == parent['archive']['sha256'], 'E_PARENT_ARCHIVE', 'original archive hash mismatch')
        return parent['archive']
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        names = z.namelist()
        require(len(names) == len(set(names)) and z.testzip() is None, 'E_PARENT_ARCHIVE', 'duplicate members or corrupt CRC')
        roots = {n.split('/')[0] for n in z.namelist()}
        require(len(roots) == 1, 'E_PARENT_ARCHIVE', 'one package root required')
        root = next(iter(roots)) + '/'
        require(json.loads(z.read(root + f'registry/profiles/{parent["id"]}.json')) == parent,
                'E_PARENT_ARCHIVE', 'archive contains a different parent profile')
        for rel, h in dict(parent['inputs'], **parent['test_bundle']).items():
            require(sha(z.read(root + f'versions/{parent["id"]}/' + rel)) == h, 'E_PARENT_ARCHIVE', rel)
        for name, ref in parent['artifacts'].items():
            require(sha(z.read(root + f'versions/{parent["id"]}/dist/' + name)) == ref['sha256'], 'E_PARENT_ARCHIVE', name)
        archived_index = z.read(root + 'RELEASE_INDEX.json')
        seal = json.loads(z.read(root + 'M1_MANIFEST.json'))
        archived_profiles = json.loads(archived_index)
        require(archived_profiles['profiles'][parent['id']] == parent and
                sha(canonical(seal['payload'])) == seal['toolchain_id'], 'E_PARENT_ARCHIVE', 'manifest/profile identity')
        actual = {n[len(root):] for n in names}
        require(set(seal['payload']) | {'M1_MANIFEST.json'} <= actual and
                actual <= set(seal['payload']) | {'M1_MANIFEST.json'} | generated_paths(archived_profiles),
                'E_PARENT_ARCHIVE', 'archive inventory differs from its approved manifest')
        for rel, member_digest in seal['payload'].items():
            require(not Path(rel).is_absolute() and '..' not in Path(rel).parts and '\\' not in rel,
                    'E_PARENT_ARCHIVE', 'unsafe member path')
            require(sha(z.read(root + rel)) == member_digest, 'E_PARENT_ARCHIVE', rel)
        names = ('build.py', 'tools/m1_core.py', 'tools/registration.py', 'tools/candidate.py')
        archived_recipe = {rel: sha(z.read(root + rel)) for rel in names}
        current_recipe = {rel: sha((ROOT / rel).read_bytes()) for rel in names}
        preserved = legacy_recipe(parent)
        require((archived_recipe == current_recipe and all(z.read(root+n)==(ROOT/n).read_bytes() for n in ('tools/historical_recipe.py','tools/promotion.py'))) or
                (preserved is not None and sha(canonical(archived_recipe)) == preserved[0]),
                'E_PARENT_ARCHIVE', 'parent build-recipe files differ from current or exact preserved recipe')
        receipt = json.loads(z.read(root + f'verification/{parent["id"]}/receipt.json'))
        require(receipt['status'] == 'verified' and receipt['source_id'] == parent['source_id'] and
                receipt['release_index_sha256'] == sha(archived_index) and receipt['toolchain_id'] == seal['toolchain_id'] and
                receipt['artifacts'] == parent['artifacts'] and receipt['test_counts'] ==
                {'tests': parent['tests'], 'pass': parent['tests'], 'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0},
                'E_PARENT_ARCHIVE', 'invalid archived parent receipt')
        for name, h in receipt['evidence_sha256'].items():
            require(sha(z.read(root + f'verification/{parent["id"]}/' + name)) == h, 'E_PARENT_ARCHIVE', 'evidence mismatch')
    return {'file_name': path.name, 'sha256': archive_digest, 'size_bytes': len(data), 'object_name': archive_digest + '.zip'}


def start(parent_key, archive, key, label, workspace):
    index, seal = check_static()
    require(key not in index['profiles'] and re.fullmatch(r'[a-z][a-z0-9-]{2,47}', key), 'E_CANDIDATE_ID', 'unique safe candidate ID required')
    require(parent_key in index['profiles'], 'E_PARENT', parent_key)
    check_receipt(parent_key, index, seal)
    parent = index['profiles'][parent_key]
    ref = parent_archive(archive, parent)
    workspace = workspace.resolve()
    require(not workspace.exists() and not workspace.is_relative_to(ROOT), 'E_WORKSPACE', 'new external draft directory required')
    req = {'schema': 1, 'id': key, 'role': 'development_candidate', 'label': label, 'labels': labels(key, label),
           'parent': {'id': parent_key, 'source_id': parent['source_id'], 'manifest_sha256': sha(encoded(parent)), 'archive': ref},
           'zip_timestamp': [2026, 11, 12, 0, 0, 0]}
    workspace.mkdir(parents=True)
    for rel in set(parent['inputs']) | set(parent['test_bundle']):
        target = workspace / rel; target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source_dir(parent_key) / rel, target)
    write_json(workspace / 'CANDIDATE_REQUEST.json', req)
    print(f'DRAFT {key}: exact verified parent copied; set authorized labels/edits and supply authorization. Nothing registered.')


def prepare(workspace, auth, archive):
    index, seal = check_static()
    workspace = workspace.resolve()
    require(not workspace.is_relative_to(ROOT), 'E_WORKSPACE', 'draft must be external')
    request = json.loads((workspace / 'CANDIDATE_REQUEST.json').read_bytes())
    require(isinstance(request, dict) and set(request) == {'schema', 'id', 'role', 'label', 'labels', 'parent', 'zip_timestamp'} and
            request['schema'] == 1 and request['role'] == 'development_candidate', 'E_METADATA', 'candidate request schema/role')
    key = request['id']
    require(key not in index['profiles'] and re.fullmatch(r'[a-z][a-z0-9-]{2,47}', key), 'E_CANDIDATE_ID', key)
    require(request['labels'] == labels(key, request['label']), 'E_LABEL', 'candidate label metadata mismatch')
    stamp = request['zip_timestamp']
    require(isinstance(stamp, list) and len(stamp) == 6 and all(type(v) is int for v in stamp) and
            1980 <= stamp[0] <= 2107, 'E_METADATA', 'valid six-integer deterministic ZIP timestamp required')
    try:
        datetime.datetime(*stamp)
    except ValueError as error:
        raise M1Error('E_METADATA: invalid ZIP calendar timestamp') from error
    parent_ref = request['parent']
    require(parent_ref['id'] in index['profiles'], 'E_PARENT', 'unknown parent')
    parent = index['profiles'][parent_ref['id']]
    require(parent_ref['source_id'] == parent['source_id'] and parent_ref['manifest_sha256'] == sha(encoded(parent)),
            'E_PARENT', 'parent source/manifest mismatch')
    require(parent_archive(archive, parent) == parent_ref['archive'], 'E_PARENT_ARCHIVE', 'parent archive changed since draft creation')
    receipt = check_receipt(parent['id'], index, seal)
    paths = {p.relative_to(workspace).as_posix() for p in workspace.rglob('*') if p.is_file()}
    require(not any(p.is_symlink() for p in workspace.rglob('*')), 'E_SYMLINK', 'draft contains symlinks')
    expected = set(parent['inputs']) | set(parent['test_bundle'])
    require(paths == expected | {'CANDIDATE_REQUEST.json'}, 'E_DRAFT_SET', 'missing or extra draft inputs')
    bundle = {rel: (workspace / rel).read_bytes() for rel in expected}
    rows, patch = differences(parent, bundle)
    authorization_check(auth, request, parent, rows)
    protocol_contract(bundle)
    template = bundle['src/index.template.html'].decode()
    for name in ('template_title', 'template_brand'):
        require(template.count(request['labels'][name]) == 1, 'E_LABEL', 'explicit candidate title/HUD label required')
    require(bundle['src/engine/08_game_loop_and_boot.part'].decode().count("brand.textContent='" + request['labels']['solo_brand'] + "'") == 1,
            'E_LABEL', 'explicit runtime Solo label required')
    require(sha(bundle['tools/test_inventory.mjs']) == parent['test_bundle']['tools/test_inventory.mjs'], 'E_TEST_HASH', 'inventory tool is immutable')
    inventory = json.loads(run_node([workspace / 'tools/test_inventory.mjs', workspace / 'tools/regression.test.mjs', workspace]))
    counts = accounting(parent, inventory, auth)
    p = {'id': key, 'kind': 'registered', 'role': 'development_candidate', 'label': request['label'],
         'labels': request['labels'], 'parent': parent_ref, 'build_recipe_sha256': recipe_id(),
         'authorization_sha256': sha(canonical(auth)), 'changes': rows, 'diff_sha256': sha(patch),
         'inputs': {rel: sha(bundle[rel]) for rel in sorted(INPUTS)}, 'engine_order': list(ENGINE),
         'test_bundle': {rel: sha(bundle[rel]) for rel in sorted(parent['test_bundle'])},
         'inventory': inventory, 'tests': len(inventory), 'test_accounting': counts,
         'regression_sha256': sha(bundle['tools/regression.test.mjs']), 'comparisons': parent['comparisons'],
         'zip_timestamp': request['zip_timestamp'], 'protocol': 438, 'wireVersion': 10, 'checkpoint_schema': 2,
         'package_root': f'Veilwards_{key}_Development_Candidate',
         'artifacts': {n: {} for n in ('index.html', 'game3d.mjs', 'p2p_transport.mjs', f'Veilwards_{key}_Solo.html', f'Veilwards_{key}_Itch_Multiplayer.zip')}}
    generated = render(key, p, workspace, staged=True)
    p['artifacts'] = {n: {'size_bytes': len(b), 'sha256': sha(b)} for n, b in generated.items()}
    p['source_id'] = candidate_source_id(p)
    # Staging never creates a receipt or writes outputs into any registered profile.
    proposal = {'schema': 1, 'base_index_sha256': sha((ROOT / 'RELEASE_INDEX.json').read_bytes()),
                'base_toolchain_id': seal['toolchain_id'], 'request': request, 'authorization': auth,
                'parent_receipt': receipt, 'profile': p, 'source_diff': patch.decode()}
    return proposal, bundle


def transition(index, seal, operation, decision, destination, additions=None, profile=None):
    require(isinstance(decision, dict) and all(isinstance(decision.get(f), str) and decision[f].strip()
            for f in ('authorized_by', 'reference', 'reason')), 'E_AUTHORIZATION', 'explicit decision record required')
    destination = destination.resolve()
    require(not destination.exists() and not destination.is_relative_to(ROOT), 'E_WORKSPACE', 'new external destination required')
    old = copy.deepcopy(index)
    index = copy.deepcopy(index)
    index['revision'] += 1
    if operation == 'register':
        require(profile['id'] not in index['profiles'], 'E_CANDIDATE_ID', 'cannot overwrite a profile')
        index['profiles'][profile['id']] = profile
    elif operation == 'activate':
        require(profile in index['profiles'] and index['profiles'][profile]['role'] == 'development_candidate', 'E_IDENTITY', 'only registered development candidates may be activated')
        check_receipt(profile, old, seal)
        index['current_development_candidate'] = profile
    elif operation == 'adopt':
        for key in old['profiles']:
            check_receipt(key, old, seal)
        index['maintenance_adoption'] = 'adopted'
    else:
        raise M1Error('E_TRANSITION: unsupported operation')
    event = {'operation': operation, 'profile': profile['id'] if operation == 'register' else profile,
             'decision': decision, 'before_index_sha256': sha(encoded(old)),
             'previous_event_sha256': sha((ROOT / f'registry/events/{old["revision"]:06d}.json').read_bytes()), 'index': index}
    writes = dict(additions or {})
    writes['RELEASE_INDEX.json'] = encoded(index)
    writes[f'registry/events/{index["revision"]:06d}.json'] = encoded(event)
    if operation == 'register':
        writes[f'registry/profiles/{profile["id"]}.json'] = encoded(profile)
    payload = dict(seal['payload'])
    for rel, data in writes.items():
        require(rel == 'RELEASE_INDEX.json' or rel not in payload, 'E_IMMUTABLE', rel)
        payload[rel] = sha(data)
    new_seal = {'schema': 1, 'toolchain_id': sha(canonical(payload)), 'payload': payload}
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='m11-transition-', dir=destination.parent) as temp:
        stage = Path(temp) / 'workspace'
        shutil.copytree(ROOT, stage)
        for rel, data in writes.items():
            path = stage / rel; path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(data)
        write_json(stage / 'M1_MANIFEST.json', new_seal)
        # Global registry/seal binding changed. No inherited receipts remain valid.
        for key in index['profiles']:
            folder = stage / 'verification' / key
            if folder.exists():
                shutil.rmtree(folder)
        result = subprocess.run([sys.executable, '-B', 'tools/verify.py', '--check-static'], cwd=stage, capture_output=True, text=True)
        require(result.returncode == 0, 'E_TRANSITION_VALIDATION', result.stderr.strip())
        check_static()  # original workspace must remain unchanged throughout preparation
        require(sha((ROOT / 'RELEASE_INDEX.json').read_bytes()) == sha(encoded(old)), 'E_STALE_PROPOSAL', 'registry changed during transition')
        os.rename(stage, destination)  # destination did not exist; old workspace is preserved
    print(f'{operation.upper()} committed to {destination}; no tests/approval inferred. Run build.py --all and tools/verify.py --all there.')


def register(workspace, proposal_path, expected_sha, archive, destination):
    raw = proposal_path.read_bytes()
    require(sha(raw) == expected_sha, 'E_PROPOSAL_HASH', 'inspect proposal and supply its exact file SHA-256')
    stored = json.loads(raw)
    proposal, bundle = prepare(workspace, stored['authorization'], archive)
    require(proposal == stored, 'E_STALE_PROPOSAL', 'source, tests, metadata, parent receipt, registry or authorization changed since preparation')
    index, seal = check_static()
    p = proposal['profile']; key = p['id']
    additions = {f'versions/{key}/{rel}': data for rel, data in bundle.items()}
    prefix = f'registry/registrations/{key}/'
    additions.update({prefix + 'authorization.json': encoded(stored['authorization']),
                      prefix + 'proposal.json': encoded(stored), prefix + 'SOURCE_DIFF.patch': stored['source_diff'].encode()})
    decision = {'authorized_by': stored['authorization']['authorized_by'], 'reference': stored['authorization']['reference'],
                'reason': stored['authorization']['scope']}
    transition(index, seal, 'register', decision, destination, additions, p)
