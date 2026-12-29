const ok=(a,msg)=>{if(!a)throw Error(msg)};
const check=(msg,a)=>console.log(msg,JSON.stringify(a));
function fresh(){
 boot();enterRole('healer');unit=liveRole('healer');tick(0);return unit;
}
function walk(n){for(let i=0;i<n;i++){tick(.02);drawMiraLines(state.time,1);ink.length=0}}
const s=fresh(),friend=liveRole('vanguard'),bow=liveRole('archer');
for(const key of ['owner','archetype','kind','regimentHalf']){
 const v=key==='owner'?1:key==='kind'?'wisp':key==='regimentHalf'?1:'lone';
 if(key!=='regimentHalf')ok(!supportMarch({...s,[key]:v}),key);
 ok(!supportMarch({...bow,[key]:v}),key);
}
for(const mode of ['host','guest']){
 net.mode=mode;ok(!supportMarch(s)&&!supportMarch(bow),mode);
}
net.mode='solo';
for(const k of ['training','campaign','ended']){
 const old=state[k];state[k]=k!=='training';ok(!supportMarch(s)&&!supportMarch(bow),k);state[k]=old;
}
ok(supportMarch(s)&&supportMarch(bow)&&!momentumEligible(s)&&!momentumEligible(bow),'eligibility');
check('gate','pass');
const key=k=>{for(const f of handlers.keydown)f({key:k,code:'Digit'+k,target:document.body,preventDefault(){}})};
for(const [i,r] of Object.keys(lanes).entries()){
 key(String(i+1));ok(chosenRole===r&&selected===liveRole(r).id,r);
 if(i<3)ok(state.enemies.length===6&&!liveRole('healer'),'isolation');
}
const pointer=(pointerId,clientX)=>({target:panel,clientX,clientY:260,pointerId,pointerType:'touch'});
const before=paths,z=cameraRig.span;
panel.onpointerdown(pointer(1,310));panel.onpointerdown(pointer(2,460));
panel.onpointermove(pointer(2,560));panel.onpointerup(pointer(2,560));panel.onpointerup(pointer(1,310));
ok(paths===before&&cameraRig.span<z&&!liveRole('healer').route.length,'pinch');
const span=cameraRig.span;
panel.onwheel({preventDefault(){},deltaY:180});
ok(cameraRig.span>span,'wheel');
const prev=cameraRig.x;
panel.onpointerdown(pointer(3,350));panel.onpointermove(pointer(3,405));panel.onpointerup(pointer(3,405));
ok(cameraRig.x!==prev,'pan');
check('controls',[z,span,cameraRig.span,paths-before]);
for(const r of Object.keys(lanes).slice(0,3)){
 enterRole(r);for(const e of state.enemies)ok(attackDummy(e),'target '+r);
 controls[9].click();ok(!liveRole(r).route.length,'reset');
}
for(const mode of ['caster','death','duplicate','reset','zero','awareness','solo','formation','saturation']){
 const u=fresh(),a=liveRole('vanguard');
 if(mode==='zero'){
  const action=beginCombatAction(u,'skill',{source:'healer-basic'});
  ok(recordCombatHeal(action,a,21)===0,'zero');walk(26);
  ok(!miraStats.cues,'false');continue;
 }
 if(mode==='awareness'){
  u.heal=8;woundRole('vanguard');walk(55);
  const g=individualVisuals.get(u.id);
  ok(!miraStats.cues&&g.captain.watch===a&&g.captain.ready===1,'aware');
  const x=g.captain.heading;walk(90);ok(x===g.captain.heading,'oscillation');check(mode,x);continue;
 }
 if(mode==='formation'){
  for(const stance of ['spear','shield','balanced']){
   change(u.id,stance);walk(230);
   const g=individualVisuals.get(u.id);
   check(stance,[g.hero,g.banner.x,g.banner.z]);
   ok(Math.abs(g.hero.z-formationLayout(u).hero[1])<.001,'hero');
  }continue;
 }
 if(mode==='solo'){woundRole('healer','75');walk(52);ok(!u.soldiers&&miraStats.rises===3,'captain');}
 else{woundRole('vanguard');walk(12)}
 if(mode==='caster'){
  const z=u.z;
  ok(marchTo(10),'accepted');walk(1);ok(u.z>z,'immediate');
  walk(55);ok(miraStats.rises===15&&miraStats.falls===15&&miraStats.cues===1,'move through');
 }
 if(mode==='death'){
  enterArmyDBNO(a);walk(50);ok(miraStats.rises===15&&miraStats.falls===15,'death');
 }
 if(mode==='duplicate'){
  const id=state.combatLedger.events.find(e=>e.event==='heal').actionId;
  authorizeMira(u,{actorId:u.id,id,source:'healer-basic'},a,1,4);walk(50);
  ok(miraStats.duplicates===1&&miraStats.rises===15,'repeat');
 }
 if(mode==='reset'){
  resetMiniatures();walk(50);ok(!activeLines.length&&!miraStats.cues&&liveRole('healer')!==u&&liveRole('healer').id===u.id,'reuse');
 }
 if(mode==='saturation'){
  for(let j=0;j<410;j++){
   const b={shot:{x:8,z:5},jitter:.5};launchStreak({yaw:0,t:state.time,x:0,z:0,ground:0,bounce:0},b);
  }
  ok(bowFlights.length===400&&new Set(bowFlights).size===400&&miraStats.bowDrops===10,'saturation');
 }
 check(mode,miraStats);
}
// True basic plus Mend immediately after ordinary execution. Verify one
// segment pair per hand and the exact projected vertical convention.
{
 const u=fresh();woundRole('lancer');walk(1);
 const g=individualVisuals.get(u.id),hand=new THREE.Vector3(),matrix=new THREE.Matrix4();
 const geo=acolytes.geometry;geo.computeBoundingBox();
 const height=geo.boundingBox.max.y*.8;
 ok(Math.abs(height-acolyteHeight)<1e-6,'height');
 let maxSeam=0;const stage=[];
 const point=miraPoint;
 let rise=0,fall=0;
 miraPoint=(x,y,z,end)=>{
  if(!end){
   const f=activeLines.find(f=>!f.falling&&f.x===x&&f.z===z&&Math.abs(f.y+f.u*height-y)<1e-6||
    f.falling&&f.tx===x&&f.tz===z&&Math.abs(f.ty+(1-f.u)*height-y)<1e-6);
   ok(f,'vertical segment');if(f.falling)fall++;else rise++;
   ok(fxCtx.globalAlpha>0&&fxCtx.globalAlpha<=1,'opacity');
   if(!f.slot&&!f.index)stage.push([state.time,f.falling,y,fxCtx.globalAlpha]);
  }
  point(x,y,z,end);
 };
 for(let j=0;j<54;j++){
  walk(1);
  const first=miniSleeves.count-20;
  for(let i=0;i<5;i++){
   for(const side of [0,1]){
    const k=first+4*i+side*2;
    miniSleeves.getMatrixAt(k,matrix);hand.set(0,1,0).applyMatrix4(matrix);
    miniSleeves.getMatrixAt(k+1,matrix);
    maxSeam=Math.max(maxSeam,hand.distanceTo(new THREE.Vector3().setFromMatrixPosition(matrix)));
    hand.set(0,1,0).applyMatrix4(matrix);
    palms.getMatrixAt(i*2+side,matrix);
    maxSeam=Math.max(maxSeam,hand.distanceTo(new THREE.Vector3().setFromMatrixPosition(matrix)));
   }
  }
 }
 ok(maxSeam<1e-6&&rise&&fall,'alignment');
 check('stages',{height,maxSeam,rise,fall,stage});miraPoint=point;
}
// Dense station settles, no orders. Then verify the ridge drill and reset.
{
 const s=fresh(),v=liveRole('vanguard');v.x=7.37;tick(0);
 const group=individualVisuals.get(s.id);
 const sample=()=>Array.from(group.members.values(),m=>[m.off.x,m.off.z]).flat();
 const initial=sample();walk(250);const rest=sample();walk(100);
 const max=(p,q)=>Math.max(...p.map((x,j)=>Math.abs(x-q[j])));
 check('crowd',[max(initial,rest),max(rest,sample())]);
 ok(max(initial,rest)>.025&&max(rest,sample())<.001,'settle');
 controls[25].click();unit=liveRole('healer');tick(0);
 let high=0,step=0,last=[],touch=0;
 for(let j=0;j<550;j++){
  walk(1);const poses=[];
  for(let k=0;k<5;k++){
   const p=miniatureHistory.get(unit.id*8+k);
   high=Math.max(high,p.ground);
   if(blocked(Math.round(p.gx),Math.round(p.gz)))touch++;
   if(last[k])step=Math.max(step,Math.hypot(p.x-last[k][0],p.z-last[k][1]));
   poses.push([p.x,p.z]);
  }
  last=poses;
 }
 check('ridge',[high,step,touch,unit.x,unit.z]);
}
