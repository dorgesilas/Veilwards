"""Build the offline ENV-01-V01-C01 Solo laboratory from the shared engine."""
import argparse
from base64 import b64encode
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import source_revision  # noqa: E402
from pack_nature import pack
from prepare_enemy_model import prepare_model  # noqa: E402

LAB = ROOT / "src" / "experiments" / "enemy-visual"
BUILD_ID = "ENV-01-V01-C01"
ARTIFACT = f"Veilwards_{BUILD_ID}_Solo.html"
THREE_HASHES = {
    "three.core.min.js": "61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de",
    "three.module.min.js": "e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6",
}


def one_replace(source, match, replacement):
    if source.count(match) != 1:
        raise ValueError(f"Expected exactly one insertion point for {match!r}")
    return source.replace(match, replacement, 1)


def offline_three(directory):
    code = {}
    for name, expected in THREE_HASHES.items():
        payload = (directory / name).read_bytes()
        if hashlib.sha256(payload).hexdigest() != expected:
            raise ValueError(f"{name} differs from the pinned Three.js 0.180.0 npm package")
        code[name] = b64encode(payload).decode("ascii")
    return """
const threeScript = text => URL.createObjectURL(new Blob([text], {type:'text/javascript'}));
const threeCore = threeScript(atob('%s'));
const threeModule = threeScript(atob('%s').replaceAll('./three.core.min.js', threeCore));
const THREE = await import(threeModule);
URL.revokeObjectURL(threeModule);
URL.revokeObjectURL(threeCore);
""" % (code["three.core.min.js"], code["three.module.min.js"])


ENV = LAB.parent / "terrain"
# One-based inclusive slices of the frozen foundation. Fail closed on engine drift.
PINS = {
    '01_scene_assets_and_unit_meshes.part': '176333d781c13df2ff69d190c360e9c224cd1cb5c91071e764372edd2403d9d6',
    '02_terrain_state_draft_and_shop.part': '0e33680066374668eb93b314fb784c81a1ea9a2eed267bc2dcfe933845a26908',
    '03_pathfinding_ai_and_combat.part': '483494c5016e7dd1d0da41aa3d4dc7ff634e5dd7e5d85d3f48bd4fbec16d7db9',
    '04_world_camera_and_rendering.part': 'd1b4db6bf7de518bfcbc46b5bebcf70726c60ea11e27a7252dddfa36a32c0bff',
    '04a_appearance_rendering.part': '8097ee082032bd44430f02973b97f05ee83ec54c01fe85eceaa753a2a47e571d',
    '05_ui_input_and_screen_flow.part': 'e0e3486f0d8fbb0eb30595757fa8c81c56e63ac5d56596a4755b305570f91d43',
    '07c_benchmark_capture.part': '3f0903a59cb716f40fa0339c46bff8a8199f47a5ee301c3e37896e8a4b7505d5',
}


def part(prefix, *ranges):
    name = next(key for key in PINS if key.startswith(prefix + "_"))
    data = (ROOT / "src/engine" / name).read_bytes()
    if hashlib.sha256(data).hexdigest() != PINS[name]:
        raise ValueError(f"Review {name} before changing the frozen laboratory adapter")
    lines = data.decode().splitlines()
    return "\n".join(line for start, end in ranges for line in lines[start-1:end]) + "\n"


def foundation():
    scene = part("01", (5,17), (28,140), (172,None))
    units = part("02", (7,12), (21,71), (145,145), (170,170), (289,289))
    nav = part("03", (1,1017), (1138,1145), (2174,2186))
    # Detached adapter only. Preserve the pinned production A*, shared goal
    # cache, allied slowdown and hostile occupancy. Include surveyed edges in
    # both route searches and reject a crossing during physical substeps.
    units = one_replace(units, "||(!isFlatBattlefield()&&obstacles.has", "||!!solids?.nodes.has(x+','+z)||(!isFlatBattlefield()&&obstacles.has")
    if nav.count("if(grid[next])continue;") != 2:
        raise ValueError("Expected both route expansions")
    nav = nav.replace("if(grid[next])continue;", "if(grid[next]||(solids.edges[id]&(1<<i)))continue;")
    nav = one_replace(nav, "if(!passable(nx,nz)||", "if((solids.edges[id]&(1<<i))||!passable(nx,nz)||")
    nav = one_replace(nav, "function findOccupancyRoute(entity,target,allowed=null,diagonal=",
        "function findOccupancyRoute(entity,target,...args){return joinSurveyRoute(entity,occupancyRoute(entity,target,...args));}\n"
        "function occupancyRoute(entity,target,allowed=null,diagonal=")
    nav = one_replace(nav, "s.route=detour.route;", "s.route=joinSurveyRoute(s,detour.route);")
    nav = one_replace(nav, "if(blocked(tx,tz))return false;",
        "if(blocked(tx,tz)||solids.hit(fromX,fromZ,toX,toZ))return false;")
    nav = one_replace(nav, "const hit=navPointHostileBlocker(candX",
        "if(!navTerrainStepValid(cx,cz,candX,candZ)){wasBlocked=true;break;}\n  const hit=navPointHostileBlocker(candX")
    nav = one_replace(nav, "if(distance<.025){s.x=next.x;",
        "if(distance<.025&&navTerrainStepValid(s.x,s.z,next.x,next.z)){s.x=next.x;")
    nav = one_replace(nav, "if(Math.hypot(after.x-s.x,after.z-s.z)<",
        "if(!solids.hit(s.x,s.z,after.x,after.z)&&Math.hypot(after.x-s.x,after.z-s.z)<")
    camera = part("04", (1,25), (131,155), (436,443), (451,474))
    camera = camera.replace("stopCameraFollow(false);", "")
    camera = one_replace(camera, "CAMERA_MAX_SPAN=27", "CAMERA_MAX_SPAN=180")
    terrain = part("04", (589,768)) + "}\n"
    terrain = terrain.replace("const h=terrain(s.x,s.z)", "const h=visibleHeight(s.x,s.z)")
    terrain = terrain.replace("gesture?terrain(gx,gz)", "gesture?visibleHeight(gx,gz)")
    terrain = terrain.replace("terrain(e.x,e.z)+.62", "visibleHeight(e.x,e.z)+.62")
    # Keep gameplay terrain() intact. Only presentation roots and effects sample the mesh.
    figures = part("04", (806,2264))
    figures = one_replace(figures, "stationY=gesture?terrain(gx,gz):baseY",
                          "root=supportedRoot(s,gx+vd.x*lunge,gz+vd.z*lunge)")
    figures = one_replace(figures,
        "x+off.x+dx+vd.x*lunge,stationY-.85*tileCompressionAt(Math.round(gx),Math.round(gz),t),z+off.z+dz+vd.z*lunge,",
        "root.x-MAP_CENTER.x,visibleHeight(root.x,root.z),root.z-MAP_CENTER.z,")
    figures = one_replace(figures, "soldier(x+off.x+vd.x*shift,y,z+off.z+vd.z*shift,",
        "const root=supportedRoot(s,s.x+off.x+vd.x*shift,s.z+off.z+vd.z*shift);\n"
        "  soldier(root.x-MAP_CENTER.x,visibleHeight(root.x,root.z),root.z-MAP_CENTER.z,")
    figures = one_replace(figures, "bannerX/shown.length),baseY,",
                          "bannerX/shown.length),visibleHeight(s.x+(flag?.x??0),s.z+(flag?.z??0)),")
    effects = part("04", (2295,2300), (2320,2349)).replace("terrain(", "visibleHeight(")
    return "".join([scene, units, nav, camera, terrain, figures, effects,
                    part("04", (3028,3043)), part("04a", (1,None)), part("05", (844,935)),
                    part("07c", (4,10), (38,85)), "function installShadowCapture(){\n",
                    part("07c", (222,236)), "}\n"])


def build(three_directory, output):
    models = {}
    for name in ("Swift", "Wisp", "Brute"):
        asset = LAB / "assets" / f"Veilwards_{name}_RigidSections.glb"
        models["meshy-" + name.lower()] = prepare_model(
            asset, asset.with_suffix(".json"), attach_sword=name == "Wisp")
    revision = {**source_revision(ROOT), "buildId": BUILD_ID}
    code = ["const BENCHMARK_BUILD=" + json.dumps(revision), offline_three(three_directory),
            foundation(), "const enemyVisualExternalAssets=" + json.dumps(models, separators=(",", ":")),
            (LAB / "enemy_visual.part").read_text(), (LAB / "enemy_occupation.part").read_text()]
    nature = LAB.parent / "nature"
    sheet = b64encode((ENV / 'road-atlas.png').read_bytes()).decode('ascii')
    code.append('const roadImage=new Image();roadImage.src="data:image/png;base64,' +
                sheet + '";await roadImage.decode();\n')
    kit = LAB.parent / "architecture"
    expedition = LAB.parent / "expedition"
    code.extend([(kit / "assemblies.js").read_text(), (expedition / "fields.js").read_text(),
                 (expedition / "wilderness.js").read_text(),
                 (ENV / "roads.part").read_text(), (expedition / "survey.part").read_text(),
                 (ENV / "outcrop.part").read_text(),
                 (expedition / "footprints.part").read_text(), (ENV / "terrain.part").read_text(), (ENV / "battle.part").read_text(),
                 pack(nature / "library", nature / "meshy", nature / "grove"), (nature / "nature.part").read_text(),
                 (kit / "kit.js").read_text(),
                 (kit / "architecture.part").read_text(), (ENV / "viewer.part").read_text()])
    html = (ENV / "solo.html").read_text()
    html = one_replace(html, "{{ENGINE}}", "\n".join(code))
    html = one_replace(html, "{{LICENSE}}", (three_directory.parent / "LICENSE").read_text())
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(html.encode())
    print(output, hashlib.sha256(output.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--three-build-dir", type=Path, default=ROOT / "node_modules/three/build")
    parser.add_argument("--output", type=Path, default=ROOT / "dist" / ARTIFACT)
    args = parser.parse_args()
    build(args.three_build_dir, args.output)
