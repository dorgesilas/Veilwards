const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const sha=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const tools=fs.readFileSync('tools/infantry_review.cjs','utf8');
const shared=tools.slice(tools.indexOf('function probe(){'),tools.indexOf('async function run(){'));
const paths=['../p5-delivery/Veilwards_P-VIS-02-P05_Solo.html','dist/Veilwards_P-VIS-02-P06_Solo.html'];
function inspect(){
 const p06=typeof rosterFinish!=='undefined';
 function mode(profile){
  if(p06)rosterFinish=profile==='p06';
  compactInfantry=profile!=='off';
  if(profile==='off'&&p06)rosterFinish=true;
 }
 function load(kind,profile,scale){
  mode(profile);lab.scale(scale);lab.load('lineup');
  if(kind==='backup'){if(!loadIndividualDemo('equipment'))throw Error('Backup fixture');return}
  if(kind==='show'){lab.show();rebuildShowcase(100,0);return}
  // Both artifacts use identical Training recruitment, status and inputs.
  $('trainingClearAll').onclick();
  $('trainingFaction').value='ally';trainingPlacementArmed=true;
  for(const [type,x,z] of [['vanguard',2,6],['lancer',6,6],['archer',10,6],['knight',14,6],['healer',14,8]]){
   if(type==='healer'&&kind!=='mira')continue;
   $('trainingUnit').value=(type==='healer'?'hero:':'regiment:')+type;
   if(!trainingSpawnAt(x,z))throw Error(type);
  }
  if(kind==='fight'){
   $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
   for(const [x,z] of [[2,7],[3,7],[6,7],[7,7],[10,9],[11,9],[14,7],[15,7]])trainingSpawnAt(x,z);
  }
  trainingPlacementArmed=false;$('trainingFaction').value='ally';
  resetTrainingCombatTest();
  if(kind==='fight'){$('trainingInvincible').checked=false;$('trainingInvincible').onchange()}
  if(kind==='mira')damage(['knight']);
 }
 function damage(types=['archer','knight','healer']){
  for(const s of state.squads.filter(s=>types.includes(s.type))){
   selectTrainingDamageTarget('ally',s.id);if(!applyTrainingDamage('50'))throw Error('Damage fixture');
  }
 }
 const actors=()=>[...individualVisuals].flatMap(([id,g])=>[...g.members].map(([slot,m])=>[id,slot,m.x,m.z,m.off,m.heading,m.gait,m.stationSlot,m.gesture,m.arrow]));
 function tick(n,cmd){
  if(cmd==='damage')damage();
  if(cmd==='heal')$('trainingHeal').onclick();
  if(cmd==='clear')$('trainingClearEnemies').onclick();
  const steps=[];
  for(let i=0;i<n;i++){
   lab.advance(1);prepareIndividualVisuals(state.time);
   steps.push(JSON.stringify([state.squads.map(s=>[s.id,s.x,s.z,s.hp,s.soldiers,s.attack,s.heal]),state.strikes,state.enemies.map(e=>[e.id,e.hp]),actors()]));
  }
  return steps.join('\n');
 }
 function frame(profile,photo=false){
  mode(profile);window.figures=[];window.grips=[];
  const r=lab.sample(true,0,photo),pools=lab.pools();
  const occ=occlusionSamples();
  const body=[];
  for(const [key,s] of infantryStyles)if(s.frame===infantryFrame){
   const m=new THREE.Matrix4(),v=new THREE.Vector3(),ids=s.batches.map(b=>b.geometry.id);
   const bytes=s.batches.map(b=>[b.geometry.index,...Object.values(b.geometry.attributes)].reduce((n,a)=>n+a.array.byteLength,0));
   const soles=[];
   for(let i=0;i<s.batches[0].count;i++){
    let low=Infinity;
    for(const j of [1,3]){
     const b=s.batches[j],pos=b.geometry.attributes.position;b.getMatrixAt(i,m);
     for(let k=0;k<pos.count;k++)low=Math.min(low,v.fromBufferAttribute(pos,k).applyMatrix4(m).y);
    }
    soles.push(low);
   }
   body.push({key,ids,bytes,soles,count:s.batches[0].count,colors:s.palette.map(c=>c.getHexString())});
  }
  return {r,pools,body,occ,people:window.figures,grips:window.grips,snapshot:lab.snapshot(),roster:state.squads.map(s=>[s.id,s.type,s.hp,s.soldiers]),enemies:state.enemies.map(e=>e.hp),gl:lab.glError()};
 }
 window.test={frame,load,tick,mode,study:(s,h)=>{lab.scale(s);inspectInfantry(h,true)},view:(...a)=>lab.camera(...a),order:lab.order,hero:()=>lab.focus(state.squads.findIndex(s=>s.type==='healer'),2.6),hat:v=>lab.kit(v),show:()=>{lab.palette();lab.helmet();lab.matte()},identity:lab.frame};
}
function js(source,i){
 return source.replace('scheduleFrame();\n})();',()=>`(${shared})();(${inspect})();})();`)
 .replace(' const k=(hero?1.00:.515)*scale,showcase=',` window.figures?.push({type,archetype,hero,ordinary,imported,x,y,z,heading,squadId,turnHop,draw:gesture?.draw||0,cast:gesture?.cast||0});
 const k=(hero?1.00:.515)*scale,showcase=`)
 .replace('turnHop);\n }else{\n const bodyW=',`turnHop);
  if(window.grips&&(type==='knight'||type==='healer'||type==='archer')){
   const b=style.batches[4],m=new THREE.Matrix4();
   b.getMatrixAt(b.count-1,m);
   window.gripPoint=new THREE.Vector3(...bowMitt).applyMatrix4(m);
  }
 }else{
 const bodyW=`)
 .replace('  draw(m,wx,wy,wz,sx,sy', '  draw(m,wx,wy,wz,sx,sy')
 .replace('  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,',`
  if(window.grips&&imported){
   const matrix=new THREE.Matrix4().compose(new THREE.Vector3(wx,wy,wz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch+tilt,angle+yaw,roll,'YXZ')),new THREE.Vector3(sx*k,sy*height*k,sz*k));
   if(type==='knight'&&m===cube&&sy===.90||type==='healer'&&m===cube&&sy===1.34||type==='archer'&&m===curvedBow){
    const grip=type==='archer'?new THREE.Vector3(.19,.99,0):type==='healer'?new THREE.Vector3(0,-.18/1.34,0):new THREE.Vector3(0,-.09/.90,0);
    window.grips.push([type,grip.applyMatrix4(matrix).distanceTo(window.gripPoint)]);
   }
  }
  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,`);
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const output={hashes:paths.map(f=>sha(fs.readFileSync(f))),errors:[],rows:[]};
 const save=()=>fs.writeFileSync('../p6lab/log/probe.json',JSON.stringify(output));
 try{
  async function page(i){
   const p=await b.newPage({viewport:{width:1060,height:580},offline:true});
   p.on('pageerror',e=>{output.errors.push(e.message);console.log(e.message)});
   p.on('console',m=>{if(m.type()==='error')output.errors.push(m.text())});
   await p.route('http://localhost:3000/',r=>r.fulfill({body:js(fs.readFileSync(paths[i],'utf8'),i),contentType:'text/html'}));
   await p.goto('http://localhost:3000/');await p.waitForFunction(()=>!!window.test);
   return p;
  }
  const p=await page(0),q=await page(1);
  const call=(p,k,...args)=>p.evaluate(([k,args])=>test[k](...args),[k,args]);
  output.builds=await Promise.all([call(p,'identity'),call(q,'identity')]);
  async function frame(page,profile,name){
   const row=await call(page,'frame',profile,!!name);
   if(name)fs.writeFileSync('../p6lab/views/'+name+'.png',Buffer.from(row.r.image,'base64'));
   delete row.r.image;assert.equal(row.gl,0);
   row.snapshot=sha(row.snapshot);
   return row;
  }
  for(const kind of ['idle','fight','mira','backup']){
   await call(p,'load',kind,'p05',1.14);await call(q,'load',kind,'p06',1.14);
   for(const [n,cmd] of (kind==='idle'?[[12],[60,'march'],[20,'turn'],[180],[2,'damage'],[3,'heal']]:kind==='fight'?[[18],[42],[40,'clear'],[110]]:kind==='mira'?[[1],[170],[3,'damage'],[5,'heal']]:[[12]])){
    if(cmd==='march'||cmd==='turn')for(const page of [p,q])await call(page,'order',cmd==='march'?0:1,cmd==='march'?2:-1);
    const traces=[];
    for(const page of [p,q])traces.push(sha(await call(page,'tick',n,cmd)));
    assert.equal(traces[0],traces[1],kind+' trace '+n);
    if(kind==='idle'||kind==='fight')for(const page of [p,q])await call(page,'view',8.5,7.2,12.3,.06);
    if(kind==='mira')for(const page of [p,q])await call(page,'hero');
    const before=await frame(p,'p05',kind==='idle'&&n===12?'p05-tactical':null);
    const control=await frame(q,'p05');
    const after=await frame(q,'p06',kind==='idle'&&n===12?'p06-tactical':kind==='fight'&&n===42?'live-field':kind==='mira'&&n===1?'mira':null);
    const off=await frame(q,'off',kind==='idle'&&n===12?'p06-open':null);
    assert.equal(before.snapshot,after.snapshot,kind+' state');
    assert.equal(after.snapshot,off.snapshot);
    assert.deepEqual(before.people,control.people,'P05 comparison');
    assert.deepEqual(after.people.filter(f=>f.type==='vanguard'||f.type==='lancer'||f.hero||!f.ordinary||kind==='backup'),before.people.filter(f=>f.type==='vanguard'||f.type==='lancer'||f.hero||!f.ordinary||kind==='backup'));
    for(const [type,err] of after.grips)assert.ok(err<1e-5,type+' socket '+err);
    output.rows.push({kind,n,cmd,trace:traces[0],before,after,off});save();
    console.log(kind,n,after.roster.map(a=>a.slice(1)),after.r.calls);
   }
  }
  for(const s of [1.06,1.14,1.22]){
   await call(q,'mode','p06');await call(q,'study',s,-.10);
   await call(q,'view',9,7,2.85,0);
   output.rows.push({kind:'study',s,after:await frame(q,'p06','roster-'+s)});
  }
  await call(q,'load','show','p06',1.14);
  await call(q,'show');
  for(const hat of ['class','none','class']){
   await call(q,'hat',hat);
   output.rows.push({kind:'kit',hat,after:await frame(q,'p06')});
  }
  assert.deepEqual(output.errors,[]);save();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
