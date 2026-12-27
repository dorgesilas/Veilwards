"""Two live Training Alphas, render submission and synchronous one-pixel readback."""
from trial import *
import statistics
bench=seed+base.script()+Path(__file__).with_name('extra.js').read_text()+"""
function profile05(job){
 rng=51;chosenRole='vanguard';resetMiniatures();
 const [s,b]=state.squads;
 const go=(u,x,z)=>applyAction(u.id,{type:'move',x,z},0);
 if(job==='fight')placeTargets();
 if(job==='traffic'){
  dummy(8,8);go(s,8,8);go(b,8,8);
 }else{go(s,7,11);go(b,10,11);}
 const gl=renderer.getContext(),pixel=new Uint8Array(4),frames=[];
 Object.assign(cameraRig,{x:-.5,z:-.6,yaw:.15,span:16.6});
 render();
 const warm=job==='fight'?31:job==='traffic'?72:28;
 for(let i=0;i<warm;i++){miniatureStep(.04);prepareIndividualVisuals(state.time)}
 if(job==='turn'){go(s,4,9);go(b,7,9)}
 resetNavTelemetry();
 for(let i=0;i<12;i++){
  Object.assign(stats05,{grid:0,checks:0,steps:0,blocked:0,slides:0});
  const t=performance.now();miniatureStep(.04);
  const a=performance.now();render();const c=performance.now();
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const d=performance.now(),{calls,triangles}=renderer.info.render;
  frames.push([a-t,c-a,d-t,calls,triangles,{...stats05},state.squads.map(u=>[u.x,u.z,u.hitCount,u.navOccupancyMult]),{...renderer.info.memory}]);
 }
 return {frames,queries:navTelemetry.occupancyQueries,repaths:navTelemetry.controlledRepaths,
  backend:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)};
}
"""
with browser() as br:
    results={'browser':br.version}
    pages=[lab.open_page(src,(480,320),script=bench) for src in (old,new)]
    for j,key in enumerate(['turn','fight','traffic']):
        results[key]={}
        for i in ([0,1] if j!=1 else [1,0]):
            obj=pages[i][1]('profile05("'+key+'")')
            results[key]['AB'[i]]=obj
            print(key,i,[round(statistics.median(v),3) for v in list(zip(*obj['frames']))[:5]],flush=True)
            (out/'profile.json').write_text(json.dumps(results,indent=1))
    for page,_ in pages:page.close()
