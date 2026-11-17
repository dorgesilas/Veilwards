#!/usr/bin/env python3
"""Controlled candidate draft, proposal, registration and registry-state transitions."""
import sys
sys.dont_write_bytecode = True
import argparse
import json
from pathlib import Path
import zipfile
from m1_core import M1Error, check_static, write_json, sha, require
from registration import start, prepare, register, transition


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    p = commands.add_parser('start')
    p.add_argument('--parent', required=True); p.add_argument('--id', required=True); p.add_argument('--label', required=True)
    p.add_argument('--workspace', required=True, type=Path); p.add_argument('--parent-archive', required=True, type=Path)
    p = commands.add_parser('prepare')
    p.add_argument('--workspace', required=True, type=Path); p.add_argument('--authorization', required=True, type=Path)
    p.add_argument('--proposal', required=True, type=Path); p.add_argument('--parent-archive', required=True, type=Path)
    p = commands.add_parser('register')
    p.add_argument('--workspace', required=True, type=Path); p.add_argument('--proposal', required=True, type=Path)
    p.add_argument('--proposal-sha256', required=True); p.add_argument('--parent-archive', required=True, type=Path)
    p.add_argument('--destination', required=True, type=Path)
    for name in ('activate', 'adopt'):
        p = commands.add_parser(name)
        if name == 'activate': p.add_argument('--source', required=True)
        p.add_argument('--decision', required=True, type=Path); p.add_argument('--destination', required=True, type=Path)
    args = parser.parse_args()
    try:
        if args.command == 'start':
            start(args.parent, args.parent_archive, args.id, args.label, args.workspace)
        elif args.command == 'prepare':
            from m1_core import ROOT
            require(not args.proposal.resolve().is_relative_to(ROOT) and
                    not args.proposal.resolve().is_relative_to(args.workspace.resolve()) and not args.proposal.exists(),
                    'E_PROPOSAL_PATH', 'new proposal file must be outside sealed and draft workspaces')
            proposal, _ = prepare(args.workspace, json.loads(args.authorization.read_bytes()), args.parent_archive)
            write_json(args.proposal, proposal)
            print(f'PREPARED ONLY: proposal sha256={sha(args.proposal.read_bytes())}; inspect authorization, diff and test accounting before register. No receipt issued.')
        elif args.command == 'register':
            register(args.workspace, args.proposal, args.proposal_sha256, args.parent_archive, args.destination)
        else:
            index, seal = check_static()
            transition(index, seal, args.command, json.loads(args.decision.read_bytes()), args.destination,
                       profile=args.source if args.command == 'activate' else None)
    except (KeyError, TypeError, IndexError) as error:
        print(f'M1.1 FAILED: E_SCHEMA: malformed or missing field: {error}', file=sys.stderr)
        return 1
    except (M1Error, OSError, ValueError, zipfile.BadZipFile) as error:
        print(f'M1.1 FAILED: {error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
