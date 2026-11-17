#!/usr/bin/env python3
"""Import or verify immutable, indexed Recovery ZIPs in an external object store."""
import sys
sys.dont_write_bytecode = True
import argparse
import io
from pathlib import Path
import zipfile
from m1_core import ROOT, M1Error, check_static, load, require, sha


def check_object(data, ref):
    require(len(data) == ref['size_bytes'] and sha(data) == ref['sha256'], 'E_ARCHIVE_HASH', ref['file_name'])
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        require(archive.testzip() is None, 'E_ARCHIVE_CRC', ref['file_name'])
        for name in archive.namelist():
            require(not Path(name).is_absolute() and '..' not in Path(name).parts and '\\' not in name,
                    'E_ARCHIVE_PATH', name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--store', required=True, type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--verify', action='store_true')
    mode.add_argument('--import-archive', type=Path)
    args = parser.parse_args()
    try:
        check_static()
        store = args.store.resolve()
        require(not store.is_relative_to(ROOT), 'E_ARCHIVE_STORE', 'store must be outside the M1 workspace')
        refs = {row['sha256']: row for row in load(ROOT / 'ARCHIVE_INDEX.json')['archives']}
        index = load(ROOT / 'RELEASE_INDEX.json')
        for profile in index['profiles'].values():
            if profile.get('kind') in ('registered','promoted'):
                ref = dict(profile['parent']['archive'])
                ref.setdefault('object_name', ref['sha256'] + '.zip')
                refs.setdefault(ref['sha256'], ref)
        if args.verify:
            for ref in refs.values():
                path = store / ref['object_name']
                require(path.is_file() and not path.is_symlink(), 'E_ARCHIVE_MISSING', ref['object_name'])
                check_object(path.read_bytes(), ref)
            print(f'VERIFIED independent archive collection: {len(refs)} immutable ZIP objects (SHA-256, size, CRC, paths).')
        else:
            seen = set()
            def visit(data):
                digest = sha(data)
                require(digest in refs, 'E_ARCHIVE_UNAPPROVED', digest)
                if digest in seen:
                    return
                seen.add(digest)
                ref = refs[digest]
                check_object(data, ref)
                store.mkdir(parents=True, exist_ok=True)
                path = store / ref['object_name']
                require(not path.is_symlink(), 'E_SYMLINK', str(path))
                if path.exists():
                    require(path.read_bytes() == data, 'E_ARCHIVE_COLLISION', ref['object_name'])
                else:
                    path.write_bytes(data)
                with zipfile.ZipFile(io.BytesIO(data)) as archive:
                    for child in refs.values():
                        discovery = child.get('discovery')
                        if discovery and discovery['parent_sha256'] == digest:
                            require(discovery['member'] in archive.namelist(), 'E_ARCHIVE_MEMBER', discovery['member'])
                            visit(archive.read(discovery['member']))
            visit(args.import_archive.read_bytes())
            print(f'IMPORTED {len(seen)} independently stored, verified original archive(s); originals unchanged.')
    except (M1Error, OSError, ValueError, KeyError, zipfile.BadZipFile) as error:
        print(f'M1 FAILED: {error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
