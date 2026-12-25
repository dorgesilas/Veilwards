// Test-only instrumentation for the built pages. No test globals in delivery.
const candidate=typeof submitMiniature==='function';
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
const orders=[],stats={samples:0,phaseChecks:0,gripError:0,elbowError:0,maxReach:0,minGap:10};
let banners=[],pills=0,passes=0,models=[];
const applyOriginal=applyLocalSquadAction;
applyLocalSquadAction=(id,...args)=>{
 const ok=applyOriginal(id,...args);
 if(ok)orders.push(id);
 return ok;
};
const flag=drawIndependentBanner,health=drawFieldHealthPills;
drawIndependentBanner=(s,...args)=>{banners.push(s.id);return flag(s,...args)};
drawFieldHealthPills=()=>{
 const rect=fxCtx.roundRect;
 fxCtx.roundRect=function(...args){pills++;return rect.apply(this,args)};
 try{return health()}finally{fxCtx.roundRect=rect}
};
const submit=renderer.render.bind(renderer);
renderer.render=(sceneArg,cam)=>{
 if(sceneArg===scene&&cam===camera&&!renderer.getRenderTarget())passes++;
 return submit(sceneArg,cam);
};
function snapshot(){
 return [state.time,orders.slice(),...state.squads.map(s=>[s.id,s.hp,s.x,s.z,s.heading,s.bodyHeading,
  s.soldiers,s.alive,s.hitCount,s.mainActionCount,s.attack,s.tacticalOrder?.targetId,s.route.length,
  s.navOccupancyMult,s.moveVelocity,s.retired])];
}
function testDamage(role,amount){
 const s=liveRole(role);selectTrainingDamageTarget('ally',s.id);
 ensure(applyTrainingDamage(amount),'damage');
}
function tick(n){
 for(let i=0;i<n;i++){
  miniatureStep(.04);
  if(i===n-1)break;
  prepareIndividualVisuals(state.time);
  if(candidate){
   beginMiniatures();
   for(const s of state.squads)drawSquad(s,state.time);
  }
 }
}
function matrix(batch,i){
 const m=new THREE.Matrix4();batch.getMatrixAt(i,m);return m;
}
function point(m,y=0){return new THREE.Vector3(0,y,0).applyMatrix4(m);}
function near(d,key){
 if(key)stats[key]=Math.max(stats[key],d);
 ensure(d<.00001,'transform '+key+' '+d);
}
if(candidate){
 const start=beginMiniatures,put=submitMiniature;
 beginMiniatures=()=>{start();models=[]};
 submitMiniature=(s,i,m,x,z,t,ready)=>{
  const id=s.id*8+i,old=miniatureHistory.get(id);
  let phase;
  if(old){
   const dt=t-old.t,d=Math.hypot(x-old.gx,z-old.gz);
   phase=(old.beat+10*(d>dt*.14?Math.min(d,dt*2.5):0))%(Math.PI*2);
  }
  const kit=miniKits[s.type],index=kit.body.count,offset=miniSleeves.count;
  put(s,i,m,x,z,t,ready);
  const p=miniatureHistory.get(id);
  if(old){near(Math.abs(p.beat-phase));stats.phaseChecks++;}
  ensure(p.swing===m.gesture.swing&&p.ready===ready,'cue mismatch');
  const body=matrix(kit.body,index),weapon=matrix(kit.weapon,index),a=body.elements;
  near(Math.abs(a[5]-1)+Math.abs(a[4])+Math.abs(a[6])+Math.abs(a[8]-Math.sin(p.yaw)));
  near(point(body).distanceTo(new THREE.Vector3(p.x,p.ground+.004+p.bounce,p.z)));
  const spear=s.type==='lancer',inverse=body.clone().invert();
  for(let j=0;j<2;j++){
   const upper=matrix(miniSleeves,offset+2*j),fore=matrix(miniSleeves,offset+2*j+1);
   near(point(upper,1).distanceTo(point(fore)),'elbowError');
   near(point(upper).distanceTo((j?rightRoot:leftRoot).clone().applyMatrix4(body)));
   if(spear||j)near(point(fore,1).distanceTo(point(weapon,spear&&j?.145:0)),'gripError');
   stats.maxReach=Math.max(stats.maxReach,point(upper).distanceTo(point(fore,1)));
   const foot=point(matrix(miniBoots,offset/2+j)).applyMatrix4(inverse);
   near(Math.abs(foot.x-(j?.052:-.052))+Math.abs(foot.z-.008-(j?1:-1)*p.stride));
   near(Math.abs(foot.y+p.bounce-.057-(j?p.rightLift:p.leftLift)));
  }
  const tip=point(weapon,spear?.54:.306).applyMatrix4(inverse);
  // Check the blade / shaft against a conservative central torso core.
  for(let k=0;k<=20;k++){
   const v=point(weapon,spear?-.168+.708*k/20:.061+.245*k/20).applyMatrix4(inverse);
   if(v.y>.11&&v.y<.34)ensure(Math.hypot(v.x,v.z)>.093,'weapon across torso');
  }
  for(const peer of models)if(peer.type===s.type){
   const d=Math.hypot(peer.x-p.x,peer.z-p.z);
   if(d<stats.minGap){
    stats.minGap=d;
    stats.closest={type:s.type,time:t,ids:[peer.id,p.id],stationGap:Math.hypot(peer.gx-p.gx,peer.gz-p.gz),swing:[peer.swing,p.swing],orders:orders.length};
   }
  }
  stats.samples++;
  models.push({...p,type:s.type,tip:tip.toArray()});
 };
}
function checkedFrame(){
 banners=[];passes=0;pills=0;
 const before=JSON.stringify(snapshot());
 render();
 ensure(JSON.stringify(snapshot())===before,'render changed state');
 rebuildNavSpatialGrid();
 const active=state.squads.filter(s=>s.alive&&!s.retired);
 const nav=navSpatial.allyBuckets.flat().map(u=>u.id).sort();
 const ids=active.map(s=>s.id).sort();
 ensure(!net.frameFatal&&passes===1,'main passes '+passes);
 ensure(state.squads.length===2&&state.squads.every((s,i)=>s.id===s.groupId&&s.regimentHalf===0&&
  s.owner===0&&s.maxHp===145&&s.soldiersMax===5&&s.ordinaryScheduledInterval===2&&
  s.damage===31.48148148148148&&s.type===['vanguard','lancer'][i]&&s.speed===[2,2.2][i]&&
  s.range===[1.45,1.9][i]&&navFootprintRadius(s)===.44&&!phase2RegimentHasBackup(s)),'profile');
 // Health pills are culled at the canvas edge in close-up diagnostics.
 const visible=active.filter(s=>{
  const {w,h}=playableView,k=h/cameraRig.span,pt=project(s.x,terrain(s.x,s.z),s.z);
  const width=clamp(k*.82,18,clamp(w*.046,18,44)),height=clamp(k*.13,4.5,w<760?5.5:6.5);
  const x=pt.x-width/2,y=pt.y+clamp(k*.30,5,19);
  return x>=-width&&x<=w&&y>=-height&&y<=h;
 });
 ensure(nav.join()===ids.join()&&banners.sort().join()===ids.join()&&pills===visible.length,
  JSON.stringify({nav,banners,pills,ids}));
 ensure(active.every(s=>fieldSlotLabel(s)===String(s.id+1)),'group label');
 const n=active.reduce((sum,s)=>sum+s.soldiers,0);
 if(candidate){
  ensure(models.length===n&&new Set(models.map(p=>p.id)).size===n,'members');
  for(const s of state.squads){
   const k=miniKits[s.type],count=s.alive?s.soldiers:0;
   ensure(k.body.count===count&&k.weapon.count===count,'role visibility');
   if(count)ensure(individualVisuals.get(s.id).slots.every(i=>models.some(p=>p.id===8*s.id+i)),'identity');
  }
  ensure(miniBoots.count===2*n&&miniShadow.count===n&&miniSleeves.count===4*n,'limb counts');
  ensure(miniBatches.every(b=>b.count<=b.instanceMatrix.count),'capacity');
 }
 return {state:snapshot(),nav,banners,pills,passes,models};
}
function resources(){
 return miniBatches.map(b=>{
  const g=b.geometry,a=Object.values(g.attributes);
  return {instances:b.count,capacity:b.instanceMatrix.count,
   triangles:(g.index??g.attributes.position).count/3,
   bytes:a.reduce((sum,v)=>sum+v.array.byteLength,0)+(g.index?.array.byteLength||0)+
    b.instanceMatrix.array.byteLength+(b.instanceColor?.array.byteLength||0)};
 });
}
