// Matched C05 / C03. No changes to the saved artifacts or simulation code.
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const hash=s=>require('crypto').createHash('sha256').update(s).digest('hex');
const files=['../p6c5-delivery/Veilwards_P-VIS-02-P06-C05_Solo.html','dist/Veilwards_P-VIS-02-P07-P01-C03_Solo.html'];
const mode=process.argv[2]||'check',out=process.argv[3]||'../f3';
const source=fs.readFileSync('tools/infantry_review.cjs','utf8');
const shared=source.slice(source.indexOf('function probe(){'),source.indexOf('async function run(){')).replaceAll('performance.now()','clock()');
function fixture(){
 const active=typeof captainFinish!=='undefined';
 window.clock=performance.now.bind(performance);
 const ids=new WeakMap();
 function fingerprint(g){
  if(!ids.has(g)){
   let v=1;
   for(const a of [g.index,...Object.values(g.attributes)])if(a)for(const x of new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))v=Math.imul(v^x,16777619);
   ids.set(g,v);
  }
  return ids.get(g);
 }
 let models=[],pending=[];
 window.record=d=>models.push(d);
 window.body=(style,socket)=>{
  const d=models.at(-1),m=new THREE.Matrix4(),v=new THREE.Vector3();
  d.profile=style.profile?.id;
  if(window.matched){
   d.boots=[1,3].map(i=>{
    const part=style.parts[i],box=new THREE.Box3().setFromBufferAttribute(part.geometry.attributes.position);
    return {pivot:part.pivot,size:box.getSize(new THREE.Vector3()).toArray(),sole:part.sole};
   });
  }
  d.parts=style.batches.map((b,i)=>{
   const slot=b.count-1;b.getMatrixAt(slot,m);
   pending.push([b,b.geometry,slot,m.toArray()]);
   const pos=b.geometry.attributes.position;
   let low=Infinity,high=-Infinity,minX=Infinity,maxX=-Infinity;
   for(let n=0;n<pos.count;n++){
    v.fromBufferAttribute(pos,n);
    if(!i&&b.geometry.attributes.region.getX(n)<4){minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x)}
    v.applyMatrix4(m);
    if(window.matched&&!i&&b.geometry.attributes.region.getX(n)===4)d.head=Math.max(d.head||0,v.y-d.y);
    low=Math.min(low,v.y-d.y);high=Math.max(high,v.y-d.y);
   }
   return {mesh:b.id,geometry:b.geometry.id,material:b.material.id,slot,hash:fingerprint(b.geometry),matrix:m.toArray(),low,high,width:i?null:(maxX-minX)*Math.hypot(...m.toArray().slice(0,3))};
  });
  d.props=[];d.factor=socket.equipmentScale;
  if(!d.factor)return;
  const grips=style.profile?.grips;
  const held=['vanguard','lancer'].includes(d.type);
  const mount=(i,point,anchor)=>{
   const p=new THREE.Vector3(...point).applyMatrix4(m.fromArray(d.parts[i].matrix));
   const q=new THREE.Vector3(anchor.x,anchor.y,anchor.z).multiplyScalar(.515)
    .applyAxisAngle(new THREE.Vector3(0,1,0),d.heading).add(new THREE.Vector3(d.x,d.y,d.z));
   d.error=Math.max(d.error||0,p.distanceTo(q));return p.toArray();
  };
  d.hand=mount(held?2:4,held?(grips??equippedGrip)[d.type]:grips?.free??bowMitt,socket);
  if(socket.shield)d.shield=mount(2,grips?.shield??style.parts[2].grip,socket.shield);
 };
 window.prop=(shape,paint,rot,region)=>{
  const d=models.at(-1),m=new THREE.Matrix4();
  const batch=shape.appearanceEquipment&&instanceFigureSilhouettes?appearanceEquipmentBatches.get(paintedUnitGeometry(shape,rot)):
   shape===ball&&instanceFigureSpheres?figureSphereBatches.get(paintedUnitGeometry(shape,rot)):null;
  const key=shape.id+'|'+(paint?.key??paint)+'|painted';
  const obj=batch||dynamicPools.get(key)?.[usedPools.get(key)-1];
  if(!obj)throw Error('missing prop '+key);
  if(batch)batch.getMatrixAt(batch.count-1,m);else{obj.updateMatrix();m.copy(obj.matrix)}
  const p=obj.geometry.attributes.position,v=new THREE.Vector3(),box=new THREE.Box3();
  let low=Infinity;
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j);box.expandByPoint(v);
   low=Math.min(low,v.applyMatrix4(m).y-d.y);
  }
  const grip=['outer','inner'].includes(region)?d.shield:d.hand;
  const delta=new THREE.Vector3().setFromMatrixPosition(m).sub(new THREE.Vector3(...grip)).applyAxisAngle(new THREE.Vector3(0,1,0),-d.heading);
  const scale=new THREE.Vector3().setFromMatrixScale(m);
  d.props.push({region,low,delta:delta.toArray(),size:box.getSize(v).multiply(scale).toArray(),matrix:m.toArray()});
 };
 function spawn(type,x,z){
  $('trainingFaction').value=type==='enemy'?'enemy':'ally';
  if(type==='enemy')$('trainingEnemyType').value='wisp';else $('trainingUnit').value=type;
  trainingPlacementArmed=true;
  if(!trainingSpawnAt(x,z))throw Error('spawn '+type);
  trainingPlacementArmed=false;$('trainingFaction').value='ally';
 }
 function load(kind){
  lab.load('lineup');infantryOwners=false;smallSoldierScale=1;
  if(active)captainFinish=true;
  $('trainingClearAll').onclick();
  if(kind==='backup'){loadIndividualDemo('equipment');return}
  if(kind==='reference'){infantryLineup('roster');return}
  if(kind==='soldiers'){infantryLineup('roster-fight');return}
  if(kind==='mira'){infantryLineup('mira');return}
  const many=kind==='copies'||kind==='trio',mix=kind==='mix';
  const types=many?Array(3).fill('vanguard'):['vanguard','lancer','archer','vanguard','healer'];
  types.forEach((t,i)=>{
   spawn('hero:'+t,many?7+2*i:5+2*i,6);
   if(active&&kind==='trio')captainOverrides.set(state.squads.at(-1),['light','standard','heavy'][i]);
   if(active&&!many&&i===3)knightStudies.add(state.squads.at(-1));
  });
  if(kind==='lone')spawn('lone:vanguard',3,6);
  if(mix){spawn('regiment:vanguard',5,3);spawn('regiment:lancer',9,3);spawn('regiment:archer',13,3)}
  resetTrainingCombatTest();replaceViewerSelection([],null);refreshSelectionUI();
  lab.camera(9,6.3,many?3.3:6.5);
 }
 // Three's resource UUIDs consume random numbers too. Use a separate
 // deterministic stream at each matched command and simulation segment.
 function seed(){
  let n=438+Math.round(state.time*60);
  Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 }
 function cmd(action){
  seed();
  const [s]=state.squads;
  if(action==='fight'){
   for(const u of state.squads.filter(u=>u.archetype==='hero'&&u.type!=='healer'))spawn('enemy',u.x,u.z+1);
   selectTrainingDamageTarget('ally',state.squads[3]?.id??0);applyTrainingDamage('50');
  }
  if(action==='move'||action==='turn')for(const u of state.squads)applyLocalSquadAction(u.id,{type:'move',x:Math.round(u.x),z:action==='move'?11:3});
  if(action==='stop')for(const u of state.squads)applyLocalSquadAction(u.id,{type:'hold'});
  if(action==='clear')$('trainingClearEnemies').onclick();
  if(action==='slope'){state.trainingCustomObstacles=true;invalidateNavigationCache()}
  if(action==='tint'){infantryOwners=true;setSelected(0)}
  if(action==='flash')s.flash=.2;
  if(action==='switch'&&active)captainOverrides.set(s,'heavy');
  if(action==='invalid'&&active)captainOverrides.set(s,'missing');
  if(action==='old'||action==='prior'){
   if(typeof captainPercent!=='undefined'){
    captainFinish=parityFinish=false;meleeLanes=action==='old';
   }else{
    const e=document.querySelector('#infantryTrain [aria-label="Infantry finish"]');
    e.value=action==='old'?'lanes-c05':'spear-c04';e.onchange();
   }
  }
  // Historical test-only scale inputs exercise frozen Regiment transforms.
  if(typeof action==='number')smallSoldierScale=action;
 }
 function sample(n,photo=false){
  seed();models=[];pending=[];
  window.fast=!photo;
  if(fast){lab.advance(n);render()}else return lab.sample(true,n,photo==='image');
  for(const [b,g,i,values]of pending){
   const m=new THREE.Matrix4();b.getMatrixAt(i,m);
   if(g!==b.geometry||!b.visible||i>=b.count||m.elements.some((x,j)=>x!==values[j]))throw Error('Instance overwritten');
  }
  const pools=[...infantryStyles.values()].flatMap(s=>(s.groups??[s.batches]).flat()).map(b=>[b.id,b.count,b.geometry.id,b.material.id]);
  return {state:JSON.stringify([packState(),state.strikes,state.squads.map(s=>[s.hp,s.attackPulse,s.soldiers,s.x,s.z,s.attack,s.heal,s.targetId])]),
   poses:lab.position(),models,pools,mask:selectedOutlineParts,palettes:lab.colors()};
 }
window.captureState=()=>[lab.snapshot(),state.time,state.squads.map(s=>[s.id,s.hp,s.soldiers,s.route,individualVisuals.get(s.id)?.captainStep?.localPhase])];
 window.run={load,cmd,sample,clear:()=>{$('trainingClearAll').onclick();for(let i=0;i<62;i++){beginInfantry();endInfantry()}return infantryStyles.size},
  stats:()=>active?[...captainTemplates].map(([id,t])=>[id,t.anchors,t.parts.map(p=>[p.geometry.id,p.geometry.attributes.position.count,p.geometry.index.count/3,[p.geometry.index,...Object.values(p.geometry.attributes)].reduce((n,a)=>n+a.array.byteLength,0)])]):[]};
}
function modify(html){
 let s=html.replace('scheduleFrame();\n})();',()=>`(${shared})();(${fixture})();})();`)
 .replace('const sphereInstances=finishDraw();','const sphereInstances=finishDraw();if(window.fast)return;')
 .replace('const infantryStarted=performance.now();','const infantryStarted=clock();').replace('infantryCpu=performance.now()-infantryStarted','infantryCpu=clock()-infantryStarted');
 if(['check','quick','parity','mixed'].includes(mode))s=s.replace('  const phase=(continuousGait','  window.slot=i;const phase=(continuousGait')
 .replace(/ (let|const) k=\(hero\?1.00:.515\)\*scale,showcase=/,`
 if(window.matched&&ordinary&&imported){
  x=y=z=heading=turnHop=ready=0;motion=window.matched===2?1:0;walkPhase=motion?1.1:0;
  gesture={swing:motion*.6,draw:motion*.7,cast:motion*.4};
 }
 window.record({slot:hero||enemy||typeof captain!=='undefined'&&captain?null:window.slot,type,archetype,hero,enemy,ordinary,imported,x,y,z,heading,squadId,motion:Number(motion),draw:gesture?.draw||0,swing:gesture?.swing||0,turnHop,scale,outlineBoost});
 $&`)
 .replace(/(socket=drawInfantry.*;)/,'$1\n  window.body(style,socket);')
 .replace('1,pitch+tilt,roll);','1,pitch+tilt,roll);if(imported&&mountedEquipment&&socket.equipmentScale)window.prop(m,painted,angle+yaw,region);');
 return s;
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const data={hashes:files.map(f=>hash(fs.readFileSync(f))),errors:[],rows:[]};
 assert.equal(data.hashes[0],'42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f');
 try{
  const pages=[],mobile=mode==='mobile';
  for(const file of files){
   const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1024,height:600}});
   p.on('pageerror',e=>{console.log(e.message);data.errors.push(e.message)});
   await p.route('http://localhost:3000/',r=>r.fulfill({body:modify(fs.readFileSync(file,'utf8')),contentType:'text/html'}));
   await p.goto('http://localhost:3000/',{timeout:150000});
   await p.waitForFunction(()=>!!window.run,null,{timeout:90000});
   await p.evaluate(()=>{if(!window.run)throw Error('probe');performance.now=()=>10000});
   pages.push(p);
  }
  const both=(fn,...args)=>Promise.all(pages.map(p=>p.evaluate(([fn,...args])=>JSON.stringify(run[fn](...args)??null),[fn,...args]).then(JSON.parse)));
  const save=()=>fs.writeFileSync(out+'/log/'+mode+'.json',JSON.stringify(data));
  data.templates=await both('stats');
  if(['parity','check','quick'].includes(mode)){
   // Preserve the C05 comparison at reference proportions, in the probe only.
   await pages[1].evaluate(()=>{
    window.setRoles=(f,c)=>{
     const inputs=document.querySelectorAll('#infantryTrain input[type=range]');
     [f,c].forEach((v,i)=>{inputs[i].value=v;inputs[i].dispatchEvent(new Event('input'))});
    };
    setRoles(100,115);
   });
  }
  if(mode==='mixed'){
   const compare=m=>m.filter(d=>d.archetype==='regiment').map(d=>[d.squadId,d.slot,d.type,d.heading,d.motion,d.parts.map(x=>[x.hash,x.matrix]),d.props]);
   for(let cycle=1;cycle<=2;cycle++){
    await both('load','mix');
    for(const [act,n]of [['idle',2],['fight',12],['clear',3],['move',12],['march',9],['stop',6]]){
     await both('cmd',act);
     const [a,c]=await both('sample',n);
     assert.equal(hash(a.state),hash(c.state));
     const frozen=compare(a.models);assert.equal(frozen.length,30);assert.deepEqual(frozen,compare(c.models));
     const ids=new Set(),parts=new Set();
     for(const m of c.models.filter(m=>m.archetype==='regiment'||m.archetype==='hero')){
      assert(m.parts.length===5&&m.props.length>0);ids.add(m.squadId+'/'+m.slot);
      for(const p of m.parts)parts.add(p.mesh+'/'+p.slot);
     }
     const models=c.models.filter(m=>m.archetype==='regiment'||m.archetype==='hero');
     assert.equal(ids.size,models.length);assert.equal(parts.size,5*models.length);
     const archers=models.filter(m=>m.type==='archer'&&m.archetype==='hero'&&m.slot!==null);
     assert.equal(archers.length,4);assert(archers.every(m=>m.parts[0].hash===-2089541573&&m.props.length===2));
     const row={cycle,act,n,models:ids.size,uniqueSections:parts.size,state:hash(a.state),regiments:hash(JSON.stringify(frozen)),archers:archers.length};
     data.rows.push(row);save();console.log(cycle,act,row.models,parts.size,archers.length);
    }
   }
  }
  if(mode==='parity'){
   for(const scale of [1])for(const pose of [1,2]){
    const [ref,test]=pages;
    const captures=[];
    for(const [page,kind] of [[ref,'reference'],[ref,'mira'],[test,'defaults']]){
     captures.push(await page.evaluate(([k,scale,pose])=>{
      run.load(k);run.cmd(scale);window.matched=pose;
      return run.sample(2).models;
     },[kind,scale,pose]));
    }
    const [units,mira,all]=captures;
    const followers=all.filter(m=>m.slot!==null);
    assert.equal(followers.length,20);
    const local=m=>m.parts.map(({hash,matrix})=>({hash,matrix}));
    for(const f of followers){
     const a=(f.type==='healer'?mira:units).find(m=>m.type===f.type&&m.parts&&m.slot!==null);
     assert(a&&f.parts&&f.props.length);
     assert.deepEqual(f.boots,a.boots);
     assert.deepEqual(local(f),local(a));
     assert.deepEqual(f.props,a.props);
     assert(f.error<1e-6);
    }
    for(const leader of all.filter(m=>m.profile)){
     assert.deepEqual(leader.boots,followers[0].boots);
     assert(Math.abs(leader.factor-1.2075*1.1)<1e-6);
    }
    console.log(scale,pose,'20 matched',all.map(m=>m.head.toFixed(5)).join(' '));
    data.rows.push({scale,pose,captures});save();
   }
   const p=pages[1];
   data.scales=[];
   for(const mode of ['idle','move','fight']){
    await p.evaluate(m=>{window.matched=0;run.load('defaults');run.cmd(m);run.sample(m==='idle'?2:15)},mode);
    const sweep=await p.evaluate(()=>{
     const snapshot=window.captureState;
     const sets=[];
     for(const [f,c] of [[85,125],[70,100],[70,130],[100,130],[100,100],[100,115],[85,125]]){
      const before=JSON.stringify(snapshot());
      setRoles(f,c);
      if(JSON.stringify(snapshot())!==before)throw Error('slider reset');
      const result=run.sample(0);
      sets.push({f,c,models:result.models.filter(d=>d.archetype==='hero'),state:result.state});
     }
     return sets;
    });
    for(const item of sweep){
     item.state=hash(item.state);
     assert.equal(item.state,sweep[0].state);
     assert.equal(item.models.length,sweep[0].models.length);
     item.models.forEach((d,i)=>{
      const ref=sweep[0].models[i],factor=(d.profile?item.c:item.f)/100;
      assert.equal(d.slot,ref.slot);
      assert.deepEqual(d.parts.map(x=>[x.mesh,x.geometry,x.hash]),ref.parts.map(x=>[x.mesh,x.geometry,x.hash]));
      assert(Math.abs(Math.hypot(...d.parts[0].matrix.slice(0,3))/.515-factor)<1e-6);
      assert(Math.abs(d.factor-1.10*factor*(d.profile?1.05:1))<1e-6);
      assert(Math.abs(Math.min(d.parts[1].low,d.parts[3].low)-d.turnHop)<1e-6);
      assert(d.error<1e-6&&d.props.length===ref.props.length&&d.props.length);
      d.props.forEach((p,j)=>p.size.forEach((v,k)=>assert(Math.abs(v-ref.props[j].size[k]*factor/(d.profile?1.25:.85))<1e-6)));
     });
     console.log(mode,item.f,item.c,item.models.length,Math.min(...item.models.flatMap(d=>d.props.map(w=>w.low))));
    }
    data.scales.push({mode,sweep});save();
   }
  }
  if(mode==='quick'||mode==='check'){
   const scenarios={defaults:[['idle',6],['fight',16],['stroke',5],['recover',20],['clear',20],['move',24],...Array.from({length:16},()=>['march',4]),['turn',9],['reverse',40],['stop',26],['slope',5],['tint',1],['flash',1],['settle',16],[1.06,1],[1.14,1]],trio:[['idle',5],['fight',16],['stroke',6],['clear',40],['move',20],['march',42],['turn',9],['reverse',40],['stop',24],['slope',3],['switch',1],['invalid',1]],copies:[['idle',2]],reference:[['idle',2]],soldiers:[['idle',2],['attack',19],['contact',60],[1.06,5],[1.14,5]],mira:[['idle',2],['heal',65]],backup:[['idle',2],['attack',25]],lone:[['idle',1],['old',2],['prior',2]]};
   for(const [kind,steps]of Object.entries(scenarios)){
    await both('load',kind);
    for(const [act,n]of steps){
     await both('cmd',act);
     const [a,c]=await both('sample',n);
     const leaders=c.models.filter(d=>d.profile).sort((a,b)=>a.squadId-b.squadId);
     console.log(kind,act,leaders.map(d=>d.profile[0]+d.type[0]).join(','),leaders.length?Math.min(...leaders.flatMap(d=>d.props.map(p=>p.low))):'-');
     data.rows.push({kind,act,a:{...a,state:hash(a.state)},c:{...c,state:hash(c.state)}});save();
     if(a.state!==c.state){
      let i=0;while(a.state[i]===c.state[i])i++;
      console.log(i,...[a,c].map(q=>q.state.slice(i-60,i+140)));
     }
     assert.equal(hash(a.state),hash(c.state));
     assert.equal(a.models.length,c.models.length);
     const stable=d=>({...d,parts:d.parts?.map(({mesh,geometry,material,slot,...rest})=>rest)});
     a.models.forEach((d,i)=>{
      const e=c.models[i];
      if(e.profile){assert(d.hero&&d.archetype==='hero'&&!d.enemy);assert(e.error<1e-6)}
      else if(e.archetype==='hero'&&e.slot!==null&&leaders.length&&['vanguard','lancer','archer'].includes(e.type)){
       for(const k of ['slot','type','squadId','heading','motion','draw','turnHop','x','y','z'])assert.equal(d[k],e[k]);
       assert(e.imported&&e.parts.length===5&&e.props.length&&e.error<1e-6);
       assert(Math.abs(Math.min(e.parts[1].low,e.parts[3].low)-e.turnHop)<1e-6);
       if(e.type==='archer')assert.deepEqual(e.props.map(p=>p.region),['body','string']);
      }else assert.deepEqual(stable(d),stable(e));
     });
     for(const d of leaders){
      assert(Math.abs(Math.min(d.parts[1].low,d.parts[3].low)-d.turnHop)<1e-6);
      assert(d.props.length&&d.props.every(p=>p.low>0));
      assert(Math.abs(d.factor-1.2075*1.10)<1e-7);
     }
     if(kind==='defaults')assert.deepEqual(leaders.map(d=>d.type+'/'+d.profile).sort(),
      ['archer/light','healer/light','knight/heavy','lancer/standard','vanguard/standard']);
     if(kind==='trio'&&act==='invalid')assert.equal(leaders.find(d=>d.squadId===0).profile,'standard');
     if(kind==='lone'&&act!=='idle')assert.equal(leaders.length,0);
     if(kind==='trio'&&act==='idle'){
      assert.deepEqual(leaders.map(d=>d.profile),['light','standard','heavy']);
      assert.equal(new Set(leaders.map(d=>d.parts[0].material)).size,1);
      assert.equal(new Set(leaders.map(d=>d.parts[0].geometry)).size,3);
      assert.equal(new Set(leaders.map(d=>d.parts[0].mesh)).size,3);
     }
     if(kind==='copies')assert.equal(new Set(leaders.map(d=>d.parts[0].mesh)).size,1);
    }
    if(mode==='quick')break;
   }
   data.expired=await both('clear');assert.deepEqual(data.expired,[0,0]);
  }
  // Further review modes
  if(mode==='photos'){
   for(const kind of ['defaults','trio']){
    await both('load',kind);
    const close=kind==='trio'?[0,1,2]:[0,1,2,3,4];
    for(const i of [-1,...close,-2]){
     if(i===-2)await both('cmd','fight');
     const images=await Promise.all(pages.map(p=>p.evaluate(i=>{
      if(i>=0)lab.focus(i,1.55);
      if(i===-2)lab.camera(9,6.65,6.4);
      return run.sample(i===-1?6:i===-2?16:0,'image').image;
     },i)));
     const label=kind+'-'+(i===-1?'rts':i===-2?'fight':i);
     images.forEach((im,j)=>fs.writeFileSync(out+'/views/'+label+(j?'-p01':'-c05')+'.png',Buffer.from(im,'base64')));
     data.rows.push(label);console.log(label);
    }
   }
  }
  if(['mobile','desktop'].includes(mode)){
   for(const kind of ['copies','trio','mix']){
    await both('load',kind);
    if(kind==='mix')await both('cmd','fight');
    for(let i=0;i<(kind==='mix'?10:2);i++){
     if(i===6){await both('cmd','clear');await both('cmd','move')}
     const pair=[];
     for(const j of i%2?[1,0]:[0,1])pair[j]=await pages[j].evaluate(n=>{
      const r=run.sample(n,true);
      return {...r,units:lab.position(),state:lab.snapshot()};
     },i===0?10:i===6?14:3);
     assert.equal(hash(pair[0].state),hash(pair[1].state));
     for(const q of pair)q.state=hash(q.state);
     const phase=i===0||i===1&&kind==='mix'?'warm':i>=6?'motion':kind==='mix'?'combat':kind;
     data.rows.push({kind,i,phase,pair});save();
     console.log(kind,i,phase,pair.map(q=>[q.calls,q.synchronized,q.moving,q.swings]));
    }
   }
  }
  assert.deepEqual(data.errors,[]);save();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
