#!/usr/bin/env python3
"""Measure a built Veilwards checkout in Chromium. Optional dependency: Playwright."""
import argparse
import json
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright


ORIGIN = "http://localhost:7364/"
THREE = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/"
SELECTIVE = "figure-sphere-receivers-off"
SCRIPTED_RAF = """() => {
 const pending = new Map();
 let sequence = 0;
 window.requestAnimationFrame = callback => {pending.set(++sequence, callback); return sequence;};
 window.cancelAnimationFrame = id => pending.delete(id);
 window.opt03Step = t => {
  const callbacks = [...pending.values()];
  pending.clear();
  for (const callback of callbacks) callback(t);
 };
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dist", type=Path)
    parser.add_argument("--chromium", default=shutil.which("chromium"))
    parser.add_argument("--three-dir", type=Path, help="Offline cache of unmodified three.module.js and three.core.js")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--scripted-only", action="store_true", help="Run the injected callback and recovery checks only")
    mode.add_argument("--native-workload", choices=("light-off", "heavy-full", "heavy-selective"),
                      help="Repeat a single native callback workload without scripted checks")
    mode.add_argument("--matched-baseline", type=Path, help="Alternate a frozen 200-figure workload against this baseline dist")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    output = {"native": {}, "scripted": {}, "receiverRestoration": None}

    def serve(route, dist):
        url = route.request.url
        if url.startswith(ORIGIN):
            path = dist / url.removeprefix(ORIGIN).partition("?")[0]
            if path.is_file():
                return route.fulfill(path=path, content_type="text/javascript" if path.suffix == ".mjs" else "text/html")
        if url.startswith(THREE):
            if not args.three_dir:
                return route.continue_()
            return route.fulfill(path=args.three_dir / url.removeprefix(THREE), content_type="text/javascript",
                                 headers={"Access-Control-Allow-Origin": "*"})
        route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True,
                                              args=["--enable-unsafe-swiftshader"])
        output["chromium"] = browser.version

        def open_game(scripted=False, dist=args.dist):
            context = browser.new_context(viewport={"width": 540, "height": 350}, device_scale_factor=1)
            context.route("**/*", lambda route: serve(route, dist))
            if scripted:
                context.add_init_script(f"({SCRIPTED_RAF})()")
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(ORIGIN + "index.html")
            page.wait_for_function("!!window.__VEILWARDS_DEV__?.benchmark", polling=100)
            return context, page, errors

        if args.matched_baseline:
            output["matched"] = []
            for label, dist in [("baseline", args.matched_baseline), ("candidate", args.dist),
                                ("candidate", args.dist), ("baseline", args.matched_baseline)]:
                context, page, errors = open_game(scripted=True, dist=dist)
                result = page.evaluate("""() => {
                  const dev=__VEILWARDS_DEV__, r=dev.rendererInstance;
                  Math.random=()=>.5;
                  dev.benchmark.start({scenario:'training-200-active',shadows:'on',renderVariant:'figure-sphere-receivers-off'});
                  let t=performance.now()+100;
                  const step=()=>opt03Step(t+=50);
                  for(let i=0;i<6;i++)step();
                  document.getElementById('pauseBtn').click();
                  const time=dev.read().time, hits=dev.read().squads.reduce((n,u)=>n+(u.hitCount||0),0);
                  dev.benchmark.stop();
                  dev.setReceiverPolicy(true);
                  step();
                  const calls=[],ms=[];
                  const original=r.render;
                  r.render=function(scene,camera){
                   if(scene!==dev.scene)return original.call(this,scene,camera);
                   const start=performance.now();
                   const value=original.call(this,scene,camera);
                   ms.push(performance.now()-start);
                   return value;
                  };
                  for(let i=0;i<10;i++){step();calls.push(r.info.render.calls);}
                  return {calls,ms,time,hits,finalTime:dev.read().time};
                }""")
                assert result["time"] == result["finalTime"] and result["hits"] > 0
                assert len(result["ms"]) == 10 and not errors, errors
                output["matched"].append({"build": label, **result})
                print("matched", label, result, flush=True)
                context.close()
            assert len({(run["time"], run["hits"], tuple(run["calls"])) for run in output["matched"]}) == 1
            browser.close()
            args.output.write_text(json.dumps(output, separators=(",", ":")) + "\n")
            return

        native_cases = {
            "light-off": {"scenario": "training-50-idle", "shadows": "off"},
            "heavy-full": {"scenario": "training-200-active", "shadows": "on"},
            "heavy-selective": {"scenario": "training-200-active", "shadows": "on", "renderVariant": SELECTIVE},
        }
        for label, options in (() if args.scripted_only else native_cases.items()):
            if args.native_workload and label != args.native_workload:
                continue
            context, page, errors = open_game()
            page.evaluate("options => __VEILWARDS_DEV__.benchmark.start(options)", options)
            page.wait_for_function("() => __VEILWARDS_DEV__.benchmark.status().phase==='capture'", timeout=45000)
            page.wait_for_timeout(6000)
            page.evaluate("() => __VEILWARDS_DEV__.benchmark.stop()")
            report = json.loads(page.evaluate("() => __VEILWARDS_DEV__.benchmark.exportJson()"))
            sample = report["captures"][0]
            assert sample["gameRenderSubmissions"]["events"] > 0
            assert not sample["changedConditions"] and not errors, (label, sample["changedConditions"], errors)
            output["native"][label] = report
            print(label, sample["animationCallbacks"]["hz"], sample["gameRenderSubmissions"]["hz"],
                  sample["cpuWallMs"]["threeSubmission"]["mean"], sample["gpu"]["executionMs"], flush=True)
            context.close()

        if args.native_workload:
            browser.close()
            args.output.write_text(json.dumps(output, separators=(",", ":")) + "\n")
            return

        for hz in (75, 144):
            context, page, errors = open_game(scripted=True)
            result = page.evaluate("""hz => {
              const dev=__VEILWARDS_DEV__, r=dev.rendererInstance;
              dev.benchmark.start({scenario:'training-50-idle',shadows:'off'});
              document.getElementById('pauseBtn').click();
              const start=performance.now()+1000;
              const cameraPositions=[];
              const original=r.render;
              r.render=function(scene,camera){
               if(scene===dev.scene)cameraPositions.push(camera.position.toArray());
               return original.call(this,scene,camera);
              };
              opt03Step(start);
              document.getElementById('cameraRotate').click();
              const submitted=[];
              for(let index=1;index<=24;index++){
               const t=start+1000*index/hz, previous=r.info.render.frame;
               opt03Step(t);
               if(r.info.render.frame!==previous)submitted.push(index);
              }
              const position=dev.read().time;
              dev.benchmark.stop();
              return {callbacks:24,submitted,simulationTime:position,
               rotatedOnFirstSubmission:cameraPositions[1].some((v,i)=>v!==cameraPositions[0][i]),
               inputToSubmissionMs:1000*submitted[0]/hz};
            }""", hz)
            assert result["simulationTime"] == 0 and result["rotatedOnFirstSubmission"] and not errors, errors
            output["scripted"][str(hz)] = result
            print("scripted", hz, result, flush=True)
            context.close()

        context, page, errors = open_game(scripted=True)
        result = page.evaluate("""() => {
          const dev=__VEILWARDS_DEV__, r=dev.rendererInstance;
          dev.benchmark.start({scenario:'training-50-idle',shadows:'on',renderVariant:'reference'});
          document.getElementById('pauseBtn').click();
          let t=performance.now()+100;
          const draw=()=>{opt03Step(t+=34);return {calls:r.info.render.calls,frame:r.info.render.frame,policy:dev.receiverPolicy()}};
          dev.setReceiverPolicy(true);
          const reference=draw();
          dev.benchmark.stop();
          const restored=draw();
          dev.setReceiverPolicy(false);
          const full=draw();
          dev.setReceiverPolicy(true);
          const fast=draw();
          const original=r.render;
          dev.benchmark.start({scenario:'training-50-idle',shadows:'on',renderVariant:'figure-sphere-receivers-off'});
          document.getElementById('pauseBtn').click();
          r.render=function(){this.render=original;throw Error('OPT-03A injected render failure');};
          let raised=false;
          try{draw();}catch(error){raised=error.message==='OPT-03A injected render failure';}
          const interrupted=dev.benchmark.status().phase;
          const recovered=draw();
          return {reference,restored,full,fast,raised,interrupted,recovered};
        }""")
        assert not errors, errors
        assert result["reference"]["calls"] == result["full"]["calls"]
        assert result["restored"]["calls"] == result["fast"]["calls"] == result["recovered"]["calls"]
        assert result["fast"]["calls"] < result["reference"]["calls"]
        assert all(result[name]["frame"] == result["reference"]["frame"]+offset for name,offset in
                   [("restored",3),("full",6),("fast",9),("recovered",12)])
        assert result["raised"] and result["interrupted"] == "diagnostic-failed"
        output["receiverRestoration"] = result
        print("Sphere Fast/Full and interrupted outline recovery", result, flush=True)
        context.close()
        browser.close()

    args.output.write_text(json.dumps(output, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
