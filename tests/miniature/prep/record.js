// Harness only. Compare the complete serialized state, including the ledger,
// plus transient event, collision and marcher data outside state.
let events=[],physical=[];
const oldPush=pushCombatEvent,oldResolve=navResolvePhysicalStep;
pushCombatEvent=(...args)=>{
 events.push(JSON.stringify(args));return oldPush(...args);
};
navResolvePhysicalStep=(s,...args)=>{
 const r=oldResolve(s,...args);
 physical.push([s.id,...args,r.x,r.z,r.blocked,r.slid,r.moved]);return r;
};
function canonical(){
 const row=JSON.stringify([rng,net.mode,net.slot,state,events,physical,
  state.squads.map(s=>[momentumHistory.get(s),effectiveMarchMaxSpeed(s)])],
  (k,v)=>v instanceof Map?['map',...v]:v instanceof Set?['set',...v]:
   typeof v==='number'&&!Number.isFinite(v)?String(v):v===undefined?'#undefined':v);
 events=[];physical=[];return row;
}
const originalTrace=trace;
trace=cmd=>{
 const r=originalTrace(cmd),s=liveRole(chosenRole),g=individualVisuals.get(s.id);
 r.auth=canonical();
 r.at=g.pivotAt;
 for(const m of r.members){
  const h=miniatureHistory.get(s.id*8+m.id);
  m.boots=[0,1].map(i=>read(miniBoots,(s.id?state.squads[0].soldiers:0)*2+m.id*2+i).slice(12,15));
  if(h.pivoting)m.pivot=[h.startStep,h.plantSide,h.plantWeight,h.returning,h.fromYaw];
 }
 return r;
};
async function pack(rows){
 const blob=new Blob([JSON.stringify(rows)]);
 const data=await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 let raw='';
 for(let i=0;i<data.byteLength;i+=32768)raw+=String.fromCharCode(...new Uint8Array(data.slice(i,i+32768)));
 return btoa(raw);
}
