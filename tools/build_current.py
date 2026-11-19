"""Build the current Veilwards Solo and multiplayer distributions."""

import io
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
BUILD_ID = "cf2-batch2f-corrective-04-delivery-01"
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
    "08_game_loop_and_boot.part",
)
ZIP_TIMESTAMP = (2026, 11, 12, 0, 0, 0)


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


def main():
    try:
        build()
    except (OSError, ValueError) as error:
        print(f"Build failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
