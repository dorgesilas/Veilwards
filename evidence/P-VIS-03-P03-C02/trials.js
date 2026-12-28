const releases=[],ledger=[],orders=[];
const pushEvent=pushCombatEvent;
pushCombatEvent=(...a)=>{ledger.push(JSON.stringify(a));return pushEvent(...a)};
if(typeof launchStreak==='function'){
 const emit=launchStreak;
 launchStreak=(p,b)=>{releases.push([b.shot.at,p.id%8,p.t,b.quick,b.shot.id]);emit(p,b)};
}
window.testRun=async ([mode,clock])=>{
 boot(mode==='ridge');if(mode==='pair'||mode==='trio'){unit.x=mode==='pair'?8:14;unit.z=8}tick(.04);
 releases.length=ledger.length=orders.length=0;
 const s=unit,e=state.enemies[0],a=[],cues=[],interrupt=[],positions=[],locks=[],isNew=typeof bowAlpha==='function';
 let seen,done=false,peak=0,rest=0,prior,ground=0,err=0;
 const order=(type,x,z)=>orders.push([state.time,type,miniatureOrder({type,x,z})]);
 if(['close','early','late','kill','long','loss','switch','fast'].includes(mode)){
  e.x=4.45;e.z=mode==='close'?5.62:7.5;
  if(mode==='kill')e.hp=1;
  if(mode==='fast')s.attackSpeedBonus=3;
  orders.push(attackDummy(e));
 }else if(mode==='pair'||mode==='trio'){
  const x=mode==='pair'?8:14;
  s.x=x;s.z=8;order('move',x+1,10);
 }else if(mode==='solo')orders.push(attackDummy(e));
 else order('move',4,mode==='ridge'?11:2);
 for(let i=0;state.time<(mode==='long'?25:mode==='fast'?9.02:9.4);i++){
  const g=individualVisuals.get(s.id);
  if(mode==='kill'&&seen){e.hp=0;e.retired=true;state.enemies=state.enemies.filter(x=>x!==e)}
  if(!done&&seen&&state.time-seen.at>=({early:.08,late:.32,switch:.18,loss:.14}[mode]??Infinity)-1e-6){
   done=true;
   if(mode==='loss'){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('50')}
   else if(mode==='switch')orders.push(attackDummy(state.enemies[1]));
   else{
    if(isNew)for(const m of g.members.values())interrupt.push([m.slot,bowProgress(m.bow,state.time),m.bow.pending,state.time]);
    order('move',4,2);order('move',4,1);
   }
  }
  if(mode==='march'&&i===40)order('move',4,6);
  tick(clock[i%clock.length]/1000);
  const v=individualVisuals.get(s.id);
  const cue=occupationAttacks.get(s.id)?.main;
  if(cue&&cue!==seen){seen=cue;cues.push([cue.at,s.soldiers,cue.target.id])}
  if(isNew){
   const fresh=bowOrders.get(s);
   if(fresh&&fresh.at!==cues.at(-1)?.[0])cues.push([fresh.at,s.soldiers,fresh.id]);
   const n=nextFlight;tick(0);if(n!==nextFlight)throw Error('duplicate redraw');
   const xy=[];
   for(const m of v.members.values()){
    peak=Math.max(peak,Math.hypot(m.off.x,m.off.z));
    xy.push(m.off.x,m.off.z);
    const p=miniatureHistory.get(s.id*8+m.slot);
    if(p.ground<-.001||p.leftLift<0||p.rightLift<0)ground++;
   }
   if(i>180&&prior)rest=Math.max(rest,...xy.map((x,j)=>Math.abs(x-prior[j])));
   prior=xy;
   if(i%20===0)locks.push(Array.from(v.members.values(),m=>m.guardTarget?.id));
   if(miniKits.archer.body.count!==s.soldiers||bowWood.count!==4*s.soldiers)throw Error('count');
   const mat=new THREE.Matrix4(),u=new THREE.Vector3(),w=new THREE.Vector3();
   function point(batch,k,h,q){batch.getMatrixAt(k,mat);return q.set(0,h,0).applyMatrix4(mat)}
   for(let j=0;j<s.soldiers;j++)for(let side=0;side<2;side++){
    const k=4*j+side*2;
    err=Math.max(err,point(bowWood,k,.5,u).distanceTo(point(bowWood,k+1,-.5,w)),
     point(bowWood,k+1,.5,u).distanceTo(point(bowCord,k/2,-.5,w)),
     point(bowCord,k/2,.5,u).distanceTo(point(miniSleeves,40+j*4+3,1,w)),
     point(bowWood,k,-.5,u).distanceTo(point(miniSleeves,40+j*4+1,1,w)));
   }
  }
  a.push(JSON.stringify([state,seed,paths,net.slot,orders,ledger.splice(0)]));
 }
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(a.join('\n')))));
 return {now:state.time,hp:e?.hp,hash,orders,cues,interrupt,releases,peak,rest,ground,err,locks,paths};
}
