"""Paired Training draws with GPU readback and counts of existing planning calls."""
import json,statistics
from run import lab,old,current,OUT,sync_playwright

instrument="""
const counters=[0,0,0];
const grid=occupationNeighborGrid,plan=planOccupation,match=assignCoordinatedStations;
occupationNeighborGrid=()=>{counters[0]++;return grid()};
planOccupation=(...a)=>{counters[1]++;return plan(...a)};
assignCoordinatedStations=(...a)=>{counters[2]++;return match(...a)};
function bench(count,setup,warm,command){
 chosenRole='vanguard';resetMiniatures();
 if(count===5){state.squads.pop();reconcileViewerControls();clearNavSpatialGrid()}
 const both=cmd=>{for(const s of state.squads){chosenRole=s.type;eval(cmd)}};
 const gl=renderer.getContext(),pixel=new Uint8Array(4),out=[];
 Object.assign(cameraRig,{x:-.5,z:-.6,yaw:.15,span:16.6});
 render();eval(setup);
 for(let i=0;i<warm;i++){miniatureStep(.04);prepareIndividualVisuals(state.time)}
 eval(command);
 for(let i=-2;i<12;i++){
  counters.fill(0);
  const a=performance.now();miniatureStep(.04);
  const b=performance.now();render();
  const c=performance.now();
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const d=performance.now(),{calls,triangles}=renderer.info.render;
  if(i>=0)out.push([b-a,c-b,d-a,calls,triangles,[...counters],state.time,
    ...state.squads.map(s=>[s.x,s.z,s.hitCount,s.moveVelocity,s.turnProgress])]);
 }
 return out;
}
"""
march="both('marchTo(11)')"
jobs=dict(idle=['',12,''],march=[march,12,''],pivot=[march,38,"both('marchTo(2)')"],
          fighting=["placeTargets();"+march,33,''],
          congestion=["placeTargets();both('marchTo(7)')",65,"both('marchTo(3)')"])
data={}
with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    data['browser']=lab.browser.version
    for n in [5,10]:
        builds=[('before',old),('after',current())]
        for build,html in builds if n==5 else reversed(builds):
            page,js=lab.open_page(html,(640,360),script=instrument)
            data['gpu']=js("(()=>{const g=renderer.getContext();return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()")
            data['dpr']=js('renderer.getPixelRatio()')
            for name,params in jobs.items():
                key=f'{n}-{name}'
                rows=js('bench(...'+json.dumps([n,*params])+')')
                pair=data.setdefault(key,{})
                pair[build]=rows
                print(key,build,'medians',*[round(statistics.median(col),3) for col in list(zip(*rows))[:5]],'counts',list(map(sum,zip(*(r[5] for r in rows)))),flush=True)
                if len(pair)==2:
                    assert [r[6:] for r in pair['before']]==[r[6:] for r in pair['after']]
            page.close()
    assert not lab.errors,lab.errors
    lab.browser.close()
(OUT/'performance.json').write_text(json.dumps(data,indent=1))
