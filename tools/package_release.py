#!/usr/bin/env python3
"""Build and verify a current-version Recovery Kit from a Git revision."""

import argparse
from hashlib import sha256
import os
from pathlib import Path
from shutil import copyfileobj
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile


ROOT = Path(__file__).resolve().parents[1]


def package(ref, output):
    commit = subprocess.check_output(
        ["git", "rev-parse", "--verify", "--end-of-options", f"{ref}^{{commit}}"],
        cwd=ROOT, text=True,
    ).strip()

    with TemporaryDirectory() as temporary:
        work = Path(temporary)
        source_zip = work / "source.zip"
        subprocess.run(
            ["git", "archive", "--format=zip", f"--output={source_zip}", commit],
            cwd=ROOT, check=True,
        )
        source = work / "Veilwards"
        with ZipFile(source_zip) as archive:
            archive.extractall(source)
        source_files = [path for path in source.rglob("*") if path.is_file()]

        evidence = source / "VERIFICATION.tap"
        with evidence.open("wb") as log:
            verification = subprocess.run(
                [sys.executable, str(source / "verify.py")],
                cwd=source, stdout=log, stderr=subprocess.STDOUT,
                env={**os.environ, "VEILWARDS_SOURCE_COMMIT": commit},
            )
        if verification.returncode:
            raise ValueError(evidence.read_text(encoding="utf-8", errors="replace"))

        artifacts = sorted((source / "dist").iterdir())
        revision_file = source / "SOURCE_COMMIT.txt"
        revision_file.write_text(f"{commit}\n", encoding="ascii")
        checksums = source / "SHA256SUMS.txt"
        checksums.write_text(
            "".join(
                f"{sha256(path.read_bytes()).hexdigest()}  {path.relative_to(source).as_posix()}\n"
                for path in [*artifacts, evidence, revision_file]
            ), encoding="ascii", newline="\n",
        )

        kit = work / "recovery.zip"
        with ZipFile(kit, "w", ZIP_DEFLATED, compresslevel=9) as archive:
            for path in sorted([*source_files, *artifacts, evidence, revision_file, checksums]):
                archive.write(path, path.relative_to(work).as_posix())

        with output.open("xb") as target:
            try:
                with kit.open("rb") as complete:
                    copyfileobj(complete, target)
            except OSError:
                target.close()
                output.unlink()
                raise
    print(f"Packaged {commit} as {output}")
    print(f"SHA-256 {sha256(output.read_bytes()).hexdigest()}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", required=True, help="Git revision to package")
    parser.add_argument("--output", required=True, type=Path, help="Path to a new Recovery Kit ZIP")
    args = parser.parse_args()
    try:
        package(args.ref, args.output.resolve())
    except (OSError, ValueError, BadZipFile, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Recovery Kit failed: {error}\n")


if __name__ == "__main__":
    main()
