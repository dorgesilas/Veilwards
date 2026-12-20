const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const files=['../p6c3-delivery/Veilwards_P-VIS-02-P06-C03_Solo.html','dist/Veilwards_P-VIS-02-P06-C04_Solo.html'];
const h=fs.readFileSync('tools/infantry_review.cjs','utf8'), shared=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
function fixture(){
 let records=null;
 function load(kind,profile,scale){
  if(typeof archerCorrection!=='undefined')archerCorrection=true;
  compactInfantry=profile!=='open';
  if(typeof scaledSoldiers!=='undefined'){scaledSoldiers=true;if(typeof finalSoldiers!=='undefined')finalSoldiers=true;if(typeof formationSpears!=='undefined')formationSpears=profile==='c04';smallSoldierScale=scale;}
  lab.scale(1.14);lab.load('lineup');
  if(kind==='crowd'){benchmarkPrepareTraining({armies:9,active:true});return}
  if(kind==='backup'){loadIndividualDemo('equipment');return}
  if(kind==='mira'){infantryLineup('mira');return}
  if(kind==='study'){inspectInfantry(0,true);return}
  $('trainingClearAll').onclick();
  $('trainingFaction').value='ally';trainingPlacementArmed=true;
  const units=kind==='lance'?[['lancer',8]]:kind==='bow'?[['archer',8]]:[['vanguard',2],['lancer',5],['archer',8],['knight',12]];
  for(const [type,x]of units){$('trainingUnit').value='regiment:'+type;if(!trainingSpawnAt(x,6))throw Error(type);}
  trainingPlacementArmed=false;
  resetTrainingCombatTest();
 }
 function targets(kind){
  $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';trainingPlacementArmed=true;
  try{
   const at=kind==='north'?[[8,3],[9,3]]:kind==='lance'?[[8,7],[9,7]]:kind==='second'?[[7,6],[8,5]]:kind==='far'?[[8,10]]:kind==='bow'?[[9,8],[10,9]]:kind==='switch'?[[7,8],[8,9]]:[[2,7],[5,7],[9,8],[10,9],[12,7]];
   for(const [x,z] of at)if(!trainingSpawnAt(x,z))throw Error('Dummy placement');
  }finally{trainingPlacementArmed=false;$('trainingFaction').value='ally';updateTrainingControls();}
 }
 function command(key){
  let seed=438+Math.round(state.time*60);Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  if(['bow','mixed','switch','lance','second','far','north'].includes(key)){targets(key);return;}
  if(key==='vulnerable'){$('trainingInvincible').checked=false;$('trainingInvincible').onchange();}
  if(key==='reverse')for(const e of state.enemies){e.z=5;e.x=4;}
  if(key==='withdraw')for(const e of state.enemies){e.z=13;e.x=e.id+1;}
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
  return JSON.stringify([packState(),state.strikes,[...individualVisuals].map(([id,g])=>[id,g.target?.id,[...g.members].map(([i,m])=>[i,m.x,m.z,m.off,m.home,m.heading,m.stationSlot,m.gait,m.gesture,m.arrow])])]);
 }
 function picture(profile,photo=false){
  if(typeof archerCorrection!=='undefined')archerCorrection=true;
  records={models:[],banners:[]};window.calls=[];window.cost=0;
  window.fast=!photo;
  let r;
  if(fast)render();else r=lab.sample(true,0,photo!=='stats');
  const cloth=[...bannerCloths].filter(([,e])=>e.frame===bannerFrame).map(([id,{cloth:c}])=>{
   c.updateMatrix();return [id,c.matrix.elements,...c.geometry.attributes.position.array];
  });
  const result={calls:window.calls,cost:window.cost,...records,r,cloth,occ:occlusionSamples(),targets:[...individualVisuals].map(([i,g])=>[i,g.target?.id,g.travelling]),enemies:state.enemies.map(e=>[e.id,e.hp]),state:stateVector()};
  records=null;return result;
 }
 window.model=(d)=>records?.models.push(d);
 window.banner=(...d)=>records?.banners.push(d);
 window.body=(style,socket)=>{
  const d=records.models.at(-1),m=new THREE.Matrix4();
  d.batch=style.batches.map(b=>[b.geometry.id,b.material.id]);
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
 window.prop=(shape,paint,rot,region)=>{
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
 window.t={focus:i=>window.focusSlot=i,load,command,picture,advance:n=>{for(let j=0;j<n;j++){lab.advance(1);prepareIndividualVisuals(state.time)}},
   setup:key=>{
    if(key==='slope'){state.trainingCustomObstacles=true;invalidateNavigationCache()}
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
    else lab.camera(8.5,6.5,name==='normal'?8:3.3,0);
   }};
}
function modified(src){
 return src.replace('scheduleFrame();\n})();',()=>`(${shared})();(${fixture})();})();`)
 .replace("$('trainingUnit').value='regiment:vanguard';\n $('trainingEnemyType')","$('trainingUnit').value='regiment:lancer';\n $('trainingEnemyType')")
 .replace(' const cos=Math.cos(heading),sin=Math.sin(heading);\n const width=', ' window.calls.push({slot,pairs:0,backup:false});const cos=Math.cos(heading),sin=Math.sin(heading);\n const width=')
 .replace('  if(!peer)continue;\n  let px=peer.off', '  if(!peer)continue;window.calls.at(-1).pairs++;window.calls.at(-1).backup=peer.isBackup;\n  let px=peer.off')
 .replace('  const memberReady=lanceGroup','  const startCheck=lanceGroup?window.clockNow():0;const memberReady=lanceGroup')
 .replace('t,ready,s.formation):ready;', 't,ready,s.formation):ready;if(lanceGroup){window.cost+=window.clockNow()-startCheck;const current=spearChoices.get(individual);window.role=current?.blocked??null;if(window.calls.length&&!window.calls.at(-1).done)Object.assign(window.calls.at(-1),{squad:s.id,done:true,blocked:window.role});}else window.role=null;')
 .replace('  const phase=(continuousGait','  if(window.isolate&&(s.id!==0||i!==(window.focusSlot||0)))continue;window.slot=i;\n  const phase=(continuousGait')
 .replace(' if(independent&&shown.length', ' if(window.isolate)return;\n if(independent&&shown.length')
 .replace(/ (let|const) k=\(hero\?1.00:.515\)\*scale,showcase=/,`
 window.model({role:window.role,slot:hero||enemy?null:window.slot,type,archetype,hero,enemy,ordinary,imported,x,y,z,heading,squadId,motion:Number(motion),draw:gesture?.draw||0,swing:gesture?.swing||0,turnHop,release:releasedArrow,scale,outlineBoost});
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
 const hashes=files.map(f=>hash(fs.readFileSync(f))),errors=[],data={hashes,errors,rows:[],shots:[]};
 const mode=process.argv[2]||'measure';
 function save(){fs.writeFileSync('../p6c4lab/log/'+mode+'.json',JSON.stringify(data));}
 try{
  async function open(i){
   const p=await b.newPage({offline:true,viewport:mode==='photos'?{width:1160,height:660}:{width:530,height:330}});
   p.on('pageerror',e=>{errors.push(String(e));console.log(e.message)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('http://localhost:3000/',r=>r.fulfill({body:modified(fs.readFileSync(files[i],'utf8')),contentType:'text/html'}));
   await p.goto('http://localhost:3000/');await p.waitForFunction(()=>!!window.t);
   await p.evaluate(()=>{window.clockNow=performance.now.bind(performance);performance.now=()=>10000});
   return p;
  }
  const p=await open(0),q=await open(1);
  const both=(k,...args)=>Promise.all([p,q].map((page,i)=>page.evaluate(([k,...args])=>t[k](...args),[k,...args.map(a=>a==='profile'?i&&mode!=='history'?'c04':'c03':a)])));
  const plans={
   pivot:[[8,null,'idle'],[118,'march','advance'],[160,'turn','pivot'],[75,null,'settle'],[96,'north','reengage'],[42,'damage','loss'],[48,'restore','restore']],
   mixed:[[8,null,'idle'],[40,'march','march'],[108,'turn','turn']],
   combat:[[8,null,'idle'],[130,'mixed','combat'],[5,'damage','loss'],[10,'restore','restore']],
   bow:[[8,null,'idle'],[140,'bow','fire'],[28,'withdraw','reset'],[52,'switch','switch'],[24,'clear','recover'],[61,'march','march'],[134,'turn','turn']],
   lance:[[8,null,'idle'],[180,'lance','engage'],[24,'withdraw','lost'],[46,'second','retarget'],[240,'vulnerable','death'],[32,'clear','reset'],[66,'march','march'],[168,'turn','turn']],
   approach:[[10,'far','far'],[72,'approach','auto'],[48,'clear','reset']],
   slope:[[8,'slope','idle'],[95,'march','march'],[145,'turn','turn'],[160,null,'stop']],
   crowd:[[12,null,'crowded'],[48,'crowdmove','crowded']],backup:[[4,null,'backup'],[125,'reverse','reverse']],mira:[[16,null,'mira']],custom:[[8,'custom','custom'],[40,'mixed','colors']]
  };
  const kinds=mode==='reverse'?['backup']:mode==='quick'?['lance']:mode==='photos'?['lance']:mode==='history'?['combat']:mode==='controls'?['pivot','mixed','combat','backup','mira','approach','custom','crowd']:['lance','slope'];
  for(const kind of kinds)for(const scale of mode==='measure'?[1,1.06,1.14]:[1]){
   await both('load',['approach','slope','pivot'].includes(kind)?'lance':['combat','custom'].includes(kind)?'mixed':kind,'profile',scale);
   const camera=['combat','mixed','custom'].includes(kind)?'mixed':'normal';
   await both('view',camera);
   let tick=0;
   for(const [n,cmd,phase] of plans[kind]){
    if(cmd)await both(['approach','custom','slope'].includes(cmd)?'setup':'command',cmd);
    if(mode==='photos'&& !['idle','fire','engage'].includes(phase))break;
    for(let j=0;j<n;){
     const dt=Math.min(n-j,mode==='reverse'?2:kind==='pivot'&&['loss','restore','reengage'].includes(phase)?2:mode==='quick'?4:mode==='photos'?1:mode==='controls'||mode==='history'?6:phase==='fire'||phase==='engage'?scale===1?1:3:8);
     j+=dt;tick+=dt;await both('advance',dt);
     const stats=j===n&&(mode==='controls'&&['idle','march','combat','crowded'].includes(phase)||phase==='engage'&&scale===1);
     const [a,c]=await both('picture','profile',stats?'stats':false);
     assert.equal(hash(a.state),hash(c.state),'state '+kind+' '+tick);
     for(const key of ['cloth','banners','occ'])assert.deepEqual(a[key],c[key],key);
     const positions=rows=>rows.map(({role,parts,batch,props,scale,ordinary,imported,factor,tilt,grip,error,hand,...d})=>d);
     assert.deepEqual(positions(a.models),positions(c.models));
     for(const [i,m] of a.models.entries()){
      const {role,...peer}=c.models[i];
      if(mode==='history'||m.type!=='lancer'||!m.imported||m.archetype!=='regiment')assert.deepEqual(m,{...peer,role:undefined});
     }
     const row={calls:c.calls,cost:c.cost,kind,scale,phase,tick,state:hash(c.state),banners:c.cloth.length,targets:c.targets,enemies:c.enemies,models:c.models,stats:stats?[a.r,c.r]:null};
     row.old=a.models;
     if(mode==='quick')console.log(c.models.filter(m=>m.squadId===0).map(m=>[m.slot,m.role,+m.swing.toFixed(2),+m.tilt.toFixed(2)]),c.calls.length);if(mode==='quick'||stats){
      const d=c.models.find(m=>m.slot===0&&m.squadId===0)??c.models[0];console.log(kind,phase,tick,c.targets[0],d.slot,d.type,d.draw,d.swing,d.tilt,d.props?.map(w=>w.low),c.models.length);
     }
     if(mode==='photos'){
      const d=c.models.find(m=>m.slot===0&&m.squadId===0)??c.models[0];
      const pick=c.models.find(m=>m.squadId===0&&m.swing>.62&&((m.role&&m.tilt<.1&&!data.shots.includes(kind+'bash'))||(!m.role&&m.tilt>1.5&&!data.shots.includes(kind+'thrust'))));
      let label=phase==='idle'&&j===n?'rest':pick?pick.role?'bash':'thrust':null;
      if(label)await both('focus',pick?.slot||0);
      if(label&&!data.shots.includes(kind+label)){
       data.shots.push([kind,label,pick?.slot||0,tick].join('-'));data.shots.push(kind+label);
       for(const view of kind==='combat'?['mixed']:['side','top','normal']){
        await both('view',view);
        const pair=await both('picture','profile',true);
        pair.forEach((v,i)=>fs.writeFileSync('../p6c4lab/views/'+kind+'-'+label+'-'+view+'-c0'+(3+i)+'.png',Buffer.from(v.r.image,'base64')));
       }
       await both('view',camera);console.log(kind,label,tick);
      }
      if(data.shots.includes(kind+'thrust')&&data.shots.includes(kind+'bash')||data.shots.includes(kind+'shot'))break;
     }else data.rows.push(row);
    }
    if(mode==='quick'&&tick>100)break;
   }
   console.log(kind,scale,tick);
  }
  assert.deepEqual(errors,[]);save();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
