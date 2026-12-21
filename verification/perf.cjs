const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const files=['../p6c4-delivery/Veilwards_P-VIS-02-P06-C04_Solo.html','dist/Veilwards_P-VIS-02-P06-C05_Solo.html'];
const h=fs.readFileSync('tools/infantry_review.cjs','utf8'), shared=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){')).replaceAll('performance.now()', 'window.clockNow()');
function fixture(){
 const ids=new WeakMap();
 function geom(g){
  if(!ids.has(g)){
   let h=1;
   for(const a of [g.index,...Object.values(g.attributes)])if(a)for(const b of new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))h=Math.imul(h^b,16777619);
   ids.set(g,h);
  }
  return ids.get(g);
 }
 let records=null;window.requests=new WeakMap();window.replay=[];window.planner=0;window.plans=0;
 function load(kind,profile,scale){
  if(typeof archerCorrection!=='undefined')archerCorrection=true;
  compactInfantry=profile!=='open';
  if(typeof scaledSoldiers!=='undefined'){scaledSoldiers=true;if(typeof finalSoldiers!=='undefined')finalSoldiers=true;if(typeof formationSpears!=='undefined')formationSpears=true;if(typeof meleeLanes!=='undefined')meleeLanes=profile!=='c04';smallSoldierScale=scale;}
  lab.scale(1.14);lab.load('lineup');
  if(kind==='crowd'){benchmarkPrepareTraining({armies:9,active:true});return}
  if(kind==='backup'){loadIndividualDemo('equipment');return}
  if(kind==='mira'){infantryLineup('mira');return}
  if(kind==='study'){inspectInfantry(0,true);return}
  $('trainingClearAll').onclick();
  $('trainingFaction').value='ally';trainingPlacementArmed=true;
  const units=['vanguard','lancer','knight'].includes(kind)?[[kind,8]]:kind==='lance'?[['lancer',8]]:kind==='bow'?[['archer',8]]:[['vanguard',2],['lancer',5],['archer',8],['knight',12]];
  for(const [type,x]of units){$('trainingUnit').value='regiment:'+type;if(!trainingSpawnAt(x,6))throw Error(type);}
  trainingPlacementArmed=false;
  resetTrainingCombatTest();
 }
 function targets(kind){
  $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';trainingPlacementArmed=true;
  try{
   const at=kind==='single'?[[8,7]]:kind==='diag'?[[9,7]]:kind==='edge'?[[8,7],[9,7]]:kind==='north'?[[8,3],[9,3]]:kind==='lance'?[[8,7],[9,7]]:kind==='second'?[[7,6],[8,5]]:kind==='far'?[[8,10]]:kind==='bow'?[[9,8],[10,9]]:kind==='switch'?[[7,8],[8,9]]:[[2,7],[5,7],[9,8],[10,9],[12,7]];
   for(const [x,z] of at)if(!trainingSpawnAt(x,z))throw Error('Dummy placement');
  }finally{trainingPlacementArmed=false;$('trainingFaction').value='ally';updateTrainingControls();}
 }
 function command(key){
  let seed=438+Math.round(state.time*60);Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  if(['single','diag','edge','bow','mixed','switch','lance','second','far','north'].includes(key)){targets(key);if(key==='single'){const e=state.enemies[0];if(!applyLocalSquadAction(0,{type:'attack',targetId:e.id,x:e.x,z:e.z}))throw Error('manual target');}return;}
  if(key==='vulnerable'){$('trainingInvincible').checked=false;$('trainingInvincible').onchange();}
  if(key==='hold'){if(!applyLocalSquadAction(0,{type:'hold'}))throw Error('hold');key='withdraw'}
  if(key==='withdraw')for(const e of state.enemies){e.z=13;e.x=e.id+1;}
  if(key==='drift')state.enemies[0].x+=.45;
  if(key==='clear')$('trainingClearEnemies').onclick();
  if(key==='restore')$('trainingHeal').onclick();
  if(key==='damage')for(const s of state.squads.filter(s=>s.archetype==='regiment')){
   selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('50');
  }
  if(key==='crowdmove')for(const s of state.squads.filter(s=>s.id%3===0))applyLocalSquadAction(s.id,{type:'move',x:Math.round(s.x),z:12});
  if(key==='march'||key==='turn')for(const s of state.squads){
   if(!applyLocalSquadAction(s.id,{type:'move',x:Math.round(s.x),z:key==='march'?9:4}))
    throw Error('Movement order rejected');
  }
 }
 function stateVector(){
  return JSON.stringify([packState(),state.strikes,[...individualVisuals].map(([id,g])=>[id,g.target?.id,[...g.members].map(([i,m])=>[i,m.gesture,m.arrow])])]);
 }
 function picture(profile,photo=false){
  if(typeof archerCorrection!=='undefined')archerCorrection=true;
  records={models:[],banners:[]};window.calls=[];window.cost=0;
  window.fast=!photo;
  let r;
  const start=clockNow();
  if(fast)render();else r=lab.sample(true,0,photo!=='stats');
  const elapsed=clockNow()-start;
  for(const d of records.models)if(d.slot!=null){
   const g=individualVisuals.get(d.squadId),m=g?.members.get(d.slot),s=state.squads.find(s=>s.id===d.squadId);
   if(!m)continue;
   d.track={origin:[s.x-9,s.z-7],axis:g.target?[g.target.x-s.x,g.target.z-s.z]:[0,1],station:m.stationSlot??m.slot,home:[m.home.x,m.home.z],request:g.target?window.requests.get(m):null,goal:[m.goalX,m.goalZ],off:[m.off.x,m.off.z],lunge:m.lunge,backup:m.isBackup};
  }
  const cloth=[...bannerCloths].filter(([,e])=>e.frame===bannerFrame).map(([id,{cloth:c}])=>{
   c.updateMatrix();return [id,c.matrix.elements,...c.geometry.attributes.position.array];
  });
  const result={elapsed,calls:window.calls,cost:window.cost,...records,r,cloth,occ:occlusionSamples(),targets:[...individualVisuals].map(([i,g])=>[i,g.target?.id,g.travelling]),enemies:state.enemies.map(e=>[e.id,e.hp]),state:stateVector()};
  records=null;return result;
 }
 window.model=(d)=>records?.models.push(d);
 window.banner=(...d)=>records?.banners.push(d);
 window.body=(style,socket)=>{return;
  const d=records.models.at(-1),m=new THREE.Matrix4();
  d.batch=style.batches.map(b=>[geom(b.geometry),b.material.type]);
  d.parts=style.batches.map(b=>{b.getMatrixAt(b.count-1,m);return m.toArray()});
  d.props=[];
  d.factor=socket.equipmentScale;
  d.tilt=socket.lanceTilt;
  if(!d.factor)return;
  const grip=equippedGrip[d.type]??bowMitt;
  const hand=new THREE.Vector3(...grip).applyMatrix4(m.fromArray(d.parts[equippedGrip[d.type]?2:4]));
  const root=new THREE.Vector3(d.x,d.y,d.z);
  const local=new THREE.Matrix4().makeRotationY(-d.heading);
  const expected=new THREE.Vector3(socket.x,socket.y,socket.z).multiplyScalar(.515);
  d.grip=hand.clone().sub(root).applyMatrix4(local).toArray();
  d.error=expected.distanceTo(new THREE.Vector3(...d.grip));
  d.hand=hand.toArray();
 };
 window.prop=(shape,paint,rot,region)=>{return;
  const d=records.models.at(-1),m=new THREE.Matrix4();
  const batch=shape.appearanceEquipment&&instanceFigureSilhouettes?appearanceEquipmentBatches.get(paintedUnitGeometry(shape,rot)):
    shape===ball&&instanceFigureSpheres?figureSphereBatches.get(paintedUnitGeometry(shape,rot)):null;
  const key=shape.id+'|'+(paint?.key??paint)+'|painted';
  const obj=batch||dynamicPools.get(key)?.[usedPools.get(key)-1];
  if(!obj)throw Error('no object '+key);
  if(batch)batch.getMatrixAt(batch.count-1,m);else{obj.updateMatrix();m.copy(obj.matrix)}
  const p=obj.geometry.attributes.position,v=new THREE.Vector3();
  let low=Infinity;
  for(let j=0;j<p.count;j++)low=Math.min(low,v.fromBufferAttribute(p,j).applyMatrix4(m).y-d.y);
  const local=m.clone().premultiply(new THREE.Matrix4().makeTranslation(...d.hand.map(x=>-x))).premultiply(new THREE.Matrix4().makeRotationY(-d.heading));
  d.props.push({id:shape===curvedBow?'bow':shape===cube?'cube':shape===ball?'ball':shape===spearTip?'head':shape===coloredLanceShaft?'palette':'other',region,color:paint?.key??paint,low,m:local.toArray()});
 };
 window.t={time:()=>[planner,plans],swap:()=>{const e=document.querySelector('#infantryTrain [aria-label="Infantry finish"]');e.value=meleeLanes?'spear-c04':'lanes-c05';e.onchange()},focus:i=>window.focusSlot=i,load,command,picture,advance:n=>{for(let j=0;j<n;j++){lab.advance(1);prepareIndividualVisuals(state.time)}},
   setup:key=>{
    if(key==='open')compactInfantry=false; if(key==='slope'){state.trainingCustomObstacles=true;invalidateNavigationCache()}
    if(key==='select')replaceViewerSelection([0],0);
    if(key==='approach')state.enemies[0].z=7;
    if(key==='custom'){
     const weapons=defaultWeaponPalette();
     for(const key of ['lance'])for(const region in weapons.colors[key])weapons.colors[key][region]={hue:204,saturation:80,lightness:50};
     gameplayAppearance={appearance:{...PRODUCTION_BANNERS,originalMaterials:false},weapons,suite:defaultColorSuite()};
    }
   },
   view:name=>{
    window.isolate=name==='side';window.overhead=name==='top';
    const s=state.squads[0],m=individualVisuals.get(s.id)?.members.get(window.focusSlot||0);
    if(isolate)lab.camera(s.x+(m?.off.x||0),s.z+(m?.off.z||0),1.35,(m?.heading||0)+(s.type==='archer'?1:-1)*Math.PI/2);
    else if(name==='mixed')lab.camera(7.8,6.58,10.9,0);
    else lab.camera(8.5,6.5,name==='normal'?6.6:2.6,0);
   }};
}
function modified(src){
 return src.replace('scheduleFrame();\n})();',()=>`(${shared})();(${fixture})();})();`)
 .replace(' const {members,layout}=group,cs=Math.cos(heading),sn=Math.sin(heading);', ' if(!window.replaying)window.replay.push(()=>planOccupation(...arguments));$&')
 .replace('   planOccupation(s,group,t,target,backupTarget,stationHeading','   const planStart=window.clockNow();planOccupation(s,group,t,target,backupTarget,stationHeading')
 .replace('unified?reassign:remap);','unified?reassign:remap);window.plans++;window.planner+=window.clockNow()-planStart;')
 .replace("$('trainingUnit').value='regiment:vanguard';\n $('trainingEnemyType')","$('trainingUnit').value='regiment:lancer';\n $('trainingEnemyType')")
 .replace(' const cos=Math.cos(heading),sin=Math.sin(heading);\n const width=', ' window.calls.push({slot,pairs:0,backup:false});const cos=Math.cos(heading),sin=Math.sin(heading);\n const width=')
 .replace('  if(!peer)continue;\n  let px=peer.off', '  if(!peer)continue;window.calls.at(-1).pairs++;window.calls.at(-1).backup=peer.isBackup;\n  let px=peer.off')
 .replace('  const memberReady=lanceGroup','  const startCheck=lanceGroup?window.clockNow():0;const memberReady=lanceGroup')
 .replace('t,ready,s.formation):ready;', 't,ready,s.formation):ready;if(lanceGroup){window.cost+=window.clockNow()-startCheck;const current=spearChoices.get(individual);window.role=current?.blocked??null;if(window.calls.length&&!window.calls.at(-1).done)Object.assign(window.calls.at(-1),{squad:s.id,done:true,blocked:window.role});}else window.role=null;')
 .replace('  const phase=(continuousGait','  if(window.isolate&&(s.id!==0||i!==(window.focusSlot||0)))continue;window.slot=i;\n  const phase=(continuousGait')
 .replace(' if(independent&&shown.length', ' if(window.isolate)return;\n if(independent&&shown.length')
 .replace(/ (let|const) k=\(hero\?1.00:.515\)\*scale,showcase=/,`
 window.model({role:enemy||hero?null:window.role,slot:hero||enemy?null:window.slot,type,archetype,hero,enemy,ordinary,imported,x,y,z,heading,squadId,motion:Number(motion),draw:gesture?.draw||0,swing:gesture?.swing||0,turnHop,release:releasedArrow,scale,outlineBoost});
 $&`)
 .replace(/(socket=drawInfantry.*;)/,'$1\n  window.body(style,socket);')
 .replace('1,pitch+tilt,roll);','1,pitch+tilt,roll);if(imported&&mountedEquipment&&socket.equipmentScale)window.prop(m,painted,angle+yaw,region);')
 .replace(' const regiment=s.archetype===\'regiment\',scale=.515',' window.banner(s.id,x,y,z,color,teamColor);\n const regiment=s.archetype===\'regiment\',scale=.515')
 .replace('  draw(mesh,x+px*scale,','  window.banner(mesh===cube?1:2,px,py,pz,sx,sy,sz,tint,scale,heading);draw(mesh,x+px*scale,')
 .replace('const sphereInstances=finishDraw();','const sphereInstances=finishDraw();if(window.fast)return;')
 .replace(' camera.lookAt(cameraRig.x,studyingInfantry()?.36:0,cameraRig.z);','$& if(window.overhead){camera.position.set(cameraRig.x,12,cameraRig.z+.0001);camera.lookAt(cameraRig.x,0,cameraRig.z);}');
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 if(process.argv[2]==='base')files[1]=files[0];const hashes=files.map(f=>hash(fs.readFileSync(f))),errors=[],data={hashes,errors,rows:[],shots:[]};
 const mode=process.argv[2]||'measure';
 function save(){fs.writeFileSync('../p6c5lab/log/'+mode+'.json',JSON.stringify(data));}
 try{
  async function open(i){
   const p=await b.newPage({offline:true,viewport:['photos','base'].includes(mode)?{width:1040,height:604}:mode==='mobile'?{width:844,height:390}:{width:1024,height:600},isMobile:mode==='mobile',hasTouch:mode==='mobile'});
   p.on('pageerror',e=>{errors.push(String(e));console.log(e.message)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('http://localhost:3000/',r=>r.fulfill({body:modified(fs.readFileSync(files[i],'utf8')),contentType:'text/html'}));
   await p.goto('http://localhost:3000/',{timeout:150000});await p.waitForFunction(()=>!!window.t,null,{timeout:150000});
   await p.evaluate(()=>{window.clockNow=performance.now.bind(performance);performance.now=()=>10000});
   return p;
  }
  const pages=[await open(0)];if(mode!=='base')pages.push(await open(1));
  const both=(k,...args)=>Promise.all(pages.map((page,i)=>page.evaluate(([k,...args])=>JSON.stringify(t[k](...args)??null),[k,...args.map(a=>a==='profile'?i&&mode!=='history'?'c05':'c04':a)]).then(JSON.parse)));

  await both('load','crowd','profile',1);
  await both('view','mixed');
  const frame=async(page,n)=>page.evaluate(n=>{
   const begin=clockNow(),p0=planner,c0=plans;
   t.advance(n);
   const a=t.picture(null,'stats');
   return {state:a.state,frame:a.r,checks:a.calls,plan:[planner-p0,plans-c0],total:clockNow()-begin};
  },n);
  for(let i=0;i<9;i++){
   if(i===5)await both('command','crowdmove');
   const pair=[];
   for(const j of i%2?[1,0]:[0,1])pair[j]=await frame(pages[j],i===0?6:3);
   assert.equal(hash(pair[0].state),hash(pair[1].state));
   for(const q of pair)q.state=hash(q.state);
   data.rows.push({i,phase:i===0?'warmup':i<5?'fight':'move',pair});
   console.log(mode,i,pair.map(x=>[x.frame.synchronized,x.frame.calls,x.frame.triangles,x.frame.moving,x.frame.swings]));
  }
  assert.deepEqual(errors,[]);save();
  data.replays=[];
  for(const p of pages)data.replays.push(await p.evaluate(()=>{
   window.replaying=true;
   const times=[];
   for(let i=0;i<15;i++){
    const start=clockNow();
    for(let n=0;n<50;n++)for(const fn of replay)fn();
    if(i>=4)times.push((clockNow()-start)/50);
   }
   return {count:replay.length,times};
  }));
  save();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
