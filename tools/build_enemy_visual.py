"""Build the offline EN-VIS-01-OPT-01-C01 Solo laboratory from the shared engine."""
import argparse
from base64 import b64encode
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import ENGINE_ORDER, source_revision  # noqa: E402
from prepare_enemy_model import prepare_model  # noqa: E402

LAB = ROOT / "src" / "experiments" / "enemy-visual"
BUILD_ID = "EN-VIS-01-OPT-01-C01"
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


def build(three_directory, output):
    source = ROOT / "src"
    revision = {**source_revision(ROOT), "buildId": BUILD_ID}
    engine = "".join((source / "engine" / part).read_text(encoding="utf-8") for part in ENGINE_ORDER)
    engine = one_replace(
        engine,
        "import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';",
        offline_three(three_directory),
    )
    engine = one_replace(
        engine, "  updateViewerFocusInput();\n  if(guest)",
        "  updateViewerFocusInput();\n  stepEnemyLaboratory();\n  if(guest)",
    )
    engine = one_replace(
        engine,
        "state.phase==='showcase'?scenario.showcase:!scenario.showcase&&(developmentDiagnostics||scenario.armies||scenario.dynamic)",
        "scenario.armies||scenario.dynamic",
    )
    engine = one_replace(
        engine, "  selectTrainingDamageTarget('ally',unit.id);",
        "  if(state.enemyLabInvincible)enemyLabProtectAllies();\n  selectTrainingDamageTarget('ally',unit.id);",
    )
    engine = one_replace(
        engine, " const enemyVisualFinish=capture&&hasEnemyVisuals?performance.now():0;",
        " enemyLabDrawScaleReferences();\n const enemyVisualFinish=capture&&hasEnemyVisuals?performance.now():0;",
    )
    engine = one_replace(engine, "else if(capture&&hasEnemyVisuals){", "else if(capture){")
    engine = one_replace(
        engine, " if(enemyVisualFinish)capture.add('enemyVisualPoseAndUpload',enemyVisualCpuMs+performance.now()-enemyVisualFinish);",
        """ if(capture){
  const batchMs=enemyVisualFinish?performance.now()-enemyVisualFinish:0;
  capture.add('enemyVisualDrawCpu',enemyVisualCpuMs);
  capture.add('enemyVisualBatchCpu',batchMs);
  if(hasEnemyVisuals)capture.add('enemyVisualPoseAndUpload',enemyVisualCpuMs+batchMs);
 }""",
    )
    engine = one_replace(
        engine, " drawManualTargetOrder();",
        " enemyLabDrawScaleLabels();\n enemyLabDrawDiagnostics();\n drawManualTargetOrder();",
    )
    engine = one_replace(engine, "const RENDER_INTERVAL_MS=1000/60;", "let RENDER_INTERVAL_MS=1000/60;")
    engine = one_replace(
        engine, "if(state.phase!=='showcase')presentGameplayAppearance();",
        "if(enemyLabDiagnostics)enemyLabBeginDraw();\n if(state.phase!=='showcase')presentGameplayAppearance();",
    )
    engine = one_replace(
        engine, "  soldier(x+off.x+dx+vd.x*lunge,stationY",
        "  if(enemyLabDiagnostics)enemyLabRememberRoot('ally',s,i,gx+vd.x*lunge,gz+vd.z*lunge,individual);\n"
        "  soldier(x+off.x+dx+vd.x*lunge,stationY",
    )
    engine = one_replace(
        engine, "  soldier(x+off.x+vd.x*shift,y,",
        "  if(enemyLabDiagnostics)enemyLabRememberRoot('ally',s,'hero',s.x+off.x+vd.x*shift,s.z+off.z+vd.z*shift);\n"
        "  soldier(x+off.x+vd.x*shift,y,",
    )
    engine = one_replace(
        engine, " soldier(x+dir.x*lunge,y-.85*tileCompressionAt",
        " if(enemyLabDiagnostics)enemyLabRememberRoot('enemy',e,0,e.x+dir.x*lunge,e.z+dir.z*lunge);\n"
        " soldier(x+dir.x*lunge,y-.85*tileCompressionAt",
    )
    engine = one_replace(
        engine, " if(state.training&&e.trainingPatrol){trainingStepPatrolEnemy(e,dt);continue;}",
        " if(state.training&&enemyLabStepParityMarch(e,dt))continue;\n"
        " if(state.training&&e.trainingPatrol){trainingStepPatrolEnemy(e,dt);continue;}",
    )
    engine = one_replace(
        engine, " const meleeRange=1.1;",
        " const meleeRange=state.training&&enemyVisualProfiles[e.kind]?enemyLabMeleeReach:1.1;",
    )
    engine = one_replace(
        engine, " if(guarding&&!attacker){e.route=[];",
        " if(guarding&&!attacker){\n"
        "  if(enemyLabDiagnostics)enemyLabObserveGuard(e,meleeRange);\n"
        "  e.route=[];",
    )
    engine = one_replace(
        engine, " const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});if(!t){e.route=[];continue;}const d=dist(e,t);",
        " const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});\n"
        " if(!t){if(enemyLabDiagnostics)observeEnemyOccupationTarget(e,null,Infinity,meleeRange,'invalid');e.route=[];continue;}\n"
        " const d=dist(e,t);"
        "\n if(!t.beacon)observeEnemyOccupationTarget(e,t,d,meleeRange);",
    )
    engine = one_replace(
        engine, "   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}",
        "   if(!t.beacon)recordEnemyOccupationStrike(e,t);\n   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}",
    )
    engine = one_replace(
        engine, "if(guest)updateGuestPresentation(dt);else update(dt,frameDelta);",
        """if(guest)updateGuestPresentation(dt);else update(dt,frameDelta);
  const poseStarted=capture?performance.now():0;
  updateEnemyOccupation();
  if(capture)capture.add('enemyVisualController',performance.now()-poseStarted);""",
    )
    models = {}
    for archetype in ("Swift", "Wisp", "Brute"):
        asset = LAB / "assets" / f"Veilwards_{archetype}_RigidSections.glb"
        models[f"meshy-{archetype.lower()}"] = prepare_model(
            asset, asset.with_suffix(".json"), attach_sword=archetype == "Wisp", indexed=True,
        )
    experiment = "const enemyVisualExternalAssets=" + json.dumps(models, separators=(",", ":")) + ";\n"
    experiment += "\n".join((LAB / part).read_text(encoding="utf-8") for part in (
        "enemy_contact.part", "enemy_visual.part", "enemy_occupation.part", "enemy_laboratory.part", "enemy_parity.part", "enemy_laboratory_checks.part",
    ))
    engine = one_replace(
        engine, "scheduleFrame();\n})();",
        experiment + "\nstartEnemyLaboratory();\nif(!enemyLabTestMode)scheduleFrame();\n})();",
    )
    html = (source / "index.template.html").read_text(encoding="utf-8")
    css = (source / "styles.css").read_text(encoding="utf-8") + (LAB / "laboratory.css").read_text(encoding="utf-8")
    html = one_replace(html, "{{INLINE_CSS}}", css)
    html = one_replace(html, "<title>Veilwards — INT-ACT-I-01-P02 Combined Foundations (Experimental)</title>",
                       "<title>Veilwards — Enemy Visual Laboratory</title>")
    html = one_replace(html, '<div class="flowScreen" id="mainMenu">', '<div class="flowScreen" id="mainMenu" hidden inert>')
    html = one_replace(html, '<div id="trainingControls" class="trainingControls">',
                       '<div id="trainingControls" class="trainingControls">\n' + (LAB / "laboratory.html").read_text(encoding="utf-8"))
    engine = "const BENCHMARK_BUILD=" + json.dumps(revision, separators=(",", ":")) + ";\n" + engine
    script = ("<script>window.VEILWARDS_BUILD_MODE='solo';</script>\n"
              '<script type="module">\n' + engine + "\n</script>")
    html = one_replace(html, '<script type="module" src="game3d.mjs"></script>', script)
    license_text = (three_directory.parent / "LICENSE").read_text(encoding="utf-8")
    html = one_replace(html, "</body>", "<!-- Three.js 0.180.0 license\n" + license_text + "\n-->\n</body>")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(html.encode("utf-8"))
    print(f"Built {output} ({len(html.encode('utf-8')):,} bytes)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--three-build-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "dist" / ARTIFACT)
    args = parser.parse_args()
    build(args.three_build_dir, args.output)


if __name__ == "__main__":
    main()
