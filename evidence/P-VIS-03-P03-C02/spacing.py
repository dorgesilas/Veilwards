from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 for ref in (True,False):
  p=page(b,ref,(here/'drill.js').read_text())
  print(ref,p.evaluate('run',"""(()=>{
   init(['crowd','archer']);
   let samples=[];
   for(let i=0;i<100;i++){
    const r=advance(i,.04);
    const f=liveRole('lancer');
    const gaps=r.slice(4).flatMap(m=>Array.from(individualVisuals.get(f.id).members.values(),a=>{
     const v=miniatureHistory.get(f.id*8+a.slot);
     return Math.hypot(v.x+MAP_CENTER.x-m[0],v.z+(H-1)/2-m[1])
    }));
    if(i%10===0)samples.push(Math.min(...gaps))
   }
   return samples;
  })()"""))
  p.close()
