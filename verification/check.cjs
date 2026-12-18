const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const files=['../p6-delivery/Veilwards_P-VIS-02-P06_Solo.html','dist/Veilwards_P-VIS-02-P06-C01_Solo.html'];
const h=fs.readFileSync('tools/infantry_review.cjs','utf8'), shared=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
function fixture(){
 let records=null;
 function load(kind,profile,scale){
  if(typeof archerCorrection!=='undefined')archerCorrection=profile!=='p06';
  compactInfantry=profile!=='open';
  lab.scale(scale);lab.load('lineup');
  if(kind==='backup'){loadIndividualDemo('equipment');return}
  if(kind==='mira'){infantryLineup('mira');return}
  $('trainingClearAll').onclick();
  $('trainingFaction').value='ally';trainingPlacementArmed=true;
  const units=kind==='bow'?[['archer',8]]:[['vanguard',2],['lancer',5],['archer',8],['knight',12]];
  for(const [type,x]of units){$('trainingUnit').value='regiment:'+type;if(!trainingSpawnAt(x,6))throw Error(type);}
  trainingPlacementArmed=false;
  resetTrainingCombatTest();
 }
 function targets(kind){
  $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';trainingPlacementArmed=true;
  try{
   const at=kind==='bow'?[[9,8],[10,9]]:kind==='switch'?[[7,8],[8,9]]:[[2,7],[5,7],[9,8],[10,9],[12,7]];
   for(const [x,z] of at)if(!trainingSpawnAt(x,z))throw Error('Dummy placement');
  }finally{trainingPlacementArmed=false;$('trainingFaction').value='ally';updateTrainingControls();}
 }
 function command(key){
  let seed=438+Math.round(state.time*60);Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  if(['bow','mixed','switch'].includes(key)){targets(key);return;}
  if(key==='vulnerable'){$('trainingInvincible').checked=false;$('trainingInvincible').onchange();}
  if(key==='clear')$('trainingClearEnemies').onclick();
  if(key==='restore')$('trainingHeal').onclick();
  if(key==='damage')for(const s of state.squads.filter(s=>s.type==='archer')){
   selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('50');
  }
  if(key==='march'||key==='turn')for(const s of state.squads){
   if(!applyLocalSquadAction(s.id,{type:'move',x:Math.round(s.x),z:key==='march'?9:4}))
    throw Error('Movement order rejected');
  }
 }
 function stateVector(){
  return JSON.stringify([packState(),state.strikes,[...individualVisuals].map(([id,g])=>[id,g.target?.id,[...g.members].map(([i,m])=>[i,m.x,m.z,m.off,m.home,m.heading,m.stationSlot,m.gait,m.gesture,m.arrow])])]);
 }
 function picture(profile,photo=false){
  if(typeof archerCorrection!=='undefined')archerCorrection=profile!=='p06';
  compactInfantry=profile!=='open';
  records={models:[],bows:[],other:[],item:null};
  const r=lab.sample(true,0,photo);
  const data={...records,r,occ:occlusionSamples()};
  delete data.item;records=null;
  return data;
 }
 function angles(name){
  const s=state.squads[0];
  window.topShot=name==='overhead';
  window.isolate=name.startsWith('body');
  if(name==='body-left'||name==='body-right'||name==='body-front'){
   const g=individualVisuals.get(s.id),m=g?.members.get(4)||g?.members.get(2);
   const dx=m?.off.x||0,dz=m?.off.z||0;
   lab.camera(s.x+dx,s.z+dz,1.18,(m?.heading||0)+(name==='body-left'?Math.PI/2:name==='body-right'?-Math.PI/2:0));
  }else lab.camera(name==='mixed'?7.8:8.5,name==='overhead'?6.45:6.58,name==='mixed'?10.9:3.15,0);
 }
 window.t={load,command,stateVector,picture,angles,advance:n=>{for(let i=0;i<n;i++){lab.advance(1);prepareIndividualVisuals(state.time);}},
  frame:lab.frame,targets:()=>state.enemies.map(e=>[e.id,e.hp]),scene:()=>state.squads.map(s=>[s.id,s.type,s.x-9,s.z-7,s.hp,s.soldiers,s.heading,s.moveVelocity||0])};
 window.traceOther=m=>records?.other.push(m);
 window.traceModel=m=>records?.models.push(m);
 window.traceBow=b=>{if(records)records.item=b;};
 window.tracePart=function(shape,region,pos,scale,radians,geometry){
  if(!records?.item)return;
  const v=new THREE.Vector3(...pos),m=new THREE.Matrix4().compose(v,new THREE.Quaternion().setFromEuler(new THREE.Euler(...radians,'YXZ')),new THREE.Vector3(...scale));
  const t=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(m).toArray();
  const b=records.item;
  if(shape===curvedBow){
   let low=Infinity;const a=geometry.attributes.position;
   for(let i=0;i<a.count;i++)low=Math.min(low,t(a.getX(i),a.getY(i),a.getZ(i))[1]);
   const anchor=t(.19,.99,0);
   b.limb={anchor,back:t(-.04,.50,0),top:t(-.04,1.45,0),edge:t(.38,.99,0),clear:low-b.y,scale};
   records.bows.push(b);
  }
  if(region==='string')b.strings.push([t(0,-.5,0),t(0,.5,0)]);
  if(shape===cube&&region===null)b.arrowEnd=t(.5,0,0);
 };
}
function modified(src){
 return src.replace('scheduleFrame();\n})();',()=>`(${shared})();(${fixture})();})();`)
 .replace('  const phase=(continuousGait||continuousMarch?0:walk.phase)', '  if(window.isolate&&(s.id!==0||i!==4))continue;\n  const phase=(continuousGait||continuousMarch?0:walk.phase)')
 .replace(' const k=(hero?1.00:.515)*scale,showcase=',`
 window.traceModel({type,archetype,hero,ordinary,imported,x,y,z,heading,squadId,motion:Number(motion),draw:gesture?.draw||0,swing:gesture?.swing||0,turnHop});
 const k=(hero?1.00:.515)*scale,showcase=`)
 .replace(" if(independent&&shown.length&&s.archetype!=='lone'){"," if(window.isolate)return;\n if(independent&&shown.length&&s.archetype!=='lone'){")
 .replace('turnHop);\n }else{\n const bodyW=',`turnHop);
  if(type==='archer'){
   const matrix=new THREE.Matrix4(),b=style.batches[4],left=style.batches[2];
   b.getMatrixAt(b.count-1,matrix);
   const grip=new THREE.Vector3(...bowMitt).applyMatrix4(matrix).toArray();
   left.getMatrixAt(left.count-1,matrix);
   const pullHand=new THREE.Vector3(...style.parts[2].grip).applyMatrix4(matrix).toArray();
   window.traceBow({grip,pullHand,y,heading,squadId,draw:gesture?.draw||0,release:typeof releasedArrow!=='undefined'&&releasedArrow,strings:[]});
  }
 }else{
 const bodyW=`)
 .replace('  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,angle+yaw,matte?',`  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,angle+yaw,matte?`)
 .replace("1,pitch+tilt,roll);\n  if(outlineBoost",`1,pitch+tilt,roll);
  if(imported&&m.appearanceEquipment&&type==='vanguard'){
   const batch=appearanceEquipmentBatches.get(paintedUnitGeometry(m,angle+yaw));
   if(batch?.count){
    const matrix=new THREE.Matrix4();batch.getMatrixAt(batch.count-1,matrix);window.traceOther(['sword',...matrix.elements]);
   }
  }
  if(imported&&type==='healer'&&m===cube&&sy===1.34){
   const key=m.id+'|'+(painted?.key??painted)+'|painted',pool=dynamicPools.get(key);
   const mesh=pool?.[usedPools.get(key)-1];
   if(mesh){mesh.updateMatrix();window.traceOther(['staff',...mesh.matrix.elements]);}
  }
  if(imported&&type==='archer'&&(m===curvedBow||region==='string'||m===cube&&Math.abs(sy-(socket?.bow?.aim!==undefined?.85:1)*.014)<1e-9)){
   const key=m.id+'|'+(painted?.key??painted)+'|painted';
   const pool=dynamicPools.get(key),mesh=pool?.[usedPools.get(key)-1];
   if(mesh)window.tracePart(m,region,mesh.position.toArray(),mesh.scale.toArray(),[mesh.rotation.x,mesh.rotation.y,mesh.rotation.z],mesh.geometry);
  }
  if(outlineBoost`)
 .replace(' camera.lookAt(cameraRig.x,studyingInfantry()?.36:0,cameraRig.z);',` camera.lookAt(cameraRig.x,studyingInfantry()?.36:0,cameraRig.z);
 if(window.topShot){camera.position.set(cameraRig.x,12,cameraRig.z+.0001);camera.lookAt(cameraRig.x,0,cameraRig.z);}`);
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const hashes=files.map(f=>hash(fs.readFileSync(f))),errors=[],data={hashes,errors,rows:[],shots:[]};
 const mode=process.argv[2]||'measure';
 function save(){fs.writeFileSync('../p6c1lab/log/'+mode+'.json',JSON.stringify(data));}
 try{
  async function open(i){
   const p=await b.newPage({offline:true,viewport:mode==='photos'?{width:1160,height:660}:{width:530,height:330}});
   p.on('pageerror',e=>{errors.push(String(e));console.log(e.message)});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('http://localhost:3000/',r=>r.fulfill({body:modified(fs.readFileSync(files[i],'utf8')),contentType:'text/html'}));
   await p.goto('http://localhost:3000/');await p.waitForFunction(()=>!!window.t);
   await p.evaluate(()=>{performance.now=()=>10000});
   return p;
  }
  const p=await open(0),q=await open(1);
  const call=(p,k,...args)=>p.evaluate(([k,args])=>t[k](...args),[k,args]);
  data.builds=[await call(p,'frame'),await call(q,'frame')];
  async function shot(page,profile,view,name){
   await call(page,'angles',view);
   const d=await call(page,'picture',profile,!!name);
   if(name){fs.writeFileSync('../p6c1lab/views/'+name+'.png',Buffer.from(d.r.image,'base64'));data.shots.push(name);}
   delete d.r.image;return d;
  }
  if(mode==='history'){
   for(const [page,profile] of [[p,'p06'],[q,'p06']])await call(page,'load','bow',profile,1.14);
   for(const [dt,cmd]of [[8,null],[24,'bow'],[45,null]]){
    if(cmd)for(const page of [p,q])await call(page,'command',cmd);
    for(const page of [p,q])await call(page,'advance',dt);
    const a=await shot(p,'p06','tactical'),b=await shot(q,'p06','tactical');
    assert.deepEqual(a.models,b.models);
    for(const [i,model]of a.bows.entries()){
     const row=b.bows[i];
     assert.deepEqual(model.limb,row.limb);
     assert.deepEqual(model.strings,row.strings);
     assert.deepEqual(model.arrowEnd,row.arrowEnd);
    }
    data.rows.push({dt,figures:a.models.length,bows:a.bows.length});
   }
  }else if(mode==='photos'){
   const picked=Number(process.argv[3]||28);
   for(const [phase,steps]of [['standby',8],['aim',picked],['crossfire',44]])for(const [profile,page]of [['p06',p],['c01',q]]){
    await call(page,'load','bow',profile,1.14);
    if(phase==='aim')await call(page,'command','bow');
    if(phase==='crossfire'){
     await call(page,'advance',8);await call(page,'command','bow');await call(page,'advance',80);
     await call(page,'command','clear');await call(page,'advance',36);await call(page,'command','switch');
    }
    await call(page,'advance',steps);
    for(const view of (phase==='crossfire'?['overhead','tactical']:['body-left','body-right','body-front','overhead','tactical'])){
     const d=await shot(page,profile,view,profile+'-'+phase+'-'+view);
     console.log(profile,phase,view,d.bows.map(b=>b.draw.toFixed(2)).join(' '));
    }
   }
  }else{
   const kindList=mode==='control'?['mixed','backup','mira']:['bow'];
   for(const k of kindList)for(const scale of (mode==='control'?[1.14]:['nock','death'].includes(mode)?[1.14]:[1.06,1.14,1.22])){
    for(const [page,profile] of [[p,'p06'],[q,'c01']])await call(page,'load',k,profile,scale);
    const steps=mode==='turn'?[[120,'march','march'],[174,'turn','turn']]:mode==='death'?[[8,null,'idle'],[8,'bow','first-cue'],[276,'vulnerable','target-health'],[130,'clear','disengage']]:mode==='nock'?[[6,null,'idle'],[52,'bow','fire']]:k==='bow'?[[8,null,'idle'],[80,'bow','fire'],[36,'clear','recover'],[56,'switch','retarget'],[4,'damage','casualties'],[12,'restore','restore'],[32,'clear','settle'],[44,'march','march'],[110,'turn','turn']]:k==='mixed'?[[8,null,'idle'],[36,'mixed','combat'],[48,'march','march']]:[[12,null,k]];
    for(const [n,cmd,phase]of steps){
     if(cmd)for(const page of [p,q])await call(page,'command',cmd);
     const stride=mode==='control'?n:['death','turn'].includes(mode)?12:(scale===1.14?4:8);
     for(let j=0;j<n;j+=stride){
      const dt=Math.min(stride,n-j);
      for(const page of [p,q])await call(page,'advance',dt);
      const [before,after]=await Promise.all([call(p,'stateVector'),call(q,'stateVector')]);
      if(before!==after)fs.writeFileSync('../p6c1lab/log/mismatch.json',JSON.stringify([JSON.parse(before),JSON.parse(after)]));
      assert.equal(hash(before),hash(after),k+' '+phase+' '+j);
      const scene=await call(q,'scene'),camera=k==='mixed'?'mixed':'tactical';
      const a=await shot(p,'p06',camera),b=await shot(q,'c01',camera);
      const off=k==='bow'?await shot(q,'open',camera):null;
      if(k!=='bow'){
       assert.deepEqual(a.models.filter(x=>x.type!=='archer'||!x.imported),b.models.filter(x=>x.type!=='archer'||!x.imported));
       assert.deepEqual(a.other,b.other,'Sword and staff transforms');
      }
      else{
       assert.deepEqual(a.models.filter(x=>!x.ordinary),b.models.filter(x=>!x.ordinary));
       for(const model of b.models.filter(x=>x.imported&&x.type==='archer'))
        assert.ok(b.occ.some(o=>Math.hypot(o[0]-model.x,o[2]-model.z)<1e-8),'Occlusion positions');
      }
      for(const bow of b.bows){
       assert.ok(Math.hypot(...bow.limb.anchor.map((x,i)=>x-bow.grip[i]))<1e-5,'Actual bow grip');
       assert.ok(bow.limb.clear>0,'Bow ground clearance '+bow.limb.clear);
       if(bow.arrowEnd){
        assert.equal(bow.release,false);
        assert.ok(Math.min(...bow.strings.flat().map(x=>Math.hypot(...x.map((v,i)=>v-bow.arrowEnd[i]))))<1e-5,'Nock joins string');
       }
       if(bow.draw===0){
        const {anchor,edge}=bow.limb,f=[Math.sin(bow.heading),0,Math.cos(bow.heading)];
        assert.ok(edge.reduce((s,x,i)=>s+(x-anchor[i])*f[i],0)>.08,'Forward curved edge');
       }
      }
      data.rows.push({k,scale,phase,cmd,dt,trace:hash(after),scene,targets:await call(q,'targets'),a,b,off});
     }
     save();console.log(k,scale,phase,data.rows.length);
    }
   }
  }
  assert.deepEqual(errors,[]);save();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
