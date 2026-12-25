// Headless Solo review. Only the in-memory test copy substitutes a fixed clock for the RAF loop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const mode=process.argv[2]||'review',out=process.argv[3]||'test-results/infantry';
fs.mkdirSync(out,{recursive:true});
function probe(){
 const gl=renderer.getContext(),pixel=new Uint8Array(4);
 const device=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 const shadow=renderer.shadowMap.render;
 let shadowCalls=0,shadowTime=0,shadowTriangles=0;
 renderer.shadowMap.render=function(...args){
  const info=renderer.info.render,c=info.calls,t=info.triangles,before=performance.now();
  try{return shadow.apply(this,args);}finally{
   shadowCalls+=info.calls-c;shadowTriangles+=info.triangles-t;shadowTime+=performance.now()-before;
  }
 };
 function advance(n){
  for(let i=0;i<n;i++){
   if(state.phase==='showcase')updateVisualShowcase(1/60);else update(1/60,1/60);
   if(i<n-1)prepareIndividualVisuals(state.time);
  }
 }
 function load(kind){
  let seed=438;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  startTrainingGround();
  if(['lineup','walk','fight','terrain'].includes(kind))infantryLineup(kind);
  else if(['idle','army','battle'].includes(kind)){
   benchmarkPrepareTraining({armies:9,active:true});
   if(kind!=='battle'){
    $('trainingClearEnemies').onclick();
    if(kind==='army')for(const s of state.squads)applyLocalSquadAction(s.id,{type:'move',x:s.x,z:s.z+5});
   }
  }else if(!loadIndividualDemo(kind))throw Error('Failed to load '+kind);
 }
 function stats(){
  let instances=0,batches=0,capacity=0,used=0,geometryBytes=0,infantryBytes=0,infantryBatches=0;
  const seen=new Set(),materials=new Set();
  scene.traverseVisible(o=>{
   if(!o.isMesh)return;
   materials.add(o.material);
   if(o.isInstancedMesh&&o.count){
    batches++;instances+=o.count;
    if(o.name.startsWith('Infantry '))infantryBatches++;
    for(const a of [o.instanceMatrix,o.instanceColor])if(a){
     capacity+=a.array.byteLength;used+=o.count*a.itemSize*a.array.BYTES_PER_ELEMENT;
    }
   }
   for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])if(a&&!seen.has(a)){
    seen.add(a);geometryBytes+=a.array.byteLength;
    if(o.name.startsWith('Infantry '))infantryBytes+=a.array.byteLength;
   }
  });
  const info=renderer.info.render;
  return {materials:materials.size,programs:renderer.info.programs.length,calls:info.calls,triangles:info.triangles,shadowCalls,shadowTriangles,shadowTime,
   controllerMs:infantryCpu,batches,instances,capacity,used,geometryBytes,infantryBytes,infantryBatches,
   imported:infantryCount,mask:selectedOutlineParts,banners:bannerUploads};
 }
 function sample(active,steps=0,photo=false){
  selectInfantryModel(active===true?'equipped':active===false?'original':active);
  advance(steps);
  shadowCalls=shadowTime=shadowTriangles=0;
  const start=performance.now();
  render();
  const submit=performance.now()-start;
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const synchronized=performance.now()-start;
  const members=[...individualVisuals.values()].flatMap(g=>[...g.members.values()]);
  const result={...stats(),submit,synchronized,seconds:state.time,frameSize:[gl.drawingBufferWidth,gl.drawingBufferHeight],
   moving:state.squads.filter(s=>s.moveVelocity>.09).length,
   swings:members.filter(m=>Math.abs(m.gesture?.swing||0)>.05).length,
   gait:members.filter(m=>m.gait>.1).length};
  if(photo){
   const c=document.createElement('canvas');c.width=gl.drawingBufferWidth;c.height=gl.drawingBufferHeight;
   const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0,c.width,c.height);ctx.drawImage(fxLayer,0,0,c.width,c.height);
   result.image=c.toDataURL('image/png').split(',')[1];
  }
  return result;
 }
 function triangles(){
  const n=shape=>shape.count/3;
  const body=[ceramicBody,ceramicSkirtBand,ceramicShoulder,cube,ceramicHead,ceramicHat].reduce((sum,m)=>sum+n(m),0)+6*n(ball);
  return {body,sword:n(getRefinedSword('regiment',false,null)),lance:n(lanceShaft(false))+n(spearTip)+n(ball)};
 }
 function styleColors(){
  return [...infantryStyles].filter(([,s])=>s.frame===infantryFrame).map(([key,s])=>[key,s.palette.map(c=>c.getHexString())]);
 }
 function camera(x,z,span,yaw=0){
  Object.assign(cameraRig,{x:x-9,z:z-7,span,yaw});resize();
 }
 function position(){
  return state.squads.map(s=>[s.id,s.type,s.formation,s.x,s.z,s.soldiers,s.heading,terrain(s.x,s.z)]);
 }
 function transitions(){
  const results={};
  for(const kind of ['lineup','walk','fight']){
   load(kind);
   const track=[];
   for(let t=0;t< (kind==='lineup'?60:kind==='walk'?640:240);t++){
    advance(1);prepareIndividualVisuals(state.time);
    const group=individualVisuals.get(state.squads[0].id),m=group?.members.get(1);
    if(!m)continue;
    if(!t&&kind==='lineup')results.stations=state.squads.flatMap(s=>[...individualVisuals.get(s.id).members.values()].map(v=>
     [s.id,v.slot,s.x+v.off.x+(v.x||0),s.z+v.off.z+(v.z||0)]));
    const pose=figurinePose(m.type,m.gait,1.1+m.localPhase,m.gesture);
    const previousPitch=pose.heldPitch;
    vanguardCarry='prior';
    applyEquipmentCarry(pose,m.type,m.gait,1.1+m.localPhase,m.gesture);
    vanguardCarry='front';
    const front=figurinePose(m.type,m.gait,1.1+m.localPhase,m.gesture);
    applyEquipmentCarry(front,m.type,m.gait,1.1+m.localPhase,m.gesture);
    vanguardCarry='stable';
    const stable=figurinePose(m.type,m.gait,1.1+m.localPhase,m.gesture);
    applyEquipmentCarry(stable,m.type,m.gait,1.1+m.localPhase,m.gesture);
    track.push([t,m.gait||0,m.gesture.swing,m.heading,pose.leg,previousPitch,pose.freePitch,pose.heldPitch,front.heldPitch,front.swordRoll,stable.heldPitch,stable.swordRoll,stable.heldRoll]);
   }
   results[kind]=track;
  }
  return results;
 }
 function feet(){
  let worst=0,count=0;
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3();
  for(const style of infantryStyles.values()){
   const legs=[1,3];
   for(let i=0;i<style.batches[0].count;i++){
    let low=Infinity;
    for(const index of legs){
     style.batches[index].getMatrixAt(i,matrix);
     for(const pt of style.parts[index].sole)low=Math.min(low,v.fromArray(pt).applyMatrix4(matrix).y);
    }
    style.batches[0].getMatrixAt(i,matrix);
    const expected=terrain(matrix.elements[12]+9,matrix.elements[14]+7);
    worst=Math.max(worst,Math.abs(low-expected));count++;
   }
  }
  return {worst,count};
 }
 benchmarkResizeShadowMap(512,512);
 window.lab={study:inspectInfantry,transitions,carry:value=>{vanguardCarry=value?'stable':'front';},
  resetView:()=>resetCameraView(),
  order:(dx,dz)=>{for(const s of state.squads)applyLocalSquadAction(s.id,{type:'move',x:s.x+dx,z:s.z+dz});},
  follow:kind=>{
   const s=state.squads[0];
   if(kind==='march')camera(s.x-.39,s.z+.16,1.19,0);
   else camera(s.x,s.z-.24,2.35,.32);
  },
  snapshot:()=>JSON.stringify(packState()),
  pools:()=>[...infantryStyles.values()].flatMap(s=>s.batches.map(b=>[b.id,b.geometry.id,b.material.id])),
  kit:(hat='class',long=true)=>{infantryHat=hat;extendedHem=long;},
  helmet:()=>{const field=$('helmet-hex');field.value='3354d9';field.oninput();},
  studyPose:(motion,phase,swing)=>{window.studyPose={motion,phase,swing};},scale:v=>figurineScale=v,device,triangles,load,sample,colors:styleColors,camera,position,advance,feet,
  selected:id=>setSelected(id),owner:v=>infantryOwners=v,
  move:()=>advanceIndividualDemo(),show:()=>{reset();return startVisualShowcase();},
  act:id=>$(id).click(),shadow:v=>benchmarkSetShadow(v),
  frame:()=>BENCHMARK_BUILD,glError:()=>gl.getError(),
  palette:()=>{
   for(const [id,val] of Object.entries({uniform:'9e44e0',head:'f9b852',mitts:'76ffad'})){
    const field=$(id+'-hex');field.value=val;field.oninput();
   }
   $('swordModel').value='refined';applyShowcaseAppearance();
   editWeaponColor('sword','blade',colorHsl('#ffdb48'));editWeaponColor('lance','handle',colorHsl('#f5a239'));
   return [swordFacingViews.length,lanceShaftViews.length];
  },
  matte:()=>{$('cloth').value='matte';applyShowcaseAppearance();},
  focus:(i,span)=>infantryCamera(state.squads[i],span),
  hooks:()=>[swordFacingViews.length,lanceShaftViews.length],
  center:()=>state.squads.reduce((a,s)=>a+s.z,0)/state.squads.length
 };
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[];
 try{
  const viewport=['bench','carrybench'].includes(mode)?{width:640,height:360}:['motion','carryfilm','stability'].includes(mode)?{width:800,height:450}:{width:1200,height:720};
  const page=await browser.newPage({viewport,offline:true});
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text());}});
  const file=path.join(__dirname,'../dist/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_Solo.html');
  const html=fs.readFileSync(file,'utf8');
  let test=html.replace('let scaledSoldiers=true,', 'let scaledSoldiers=false,').replace('let archerCorrection=true;', 'let archerCorrection=false;').replace('let rosterFinish=true;', 'let rosterFinish=false;').replace('let silhouetteFinish=true;', 'let silhouetteFinish=false;').replace('scheduleFrame();\n})();',()=> '('+probe.toString()+')();\n})();');
  assert.notEqual(test,html);
  // These suites specifically assert the historical stroke endpoint. Exercise
  // that profile intact. The new matrix checks cover Compact independently.
  if(mode==='stability'||mode==='measure')test=test.replace('let compactFinish=true;','let compactFinish=false;');
  if(['inspect','review','stability'].includes(mode)){
   test=test.replace('false,type,0,0,false,1,0,false,tint,0,0,','false,type,0,window.studyPose?.motion||0,false,1,0,false,tint,0,window.studyPose?.phase||0,')
    .replace("null,'regiment',false,null,0,0,null,true);","null,'regiment',false,null,0,0,window.studyPose||null,true);");
  }
  if(mode==='stability'){
   // Recover the grip and tip from the actual equipment submission, in the
   // Soldier's frame. Read the hand independently from the instanced arm.
   test=test.replace('turnHop);\n }else{\n const bodyW=',`turnHop);
  if(type==='vanguard'){
   const arm=style.batches[2],matrix=new THREE.Matrix4();
   arm.getMatrixAt(arm.count-1,matrix);
   window.palm=new THREE.Vector3(...equippedGrip.vanguard).applyMatrix4(matrix);
  }
 }else{
 const bodyW=`).replace('  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,',`
  if(imported&&type==='vanguard'&&m.appearanceEquipment){
   const local=p=>p.sub(new THREE.Vector3(x,y,z)).applyAxisAngle(new THREE.Vector3(0,1,0),-angle).toArray();
   const anchor=new THREE.Vector3(wx,wy,wz);
   const tip=local(new THREE.Vector3(0,REFINED_SWORD_TIP*k,0)
    .applyEuler(new THREE.Euler(pitch+tilt,angle+yaw,roll,'YXZ')).add(anchor));
   const error=anchor.distanceTo(window.palm);
   window.captureCarry.push({x,z,angle,gait:Number(motion),swing:gesture?.swing||0,grip:local(anchor),tip,error,roll});
  }
  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,`);
  }
  if(mode==='measure'){
   test=test.replace('window.lab={study:',()=> 'window.lab={measure:('+require('./infantry_projection.cjs').toString()+'),study:')
    .replace('  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,',`
  if(window.collect)window.collect(m.geometry,new THREE.Matrix4().compose(new THREE.Vector3(wx,wy,wz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch+tilt,angle+yaw,roll,'YXZ')),
    new THREE.Vector3(sx*k,sy*height*k,sz*k)),m.appearanceEquipment?'weapons':group);
  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,`)
    .replace('writeFigureInstanceTransform(batch,batch.count++,x,y,z,k,k,k,angle,pitch,roll);',`$&
 if(window.collect){
  const transform=new THREE.Matrix4();batch.getMatrixAt(batch.count-1,transform);
  window.collect(part.geometry,transform);
 }`);
  }
  if(mode==='review'){
   // Cross-check the actual arm instance matrix against the submitted equipment transform.
   test=test.replace(
    'turnHop);\n }else{\n const bodyW=',`turnHop);
  const arm=style.batches[2],matrix=new THREE.Matrix4();
  arm.getMatrixAt(arm.count-1,matrix);
  window.hand=new THREE.Vector3(...(infantryChoice==='equipped'?equippedGrip[type]:infantryParts[2].grip)).applyMatrix4(matrix);
 }else{
 const bodyW=`).replace('  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,',`
  if(imported&&window.hand){
   const actual=new THREE.Vector3(wx,wy,wz);
   if(type==='lancer')actual.add(new THREE.Vector3(0,((socket.lanceGrip??.485)-.690)*k,0).applyEuler(new THREE.Euler(pitch+tilt,angle+yaw,roll,'YXZ')));
   if(type==='lancer'||m.appearanceEquipment){
    const r=window.sockets??={vanguard:0,lancer:0,worst:0};
    r[type]++;r.worst=Math.max(r.worst,actual.distanceTo(window.hand));
   }
   window.hand=null;
  }
  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,`);
  }
  await page.route('http://localhost:3000/',r=>r.fulfill({body:test,contentType:'text/html'}));
  await page.goto('http://localhost:3000/',{timeout:60000});
  await page.waitForFunction(()=>!!window.lab,null,{timeout:10000});
  const call=(name,...args)=>page.evaluate(([name,args])=>window.lab[name](...args),[name,args]);
  const data={sha256:require('node:crypto').createHash('sha256').update(html).digest('hex'),build:await call('frame'),renderer:await page.evaluate(()=>lab.device),version:browser.version(),triangles:await call("triangles"),viewport,samples:{}};
  const save=async(name,active=true,steps=0,photo=true)=>{
   const result=await call('sample',active,steps,photo);
   if(photo){fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(result.image,'base64'));delete result.image;}
   data.samples[name]=result;
   if(mode==='review')console.log(name,result.imported,result.triangles,result.swings,result.synchronized);
   return result;
  };
  console.log(data.renderer);
  const variants=['original','c01','c02','equipped'];
  if(mode==='stability'){
   data.frames=[];
   let frame=0;
   const pair=async(kind,steps=0,scale=1.14)=>{
    await call('advance',steps);
    const index=String(frame++).padStart(3,'0');
    if(kind==='march'||kind==='turn')await call('follow',kind);
    const rows=[];
    for(const stable of [false,true]){
     await call('carry',stable);
     await page.evaluate(()=>window.captureCarry=[]);
     const result=await save((stable?'after':'before')+index);
     const figures=await page.evaluate(()=>window.captureCarry);
     assert.ok(figures.length>0&&figures.every(a=>a.error<1e-5));
     const observed=figures[2]||figures[0];
     rows.push({...observed,worst:Math.max(...figures.map(a=>a.error)),count:figures.length,time:result.seconds});
    }
    const [before,after]=rows;
    for(const key of ['angle','gait','swing','x','z','time'])assert.equal(before[key],after[key],kind+' '+index+' '+key);
    data.frames.push({index,kind,scale,before,after});
   };
   await call('load','lineup');
   for(let i=0;i<54;i++){
    if(i===10)await call('order',0,2);
    await pair('march',5);
   }
   await call('order',2,0);
   for(let i=0;i<20;i++)await pair('turn',5);
   await call('load','fight');await call('camera',6.45,6.22,2.5,.48);
   for(let i=0;i<24;i++)await pair('fight',3);
   // Replay a measured ANIM-01 gesture on the same model at rest and at full gait.
   const swing=(await call('transitions')).fight;
   await call('study',-.36);await call('camera',8.65,7,1.18,0);
   for(const gait of [0,1])for(let i=0;i<24;i++){
    await call('studyPose',gait,i*.39,swing[i*3][2]);
    await pair(gait?'movingReplay':'idleReplay');
   }
   for(const scale of [1.06,1.14,1.22]){
    await call('scale',scale);
    for(const [angle,gait] of [[0,0],[0,.25],[0,1],[.75,.5],[1.57,1],[3.14,.15]]){
     await call('study',angle);
     await call('camera',8.65,7,1.16,0);
     await call('studyPose',gait,1.4,0);await pair('preset',0,scale);
    }
    await call('load','walk');await call('resetView');
    await pair('tactical',54,scale);
   }
   const march=data.frames.filter(f=>f.kind==='march');
   const spread=(rows,key,part)=>Math.max(...rows.map(r=>r[key][part][0]))-Math.min(...rows.map(r=>r[key][part][0]));
   assert.ok(march[0].after.gait===0&&march.some(f=>f.after.gait===1)&&march.at(-1).after.gait===0);
   for(const part of ['grip','tip']){
    assert.ok(spread(march,'before',part)>1e-5);
    for(const scale of [1.06,1.14,1.22]){
     const zero=data.frames.filter(f=>f.scale===scale&&f.after.swing===0);
     assert.ok(spread(zero,'after',part)<1e-5);
    }
   }
   for(const kind of ['idleReplay','movingReplay']){
    const rows=data.frames.filter(f=>f.kind===kind);
    assert.ok(rows.some(f=>f.after.swing<-.1)&&rows.some(f=>f.after.swing>.7));
    for(const f of rows.filter(f=>f.after.swing>=.7))assert.deepEqual(f.before,f.after);
    assert.ok(rows.at(-1).after.swing===0&&rows.at(-1).after.gait===(kind==='movingReplay'?1:0));
   }
  }
  if(mode==='carrybench'){
   data.matched=0;
   for(const kind of ['idle','army','battle']){
    await call('load',kind);
    // Prime the renderer and lazy shader variants before the paired warm-up frames.
    for(let i=0;i<3;i++)await call("sample",true,0,false);
    for(let j=-4;j<24;j++){
     let first,stateAtFrame,pools;
     for(const [i,on] of (j%2?[false,true]:[true,false]).entries()){
      await call('carry',on);
      const row=await save(kind+'-'+(on?'after':'before')+'-'+j,true,i?0:j===-4?24:4,false);
      if(!i){
       first=row;stateAtFrame=await call('snapshot');pools=await call('pools');
      }else{
       assert.ok(stateAtFrame===await call('snapshot'),'packed state changed on redraw');
       assert.deepEqual(await call('pools'),pools);
       for(const key of ['seconds','imported','infantryBatches','geometryBytes','materials','programs','instances','used'])
        assert.equal(row[key],first[key],kind+' '+j+' '+key);
       data.matched++;
      }
     }
     if(j%8===0)console.log(kind,j,first.synchronized,first.moving,first.swings);
    }
   }
  }
  if(mode==='carryfilm'){
   let frame=0;
   for(const [kind,n] of [['lineup',24],['walk',24],['fight',36]]){
    await call('load',kind);
    for(let i=0;i<n;i++,frame++){
     const center=await call('center');
     await call('camera',kind==='lineup'?6:6.5,kind==='walk'?center-.32:kind==='fight'?6.22:5.64,
      kind==='lineup'?1.85:2.55,kind==='lineup'?-.65*i/(n-1):kind==='walk'?.45:.86);
     for(const on of [false,true]){
      await call('carry',on);
      await save((on?'after':'before')+String(frame).padStart(3,'0'),true,on?0:5);
     }
    }
   }
  }
  if(mode==='compare'){
   const pair=async label=>{
    for(const on of [false,true]){
     await call('carry',on);await save(label+'-'+(on?'after':'before'));
    }
   };
   await call('load','idle');
   await pair('tactical');
   await call('load','lineup');
   for(const [label,yaw] of [['line',0],['angle',-.55],['profile',1.57]]){
    await call('camera',6,5.64,1.78,yaw);
    await pair(label);
   }
   for(const [label,yaw] of [['front',0],['oblique',-.55],['side',1.57]]){
    await call('study',yaw);
    await pair(label);
   }
   await call('study',0);
   for(const scale of [1.06,1.14,1.22]){
    await call('scale',scale);await pair('scale-'+scale);
   }
  }
  if(mode==='measure'){
   await call('load','lineup');
   for(const type of ['vanguard','lancer']){
    for(const choice of variants)for(const scale of ['c02','equipped'].includes(choice)?[1.06,1.14,1.22]:[1]){
     const result=await call('measure',choice,scale,type);
     data.samples[[choice,scale,type].join('-')]=result;
     console.log(choice,scale,type,JSON.stringify(result));
    }
    for(const scale of [1.06,1.14,1.22])for(const swing of [-.42,0,.5,1])for(const phase of [-1.57,1.57]){
     const row=await call('measure','equipped',scale,type,1,phase,swing);
     data.samples[[type,scale,swing,phase].join('-')]=row;
    }
   }
  }
  if(mode==='measure'){
   await call('scale',1.14);
   data.transitions=await call('transitions');
   const {lineup,walk,fight}=data.transitions;
   assert.ok(lineup.every(r=>r[1]===0&&r[4]===0&&r[5]===-.45));
   assert.ok(lineup.every(r=>r[7]===-1.095)&&walk.at(-1)[7]===-1.095&&Math.abs(fight.at(-1)[7]+1.095)<1e-5);
   assert.ok(lineup.every(r=>r[8]<r[7]));
   assert.ok(walk.filter(r=>r[1]===1).every(r=>r[8]===r[7]));
   for(const rows of [walk,fight])assert.ok(Math.abs(rows.at(-1)[8]-lineup[0][8])<1e-5);
   assert.ok([...walk,...lineup].every(r=>Math.abs(r[11]-lineup[0][11])<1e-5&&Math.abs(r[12]-lineup[0][12])<1e-5));
   assert.ok(fight.some(r=>r[2]>.7&&r[10]===r[8]&&r[11]===r[9]));
   for(const rows of [walk,fight])assert.ok(Math.abs(rows.at(-1)[10]-lineup[0][10])<1e-5);
   assert.ok(walk.some(r=>r[1]===1)&&walk.some(r=>r[1]>0&&r[1]<1)&&walk.at(-1)[1]===0);
   assert.ok(fight.some(r=>r[2]<-.1)&&fight.some(r=>r[2]>.5)&&Math.abs(fight.at(-1)[2])<.001);
   for(const k of ['lineup','walk','fight']){
    const rows=data.transitions[k];
    console.log(k,rows.length,rows[0],rows.at(-1),[1,2,4,5].map(i=>[Math.min(...rows.map(r=>r[i])),Math.max(...rows.map(r=>r[i]))]));
   }
  }
  if(mode==='inspect'||mode==='review'){
   for(const [label,yaw] of [['front',0],['side',Math.PI/2],['rear',Math.PI],['oblique',-.53]]){
    await call('study',yaw);
    for(const choice of label==='front'||label==='oblique'?variants:['c02','equipped'])await save(label+'-'+choice,choice);
   }
   await call('study',0);
   for(const scale of [1.06,1.22,1.14]){
    await call('scale',scale);await save('fit-'+scale);
   }
   for(const [hat,long] of [['none',false],['none',true],['class',false],['brim',true],['nasal',true]]){
    await call('kit',hat,long);await save(hat+'-'+(long?'long':'short'));
   }
   await call('kit');
   for(const [name,yaw,gait,phase,swing] of [
    ['inner',.72,0,0,0],['left',-1.57,0,0,0],['pass',-.72,1,1.57,0],
    ['stride-side',1.57,1,-1.57,0],['prepare',-.6,0,0,-.254],['reach',-.77,0,0,.816]
   ]){
    await call('study',yaw);await call('studyPose',gait,phase,swing);await save(name);
   }
   await call('studyPose',0,0,0);
   for(const [name,x] of [['vanguard',8.65],['lancer',9.35]]){
    for(const [view,yaw] of [['front',0],['oblique',-.62],['side',Math.PI/2],['back',Math.PI]]){
     await call('study',yaw);await call('camera',x,7,1,0);
     await save(name+'-close-'+view);
    }
   }
   await call('load','lineup');
   for(const choice of variants)await save('field-'+choice,choice);
   const pair=data.samples;
   assert.equal(pair['none-short'].triangles,pair['none-long'].triangles);
   assert.equal(pair['nasal-long'].triangles-pair['none-long'].triangles,448);
   assert.equal(pair['brim-long'].triangles-pair['none-long'].triangles,400);
   assert.equal(pair['field-c02'].infantryBatches,pair['field-equipped'].infantryBatches);
  }
  if(mode==='review'){
   await call('load','lineup');
   await call('camera',8,5.66,5.3,.14);
   await save('lineup-original',false,4);await save('lineup-c01','c01');await save('lineup-c02','c02');await save('lineup-equipped');
   await call('camera',6,5.64,1.65,.14);await save('vanguard-original',false);await save('vanguard-c01','c01');await save('vanguard-c02','c02');await save('vanguard-equipped');
   await call('camera',9,5.6,1.85,.12);await save('lancer-original',false);await save('lancer-c01','c01');await save('lancer-c02','c02');await save('lancer-equipped');
   await call('camera',5.60,6.02,1,.35);await save('detail');
   await call('camera',8,5.66,5.3,.14);await call('owner',true);await save('ownership');data.owners=await call('colors');await call('owner',false);
   await call('selected',0);await call('camera',6,5.7,2.7,.14);
   const selected=await save('selection');assert.ok(selected.mask>=20);
   await call('act','individualDemoCasualties');const hurt=await save('casualty',true,3);
   await call('act','individualDemoRestore');const restored=await save('restored',true,3);
   assert.ok(hurt.imported<selected.imported&&restored.imported===selected.imported);
   await call('load','army');await save('tactical-original',false,68);await save('tactical-c01','c01');await save('tactical-c02','c02');await save('tactical-equipped');
   for(const value of [1.06,1.22,1.14]){
    await call('scale',value);await save('scale-'+value);
   }
   await call('load','walk');await call('camera',8,6.8,4.6,.4);
   await save('march',true,78);data.marchFeet=await call('feet');
   await call('camera',6,6.96,1.74,.85);await save('stride',true,12);
   await call('load','terrain');data.terrain=[];
   for(let j=0;j<7;j++){
    const s=await save('terrain'+j,true,28,j===4);
    data.terrain.push({at:s.seconds,units:await call('position'),feet:await call('feet')});
   }
   await call('load','fight');await call('camera',8,6.23,4.6,.25);await save('melee',true,20);
   await call('camera',6.5,6.23,2.3,1.09);await save('swing',true,1);
   await call('camera',9.5,6.23,2.4,1.09);await save('thrust',true,1);
   data.sockets=await page.evaluate(()=>window.sockets);
   await call('load','disengage');await save('engagement',true,50,false);
   data.beforeMove=await call('position');await call('move');await save('disengage',true,136);data.afterMove=await call('position');
   await call('load','clearance');await call('act','individualDemoFormation');await call('focus',0,2.3);
   await save('formation',true,22);data.formation=await call('position');
   assert.ok(data.sockets.vanguard&&data.sockets.lancer&&data.sockets.worst<1e-5);
   assert.ok(await call('show'));await call('camera',6.5,7.6,2.7,.14);
   await save('showcase',true,4);data.before=await call('colors');
   await call('palette');await save('recolor');data.after=await call('colors');
   assert.ok(data.after.some(([,p])=>p[7]==='f9b852'));
   await call('helmet');await save('helmet-override');data.override=await call('colors');
   assert.ok(data.override.some(([,p])=>p[7]==='3354d9'&&p[4]==='f9b852'));
   await call('camera',11.5,7.6,2.7,.14);await save('lance-color');data.weapons=await call('hooks');
   await call('matte');await save('matte');assert.notDeepEqual(data.before,data.after);
  }else if(mode==='bench'){
   for(const kind of ['army','battle']){
    const modes=['original','c02','bare','equipped'];
    for(const active of (kind==='army'?modes:modes.slice().reverse())){
     await call('kit',active==='bare'?'none':'class');
     await call('load',kind);
     for(let j=-4;j<24;j++){
      const row=await save(kind+'-'+active+'-'+j,active==='bare'?'equipped':active,j===-4?24:4,false);
      if(j%8===0)console.log(kind,j,active,row.synchronized,row.moving,row.swings);
     }
    }
   }
  }else if(mode==='motion'){
   for(const active of ['original','c02','equipped']){
    await call('load','lineup');
    for(let i=0;i<=24;i++){
     await call('study',i*Math.PI/24);
     await save('idle-'+active+String(i).padStart(3,'0'),active,5);
    }
    for(const kind of ['walk','fight']){
     await call('load',kind);
     for(let i=0;i<48;i++){
      const center=await call('center');
      await call('camera',i<24?6.5:9.5,kind==='walk'?center-.32:6.22,2.75,kind==='walk'?.6:1.05);
      await save(kind+'-'+active+String(i).padStart(3,'0'),active,5);
     }
    }
   }
  }
  if(mode==='review'){
   assert.ok(data.marchFeet.count===16&&data.marchFeet.worst<1e-5);
   assert.ok(data.terrain.every(x=>x.feet.count===16&&x.feet.worst<1e-5));
   assert.ok(data.terrain.some(x=>x.units.some(u=>u[7]>.3)));
   assert.ok(data.samples.march.gait>0&&data.samples.melee.swings>0);
   assert.ok(data.weapons.every(x=>x>0)&&data.owners.length===4);
   assert.ok(data.after.some(([,p])=>p[1]==='9e44e0'&&p[4]==='f9b852'&&p[5]==='76ffad'));
   assert.ok(data.afterMove.some((u,i)=>u[3]>data.beforeMove[i][3]+1));
   assert.equal(data.formation[0][2],'shield');
  }
  data.glError=await call('glError');data.errors=errors;
  fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(data,null,2));
  assert.equal(data.glError,0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
