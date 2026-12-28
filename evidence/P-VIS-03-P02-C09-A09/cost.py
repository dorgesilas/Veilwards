from check import *
extra="""
window.bench=()=>{
 rng=51;resetMiniatures(false,true);
 $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
 trainingPlacementArmed=true;
 for(const x of [5,7,9,11])for(const z of [3,7])trainingSpawnAt(x,z);
 trainingPlacementArmed=false;
 const nearby=occupationNeighborGrid,watch=typeof guardObservable==='function'?guardObservable:null;
 let visits=0,lookups=0,grids=0;
 if(watch)guardObservable=(...args)=>{visits++;return watch(...args)};
 occupationNeighborGrid=()=>{grids++;return nearby()};
 const durations=[],calls=[],frames=[],heap=performance.memory?.usedJSHeapSize;
 for(let i=0;i<120;i++){
  if(i%8===0)for(const e of state.enemies)e.z+=i%16===0?7:-7;
  miniatureStep(.04);
  const start=performance.now();
  beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();prepareIndividualVisuals(state.time);
  for(const s of state.squads)drawSquad(s,state.time);
  durations.push(performance.now()-start);
  if(i%15===0){
   const a=performance.now();render();
   const gl=renderer.getContext();
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   frames.push(performance.now()-a);calls.push(renderer.info.render.calls);
  }
 }
 return {durations,calls,frames,visits,grids,heapDelta:performance.memory?.usedJSHeapSize-heap};
};
"""
import statistics
with sync_playwright() as pw:
 b=launch(pw)
 print(b.version)
 for f in [A,next(Path('dist').glob('*'+('Adaptive' if sys.argv[1]=='CP2' else sys.argv[1])+'*html'))]:
  p=page(b,f,extra)
  m=p.evaluate('bench')
  print(f.name, 'median viewer ms',statistics.median(m.pop('durations')[10:]),'median frame ms',statistics.median(m['frames'][1:]),m,flush=True)
  p.close()
