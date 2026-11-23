#!/usr/bin/env python3
"""Measure a built Veilwards checkout in Chromium. Optional dependency: Playwright."""
import argparse
import json
import shutil
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright


ORIGIN = "http://localhost:7364/"
THREE = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/"
SELECTIVE = "figure-sphere-receivers-off"
SCRIPTED_RAF = """() => {
 const pending = new Map();
 const nativeRequest = window.requestAnimationFrame.bind(window);
 const nativeCancel = window.cancelAnimationFrame.bind(window);
 let sequence = 0;
 window.requestAnimationFrame = callback => {pending.set(++sequence, callback); return sequence;};
 window.cancelAnimationFrame = id => pending.delete(id);
 window.opt03Step = t => {
  const callbacks = [...pending.values()];
  pending.clear();
  for (const callback of callbacks) callback(t);
 };
 window.opt03Resume = () => {
  let capture = null;
  window.opt03Capture = ms => new Promise(resolve => {capture={ms,resolve,rows:[]};});
  window.cancelAnimationFrame = nativeCancel;
  window.requestAnimationFrame = callback => nativeRequest(t => {
   if (!capture) return callback(t);
   const info=__VEILWARDS_DEV__.rendererInstance.info.render;
   const entry=performance.now(), prior=info.frame;
   callback(t);
   const exit=performance.now();
   capture.rows.push({entry,exit,rendered:info.frame!==prior,calls:info.calls});
   if(entry-capture.rows[0].entry>=capture.ms){
    const finished=capture;capture=null;finished.resolve(finished.rows);
   }
  });
  for (const callback of pending.values()) window.requestAnimationFrame(callback);
  pending.clear();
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
    mode.add_argument("--native-comparison", type=Path, nargs=2, metavar=("BASELINE", "REJECTED"),
                      help="Compare native callbacks on the same frozen scene against both pinned builds")
    mode.add_argument("--audit-trace-comparison", type=Path, metavar="REJECTED",
                      help="Replay the independent 91.1 Hz trace in the current and rejected WebGL builds")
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
                                              args=["--use-gl=angle", "--use-angle=swiftshader",
                                                    "--enable-unsafe-swiftshader"])
        output["chromium"] = browser.version

        def open_game(scripted=False, dist=args.dist):
            context = browser.new_context(viewport={"width": 540, "height": 350}, device_scale_factor=1)
            context.route("**/*", lambda route: serve(route, dist))
            if scripted:
                context.add_init_script(f"({SCRIPTED_RAF})()")
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(ORIGIN + "index.html", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function("!!window.__VEILWARDS_DEV__?.benchmark", polling=100)
            return context, page, errors

        if args.audit_trace_comparison:
            for label, dist in [("rejected", args.audit_trace_comparison), ("candidate", args.dist)]:
                context, page, errors = open_game(scripted=True, dist=dist)
                page.set_viewport_size({"width": 320, "height": 180})
                result = page.evaluate("""() => {
                 const dev=__VEILWARDS_DEV__, r=dev.rendererInstance, gl=r.getContext();
                 document.getElementById('startTraining').click();
                 document.getElementById('pauseBtn').click();
                 dev.setShadows(false);
                 const submitted=[],start=performance.now()+100;
                 let t=start;
                 for(let i=0;t-start<4000;i++){
                  t+=1000/91.1+.26*Math.sin(2*Math.PI*i/64);
                  const before=r.info.render.frame;
                  opt03Step(t);
                  if(r.info.render.frame!==before)submitted.push({i,t:t-start});
                 }
                 return {submitted,elapsedMs:t-start,webgl2:gl instanceof WebGL2RenderingContext,glError:gl.getError()};
                }""")
                assert result["webgl2"] and not result["glError"] and not errors, (label, result, errors)
                samples = result["submitted"]
                hops = [after["i"] - before["i"] for before, after in zip(samples, samples[1:])]
                hop_changes = sum(before != after for before, after in zip(hops, hops[1:]))
                assert (set(hops) == {2} if label == "candidate" else hop_changes > 1), (label, hop_changes, hops)
                result["callbackStrideChanges"] = hop_changes
                result["renderHz"] = len(samples) * 1000 / result["elapsedMs"]
                output["scripted"][label] = result
                print(label, len(samples), "submissions,", hop_changes, "callback-stride changes", flush=True)
                context.close()
            browser.close()
            args.output.write_text(json.dumps(output, separators=(",", ":")) + "\n")
            return

        if args.native_comparison:
            baseline, rejected = args.native_comparison
            builds = [("baseline", baseline), ("rejected", rejected), ("corrected", args.dist)]
            output["nativeFrozen"] = []
            for label, dist in builds + builds[::-1]:
                context, page, errors = open_game(scripted=True, dist=dist)
                setup = page.evaluate("""() => {
                  const dev=__VEILWARDS_DEV__, gl=dev.rendererInstance.getContext();
                  Math.random=()=>.5;
                  dev.benchmark.start({scenario:'training-200-active',shadows:'on',renderVariant:'figure-sphere-receivers-off'});
                  let t=performance.now()+100;
                  for(let i=0;i<6;i++)opt03Step(t+=50);
                  document.getElementById('pauseBtn').click();
                  dev.benchmark.stop();dev.setReceiverPolicy(true);
                  opt03Step(t+=50);
                  const debug=gl.getExtension('WEBGL_debug_renderer_info');
                  return {time:dev.read().time,hits:dev.read().squads.reduce((n,u)=>n+(u.hitCount||0),0),
                   webgl2:gl instanceof WebGL2RenderingContext,
                   renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
                   gpuTimer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')};
                }""")
                page.evaluate("() => opt03Resume()")
                page.wait_for_timeout(5000)
                rows = page.evaluate("() => opt03Capture(6500)")
                assert len(rows) >= 8 and all(row["rendered"] and row["calls"] == 7777 for row in rows), (label, rows)
                assert setup["webgl2"] and setup["hits"] == 38 and not errors, (label, setup, errors)
                assert page.evaluate("() => __VEILWARDS_DEV__.read().time") == setup["time"]
                pairs = list(zip(rows, rows[1:]))
                summary = {
                    "callbackHz": 1000 * len(pairs) / (rows[-1]["entry"] - rows[0]["entry"]),
                    "callbackIntervalMedianMs": median(b["entry"] - a["entry"] for a, b in pairs),
                    "wholeCallbackMedianMs": median(row["exit"] - row["entry"] for row in rows),
                    "betweenCallbacksMedianMs": median(b["entry"] - a["exit"] for a, b in pairs),
                }
                output["nativeFrozen"].append({"build": label, "setup": setup, "summary": summary, "rows": rows})
                print("native frozen", label, summary, setup, flush=True)
                context.close()
            assert len({run["setup"]["time"] for run in output["nativeFrozen"]}) == 1
            browser.close()
            args.output.write_text(json.dumps(output, separators=(",", ":")) + "\n")
            return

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

        for label, intervals, windows in [
            *((str(hz), [1000 / hz], 0) for hz in (60, 75, 90, 94, 95, 100, 120, 144)),
            ("alternating94", [1000 / 94 + offset for offset in (-.15, .15)], 0),
            ("repeating94", [1000 / 94 + offset for offset in (-.18, .09, .09)], 0),
            ("transition94to95", [1000 / 94, 1000 / 95], 12),
            ("vrrNearBoundary", [8.4, 12.8, 9.4, 11.8, 10.4], 0),
        ]:
            context, page, errors = open_game(scripted=True)
            result = page.evaluate("""([intervals,windows]) => {
              const dev=__VEILWARDS_DEV__, r=dev.rendererInstance;
              dev.benchmark.start({scenario:'training-50-idle',shadows:'off'});
              document.getElementById('pauseBtn').click();
              let t=performance.now()+100,warmup=0;
              const warm=()=>{opt03Step(t+=intervals[(windows?0:warmup)%intervals.length]);warmup++;};
              for(let i=0;i<48;i++)warm();
              const submissionMs=[],passes=[];
              const cameraPositions=[];
              const original=r.render;
              r.render=function(scene,camera){
               if(scene===dev.scene)cameraPositions.push(camera.position.toArray());
               return original.call(this,scene,camera);
              };
              // Send input just after a submission, from the same relative phase in each build.
              for(let i=0;cameraPositions.length===0&&i<12;i++)warm();
              const inputAt=t;
              document.getElementById('cameraRotate').click();
              const submitted=[];
              for(let index=0;index<24;index++){
               const interval=intervals[(windows?Math.floor(index/windows):warmup+index)%intervals.length];
               const previous=r.info.render.frame;
               opt03Step(t+=interval);
               if(r.info.render.frame!==previous){
                submitted.push(index+1);submissionMs.push(t-inputAt);passes.push(r.info.render.frame-previous);
               }
              }
              const position=dev.read().time;
              dev.benchmark.stop();
              return {callbacks:24,submitted,submissionMs,passes,simulationTime:position,
               rotatedOnFirstSubmission:cameraPositions[1].some((v,i)=>v!==cameraPositions[0][i]),
               inputToSubmissionMs:submissionMs[0]};
            }""", [intervals, windows])
            assert result["simulationTime"] == 0 and result["rotatedOnFirstSubmission"] and not errors, errors
            assert set(result["passes"]) == {3}, (label, result)
            output["scripted"][label] = result
            print("scripted", label, result["submitted"], result["inputToSubmissionMs"], flush=True)
            context.close()

        context, page, errors = open_game(scripted=True)
        result = page.evaluate("""() => {
          const dev=__VEILWARDS_DEV__, r=dev.rendererInstance;
          dev.benchmark.start({scenario:'training-50-idle',shadows:'on',renderVariant:'reference'});
          document.getElementById('pauseBtn').click();
          let t=performance.now()+100;
          const draw=()=>{opt03Step(t+=34);return {calls:r.info.render.calls,frame:r.info.render.frame,policy:dev.receiverPolicy()}};
          // Qualify this fixture's sparse clock before stepping single submissions.
          for(let i=0;i<9;i++)opt03Step(t+=34);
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
