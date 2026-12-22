// Run the committed profile probe's instruments on the three assembled builds.
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const hash=x=>require('crypto').createHash('sha256').update(x).digest('hex');
const tag=process.argv[2],scenario=process.argv[3]||'straight',out=process.argv[4]||'../f3';
const file={c05:'../p6c5-delivery/Veilwards_P-VIS-02-P06-C05_Solo.html',p01:'../p7-delivery/Veilwards_P-VIS-02-P07-P01_Solo.html',c03:'dist/Veilwards_P-VIS-02-P07-P01-C03_Solo.html',c02:'../par-delivery/Veilwards_P-VIS-02-P07-P01-C02_Solo.html',c01:'../compat-delivery/Veilwards_P-VIS-02-P07-P01-C01_Solo.html'}[tag];
const code=fs.readFileSync('tools/captain_probe.cjs','utf8');
const source=fs.readFileSync('tools/infantry_review.cjs','utf8');
const shared=source.slice(source.indexOf('function probe(){'),source.indexOf('async function run(){')).replaceAll('performance.now()','clock()').replace('if(i<n-1)prepareIndividualVisuals(state.time);','');
function extra(){
 window.setup=k=>{
  window.detail=true;window.next=0;
  load('defaults');
  if(typeof captainPercent!=='undefined'){
   const levels={legacy:[100,115],minimum:[70,100],maximum:[100,130],contrast:[70,130],equal:[100,100]};
   [followerPercent,captainPercent]=levels[window.level]||[85,125];
  }
  if(k==='prior'||k==='old'){
   const e=document.querySelector('#infantryTrain [aria-label="Infantry finish"]');
   e.value=k==='old'?'arrival-c01':'profiles-p01';e.onchange();
  }
  if(k==='reference')infantryLineup('roster');
  if(k==='demo'||k==='battle')captainDrill(k==='demo'?'defaults':'battle');
  if(k==='solo'||k==='archer'||k==='pursuit'){
   $('trainingClearAll').onclick();spawn(k==='archer'?'hero:archer':'hero:vanguard',9,6);
   resetTrainingCombatTest();replaceViewerSelection([],null);
  }
  if(k==='owner'){
   $('trainingClearAll').onclick();
   ['vanguard','archer','lancer','healer'].forEach((t,i)=>spawn('hero:'+t,6+i*2,6));
   resetTrainingCombatTest();replaceViewerSelection([],null);
  }
  if(k==='slope')cmd('slope');
  lab.camera(9,7.8,7.9);
 };
 window.legacy=(m,x,y,z,sx,sy,sz,angle,pitch,roll,group)=>{
  const d=models.at(-1);if(!d||d.imported)return;
  if(m===ceramicBody||m===ceramicHead||m===ceramicHat||m.appearanceEquipment||group==='weapons'){
   if(m===ceramicHead){
    const p=m.geometry.attributes.position;
    d.headTop=Math.max(...Array.from({length:p.count},(_,j)=>p.getY(j)))*sy+y-d.y;
    d.headMesh=m.geometry.id;
   }
   (d.legacy??=[]).push([x,y,z,sx,sy,sz,angle,pitch,roll]);
  }
 };
 window.loop=(kind,first,last,photos)=>{
  const list=[];
  const order=(s,type,x,z,targetId)=>{if(!applyLocalSquadAction(s.id,{type,x,z,targetId}))throw Error('order '+type)};
  for(let i=first;i<=last;i++){
   const all=state.squads,s=all[0];seed();
   if(kind==='sizes'||kind==='reference'){
    if(i===1)cmd(1.06);if(i===2)cmd(1.14);
   }
   if(i===5){
    if(kind==='pursuit'){
     spawn('enemy',9,11);order(s,'attack',9,11,state.enemies[0].id);
    }else if(!['battle','demo','archer'].includes(kind))
     for(const u of all)order(u,'move',u.x+(kind==='diagonal'?1:0),kind==='short'?7:kind==='long'?12:8);
    if(kind==='archer')spawn('enemy',9,9);
   }
   if(kind==='short'&&(i===120||i===230))for(const u of all)order(u,'move',Math.round(u.x),i===120?8:9);
   if(kind==='repeat'&&i===123)for(const u of all)order(u,'move',u.x,10);
   if(kind==='interrupt'){
    if(i===26)for(const u of all)order(u,'move',u.x,4);
    if(i===68)for(const u of all)order(u,'hold',u.x,u.z);
    if(i===90){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('50')}
    if(i===112)$('trainingHeal').onclick();
    if(i===125)for(const u of all)order(u,'move',u.x,8);
   }
   if(kind==='pursuit'&&i===166){spawn('enemy',10,9);order(s,'attack',10,9,state.enemies.at(-1).id)}
   if(kind==='archer'&&i===42)$('trainingHeal').onclick();
   if(i<window.next)continue;
   const n=kind==='hz30'?2:kind==='uneven'?[1,2,1,3,1,4,2][i%7]:1;
   window.next=i+n;
   window.detail=kind==='reference'||kind==='sizes'||i===2||kind==='archer'||kind==='battle'||kind==='demo';
   if(photos&&i>=photos[0]){
    lab.camera(9,7.9,photos[1]?2.1:7.9);
    window.topView=photos[1];
    list.push(run.sample(1,'image').image);continue;
   }
   const r=run.sample(n);
   if(photos)continue;
   const leaders=all.map(u=>{
    const d=r.models.find(v=>v.squadId===u.id&&!v.enemy&&v.slot===null);
    if(!d||!d.parts)return null;
    const g=individualVisuals.get(u.id),hero=g?.hero;
    const peer=r.models.find(v=>v.squadId===u.id&&v.slot!==null);
    const flag=g?.banner,member=g?.members.get(peer?.slot);
    const cloth=bannerCloths.get(u.id)?.cloth;
    if(cloth)cloth.updateMatrix();
    const neighbor=peer&&{id:peer.slot,phase:peer.phase,gait:peer.motion,heading:peer.heading,hop:peer.turnHop,
      off:member?.off,lunge:member?.lunge,torso:peer.parts?.[0].matrix.slice(12,15),feet:peer.feet};
    const fabric=cloth&&[cloth.matrix.elements.slice(),...cloth.geometry.attributes.position.array];
    const marks={peerTorso:neighbor?.torso,peerLeft:neighbor?.feet?.[0],peerRight:neighbor?.feet?.[1],root:[d.x,d.y,d.z],torso:d.parts[0].matrix.slice(12,15),head:d.crown,left:d.feet[0],right:d.feet[1],grip:d.hand,tip:d.tip,
     peer:peer&&[peer.x,peer.y,peer.z],banner:flag&&[u.x-9+flag.x,terrain(u.x,u.z),u.z-7+flag.z]};
    const pixels={};
    for(const [k,p] of Object.entries(marks))if(p){
     const q=new THREE.Vector3(...p).project(camera);
     pixels[k]=[(q.x+1)*canvas.width/2,(1-q.y)*canvas.height/2];
    }
    return {neighbor,fabric,geometry:d.parts[0].hash,marks,pixels,frame:[canvas.width,canvas.height],reason:g?.why,anchorPhase:WALK_VISUAL_CACHES[0].get(u.id)?.phase,id:u.id,type:u.type,anchor:[u.x,u.z],route:u.route.length,end:u.route.at(-1),speed:u.moveVelocity,
     turn:u.turnProgress,heading:u.heading,body:u.bodyHeading,off:hero?[hero.x,hero.z]:null,
     carry:g?.traceCarry,recovery:g?.warbandRecovery,step:g?.lastDelta,lunge:lungeWave(u.attackPulse||0,.12,.11,.34),
     ground:terrain(u.x+(hero?.x||0),u.z+(hero?.z||0)),followers:u.soldiers,role:d.type,profile:d.profile,
     root:[d.x,d.y,d.z],gait:d.motion,phase:d.phase,hop:d.turnHop,lean:d.lean,torso:d.parts?.[0].matrix.slice(12,15)??d.legacy?.[0].slice(0,3),
     feet:d.feet,weapon:d.props?.[0]?.matrix.slice(12,15)??d.legacy?.[3]?.slice(0,3),swing:d.swing};
   });
   list.push({i:i+n-1,dt:n/60,t:state.time,mode:individualAnimationMode,leaders,state:r.state,models:detail?r.models:undefined});
  }
  return JSON.stringify(list);
 };
}
let probe=code.slice(code.indexOf('function fixture(){'),code.indexOf('(async()=>{'));
probe=probe.replace(' window.run={',' ('+extra.toString()+')(); window.run={')
 .replace('d.profile=style.profile?.id;',`if(!detail&&d.slot!==null&&d.slot!==0)return;d.profile=style.profile?.id;d.lean=socket.lean;d.feet=[];`)
 .replace('   return {mesh:b.id',`   if(i===1||i===3){
    const p=style.parts[i].sole.reduce((a,b)=>a[1]<b[1]?a:b);
    d.feet.push(v.fromArray(p).applyMatrix4(m).toArray());
   }
   return {mesh:b.id`)
 .replace('  const batch=shape.', '  if(!d.props)return;const batch=shape.')
 .replace('motion:Number(motion)','phase:walkPhase,motion:Number(motion)');
probe=probe.replace('    low=Math.min(low,v.y-d.y);high=', '    if(!i&&b.geometry.attributes.region.getX(n)===4)d.headTop=Math.max(d.headTop??0,v.y-d.y);low=Math.min(low,v.y-d.y);high=');
probe=probe.replace('    v.applyMatrix4(m);',`    v.applyMatrix4(m);
    if(!i&&b.geometry.attributes.region.getX(n)===4&&(!d.crown||pos.getY(n)>d.topY)){d.crown=v.toArray();d.topY=pos.getY(n)}`)
 .replace('  const grip=[',`  if(!d.tip||region==='tip'&&d.props.length===1||region==='orb'&&d.props.length===1){
   let max=-1;
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(m);
    const distance=v.distanceToSquared(new THREE.Vector3(...d.hand));
    if(distance>max){max=distance;d.tip=v.toArray()}
   }
  }
  const grip=[`);
const modify=new Function('shared','mode',probe+';return modify')(shared,'check');
const raw=fs.readFileSync(file,'utf8');
const html=modify(raw)
 .replace('  hero=false;scale=1;',`  if(window.exchange&1){
    const m=individualVisuals.get(leader.id).members.get(0);
    motion=m.gait;walkPhase=m.localPhase;
   }
  hero=false;scale=1;`)
 .replace('if(captain)style=captainView(style,captain,type);',`if(captain){
   style=captainView(style,captain,type);
   if(window.exchange&2)style={...style,parts:slenderParts,torso:equippedTorso(type,true)};
  }`)
 .replace('  const regimentCarry=steadyRegiment','  group.why=!steadyWarband?"mode":!arrived?"no-end":!dt?"zero-time":slotsChanged?"roster":arrivalStep2<=1e-10?"no-step":warbandCarry?"eligible":"step-bound";group.traceCarry=warbandCarry;group.lastDelta=[dx,dz];const regimentCarry=steadyRegiment')
 .replace('1,pitch+tilt,roll);if(imported','1,pitch+tilt,roll);window.legacy(m,wx,wy,wz,sx*k,sy*height*k,sz*k,angle+yaw,pitch+tilt,roll,group);if(imported')
 .replace(' camera.lookAt(cameraRig.x,studyingInfantry()?.36:0,cameraRig.z);','$& if(window.topView){camera.position.set(cameraRig.x,12,cameraRig.z+.0001);camera.lookAt(cameraRig.x,0,cameraRig.z);}');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const photos=scenario==='photos',wide=scenario==='lineup';
  const p=await b.newPage({offline:true,viewport:photos?{width:920,height:480}:wide?{width:1100,height:540}:{width:850,height:460}});
  const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
  await p.goto('http://localhost:3000/',{timeout:150000});await p.waitForFunction(()=>!!window.run,null,{timeout:120000});
  await p.evaluate(()=>performance.now=()=>10000);
  const level=process.argv[5]||'default';
  await p.evaluate(v=>window.level=v,level);
  if(scenario==='swap'){
   for(let mask=0;mask<4;mask++){
    const rows=JSON.parse(await p.evaluate(m=>{window.exchange=m;setup('straight');return loop('straight',0,148,null)},mask));
    for(const r of rows){r.state=hash(r.state);delete r.models}
    fs.writeFileSync(out+'/log/'+tag+'-swap'+mask+'.json',JSON.stringify({hash:hash(raw),rows}));
    console.log('swap',mask,rows.length);
   }
   assert.deepEqual(errors,[]);return;
  }
  if(scenario==='lineup'){
   for(const k of ['owner','defaults','reference','archer']){
    await p.evaluate(k=>setup(k),k);
    for(const zoom of (k==='archer'?['wren']:['field'])){
     const im=await p.evaluate(([k,zoom])=>{
      lab.camera(zoom==='wren'?9:k==='reference'?8.5:9,5.9,zoom==='wren'?2.05:k==='reference'?14:k==='owner'?6.4:8.5);
      return run.sample(zoom==='field'?(k==='battle'?20:2):0,'image').image;
     },[k,zoom]);
     fs.writeFileSync(out+'/views/'+k+'-'+zoom+'-'+tag+'.png',Buffer.from(im,'base64'));
    }
   }
   assert.deepEqual(errors,[]);return;
  }
  const plans={straight:185,hz30:185,uneven:185,repeat:320,short:350,long:404,diagonal:252,slope:235,interrupt:320,pursuit:320,archer:70};
  if(tag!=='c05')Object.assign(plans,{demo:4,battle:24});

  Object.assign(plans,{sizes:2,reference:2});
  for(const [kind,last] of Object.entries(scenario==='all'?plans:photos?{rts:123,over:123}:{[scenario]:plans[scenario]??185})){
   await p.evaluate(k=>setup(k),photos?'straight':kind);
   const rows=[];
   for(let i=0;i<=last;i+=30){
    const part=JSON.parse(await p.evaluate(args=>loop(...args),[photos?'straight':kind,i,Math.min(i+29,last),photos?[118,kind==='over']:null]));
    for(const r of part){
     if(photos){fs.writeFileSync(out+'/views/'+kind+'-'+tag+'-'+(118+rows.length)+'.png',Buffer.from(r,'base64'));rows.push(null)}
     else{r.state=hash(r.state);rows.push(r)}
    }
   }
   assert.deepEqual(errors,[]);
   fs.writeFileSync(out+'/log/'+tag+(level==='default'?'':'-'+level)+'-'+kind+'.json',JSON.stringify({hash:hash(raw),rows}));
   console.log(tag,kind,rows.length);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
