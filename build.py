"""Build Veilwards gameplay distributions or the standalone Visual Showcase."""

import argparse
from base64 import b64encode
from hashlib import sha256
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parent
BUILD_ID = "opt-02c"
ENGINE_ORDER = (
    "01_scene_assets_and_unit_meshes.part",
    "02_terrain_state_draft_and_shop.part",
    "03_pathfinding_ai_and_combat.part",
    "03a_combat_effects_and_upgrade_registry.part",
    "04_world_camera_and_rendering.part",
    "05_ui_input_and_screen_flow.part",
    "06_multiplayer_transport_and_sync.part",
    "07_run_controller_and_encounters.part",
    "07b_training_ground.part",
    "07c_benchmark_capture.part",
    "07d_benchmark_scenarios.part",
    "08_game_loop_and_boot.part",
)
ZIP_TIMESTAMP = (2026, 11, 12, 0, 0, 0)


def source_revision(root):
    try:
        commit = subprocess.check_output(
            ["git", "rev-parse", "--verify", "HEAD"], cwd=root, text=True, stderr=subprocess.DEVNULL,
        ).strip()
        status = subprocess.check_output(
            ["git", "status", "--porcelain", "--untracked-files=no"], cwd=root, text=True, stderr=subprocess.DEVNULL,
        )
        return {"commit": commit, "dirty": bool(status)}
    except (OSError, subprocess.CalledProcessError):
        commit = os.environ.get("VEILWARDS_SOURCE_COMMIT", "")
        return {"commit": commit if re.fullmatch(r"[0-9a-f]{40}", commit) else None, "dirty": None}


def render(source):
    engine = source / "engine"
    actual = {part.name for part in engine.glob("*.part")}
    expected = set(ENGINE_ORDER)
    if actual != expected:
        raise ValueError(
            f"Engine parts differ from ENGINE_ORDER. Missing: {sorted(expected - actual)}. "
            f"Unexpected: {sorted(actual - expected)}."
        )
    js = "".join((engine / name).read_text(encoding="utf-8") for name in ENGINE_ORDER)
    js = "const BENCHMARK_BUILD=" + json.dumps(source_revision(source.parent), separators=(",", ":")) + ";\n" + js
    template = (source / "index.template.html").read_text(encoding="utf-8")
    if template.count("{{INLINE_CSS}}") != 1:
        raise ValueError("Expected one {{INLINE_CSS}} insertion point in index.template.html.")
    html = template.replace("{{INLINE_CSS}}", (source / "styles.css").read_text(encoding="utf-8"))
    bridge = (source / "p2p_transport.mjs").read_text(encoding="utf-8")
    tag = '<script type="module" src="game3d.mjs"></script>'
    if html.count(tag) != 1:
        raise ValueError("Expected one game3d.mjs script tag in index.template.html.")
    solo = html.replace(
        tag,
        "<script>window.VEILWARDS_BUILD_MODE='solo';</script>\n"
        '<script type="module">\n' + js + "\n</script>",
    )
    data = {
        "index.html": html.encode("utf-8"),
        "game3d.mjs": js.encode("utf-8"),
        "p2p_transport.mjs": bridge.encode("utf-8"),
    }

    buffer = io.BytesIO()
    with ZipFile(buffer, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        for name, payload in data.items():
            info = ZipInfo(name, date_time=ZIP_TIMESTAMP)
            info.create_system = 3  # Use the same Unix ZIP metadata on every host.
            info.external_attr = 0o644 << 16
            archive.writestr(info, payload, compress_type=ZIP_DEFLATED, compresslevel=9)

    data[f"Veilwards_{BUILD_ID}_Solo.html"] = solo.encode("utf-8")
    data[f"Veilwards_{BUILD_ID}_Itch_Multiplayer.zip"] = buffer.getvalue()
    return data


def build():
    artifacts = render(ROOT / "src")
    output = ROOT / "dist"
    output.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=output) as temporary:
        staging = Path(temporary)
        for name, payload in artifacts.items():
            (staging / name).write_bytes(payload)
        for name in artifacts:
            (staging / name).replace(output / name)
    print(f"Built {len(artifacts)} artifacts in {output}", flush=True)


SHOWCASE_FILENAME = "Veilwards_Visual_Showcase_04C.html"
THREE_PACKAGE = "https://cdn.jsdelivr.net/npm/three@0.180.0/"
THREE_FILES = {
    "build/three.module.min.js": "e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6",
    "build/three.core.min.js": "61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de",
    "LICENSE": "bfe119ea4fd413f5f7ca3fcd63adb0c4a073ed39daa2fe7d3e6b769e21272601",
}


def read_three(path, three_dir):
    if three_dir is None:
        with urlopen(THREE_PACKAGE + path, timeout=20) as response:
            data = response.read()
    else:
        data = (three_dir / path).read_bytes()
    if sha256(data).hexdigest() != THREE_FILES[path]:
        raise ValueError(f"Unexpected Three.js r180 digest for {path}.")
    return data


def replace_once(source, token, value):
    if source.count(token) != 1:
        raise ValueError(f"Expected one occurrence of {token!r} in the showcase build.")
    return source.replace(token, value)


def shared_parts(source, *names):
    parts = []
    for name in names:
        start, end = f"// @shared-start {name}\n", f"// @shared-end {name}\n"
        if source.count(start) != 1 or source.count(end) != 1:
            raise ValueError(f"Expected one shared engine section named {name}.")
        after_start = source.split(start)[1]
        if end not in after_start:
            raise ValueError(f"Shared engine section {name} ends before it starts.")
        parts.append(after_start.split(end)[0])
    return "".join(parts)


def render_showcase(source, three_dir=None):
    engine = source / "engine"
    showcase = source / "showcase"

    def part(name):
        return (engine / name).read_text(encoding="utf-8")

    def data_url(data):
        return "data:text/javascript;base64," + b64encode(data).decode("ascii")

    three_module = read_three("build/three.module.min.js", three_dir)
    three_module = three_module.replace(b'"./three.core.min.js"', b'"veilwards-three-core"')
    import_map = json.dumps({"imports": {
        "veilwards-three": data_url(three_module),
        "veilwards-three-core": data_url(read_three("build/three.core.min.js", three_dir)),
    }}, separators=(",", ":"))
    license_text = read_three("LICENSE", three_dir).decode("utf-8")
    modules = "<!-- Three.js r180\n" + license_text + '-->\n<script type="importmap">' + import_map + "</script>"

    # Only include the engine sections used by the showcase. The accepted
    # gameplay build still assembles every complete part in the original order.
    js = "".join((
        "const BENCHMARK_BUILD=" + json.dumps(source_revision(source.parent), separators=(",", ":")) + ";\n",
        replace_once(part("01_scene_assets_and_unit_meshes.part"), THREE_PACKAGE + "build/three.module.js", "veilwards-three"),
        shared_parts(part("02_terrain_state_draft_and_shop.part"), "terrain", "march-profiles", "hero-classes", "regiment-classes"),
        shared_parts(part("03_pathfinding_ai_and_combat.part"), "pathfinding", "march"),
        part("04_world_camera_and_rendering.part"),
        shared_parts(part("05_ui_input_and_screen_flow.part"), "figure-picking"),
        part("07c_benchmark_capture.part"),
        part("07d_benchmark_scenarios.part"),
        (showcase / "color-suite.part").read_text(encoding="utf-8"),
        (showcase / "weapon-palettes.part").read_text(encoding="utf-8"),
        (showcase / "refined-sword.part").read_text(encoding="utf-8"),
        (showcase / "appearance-library.part").read_text(encoding="utf-8"),
        (showcase / "banners.part").read_text(encoding="utf-8"),
        (showcase / "showcase.part").read_text(encoding="utf-8"),
    ))
    css = (showcase / "styles.css").read_text(encoding="utf-8")
    shared_css = (source / "styles.css").read_text(encoding="utf-8")
    css += "\n#benchmarkPanel{" + shared_css.split("#benchmarkPanel{", 1)[1]
    template = (showcase / "index.template.html").read_text(encoding="utf-8")
    html = replace_once(template, "{{INLINE_CSS}}", css)
    html = replace_once(html, "{{THREE_IMPORT_MAP}}", modules)
    return replace_once(html, '<script type="module" src="showcase.mjs"></script>', '<script type="module">\n' + js + "</script>")


def build_showcase(three_dir):
    html = render_showcase(ROOT / "src", three_dir)
    output = ROOT / "dist"
    output.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=output) as temporary:
        staged = Path(temporary) / SHOWCASE_FILENAME
        staged.write_text(html, encoding="utf-8")
        staged.replace(output / SHOWCASE_FILENAME)
    print(f"Built {output / SHOWCASE_FILENAME}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--showcase", action="store_true", help="Build the offline Visual Showcase HTML")
    parser.add_argument("--three-dir", type=Path, help="Use a local Three.js r180 package instead of fetching it")
    args = parser.parse_args()
    if args.three_dir and not args.showcase:
        parser.error("--three-dir requires --showcase")
    try:
        if args.showcase:
            build_showcase(args.three_dir)
        else:
            build()
    except (OSError, ValueError) as error:
        print(f"Build failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
