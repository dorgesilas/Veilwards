"""Bake a texture-free, translation-only rigid glTF into Enemy Visual Lab data."""
import argparse
from base64 import b64encode
import hashlib
import json
import math
from pathlib import Path
import struct

# Match the renderer's body, negative-X leg/arm, positive-X leg/arm order.
SECTIONS = ("body", "right_leg", "right_arm", "left_leg", "left_arm")
COMPONENTS = {5121: "B", 5123: "H", 5125: "I", 5126: "f"}


def read_glb(payload):
    if len(payload) < 12 or struct.unpack_from("<4sII", payload) != (b"glTF", 2, len(payload)):
        raise ValueError("Expected a complete glTF 2.0 GLB")
    chunks = {}
    offset = 12
    while offset < len(payload):
        length, tag = struct.unpack_from("<I4s", payload, offset)
        offset += 8
        if offset + length > len(payload) or tag in chunks:
            raise ValueError("Invalid or duplicate GLB chunk")
        chunks[tag] = payload[offset:offset + length]
        offset += length
    return json.loads(chunks[b"JSON"]), chunks[b"BIN\0"]


def read_accessor(gltf, binary, index, kind):
    accessor = gltf["accessors"][index]
    component = accessor["componentType"]
    if accessor["type"] != kind or accessor.get("sparse") or accessor.get("normalized"):
        raise ValueError(f"Unsupported accessor {index}")
    if kind == "VEC3" and component != 5126 or kind == "SCALAR" and component not in (5121, 5123, 5125):
        raise ValueError(f"Unsupported accessor component {index}")
    element = struct.Struct("<" + COMPONENTS[component] * (3 if kind == "VEC3" else 1))
    view = gltf["bufferViews"][accessor["bufferView"]]
    stride = view.get("byteStride", element.size)
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    end = start + (accessor["count"] - 1) * stride + element.size
    if view["buffer"] or stride < element.size or end > min(len(binary), view.get("byteOffset", 0) + view["byteLength"]):
        raise ValueError(f"Invalid buffer range for accessor {index}")
    return [element.unpack_from(binary, start + i * stride) for i in range(accessor["count"])]


def pack(vectors):
    return b64encode(b"".join(struct.pack("<3f", *point) for point in vectors)).decode("ascii")


def prepare_model(asset_path, metadata_path, *, attach_sword=False, indexed=False):
    payload = asset_path.read_bytes()
    meta = json.loads(metadata_path.read_text(encoding="utf-8"))
    gltf, binary = read_glb(payload)
    if any(gltf.get(key) for key in ("skins", "animations", "images", "textures", "extensionsRequired")):
        raise ValueError("Expected rigid, untextured geometry")
    if len(gltf["buffers"]) != 1 or gltf["buffers"][0].get("uri") or len(gltf["materials"]) != 1:
        raise ValueError("Expected one embedded binary buffer and shared material")
    if meta["axes"] != {"up": "+Y", "forward": "+Z", "character_left": "+X"}:
        raise ValueError("Expected +Y up and +Z forward")
    root_index, = gltf["scenes"][gltf.get("scene", 0)]["nodes"]
    root = gltf["nodes"][root_index]
    if set(root) - {"name", "children", "extras"}:
        raise ValueError("Expected an identity root node")
    nodes = {gltf["nodes"][i]["name"]: gltf["nodes"][i] for i in root["children"]}
    if set(nodes) != set(SECTIONS) or len(root["children"]) != len(SECTIONS):
        raise ValueError("Expected the five named rigid sections")
    ground = meta["ground_y"]
    height = meta["height_excluding_horns"] - ground
    if height <= 0:
        raise ValueError("Crown must be above the ground")
    grip = meta["right_hand_grip_approx_root_xyz"] if attach_sword else None
    parts = []
    for name in SECTIONS:
        node = nodes[name]
        if set(node) - {"name", "mesh", "translation", "extras"}:
            raise ValueError(f"Expected translation-only leaf {name}")
        primitive, = gltf["meshes"][node["mesh"]]["primitives"]
        if primitive.get("mode", 4) != 4 or primitive.get("material") != 0 or primitive.get("targets"):
            raise ValueError(f"Expected shared rigid triangles for {name}")
        attrs = primitive["attributes"]
        positions, colors, normals = (
            read_accessor(gltf, binary, attrs[key], "VEC3") for key in ("POSITION", "COLOR_0", "NORMAL")
        )
        indices = [i for i, in read_accessor(gltf, binary, primitive["indices"], "SCALAR")]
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
            # The runtime uploads position and baked RGB as Float32. Avoid
            # an index buffer where the duplicate savings cannot pay for it.
            if len(distinct) * 24 + len(candidate) * 2 < len(indices) * 24:
                used, remap = distinct, candidate
        part = {
            "name": name, "pivot": pivot, "triangles": len(indices) // 3,
            "positions": pack(normalized[i] for i in used),
            "colors": pack(colors[i] for i in used),
            "normals": pack(normals[i] for i in used),
        }
        if remap is not None:
            part["indices"] = b64encode(struct.pack(f"<{len(remap)}H", *remap)).decode("ascii")
        if name == "right_arm" and grip is not None:
            part["grip"] = [(coord - origin) / height for coord, origin in zip(grip, (px, py, pz), strict=True)]
        if name.endswith("_leg"):
            # Only lower boot vertices can reach the ground in the limited gait range.
            part["sole"] = list(dict.fromkeys(vertex for vertex in normalized if vertex[1] + pivot[1] < .075))
        parts.append(part)
    total = sum(part["triangles"] for part in parts)
    if total != meta["total_triangles"]:
        raise ValueError(f"GLB triangle count {total} differs from its manifest")
    return {"sourceSha256": hashlib.sha256(payload).hexdigest(), "triangles": total,
            "hornHeight": (meta["height_including_horns"] - ground) / height, "parts": parts}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("glb", type=Path)
    parser.add_argument("metadata", type=Path)
    parser.add_argument("--sword", action="store_true", help="Attach the C02 sword at the right-hand grip")
    args = parser.parse_args()
    print(json.dumps(prepare_model(args.glb, args.metadata, attach_sword=args.sword), separators=(",", ":")))
