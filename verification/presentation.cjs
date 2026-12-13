// From source checkout: node ../p04/presentation.cjs gallery|film|bench|history OUT
const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
const [mode,out]=process.argv.slice(2),bench=mode==='bench',film=mode==='film',history=mode==='history';
fs.mkdirSync(out,{recursive:true});
const file=history?'../round-delivery/Veilwards_P-VIS-02-P03_Solo.html':'dist/Veilwards_P-VIS-02-P04_Solo.html';
const source=fs.readFileSync(file,'utf8'),h=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
const html=source.replace('scheduleFrame();\n})();',()=>`(${probe})();window.setProfile=(head,space)=>{
 if(typeof refinedInfantry!=='undefined')refinedInfantry=head;
};
window.startAt=()=>{lab.load('lineup');window.goals=state.squads.map(s=>[s.x,s.z]);};
window.command=(dx,dz)=>state.squads.forEach((s,i)=>applyLocalSquadAction(s.id,{type:'move',x:goals[i][0]+dx,z:goals[i][1]+dz}));
window.getActors=()=>JSON.stringify([...individualVisuals].map(([id,g])=>[id,[...g.members.values()].map(m=>[m.slot,m.off.x,m.off.z,m.x,m.z,m.gait,m.heading,m.gesture.swing,m.stationSlot])]));
window.snap=(head,space,photo,model)=>{
 window.coords=[];setProfile(head,space);
 const row=lab.sample(model,0,photo);
 return {...row,coords:window.coords,colors:lab.colors()};
};
})();`).replace(' const imported=ordinary&&infantryEnabled',`
 if(!hero&&!enemy&&squadId!==null)window.coords?.push([squadId,ordinary,type,x,z,y,heading,motion]);
 const imported=ordinary&&infantryEnabled`);
async function run(){
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const viewport=bench?{width:640,height:360}:film?{width:960,height:500}:{width:1200,height:720};
 const data={sha256:require('crypto').createHash('sha256').update(source).digest('hex'),viewport,errors:[],samples:{},matched:0};
 try{
  const p=await b.newPage({offline:true,viewport});
  p.on('pageerror',e=>{console.error(e);data.errors.push(e.message);});
  p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text());});
  await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
  await p.goto('http://localhost:3000/');await p.waitForFunction(()=>!!window.snap);
  if(!bench)await p.evaluate(()=>{performance.now=()=>10000;});
  const call=(name,...args)=>p.evaluate(([name,args])=>lab[name](...args),[name,args]);
  data.build=await call('frame');data.renderer=await p.evaluate(()=>lab.device);
  async function save(label,on,space=on,model=true){
   const r=await p.evaluate(args=>snap(...args),[on,space,!bench,model]);
   if(r.image){fs.writeFileSync(out+'/'+label+'.png',Buffer.from(r.image,'base64'));delete r.image;}
   data.samples[label]=r;
   return r;
  }
  async function pair(label,reverse=false){
   let first,state,actors,pools;
   if(!bench)await p.evaluate(()=>{snap(false,false,false,true);snap(true,true,false,true);});
   for(const on of reverse?[true,false]:[false,true]){
    const r=await save((on?'after':'before')+label,on);
    if(history)break;
    if(!first){first=r;state=await call('snapshot');actors=await p.evaluate(()=>getActors());pools=await call('pools');}
    else{
     assert.ok(state===await call('snapshot')&&actors===await p.evaluate(()=>getActors()),'state changed '+label);
     const now=await call('pools');
     assert.deepEqual(now.map(([id,g,m])=>[id,m]),pools.map(([id,g,m])=>[id,m]));
     for(const k of ['seconds','infantryBytes','imported','infantryBatches','gait','swings','instances','used'])
      assert.equal(first[k],r[k],label+' '+k);
     for(const k of ['calls','triangles','shadowCalls','shadowTriangles','materials','programs','geometryBytes'])assert.equal(first[k],r[k],label+' '+k);
     assert.deepEqual(r.coords,first.coords);
     assert.deepEqual(r.colors.map(([n,c])=>[n,c.slice(0,8)]),first.colors.map(([n,c])=>[n,c.slice(0,8)]));
     data.matched++;
    }
   }
   console.log(label);
  }
  if(bench){
   for(const kind of ['idle','army','battle']){
    await call('load',kind);
    for(let j=0;j<4;j++)await p.evaluate(on=>snap(on,on,false,true),!!(j%2));
    for(let j=-4;j<24;j++){
     await call('advance',j===-4?24:4);
     await pair(kind+j,j%2===0);
    }
   }
  }else if(mode==='study'){
   await call('load','lineup');
   for(const [name,yaw] of [['front',0],['quarter',-.68],['side',Math.PI/2]]){
    await call('study',yaw);await call('camera',9,7,1.00,0);await pair('kit-'+name);
   }
  }else if(film){
   for(let i=0;i<84;i++){
    if(i===0||i===30)await p.evaluate(()=>startAt());
    if(i===7||i===37)await p.evaluate(()=>command(0,2));
    if(i===60)await call('load','fight');
    await call('advance',i<60?5:3);
    const positions=await call('position'),j=i>=30&&i<60?2:0;
    const x=(positions[j][3]+positions[j+1][3])/2,z=positions[j][4];
    await call('camera',x,z-.28,i<60?1.57:1.94,j===2?-.52:.22);
    await pair(String(i).padStart(3,'0'));
   }
  }else{
   await call('load','lineup');
   for(const [name,yaw] of [['front',0],['side',Math.PI/2],['quarter',-.68],['rear',Math.PI]]){
    await call('study',yaw);await call('camera',9,7,1.00,0);
    if(name==='side'){await call('kit','none');await pair('bare-'+name);}
    await call('kit','class');await pair('kit-'+name);
   }
   for(const scale of [1.06,1.22,1.14]){
    await call('scale',scale);await call('study',0);await pair('scale'+scale);
   }
   await p.evaluate(()=>startAt());
   async function field(name){
    const rows=await call('position');
    for(const [i,type] of [[0,'vanguard'],[2,'lancer']]){
     await call('camera',(rows[i][3]+rows[i+1][3])/2,(rows[i][4]+rows[i+1][4])/2-.26,1.84,.10);
     await pair(type+'-'+name);

    }
   }
   await call('advance',30);await field('idle');
   await call('resetView');await pair('tactical');
   await p.evaluate(()=>command(0,2));await call('advance',80);await field('march');
   await call('advance',90);await p.evaluate(()=>command(1,2));await call('advance',14);await field('turn');
   await call('advance',151);await p.evaluate(()=>command(0,0));await call('advance',62);await field('regroup');
   await call('advance',200);await field('settled');
   await call('load','army');await call('advance',68);await pair('dense');
   await call('load','fight');await call('advance',27);await field('combat');
   await call('load','terrain');await call('advance',60);await field('terrain');
   assert.ok(await call('show'));await call('camera',6.5,7.6,2.7,.14);await call('advance',4);await call('palette');await pair('palette');
   await call('helmet');await pair('override');await call('matte');await pair('matte');
  }
  data.glError=await call('glError');assert.equal(data.glError,0);assert.deepEqual(data.errors,[]);
  fs.writeFileSync(out+'/'+mode+'.json',JSON.stringify(data));
 }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
