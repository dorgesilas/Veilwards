const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex');
const mode=process.argv[2],perf=mode==='cost',dir=__dirname+'/log/',source=fs.readFileSync('dist/Veilwards_P-VIS-02-P05_Solo.html','utf8'),h=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
function audit(){
 const size=g=>[g.index,...Object.values(g.attributes)].reduce((s,a)=>s+(a?.array.byteLength||0),0);
 function cached(){
  const all=[...infantryGeometries.c01,...infantryGeometries.c02,...refinedParts,...compactParts,...slenderParts,...equippedTorsos.values()];
  const geos=[...new Set(all.map(p=>p.geometry))];
  return {count:geos.length,bytes:geos.reduce((s,g)=>s+size(g),0),limbs:slenderParts.map(p=>size(p.geometry)),torsos:[...equippedTorsos].map(([k,p])=>[k,p.geometry.id,size(p.geometry)]),renderer:renderer.info.memory.geometries};
 }
 function actors(){
  return [...individualVisuals].flatMap(([id,g])=>[...g.members.values()].map(m=>[id,m.slot,m.type,m.off.x,m.off.z,m.x,m.z,m.heading,m.gait,m.stationSlot,m.gesture?.draw,m.gesture?.swing,m.arrow]));
 }
 function sample(on){
  silhouetteFinish=on;
  window.rec={bows:[],people:[],ground:[],tops:[],tools:[]};
  const r=lab.sample(true);
  const styles=[];
  for(const [key,s] of infantryStyles)if(s.frame===infantryFrame)styles.push([key,s.batches.map(b=>[b.geometry.id,b.count,size(b.geometry)]),s.palette.map(c=>c.getHexString())]);
  const cloth=[];
  for(const [id,b] of bannerCloths)if(b.frame===bannerFrame){
   b.cloth.updateMatrix();const a=b.cloth.geometry.attributes.position;let low=Infinity;
   for(let j=0;j<a.count;j++)low=Math.min(low,new THREE.Vector3().fromBufferAttribute(a,j).applyMatrix4(b.cloth.matrix).y);
   cloth.push([id,low]);
  }
  const out={r,styles,cache:cached(),cloth,rec:window.rec,roster:state.squads.map(s=>[s.id,s.type,s.soldiers,s.hp,s.x,s.z]),enemies:state.enemies.map(e=>e.hp)};
  window.rec=null;return out;
 }
 function load(kind,scale,on){
  silhouetteFinish=on;lab.scale(scale);lab.load('lineup');
  if(kind==='show'||kind==='crowd'){lab.show();if(kind==='crowd')rebuildShowcase(100,0);lab.advance(8)}
  else if(kind==='damage'){infantryLineup('volley');$('trainingInvincible').checked=false;$('trainingInvincible').onchange()}
  else if(['army','battle'].includes(kind))lab.load(kind);
  else infantryLineup(kind);
 }
 function act(cmd){
  if(cmd==='damage')for(const s of state.squads){selectTrainingDamageTarget('ally',s.id);if(!applyTrainingDamage('50'))throw Error('Fixture');}
  if(cmd==='heal')$('trainingHeal').onclick();
  if(cmd==='turn')lab.order(2,1);
  if(cmd==='interrupt')lab.order(-1,-2);
 }
 function tick(n){
  const trace=[];
  for(let i=0;i<n;i++){
   lab.advance(1);prepareIndividualVisuals(state.time);
   const a=actors();
   trace.push([state.time,state.squads.map(s=>[s.x,s.z,s.hp,s.soldiers,s.attack]),state.enemies.map(e=>e.hp),state.strikes.map(s=>[s.kind,s.x,s.z,s.tx,s.tz,s.life]),a]);
  }
  return trace;
 }
 window.audit={load,act,sample,tick,cached,actors,hat:s=>infantryHat=s,base:()=>lab.snapshot(),initial:()=>cached()};
}
let html=source.replace('scheduleFrame();\n})();',()=>`(${probe})();(${audit})();})();`);
if(!perf)html=html.replace(' const k=(hero?1.00:.515)*scale,showcase=',` if(window.rec)rec.people.push([type,archetype,hero,ordinary,x,y,z,heading,imported]);
 const k=(hero?1.00:.515)*scale,showcase=`)
.replace('turnHop);\n }else{\n const bodyW=',`turnHop);
  if(window.rec){
   const mat=new THREE.Matrix4(),v=new THREE.Vector3();let min=Infinity,top=-Infinity;
   for(const i of [0,1,3,4]){
    const b=style.batches[i];b.getMatrixAt(b.count-1,mat);
    const pos=b.geometry.attributes.position;
    if(i===4&&type==='archer'){window.hand=v.fromArray(bowMitt).applyMatrix4(mat).clone();continue}
    for(let j=0;j<pos.count;j++){
     v.fromBufferAttribute(pos,j).applyMatrix4(mat);
     if(i===0)top=Math.max(top,v.y);else if(i===1||i===3)min=Math.min(min,v.y);
    }
   }
   rec.ground.push([type,Math.abs(min-y-turnHop),y,turnHop]);
   rec.tops.push([squadId,type,top]);
  }
 }else{
 const bodyW=`)
.replace("  if(outlineBoost>0 && (m===ceramicBody",`  if(window.rec&&imported&&m===curvedBow){
   const poolKey=m.id+'|'+(painted?.key??painted)+'|painted';
   const obj=dynamicPools.get(poolKey)[usedPools.get(poolKey)-1];obj.updateMatrix();
   const grip=new THREE.Vector3(.19,.99,0).applyMatrix4(obj.matrix);
   rec.bows.push([grip.distanceTo(window.hand),gesture?.draw||0,obj.rotation.x,grip.y-y]);
  }
  if(window.rec&&imported&&(m===spearTip||m.appearanceEquipment))rec.tools.push([squadId,type,wx,wy,wz]);
  if(outlineBoost>0 && (m===ceramicBody`);
const data={sha256:hash(source),errors:[],runs:[]};
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 async function open(){
  const p=await b.newPage({offline:true,viewport:mode==='kit'?{width:1240,height:630}:perf?{width:640,height:360}:{width:320,height:180}});
  p.on('pageerror',e=>data.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text())});
  await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
  await p.goto('http://localhost:3000/',{timeout:90000});await p.waitForFunction(()=>!!window.audit,null,{timeout:90000});
  data.build=await p.evaluate(()=>lab.frame());data.initial=await p.evaluate(()=>audit.initial());return p;
 }
 const p=await open(),q=perf?null:await open();
 const save=()=>fs.writeFileSync(dir+mode+'.json',JSON.stringify(data));
 const call=(p,name,...args)=>p.evaluate(([k,a])=>audit[k](...a),[name,args]);
 if(perf){
  for(const kind of ['mixed','parade','volley','army','battle','show','crowd']){
   await call(p,'load',kind,1.14,true);
   if(kind==='show')await p.evaluate(()=>lab.palette());
   for(let i=-2;i<8;i++){
    await p.evaluate(([k,i])=>{if(!['show','crowd'].includes(k))lab.advance(i===-2?20:4)},[kind,i]);
    const item={kind,i};
    for(const on of (i%2?[true,false]:[false,true]))item[on?'p05':'c01']=await call(p,'sample',on);
    data.runs.push(item);
   }
   save();console.log(kind);
  }
 }else if(mode==='kit'){
  await call(p,'load','crowd',1.14,true);
  await p.evaluate(()=>lab.camera(3.5,7.85,2.8,-.2));
  const record=async key=>{
   let item={key};for(const on of [false,true]){
    const r=await call(p,'sample',on);
    item[on?'p05':'c01']=r;
    if(['default','custom','matte','off'].includes(key)){
     const photo=await p.evaluate(()=>lab.sample(true,0,true).image);
     fs.writeFileSync(__dirname+'/views/'+(on?'p05-':'c01-')+'cloth-'+key+'.png',Buffer.from(photo,'base64'));
    }
   }
   data.runs.push(item);save();
  };
  await record('default');await p.evaluate(()=>lab.palette());await record('custom');
  await p.evaluate(()=>lab.helmet());await record('blue');
  await p.evaluate(()=>lab.matte());await record('matte');
  for(const [name,k] of [['off','none'],['forced','nasal'],['brim','brim'],['restore','class']]){await call(p,'hat',k);await record(name)}
  await p.evaluate(()=>lab.owner(true));await record('allies');
  await p.evaluate(()=>lab.owner(false));await record('last');
 }else{
  for(const scale of [1.06,1.14,1.22])for(const [kind,steps] of Object.entries(mode==='damage'?{damage:[[5],[20],[45],[65],[80],[85]]}:{
   mixed:[[12],[3,'damage'],[6,'heal']],ridge:[[16],[40],[30,'turn'],[44]],volley:[[8],[10],[12],[14],[12],[14],[20],[30],[40]],interrupt:[[21],[5,'interrupt'],[14],[40]]
  })){
   for(const page of [p,q])await call(page,'load',kind==='interrupt'?'volley':kind,scale,page===q);
   for(const [n,cmd] of steps){
    const item={kind,scale,n,cmd};const states=[],traces=[];
    for(const page of [p,q]){
     if(cmd)await call(page,'act',cmd);
     const trace=await call(page,'tick',n);traces.push(trace);
     const r=await call(page,'sample',page===q);item[page===q?'p05':'c01']=r;
     states.push(await call(page,'base'));
    }
    item.states=states.map(hash);item.traces=traces.map(a=>hash(JSON.stringify(a)));
    item.arrows=traces[1].flatMap(s=>s[4].filter(m=>m[12]).map(m=>m[12]));
    item.strikes=traces[1].flatMap(s=>s[3].filter(x=>x[0]==='bow'));
    item.draw=Math.max(...traces[1].flatMap(s=>s[4].map(m=>m[10]||0)));
    data.runs.push(item);save();
    if(item.states[0]!==item.states[1]||item.traces[0]!==item.traces[1])fs.writeFileSync(dir+'mismatch.json',JSON.stringify({states,traces}));
    assert.equal(item.states[0],item.states[1]);assert.equal(item.traces[0],item.traces[1]);
    assert.deepEqual(item.c01.rec.people.map(r=>r.slice(0,-1)),item.p05.rec.people.map(r=>r.slice(0,-1)));
    for(const r of item.p05.rec.bows){assert.ok(r[0]<1e-5&&Math.abs(r[2]+r[1]*.065)<1e-7)}
    for(const r of item.p05.rec.ground)assert.ok(r[1]<1e-5);
   }
   console.log(kind,scale,data.runs.length);
  }
 }
 assert.deepEqual(data.errors,[]);save();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
