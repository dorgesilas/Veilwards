// Audit suppression independently of counters, including partial line sequences.
const originalGate=personalRange;
let deniedLines=0;
personalRange=(s,m,a,p)=>{
 const ok=originalGate(s,m,a,p);
 const x=p?p.x+MAP_CENTER.x:s.x+(m.anchored?m.anchorX:m.off.x);
 const z=p?p.z+(H-1)/2:s.z+(m.anchored?m.anchorZ:m.off.z);
 if(ok!==((x-a.x)**2+(z-a.z)**2<=(.8*s.range)**2))throw Error('threshold');
 if(!ok&&s.type==='healer')deniedLines+=p?1:3;
 return ok;
};
