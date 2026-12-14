// From source checkout: node ../a1/compare.cjs gallery|film|bench|history OUT
const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
const [mode,out]=process.argv.slice(2),bench=mode==='bench',film=['film','solo'].includes(mode),history=mode==='history';
fs.mkdirSync(out,{recursive:true});
const file=history?'../polish-delivery/Veilwards_P-VIS-02-P04_Solo.html':'dist/Veilwards_P-VIS-02-P04-C01_Solo.html';
const source=fs.readFileSync(file,'utf8'),h=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
let html=source.replace('scheduleFrame();\n})();',()=>`(${probe})();window.setProfile=(head,space)=>{
 if(typeof compactFinish!=='undefined')compactFinish=head;
};
window.probeScale=()=>figurineScale;window.startAt=()=>{lab.load('lineup');window.goals=state.squads.map(s=>[s.x,s.z]);};
window.command=(dx,dz)=>state.squads.forEach((s,i)=>applyLocalSquadAction(s.id,{type:'move',x:goals[i][0]+dx,z:goals[i][1]+dz}));
window.getActors=()=>JSON.stringify([...individualVisuals].map(([id,g])=>[id,[...g.members.values()].map(m=>[m.slot,m.off.x,m.off.z,m.x,m.z,m.gait,m.heading,m.gesture.swing,m.stationSlot])]));
window.snap=(head,space,photo,model)=>{
 window.coords=[];window.matrices=[];setProfile(head,space);
 const row=lab.sample(model,0,photo);
 if(window.inventory){
  const styles=[];
  for(const [key,st] of infantryStyles){
   if(st.frame!==infantryFrame)continue;
   const legs=[1,3].map(i=>{
    const b=st.batches[i],g=b.geometry;
    return {id:g.id,count:b.count,profile:g===compactParts[i].geometry?'compact':g===refinedParts[i].geometry?'P04':'other',
     bytes:[g.index,...Object.values(g.attributes)].reduce((n,a)=>n+a.array.byteLength,0)};
   });
   styles.push({key,legs});
  }
  row.styles=styles;
  row.cache=[refinedParts,compactParts].map(parts=>[1,3].map(i=>{
   const g=parts[i].geometry;
   return [g.id,[g.index,...Object.values(g.attributes)].reduce((n,a)=>n+a.array.byteLength,0)];
  }));
  row.rendererGeometries=renderer.info.memory.geometries;
 }
 return {...row,coords:window.coords,matrices:window.matrices,colors:lab.colors()};
};
})();`).replace(' const imported=ordinary&&infantryEnabled',`
 if(!hero&&!enemy&&squadId!==null)window.coords?.push([squadId,ordinary,type,x,z,y,heading,motion]);
 const imported=ordinary&&infantryEnabled`);
// Only the measurement copy reads the actual submitted instance matrices.
if(!bench)html=html.replace('false,type,0,0,false,1,0,false,tint,0,0,','false,type,0,window.studyPose?.motion||0,false,1,0,false,tint,0,window.studyPose?.phase||0,')
.replace("null,'regiment',false,null,0,0,null,true);","null,'regiment',false,null,0,0,window.studyPose||null,true);")
.replace('turnHop);\n }else{\n const bodyW=',`turnHop);
  if(window.matrices&&type==='vanguard'&&archetype==='regiment'){
   const arm=style.batches[2],matrix=new THREE.Matrix4();
   arm.getMatrixAt(arm.count-1,matrix);
   window.hand=new THREE.Vector3(...equippedGrip.vanguard).applyMatrix4(matrix);
   const feet=[];
   for(const idx of [1,3]){
    const leg=style.batches[idx];leg.getMatrixAt(leg.count-1,matrix);
    const pos=leg.geometry.attributes.position;
    let low=null;
    for(let j=0;j<pos.count;j++){
     const v=new THREE.Vector3().fromBufferAttribute(pos,j).applyMatrix4(matrix);
     if(!low||v.y<low.y)low=v;
    }
    feet.push(low.toArray());
   }
   window.feetAt=feet;
  }
 }else{
 const bodyW=`)
.replace('draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,angle+yaw,matte?\'matte\':true,1,pitch+tilt,roll);',`$&
  if(window.matrices&&imported&&type==='vanguard'&&archetype==='regiment'&&m.appearanceEquipment){
   const matrix=new THREE.Matrix4(),batch=appearanceEquipmentBatches.get(paintedUnitGeometry(m,angle+yaw));
   if(batch?.count)batch.getMatrixAt(batch.count-1,matrix);
   else{
    const obj=[...dynamicPools.values()].flat().findLast(o=>o.visible&&o.geometry===paintedUnitGeometry(m,angle+yaw)&&Math.abs(o.position.x-wx)<1e-7&&Math.abs(o.position.z-wz)<1e-7);
    if(!obj)throw Error('Missing sword matrix');
    obj.updateMatrix();matrix.copy(obj.matrix);
   }
   const anchor=new THREE.Vector3().setFromMatrixPosition(matrix);
   const error=anchor.distanceTo(window.hand);
   const local=new THREE.Matrix4().makeRotationY(-angle).multiply(matrix);
   const rotation=new THREE.Matrix4().extractRotation(local);
   const expected=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,.18,.15,'YXZ'));
   const basis=new THREE.Matrix3().setFromMatrix4(rotation).toArray();
   const gap=rotation.elements.reduce((e,v,i)=>Math.max(e,Math.abs(v-expected.elements[i])),0);
   const grip=anchor.sub(new THREE.Vector3(x,y,z)).applyAxisAngle(new THREE.Vector3(0,1,0),-angle).toArray();
   window.matrices.push({angle,gait:Number(motion),phase:walkPhase,swing:gesture?.swing||0,error,basis,gap,grip,feet:window.feetAt,origin:[x,y,z],batch:!!batch?.count});
  }`);
// In the close replay the adjacent study Lancer would cross the Vanguard's
// helmet. Isolate the Vanguard on both sides. Actual melee remains intact.
if(mode==='solo')html=html.replace("  const tint=infantryOwners?", "  if(type==='lancer')continue;\n  const tint=infantryOwners?");
// Toggle only the visual input to the compact pose. The actor retains its real signal.
if(mode==='cycle')html=html.replace(' const signal=forward?', ' const signal=forward&&!window.noCue?');
async function run(){
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const viewport=['steps','cycle'].includes(mode)?{width:360,height:210}:bench?{width:640,height:360}:film?{width:960,height:500}:{width:1200,height:720};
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
   const r=await p.evaluate(args=>snap(...args),[on,space,!bench&&!['steps','cycle'].includes(mode),model]);
   if(r.image){fs.writeFileSync(out+'/'+label+'.png',Buffer.from(r.image,'base64'));delete r.image;}
   data.samples[label]=r;
   return r;
  }
  async function pair(label,reverse=false){
   let first,state,actors,pools;
   if(!bench&&data.matched===0&&!history)await p.evaluate(()=>{snap(false,false,false,true);snap(true,true,false,true);});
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
     for(const k of ['triangles','shadowTriangles','materials'])assert.equal(first[k],r[k],label+' '+k);
     // Distinct baked facing counts can differ during P04's rotating stroke.
     // Keep signed deltas for all frames and check the non-attack cases too.
     const old=data.samples['before'+label],nowPose=data.samples['after'+label];
     for(const k of ['calls','shadowCalls','geometryBytes','programs'])nowPose[k+'Delta']=nowPose[k]-old[k];
     assert.equal(old.matrices.length,nowPose.matrices.length);
     for(const m of nowPose.matrices){
      assert.ok(m.gap<1e-5&&m.error<1e-5,label+' '+JSON.stringify(m));
     }
     assert.deepEqual(r.coords,first.coords);
     assert.deepEqual(r.colors,first.colors);
     data.matched++;
    }
   }
   console.log(label);
  }
  if(mode==='cache'){
   await p.evaluate(()=>{window.inventory=true;});
   await call('load','lineup');await call('advance',30);
   assert.ok(await call('show'));await call('camera',6.5,7.6,2.7,.14);await call('advance',4);
   await call('palette');
   for(let i=0;i<8;i++){
    const row=await save('toggle'+i,i%2===0);
    console.log(i,row.programs,row.calls,row.rendererGeometries,row.cache);
    if(i>=2){
     const old=data.samples['toggle'+(i-1)];
     for(const key of ['programs','rendererGeometries','calls','triangles','instances','cache','materials','coords'])assert.deepEqual(row[key],old[key],key);
    }
   }
   for(const name of []){
    await call(name);
    const serialized=await call('snapshot');
    const prior=await save('before'+name,false),current=await save('after'+name,true);
    assert.equal(serialized,await call('snapshot'));
    for(const key of ['materials','calls','triangles','instances','used','imported','infantryBatches','colors','coords'])assert.deepEqual(current[key],prior[key],key);
    const sizes=row=>[...new Map(row.styles.flatMap(st=>st.legs.map(l=>[l.id,l.bytes]))).values()].reduce((u,v)=>u+v,0);
    assert.equal(sizes(prior),14483);assert.equal(sizes(current),28966);
    for(const st of current.styles)for(const l of st.legs)assert.equal(l.profile,st.key.includes('/regiment/')?'compact':'P04');
    assert.equal(current.infantryBytes-prior.infantryBytes,sizes(current)-sizes(prior));
    data.matched++;
   }
  }else if(mode==='cycle'){
   const wave=(await call('transitions')).fight;
   for(const scale of [1.06,1.14,1.22])for(const kind of ['stand','stride','turn','live','order']){
    const live=kind==='live'||kind==='order';
    await call('load',live?'fight':'lineup');await call('scale',scale);
    if(live)await call('camera',6.45,5.85,1.85,-.47);
    for(let t=0;t<60;t++){
     if(live){
      if(t===24&&kind==='order')await call('order',1,0);
      await call('advance',1);
     }else{
      await call('study',kind==='turn'?t*.06:kind==='stand'?-1.18:-.65);
      await call('camera',8.65,6.98,1.04,0);
      await call('studyPose',kind==='stand'?0:kind==='turn'?Math.sin(t*Math.PI/60):1,t*.155,wave[t][2]);
     }
     const label=kind+'-'+scale+'-'+t;
     const rows=await p.evaluate(()=>{
      window.noCue=true;const control=snap(true,true,false,true);
      const state=lab.snapshot(),actors=getActors();
      window.noCue=false;const cue=snap(true,true,false,true);
      return {control:control.matrices,cue:cue.matrices,unchanged:state===lab.snapshot()&&actors===getActors(),scale:window.probeScale()};
     });
     assert.equal(rows.scale,scale);assert.ok(rows.unchanged&&rows.cue.length&&rows.cue.length===rows.control.length,label);
     rows.cue.forEach((r,i)=>{
      const q=rows.control[i];
      for(const k of ['angle','gait','phase','swing','origin','feet'])assert.deepEqual(r[k],q[k]);
      assert.ok(r.gap<1e-5&&q.gap<1e-5&&r.error<1e-5&&q.error<1e-5);
      assert.ok(r.basis.every((v,j)=>Math.abs(q.basis[j]-v)<1e-5));
      assert.ok(Math.abs(r.grip[0]-q.grip[0])<1e-5&&r.grip[2]>=q.grip[2]-1e-5);
      if(r.swing<=0)assert.deepEqual(r.grip,q.grip);
     });
     data.samples[label]=rows;data.matched++;
    }
    console.log(kind,scale,data.matched);
    fs.writeFileSync(out+'/partial.json',JSON.stringify(data));
   }
  }else{
   await call('load','lineup');
   for(const [name,yaw] of [['front',0],['side',Math.PI/2],['quarter',-.68],['rear',Math.PI]]){
    await call('study',yaw);await call('camera',9,7,1.00,0);
    if(name==='side'){await call('kit','none');await pair('bare-'+name);}
    await call('kit','class');await pair('kit-'+name);
   }
   for(const scale of [1.06,1.22,1.14]){
    await call('scale',scale);
    for(const [name,angle] of [['front',0],['side',Math.PI/2],['oblique',-.68]]){
     await call('study',angle);await call('camera',9,7,1.06,0);await pair(name+scale);
    }
    for(const [label,kind,t] of [['idle','lineup',12],['walk','walk',63],['combat','fight',29]]){
     await call('load',kind);await call('advance',t);await call('resetView');await pair(label+scale);
     await call('camera',8,(await call('position'))[0][4]-.22,4.35,.12);await pair('field-'+label+scale);
    }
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
