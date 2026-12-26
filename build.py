"""Build the current Veilwards Solo and multiplayer distributions."""

import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
from base64 import b64encode
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parent
BUILD_ID = "v4.49"
EXPERIMENTAL_BUILD_ID = "PROP-01-P02-C05"
ENGINE_ORDER = (
    "01_scene_assets_and_unit_meshes.part",
    "02_terrain_state_draft_and_shop.part",
    "03_pathfinding_ai_and_combat.part",
    "03a_combat_effects_and_upgrade_registry.part",
    "03b_hero_focus.part",
    "04_world_camera_and_rendering.part",
    "04a_appearance_rendering.part",
    "04b_appearance_definitions.part",
    "04c_enemy_visual_and_occupation.part",
    "04d_prop_landmarks.part",
    "05_ui_input_and_screen_flow.part",
    "06_multiplayer_transport_and_sync.part",
    "07_run_controller_and_encounters.part",
    "07a_point_control_objectives.part",
    "07b_training_ground.part",
    "07c_benchmark_capture.part",
    "07d_benchmark_scenarios.part",
    "07e_visual_showcase.part",
    "07f_showcase_editors.part",
    "07g_act1_campaign.part",
    "08_game_loop_and_boot.part",
)
ZIP_TIMESTAMP = (2026, 11, 12, 0, 0, 0)
BEACHHEAD_NATURE_MODELS = ("grove", "rock0", "rock1", "rock2", "bush")
BEACHHEAD_NATURE_TIERS = ("low", "medium", "high")
ENEMY_VISUAL_SECTIONS = ("body", "right_leg", "right_arm", "left_leg", "left_arm")
ENEMY_GLB_COMPONENTS = {5121: "B", 5123: "H", 5125: "I", 5126: "f"}
ENEMY_VISUAL_SPECS = (
    ("Swift", "bd6662722ae1670a50f5eb31a45dfef3c23ca8dfdddd61609306880a57c0ad23", False),
    ("Wisp", "83010f33c5d111c46f3e7b91005d116a787f9b6ffab0676cc4dfd46ad2bf73df", True),
    ("Brute", "6d2c37613ade82f4c7ebcd504aa3e9989889115f4ece0f29af97ebb4c175edb3", False),
)


def _read_rigid_glb(payload):
    if len(payload) < 12 or struct.unpack_from("<4sII", payload) != (b"glTF", 2, len(payload)):
        raise ValueError("Expected a complete glTF 2.0 GLB")
    chunks = {}
    offset = 12
    while offset < len(payload):
        length, tag = struct.unpack_from("<I4s", payload, offset)
        offset += 8
        if offset + length > len(payload) or tag in chunks:
            raise ValueError("Invalid or duplicate GLB chunk")
        chunks[tag] = payload[offset : offset + length]
        offset += length
    return json.loads(chunks[b"JSON"]), chunks[b"BIN\0"]


def _read_glb_accessor(gltf, binary, index, kind):
    accessor = gltf["accessors"][index]
    component = accessor["componentType"]
    if accessor["type"] != kind or accessor.get("sparse") or accessor.get("normalized"):
        raise ValueError(f"Unsupported accessor {index}")
    if kind == "VEC3" and component != 5126 or kind == "SCALAR" and component not in (5121, 5123, 5125):
        raise ValueError(f"Unsupported accessor component {index}")
    element = struct.Struct("<" + ENEMY_GLB_COMPONENTS[component] * (3 if kind == "VEC3" else 1))
    view = gltf["bufferViews"][accessor["bufferView"]]
    stride = view.get("byteStride", element.size)
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    end = start + (accessor["count"] - 1) * stride + element.size
    if view["buffer"] or stride < element.size or end > min(len(binary), view.get("byteOffset", 0) + view["byteLength"]):
        raise ValueError(f"Invalid buffer range for accessor {index}")
    return [element.unpack_from(binary, start + i * stride) for i in range(accessor["count"])]


def _pack_vec3(vectors):
    return b64encode(b"".join(struct.pack("<3f", *point) for point in vectors)).decode("ascii")


def _prepare_enemy_model(asset_path, metadata_path, expected_sha256, *, attach_sword=False, indexed=True):
    payload = asset_path.read_bytes()
    actual_sha256 = hashlib.sha256(payload).hexdigest()
    if actual_sha256 != expected_sha256:
        raise ValueError(f"SHA-256 mismatch for enemy asset {asset_path.name}: {actual_sha256} != {expected_sha256}")
    meta = json.loads(metadata_path.read_text(encoding="utf-8"))
    gltf, binary = _read_rigid_glb(payload)
    if any(gltf.get(key) for key in ("skins", "animations", "images", "textures", "extensionsRequired")):
        raise ValueError(f"Expected rigid, untextured geometry in {asset_path.name}")
    if len(gltf["buffers"]) != 1 or gltf["buffers"][0].get("uri") or len(gltf["materials"]) != 1:
        raise ValueError(f"Expected one embedded binary buffer and shared material in {asset_path.name}")
    if meta["axes"] != {"up": "+Y", "forward": "+Z", "character_left": "+X"}:
        raise ValueError(f"Expected +Y up and +Z forward in {metadata_path.name}")
    (root_index,) = gltf["scenes"][gltf.get("scene", 0)]["nodes"]
    root = gltf["nodes"][root_index]
    if set(root) - {"name", "children", "extras"}:
        raise ValueError(f"Expected an identity root node in {asset_path.name}")
    nodes = {gltf["nodes"][i]["name"]: gltf["nodes"][i] for i in root["children"]}
    if set(nodes) != set(ENEMY_VISUAL_SECTIONS) or len(root["children"]) != len(ENEMY_VISUAL_SECTIONS):
        raise ValueError(f"Expected the five named rigid sections in {asset_path.name}")
    ground = meta["ground_y"]
    height = meta["height_excluding_horns"] - ground
    if height <= 0:
        raise ValueError(f"Crown must be above the ground in {metadata_path.name}")
    grip = meta["right_hand_grip_approx_root_xyz"] if attach_sword else None
    parts = []
    for name in ENEMY_VISUAL_SECTIONS:
        node = nodes[name]
        if set(node) - {"name", "mesh", "translation", "extras"}:
            raise ValueError(f"Expected translation-only leaf {name} in {asset_path.name}")
        (primitive,) = gltf["meshes"][node["mesh"]]["primitives"]
        if primitive.get("mode", 4) != 4 or primitive.get("material") != 0 or primitive.get("targets"):
            raise ValueError(f"Expected shared rigid triangles for {name} in {asset_path.name}")
        attrs = primitive["attributes"]
        positions, colors, normals = (
            _read_glb_accessor(gltf, binary, attrs[key], "VEC3") for key in ("POSITION", "COLOR_0", "NORMAL")
        )
        indices = [i for (i,) in _read_glb_accessor(gltf, binary, primitive["indices"], "SCALAR")]
        if not (len(positions) == len(colors) == len(normals)) or len(indices) % 3 or any(i >= len(positions) for i in indices):
            raise ValueError(f"Invalid triangles or mismatched attributes in {name}")
        if any(not math.isfinite(x) for table in (positions, colors, normals) for row in table for x in row):
            raise ValueError(f"Nonfinite geometry in {name}")
        px, py, pz = node["translation"]
        pivot = [px / height, (py - ground) / height, pz / height]
        normalized = [tuple(v / height for v in vertex) for vertex in positions]
        remap = None
        used = indices
        if indexed:
            # Match the exact float32 record used by the renderer. Retain
            # COLOR_0 and normal splits even when positions coincide.
            unique, distinct, candidate = {}, [], []
            for vertex in indices:
                record = struct.pack("<9f", *normalized[vertex], *colors[vertex], *normals[vertex])
                if record not in unique:
                    unique[record] = len(distinct)
                    distinct.append(vertex)
                candidate.append(unique[record])
            if len(distinct) * 24 + len(candidate) * 2 < len(indices) * 24:
                used, remap = distinct, candidate
        part = {
            "name": name,
            "pivot": pivot,
            "triangles": len(indices) // 3,
            "positions": _pack_vec3(normalized[i] for i in used),
            "colors": _pack_vec3(colors[i] for i in used),
            "normals": _pack_vec3(normals[i] for i in used),
        }
        if remap is not None:
            part["indices"] = b64encode(struct.pack(f"<{len(remap)}H", *remap)).decode("ascii")
        if name == "right_arm" and grip is not None:
            part["grip"] = [(coord - origin) / height for coord, origin in zip(grip, (px, py, pz), strict=True)]
        if name.endswith("_leg"):
            # Only lower boot vertices can reach the ground in the limited gait range.
            part["sole"] = list(dict.fromkeys(vertex for vertex in normalized if vertex[1] + pivot[1] < 0.075))
        parts.append(part)
    total = sum(part["triangles"] for part in parts)
    if total != meta["total_triangles"]:
        raise ValueError(f"GLB triangle count {total} differs from its manifest in {asset_path.name}")
    return {
        "sourceSha256": actual_sha256,
        "triangles": total,
        "hornHeight": (meta["height_including_horns"] - ground) / height,
        "parts": parts,
    }


def pack_enemy_visual_assets(source):
    """Pack ONLY the SHA-256-verified EN-VIS-01 Meshy rigid enemy models."""
    library = source / "assets" / "enemies"
    models = {}
    for archetype, expected_sha256, attach_sword in ENEMY_VISUAL_SPECS:
        glb = library / f"Veilwards_{archetype}_RigidSections.glb"
        meta = glb.with_suffix(".json")
        models[f"meshy-{archetype.lower()}"] = _prepare_enemy_model(
            glb, meta, expected_sha256, attach_sword=attach_sword, indexed=True,
        )
    return "const ENEMY_VISUAL_ASSETS=" + json.dumps(models, separators=(",", ":")) + ";\n"


def pack_beachhead_nature(source):
    """Pack ONLY the SHA-256-verified production Beachhead nature GLBs (low/medium/high)."""
    library = source / "env" / "beachhead" / "nature"
    manifest_path = library / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    buffers = {}
    for name in BEACHHEAD_NATURE_MODELS:
        levels = manifest.get("variants", {}).get(name)
        if not levels:
            raise ValueError(f"Missing Beachhead nature variant {name!r} in {manifest_path}")
        buffers[name] = {}
        for tier in BEACHHEAD_NATURE_TIERS:
            meta = levels.get(tier)
            if not meta:
                raise ValueError(f"Missing tier {tier!r} for Beachhead nature variant {name!r}")
            raw = (library / meta["file"]).read_bytes()
            if hashlib.sha256(raw).hexdigest() != meta["sha256"]:
                raise ValueError(f"SHA-256 mismatch for Beachhead nature asset {meta['file']}")
            length = struct.unpack_from("<I", raw, 12)[0]
            doc = json.loads(raw[20 : 20 + length])
            data = raw[28 + length :]
            count = doc["accessors"][0]["count"]
            if count != meta["triangles"] * 3 or len(data) != count * 40 or doc.get("textures"):
                raise ValueError(f"Unexpected GLB buffer layout in {meta['file']}")
            if name.startswith("bush") and count > 850 * 3:
                raise ValueError(f"Unsimplified bush geometry forbidden in {meta['file']}")
            start = doc["bufferViews"][2]["byteOffset"]
            colors = bytes(
                round(min(max(x, 0.0), 1.0) * 255)
                for j in range(0, count, 3)
                for x in struct.unpack_from("<fff", data, start + j * 16)
            )
            buffers[name][tier] = [b64encode(data[: count * 12]).decode("ascii"), b64encode(colors).decode("ascii")]
    return "const ENV_BEACHHEAD_NATURE_PACK=" + json.dumps(buffers, separators=(",", ":")) + ";\n"


def _srgb_hex_to_linear_u8(hex_color):
    vals = []
    for i in (0, 2, 4):
        c = int(hex_color[i : i + 2], 16) / 255.0
        lin = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        vals.append(round(min(max(lin, 0.0), 1.0) * 255))
    return tuple(vals)


def pack_prop_assets(source):
    """Pack ONLY the SHA-256-verified PROP-01-P01-C01 GLBs and veilwards.prop/1 metadata."""
    library = source / "assets" / "props"
    manifest_path = library / "manifest.json"
    pigments_path = library / "pigments.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    pigment_sidecar = json.loads(pigments_path.read_text(encoding="utf-8"))
    if manifest.get("schema") != "veilwards.prop/1":
        raise ValueError(f"Unsupported prop manifest schema: {manifest.get('schema')!r}")
    if manifest.get("units") != "tiles" or manifest.get("ground") != "local minimum Y=0":
        raise ValueError(f"Unexpected prop unit/ground convention in {manifest_path}")
    if "axes" not in manifest or "+Y up" not in manifest["axes"] or "+Z front" not in manifest["axes"]:
        raise ValueError(f"Unexpected prop axes convention in {manifest_path}")
    palettes = manifest.get("palettes", {})
    default_palette = manifest.get("defaultPalette", "vale")
    if default_palette not in palettes:
        raise ValueError(f"Missing default palette {default_palette!r} in {manifest_path}")
    vale_rgb = [_srgb_hex_to_linear_u8(h) for h in palettes[default_palette]]
    tiers = manifest.get("tiers", ["low", "medium", "high"])
    assets_out = {}
    meshes_out = {}
    for asset_id, asset in manifest.get("assets", {}).items():
        if asset.get("id") != asset_id:
            raise ValueError(f"Asset id mismatch for {asset_id}")
        geo_meta_out = {}
        for tier in tiers:
            gkey = asset.get("tiers", {}).get(tier)
            if not gkey or gkey not in asset.get("geometry", {}):
                raise ValueError(f"Missing tier {tier!r} geometry for prop {asset_id}")
        for gkey, gmeta in asset.get("geometry", {}).items():
            raw = (library / gmeta["file"]).read_bytes()
            actual_sha = hashlib.sha256(raw).hexdigest()
            if actual_sha != gmeta["sha256"]:
                raise ValueError(f"SHA-256 mismatch for prop GLB {gmeta['file']}: {actual_sha} != {gmeta['sha256']}")
            if len(raw) != gmeta["bytes"]:
                raise ValueError(f"Byte length mismatch for prop GLB {gmeta['file']}")
            gltf, binary = _read_rigid_glb(raw)
            if any(gltf.get(k) for k in ("skins", "animations", "images", "textures", "extensionsRequired")):
                raise ValueError(f"Expected rigid untextured prop GLB in {gmeta['file']}")
            (prim,) = gltf["meshes"][0]["primitives"]
            attrs = prim["attributes"]
            positions = _read_glb_accessor(gltf, binary, attrs["POSITION"], "VEC3")
            if len(positions) != gmeta["vertices"] or len(positions) != gmeta["triangles"] * 3:
                raise ValueError(f"Unexpected vertex count in {gmeta['file']}")
            xs = [p[0] for p in positions]
            ys = [p[1] for p in positions]
            zs = [p[2] for p in positions]
            actual_bounds = [[min(xs), min(ys), min(zs)], [max(xs), max(ys), max(zs)]]
            if abs(actual_bounds[0][1]) > 1e-5:
                raise ValueError(f"Prop {gkey} is not seated at local Y=0 (minY={actual_bounds[0][1]})")
            for bi in range(2):
                for ci in range(3):
                    if abs(actual_bounds[bi][ci] - gmeta["bounds"][bi][ci]) > 1e-4:
                        raise ValueError(f"Bounds mismatch in {gmeta['file']}")
            sidecar = pigment_sidecar.get(gkey)
            if not sidecar or len(sidecar["ink"]) != gmeta["triangles"] or len(sidecar["fx"]) != gmeta["triangles"]:
                raise ValueError(f"Missing or mismatched pigment sidecar for {gkey}")
            # Verify GLB COLOR_0 matches default palette + pigments.json sidecar (normalized RGBA8).
            col_acc = gltf["accessors"][attrs["COLOR_0"]]
            col_bv = gltf["bufferViews"][col_acc["bufferView"]]
            col_start = col_bv.get("byteOffset", 0) + col_acc.get("byteOffset", 0)
            ink = sidecar["ink"]
            fx = sidecar["fx"]
            for t_idx in range(gmeta["triangles"]):
                slot = ink[t_idx]
                exp = vale_rgb[slot]
                off = col_start + (t_idx * 3) * 4
                got = (binary[off], binary[off + 1], binary[off + 2])
                if any(abs(g - e) > 1 for g, e in zip(got, exp)):
                    raise ValueError(f"COLOR_0 pigment mismatch in {gkey} tri {t_idx}: got {got}, expected {exp} (slot {slot})")
            # Pack deduplicated float32 positions + uint16 triangle indices + 1-byte per-face (pigment | fx<<5).
            uniq = {}
            verts = []
            idxs = []
            for pt in positions:
                rec = struct.pack("<3f", *pt)
                idx = uniq.get(rec)
                if idx is None:
                    idx = len(verts)
                    uniq[rec] = idx
                    verts.append(rec)
                idxs.append(idx)
            if len(verts) >= 65536:
                raise ValueError(f"Prop mesh {gkey} exceeds uint16 vertex index capacity")
            face_bytes = bytes((p & 31) | ((f & 7) << 5) for p, f in zip(ink, fx))
            meshes_out[gkey] = [
                b64encode(b"".join(verts)).decode("ascii"),
                b64encode(struct.pack(f"<{len(idxs)}H", *idxs)).decode("ascii"),
                b64encode(face_bytes).decode("ascii"),
            ]
            geo_meta_out[gkey] = {
                "triangles": gmeta["triangles"],
                "sha256": gmeta["sha256"],
                "bytes": gmeta["bytes"],
                "bounds": gmeta["bounds"],
            }
        assets_out[asset_id] = {
            "id": asset_id,
            "role": asset["role"],
            "category": asset["category"],
            "revision": asset["revision"],
            "variant": asset["variant"],
            "passability": asset["passability"],
            "footprint": asset["footprint"],
            "functional": bool(asset["functional"]),
            "mustShow": bool(asset["mustShow"]),
            "shadow": bool(asset["shadow"]),
            "effect": asset["effect"],
            "anchors": asset["anchors"],
            "bounds": asset["bounds"],
            "dimensions": asset["dimensions"],
            "tiers": asset["tiers"],
            "geometry": geo_meta_out,
        }
    payload = {
        "schema": manifest["schema"],
        "revision": manifest["revision"],
        "donorCommit": manifest.get("donorCommit"),
        "donorRuntimeTree": manifest.get("donorRuntimeTree"),
        "units": manifest["units"],
        "axes": manifest["axes"],
        "ground": manifest["ground"],
        "tiers": tiers,
        "defaultPalette": default_palette,
        "pigments": manifest["pigments"],
        "palettes": palettes,
        "assets": assets_out,
        "meshes": meshes_out,
    }
    return "const ENV_PROP_ASSETS=" + json.dumps(payload, separators=(",", ":")) + ";\n"


def source_revision(root):
    try:
        commit = subprocess.check_output(
            ["git", "rev-parse", "--verify", "HEAD"], cwd=root, text=True, stderr=subprocess.DEVNULL,
        ).strip()
        runtime_tree = subprocess.check_output(
            ["git", "rev-parse", "--verify", "HEAD:src"], cwd=root, text=True, stderr=subprocess.DEVNULL,
        ).strip()
        status = subprocess.check_output(
            ["git", "status", "--porcelain", "--untracked-files=no"], cwd=root, text=True, stderr=subprocess.DEVNULL,
        )
        return {"commit": commit, "dirty": bool(status), "buildId": EXPERIMENTAL_BUILD_ID, "runtimeTree": runtime_tree}
    except (OSError, subprocess.CalledProcessError):
        commit = os.environ.get("VEILWARDS_SOURCE_COMMIT", "")
        if re.fullmatch(r"[0-9a-f]{40}", commit):
            # package_release.py passes the identity of its clean Git archive.
            return {"commit": commit, "dirty": False, "buildId": EXPERIMENTAL_BUILD_ID, "runtimeTree": None}
        return {"commit": None, "dirty": None, "buildId": EXPERIMENTAL_BUILD_ID, "runtimeTree": None}


def render(source):
    engine = source / "engine"
    actual = {part.name for part in engine.glob("*.part")}
    expected = set(ENGINE_ORDER)
    if actual != expected:
        raise ValueError(
            f"Engine parts differ from ENGINE_ORDER. Missing: {sorted(expected - actual)}. "
            f"Unexpected: {sorted(actual - expected)}."
        )
    packed_assets = (
        pack_beachhead_nature(source)
        + pack_enemy_visual_assets(source)
        + pack_prop_assets(source)
        + "".join((engine / name).read_text(encoding="utf-8") for name in ENGINE_ORDER)
    )
    template = (source / "index.template.html").read_text(encoding="utf-8")
    if template.count("{{INLINE_CSS}}") != 1:
        raise ValueError("Expected one {{INLINE_CSS}} insertion point in index.template.html.")
    html = template.replace("{{INLINE_CSS}}", (source / "styles.css").read_text(encoding="utf-8"))
    bridge = (source / "p2p_transport.mjs").read_text(encoding="utf-8")
    tag = '<script type="module" src="game3d.mjs"></script>'
    if html.count(tag) != 1:
        raise ValueError("Expected one game3d.mjs script tag in index.template.html.")
    base_rev = source_revision(source.parent)

    def build_variant(variant_id, build_label):
        rev = dict(base_rev)
        rev["buildId"] = build_label
        rev["campLetterVariant"] = variant_id
        js_text = "const BENCHMARK_BUILD=" + json.dumps(rev, separators=(",", ":")) + ";\n" + packed_assets
        solo_text = html.replace(
            tag,
            "<script>window.VEILWARDS_BUILD_MODE='solo';</script>\n"
            '<script type="module">\n' + js_text + "\n</script>",
        )
        files = {
            "index.html": html.encode("utf-8"),
            "game3d.mjs": js_text.encode("utf-8"),
            "p2p_transport.mjs": bridge.encode("utf-8"),
        }
        buf = io.BytesIO()
        with ZipFile(buf, "w", ZIP_DEFLATED, compresslevel=9) as archive:
            for name, payload in files.items():
                info = ZipInfo(name, date_time=ZIP_TIMESTAMP)
                info.create_system = 3  # Use the same Unix ZIP metadata on every host.
                info.external_attr = 0o644 << 16
                archive.writestr(info, payload, compress_type=ZIP_DEFLATED, compresslevel=9)
        return files, solo_text.encode("utf-8"), buf.getvalue()

    data, solo_a_bytes, zip_a_bytes = build_variant("A", f"{EXPERIMENTAL_BUILD_ID}-A")
    _, solo_b_bytes, zip_b_bytes = build_variant("B", f"{EXPERIMENTAL_BUILD_ID}-B")

    # Owner-facing C05 A/B review playables (default A) + internal v4.49 aliases for test tooling.
    data[f"Veilwards_{EXPERIMENTAL_BUILD_ID}-A_Solo.html"] = solo_a_bytes
    data[f"Veilwards_{EXPERIMENTAL_BUILD_ID}-A_Itch_Multiplayer.zip"] = zip_a_bytes
    data[f"Veilwards_{EXPERIMENTAL_BUILD_ID}-B_Solo.html"] = solo_b_bytes
    data[f"Veilwards_{EXPERIMENTAL_BUILD_ID}-B_Itch_Multiplayer.zip"] = zip_b_bytes
    data[f"Veilwards_{EXPERIMENTAL_BUILD_ID}_Solo.html"] = solo_a_bytes
    data[f"Veilwards_{EXPERIMENTAL_BUILD_ID}_Itch_Multiplayer.zip"] = zip_a_bytes
    data[f"Veilwards_{BUILD_ID}_Solo.html"] = solo_a_bytes
    data[f"Veilwards_{BUILD_ID}_Itch_Multiplayer.zip"] = zip_a_bytes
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
