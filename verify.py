#!/usr/bin/env python3
"""Build and test the current Veilwards checkout."""

import argparse
import json
import re
import subprocess
import sys

from build import ROOT, build


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test-name-pattern", metavar="REGEX", help="Run only matching Node tests")
    args = parser.parse_args()

    tests = ROOT / "tests"
    # Run this test file directly so newer Node versions report individual checks.
    command = ["node", "--test-reporter=tap"]
    if args.test_name_pattern is not None:
        command.append(f"--test-name-pattern={args.test_name_pattern}")
    command.append(str(tests / "regression.test.mjs"))

    try:
        build()
        if args.test_name_pattern is not None:
            result = subprocess.run(command, cwd=ROOT, stdout=subprocess.PIPE, text=True, encoding="utf-8")
            print(result.stdout, end="")
            result.check_returncode()
            if not re.search(r"^# pass [1-9]\d*$", result.stdout, re.MULTILINE):
                raise ValueError(f"No tests matched {args.test_name_pattern!r}.")
        else:
            subprocess.run(command, cwd=ROOT, check=True)
            subprocess.run(["node", "--test-reporter=tap", str(tests / "benchmark.test.mjs")], cwd=ROOT, check=True)
            subprocess.run(["node", "--test-reporter=tap", str(tests / "scheduler.test.mjs")], cwd=ROOT, check=True)
            baseline = tests / "fixtures" / "v4451"
            comparison = subprocess.run(
                ["node", str(tests / "compare_batch1.mjs"), str(baseline)],
                cwd=ROOT, check=True, capture_output=True, text=True, encoding="utf-8",
            )
            expected = (tests / "fixtures" / "batch1-comparison.json").read_text(encoding="utf-8")
            if json.loads(comparison.stdout) != json.loads(expected):
                raise ValueError("The Batch 1 numerical comparison differs from the expected fixture.")
            print("Batch 1 numerical comparison passed.")
    except subprocess.CalledProcessError as error:
        if error.stderr:
            print(error.stderr, file=sys.stderr, end="")
        print(f"Verification failed: Node exited with status {error.returncode}.", file=sys.stderr)
        return 1
    except (OSError, ValueError) as error:
        print(f"Verification failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
