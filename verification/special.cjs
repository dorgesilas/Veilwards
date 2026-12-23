// Run the committed profile probe's instruments on the three assembled builds.
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const hash=x=>require('crypto').createHash('sha256').update(x).digest('hex');
const tag=process.argv[2],scenario=process.argv[3]||'straight',out=process.argv[4]||'../vf';
const file=tag==='old'?'../kw-delivery/Veilwards_P-VIS-02-P07-P02-P02_Solo.html':tag==='ref'?'../p6c5-delivery/Veilwards_P-VIS-02-P06-C05_Solo.html':'dist/Veilwards_P-VIS-02-P07-P02-P03_Solo.html';
const code=fs.readFileSync('tools/captain_probe.cjs','utf8');
const source=fs.readFileSync('tools/infantry_review.cjs','utf8');
const shared=source.slice(source.indexOf('function probe(){'),source.indexOf('async function run(){')).replaceAll('performance.now()','clock()').replace('if(i<n-1)prepareIndividualVisuals(state.time);','');
function extra(){
 window.testSetup=(reg,f,c)=>{
   lab.load('lineup');infantryOwners=false;smallSoldierScale=1;
   if(typeof captainPercent!=='undefined'){captainPercent=c;followerPercent=f}
   $('trainingClearAll').onclick();
   for(const [i,type] of ['vanguard','lancer','archer'].entries()){
    spawn((reg?'regiment:':'hero:')+type,5+i*4,6);
   }
   resetTrainingCombatTest();replaceViewerSelection([],null);
   window.detail=true;lab.camera(9,6,8);
 };
 window.eventAt=i=>{
  seed();
  const order=(z,x=0)=>state.squads.forEach(s=>applyLocalSquadAction(s.id,{type:'move',x:Math.round(s.x)+x,z}));
  if(i===4)order(8);
  if(i===155)for(const s of state.squads)spawn('enemy',Math.round(s.x),Math.round(s.z)+1);
  if(i===270){$('trainingClearEnemies').onclick();order(5)}
  if(i===310)order(9,1);
  if(i===390){selectTrainingDamageTarget('ally',state.squads[1].id);applyTrainingDamage('50')}
  if(i===410)$('trainingHeal').onclick();
  if(i===460){spawn('enemy',10,12);const s=state.squads[1];applyLocalSquadAction(s.id,{type:'attack',x:10,z:12,targetId:state.enemies.at(-1).id})}
  if(i===570){$('trainingClearEnemies').onclick();spawn('enemy',11,11)}
  if(i===615)$('trainingClearEnemies').onclick();
 };
 window.flags=()=>state.squads.map(s=>{
  const g=individualVisuals.get(s.id),b=g?.banner,c=bannerCloths.get(s.id)?.cloth;
  c?.updateMatrix();return [s.soldiers,g?.target?.id,g?.travelling,b?.x,b?.z,window.poles?.[s.id],c&&[...c.matrix.elements,...c.geometry.attributes.position.array]];
 });
 window.setLevel=(f,c)=>{followerPercent=f;captainPercent=c};
 window.trace=(start,end,mode)=>{
  const rows=[];
  for(let i=start;i<end;i++){
   if(i===0){setup(mode==='walk'?'defaults':'battle');window.due=0;}
   if(mode==='walk'){
    if(i===4||i===160||i===200)for(const s of state.squads)applyLocalSquadAction(s.id,{type:'move',x:Math.round(s.x),z:i===160?4:i===4?8:9});
   }else{
    if(i===320||i===392) $('trainingClearEnemies').onclick();
    if(i===324)spawn('enemy',7,7);
   }
   if(i<window.due)continue;
   const n=mode==='uneven'?[2,1,3,1,2,4,1][i%7]:1;
   window.due=i+n;
   window.tick=i;window.lanes=[];
   const r=run.sample(n);
   const all=state.squads.map(s=>[s.hp,s.heal,s.attackPulse,s.targetId,s.soldiers]);
   rows.push([i,r.state,all,flags(),r.models.filter(m=>!m.enemy&&m.parts).map(m=>[m.squadId,m.slot,m.type,m.x,m.y,m.z,m.heading,m.phase,m.motion,m.feet,m.parts.map(p=>p.hash),m.parts[0].matrix,m.hand,m.error,m.ready,m.swing,m.props.map(p=>[p.region,p.low,p.matrix]),m.blocked,m.locked]),window.lanes]);
  }
  return rows;
 };
 window.variants=()=>{
  load('defaults');window.detail=true;
  const collect=()=>{
   const r=run.sample(1);
   return {leaders:r.models.filter(m=>m.profile).map(m=>[m.type,m.profile,m.parts[0].hash,m.props.length]),colors:r.palettes.filter(([k])=>/\/(bran|kael|wren|mira|acolyte)$/.test(k))};
  };
  const base=collect();
  for(const s of state.squads)s.flash=.15;
  const flash=collect();
  for(const s of state.squads){s.flash=0;s.owner=1}
  const tint=collect();
  for(const s of state.squads)s.owner=0;
  const overrides=[];
  for(const name of ['light','standard','heavy']){
   for(const s of state.squads.slice(0,3))captainOverrides.set(s,name);
   overrides.push(collect());
  }
  load('defaults');
  return {base,flash,tint,overrides,reset:collect()};
 };
 window.paintTest=()=>{
  for(const [key,value]of Object.entries(window.editColors)){
   const input=document.querySelector('[data-channel="'+key+'"]');
   input.value=value;input.dispatchEvent(new Event('input'));
  }
  setSelected(0);
 };
 window.setup=k=>{
  window.detail=true;window.next=0;
  load('defaults');
  if(typeof captainPercent!=='undefined'){
   const levels={legacy:[100,115],minimum:[70,100],maximum:[100,130],contrast:[70,130],equal:[100,100]};
   [followerPercent,captainPercent]=levels[window.level]||[80,130];
  }
  if(k==='prior'||k==='old'){
   const e=document.querySelector('#infantryTrain [aria-label="Infantry finish"]');
   e.value=k==='old'?'arrival-c01':'profiles-p01';e.onchange();
  }
  if(k==='compare'||k==='reg'){
    $('trainingClearAll').onclick();
    if(k==='compare')spawn('hero:vanguard',8,6);
    spawn('regiment:vanguard',10,6);resetTrainingCombatTest();replaceViewerSelection([],null);
  }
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
    if(!d||!d.parts){
     const c=bannerCloths.get(u.id)?.cloth;c?.updateMatrix();
     return {pole:window.poles?.[u.id],cloth:c&&[c.matrix.toArray(),...c.geometry.attributes.position.array]};
    }
    const g=individualVisuals.get(u.id),hero=g?.hero;
    const peer=r.models.find(v=>v.squadId===u.id&&v.slot!==null);
    const flag=g?.banner,member=g?.members.get(peer?.slot);
    const cloth=bannerCloths.get(u.id)?.cloth;
    if(cloth)cloth.updateMatrix();
    const neighbor=peer&&{id:peer.slot,phase:peer.phase,gait:peer.motion,heading:peer.heading,hop:peer.turnHop,
      off:{...member?.off},lunge:member?.lunge,torso:peer.parts?.[0].matrix.slice(12,15),feet:peer.feet};
    const fabric=cloth&&[cloth.matrix.elements.slice(),...cloth.geometry.attributes.position.array];
    const marks={peerTorso:neighbor?.torso,peerLeft:neighbor?.feet?.[0],peerRight:neighbor?.feet?.[1],root:[d.x,d.y,d.z],torso:d.parts[0].matrix.slice(12,15),head:d.crown,left:d.feet[0],right:d.feet[1],grip:d.hand,tip:d.tip,
     peer:peer&&[peer.x,peer.y,peer.z],banner:flag&&[u.x-9+flag.x,terrain(u.x,u.z),u.z-7+flag.z]};
    const pixels={};
    for(const [k,p] of Object.entries(marks))if(p){
     const q=new THREE.Vector3(...p).project(camera);
     pixels[k]=[(q.x+1)*canvas.width/2,(1-q.y)*canvas.height/2];
    }
    return {banner:{x:flag?.x,z:flag?.z,goalX:flag?.goalX,goalZ:flag?.goalZ,home:flag?.home},pole:window.poles?.[u.id],neighbor,fabric,geometry:d.parts[0].hash,marks,pixels,frame:[canvas.width,canvas.height],reason:g?.why,anchorPhase:WALK_VISUAL_CACHES[0].get(u.id)?.phase,id:u.id,type:u.type,anchor:[u.x,u.z],route:u.route.length,end:u.route.at(-1),speed:u.moveVelocity,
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
 .replace('  const follower=ordinary',`
  if(type==='lancer'&&ordinary&&station){
   if(window.fixture==='ridge'&&window.slot===2){
    x=-2.175;z=-.61;
    if(window.tick<65||window.tick>=150)y-=.26;
   }
   if(window.fixture==='block'){
    if(window.tick<75||window.tick>=155)x+=x< -2?-.65:.65;
    else if(window.slot===2){x=-2.175;z=-.61;}
   }
  }
  const follower=ordinary`)
 .replace('if(overlap)return true;', 'window.lanes?.push({along,lateral,reach,low,high,top,bottom,width,overlap});if(overlap)return true;')
 .replace('window.body(style,socket);', 'window.body(style,socket);window.annotate(ready,socket,releasedArrow);')
 .replace(' window.run={', ' window.annotate=(ready,socket,released)=>{const d=models.at(-1),g=individualVisuals.get(d.squadId),c=spearChoices.get(g?.captainStep);Object.assign(d,{blocked:c?.blocked,locked:c?.locked,ready,tilt:socket.lanceTilt,bow:socket.bow,released})}; window.run={')
 .replace(' part(cube,poleX,(base+pole)/2', ' if(independent)(window.poles??={})[id]=[x,y,z,heading,groundAtWorld(x,z),y+base*scale,y+pole*scale,.035*scale,BANNER_POLE_DEPTH*scale]; part(cube,poleX,(base+pole)/2')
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

  if(scenario==='trace'){
    for(const mode of (tag==='old'?['battle','walk']:['battle','walk','uneven','high','slope','block'])){
     await p.evaluate(l=>window.level=l,mode==='uneven'?'minimum':mode==='high'?'maximum':'default');
     await p.evaluate(mode=>window.fixture=mode,mode);
     const file=out+'/log/'+tag+'-'+mode+'.jsonl';fs.writeFileSync(file,'');
     const end=mode==='walk'?340:['battle','uneven'].includes(mode)?430:210;
     for(let i=0;i<end;i+=30){
      const rows=await p.evaluate(args=>trace(...args),[i,Math.min(end,i+30),mode]);
      for(const row of rows)row[1]=hash(row[1]);
      fs.appendFileSync(file,rows.map(JSON.stringify).join('\n')+'\n');
     }
     console.log(mode,end);
    }
    assert.deepEqual(errors,[]);return;
  }
  const stats={};
  async function shot(name,x,z,span,yaw=0){
   const r=await p.evaluate(([x,z,span,yaw])=>{lab.camera(x,z,span,yaw);return run.sample(0,'image')},[x,z,span,yaw]);
   fs.writeFileSync(out+'/views/'+tag+'-'+name+'.png',Buffer.from(r.image,'base64'));
   delete r.image;stats[name]=r;console.log(name,r.calls,r.triangles);
  }
  await p.evaluate(()=>{setup('defaults');run.sample(2)});
  await shot('staff',13,6,2.3,-.82);
  await shot('portrait',13,6,1.85,-.44);
  if(tag==='mi'){
   const result=await p.evaluate(()=>variants());
   console.log(JSON.stringify(result));
   assert.deepEqual(result.reset,result.base);
   assert.deepEqual(result.base.leaders,result.tint.leaders);
   assert.deepEqual(result.base.leaders,result.flash.leaders);
   for(const row of result.overrides){
    assert.equal(new Set(row.leaders.slice(0,3).map(m=>m[2])).size,1);
    assert.deepEqual(row.leaders.slice(3),result.base.leaders.slice(3));
   }
   await p.evaluate(()=>window.fixture='ridge');
   const file=out+'/log/mi-ridge.jsonl';fs.writeFileSync(file,'');
   for(let i=0;i<210;i+=30){
    const rows=await p.evaluate(i=>trace(i,i+30,'ridge'),i);
    for(const row of rows)row[1]=hash(row[1]);
    fs.appendFileSync(file,rows.map(JSON.stringify).join('\n')+'\n');
   }
   assert.deepEqual(errors,[]);return;
  }
  await shot('line',9,6,8);
  for(const [name,yaw] of [['front',.28],['side',1.5],['rear',2.9]])await shot(name,13,5.86,2.18,yaw);
  await shot('kael',7,6,1.6,.5);
  for(const [name,f,c] of [['minimum',70,100],['maximum',100,130],['normal',80,130]]){
   await p.evaluate(([f,c])=>setLevel(f,c),[f,c]);await shot(name,13,5.86,2.18);
  }
  if(tag==='mi'){
   const paint=await p.evaluate(()=>{
    const result={};
    for(const kit of ['bran','kael','wren','mira']){
     const editor=document.querySelector('#'+kit+'Paint');
     const before=run.sample(2).palettes;
     for(const input of editor.querySelectorAll('input')){
      input.value='#5291ae';input.dispatchEvent(new Event('input'));
      const colors=run.sample(0).palettes;
      const peers=rows=>rows.filter(([key])=>!key.endsWith('/'+kit)&&!(kit==='mira'&&key.endsWith('/acolyte')));
      if(JSON.stringify(peers(colors))!==JSON.stringify(peers(before)))throw Error('peer recolored');
      if(!colors.find(([key])=>key.endsWith('/'+kit))[1].includes('5291ae'))throw Error('paint '+kit+' '+input.dataset.channel);
      editor.querySelector('button').click();
      if(JSON.stringify(run.sample(0).palettes)!==JSON.stringify(before))throw Error('reset');
      result[kit+' '+input.dataset.channel]=true;
     }
    }
    return result;
   });
   console.log(paint);
  }
  await p.evaluate(()=>{eventAt(4);run.sample(28)});
  await shot('march',9,6.5,8);
  await shot('move',13,6.5,2.24,2.6);
  await p.evaluate(()=>{run.cmd('turn');run.sample(8)});
  await shot('turn',13,6.5,2);
  await p.evaluate(()=>{setup('battle');run.sample(14)});
  await shot('battle',9,6.35,8);
  await shot('heal',13,5.86,2.28,1.1);
  await shot('attack',7,6.3,2,1.15);
  await p.evaluate(()=>run.sample(42));
  await shot('recovery',13,5.86,2.28,-.6);
  await shot('cooldown',7,6.3,2,1.15);
  await p.evaluate(()=>{testSetup(true,80,130);run.sample(2)});
  await shot('reg',9,6,9);
  fs.writeFileSync(out+'/log/'+tag+'-stats.json',JSON.stringify(stats));
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
