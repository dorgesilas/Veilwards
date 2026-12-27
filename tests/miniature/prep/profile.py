"""Browser timing, including forced GPU completion and separate allocation sampling."""
from capture import *
from statistics import median,quantiles
bench=seed+base.script()+"""
const prepare=prepareIndividualVisuals,unitDraw=drawSquad;
let viewer=0;
prepareIndividualVisuals=(...args)=>{const t=performance.now();prepare(...args);viewer+=performance.now()-t};
drawSquad=(...args)=>{const t=performance.now();unitDraw(...args);viewer+=performance.now()-t};
function job(name,n,submit){
 rng=51;chosenRole='vanguard';resetMiniatures();
 const [a,b]=state.squads;
 const go=(s,x,z)=>applyAction(s.id,{type:'move',x,z},0);
 if(name==='fight')placeTargets();
 if(name==='traffic'){
  dummy(8,8);
  for(const s of state.squads)go(s,8,8);
 }else if(name!=='idle'){go(a,7,11);go(b,10,11);}
 const gl=renderer.getContext(),pixel=new Uint8Array(4),frames=[];
 Object.assign(cameraRig,{x:-.5,z:-.6,yaw:.15,span:16.6});
 function tick(){
  beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();
  prepareIndividualVisuals(state.time);for(const s of state.squads)drawSquad(s,state.time);
 }
 for(let i=0;i<(name==='traffic'?60:38);i++){miniatureStep(.04);tick()}
 if(name==='reverse'){go(a,7,2);go(b,10,2)}
 if(submit){render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);}
 for(let i=0;i<n;i++){
  viewer=0;const start=performance.now();miniatureStep(.04);
  if(submit){render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);}else tick();
  const total=performance.now()-start,{calls,triangles}=renderer.info.render;
  frames.push([viewer,total,calls,triangles,renderer.info.memory.geometries,renderer.info.memory.textures]);
 }
 return frames;
}
"""
with browser() as browser6:
    pages=[lab.open_page(src,(320,240),script=bench) for src in (A,B)]
    report={'chromium':browser6.version,'backend':pages[0][1]("renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)")}
    for name in ['reverse','idle','fight','traffic']:
        sets=report[name]=[[],[]]
        for i in (0,1,1,0):
            frames=pages[i][1](f"job('{name}',16,true)")
            sets[i]+=frames
            print(name,i,'median/p95',[(round(median(x),3),round(quantiles(x,n=20,method='inclusive')[18],3)) for x in list(zip(*frames))[:4]],flush=True)
            (out/'profile.json').write_text(json.dumps(report))
        assert [r[2:] for r in sets[0]]==[r[2:] for r in sets[1]]
    for i,(p,js) in enumerate(pages):
        session=p.context.new_cdp_session(p)
        session.send('HeapProfiler.startSampling',dict(samplingInterval=256,includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
        js("for(let i=0;i<6;i++)job('reverse',20,false);true")
        profile=session.send('HeapProfiler.stopSampling')['profile']
        def collect(node):
            yield node['callFrame']['functionName'],node['selfSize']
            for child in node['children']:yield from collect(child)
        sizes=list(collect(profile['head']))
        print('sampled bytes',i,sum(s for _,s in sizes),'C06 self',sum(s for name,s in sizes if name in ('turningStep','pivotRoom','observePlant')),flush=True)
        (out/('heap'+'AB'[i]+'.json.gz')).write_bytes(gzip.compress(json.dumps(profile).encode(),mtime=0))
        p.close()
