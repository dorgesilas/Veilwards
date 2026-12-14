const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex');
const dir=__dirname,source=fs.readFileSync('dist/Veilwards_P-VIS-02-P05_Solo.html','utf8'),h=fs.readFileSync('tools/infantry_review.cjs','utf8');
const probe=h.slice(h.indexOf('function probe(){'),h.indexOf('async function run(){'));
function spacing(){
 function shape(g,m,first=0){
  const box=new THREE.Box3(),screen=new THREE.Box2(),a=g.attributes.position;
  for(let i=first;i<a.count;i++){
   const v=new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(m);
   box.expandByPoint(v);v.project(camera);screen.expandByPoint(new THREE.Vector2(v.x,v.y));
  }
  return {box,screen,g,m:m.clone(),first};
 }
 function triangles({g,m,first}){
  const ix=g.index?.array??Array.from({length:g.attributes.position.count},(_,i)=>i),out=[];
  for(let i=0;i<ix.length;i+=3){
   if(ix[i]<first)continue;
   out.push([...ix.slice(i,i+3)].map(j=>new THREE.Vector3().fromBufferAttribute(g.attributes.position,j).applyMatrix4(m)));
  }
  return out;
 }
 function touches(a,b){
  const A=triangles(a),B=triangles(b),p=new THREE.Vector3(),ray=new THREE.Ray();
  function intersects(t,s){
   for(let j=0;j<3;j++){
    ray.origin.copy(t[j]);ray.direction.subVectors(t[(j+1)%3],t[j]);
    const len=ray.direction.length();ray.direction.normalize();
    if(ray.intersectTriangle(...s,false,p)&&p.distanceTo(ray.origin)<=len+1e-8)return true;
   }
   return false;
  }
  return A.some(t=>B.some(s=>intersects(t,s)||intersects(s,t)));
 }
 window.measures=(photo)=>{
  const r=lab.sample(true,0,photo),caps=[],cloth=[],blades=[];
  for(const [k,style]of infantryStyles)if(k.includes('vanguard/regiment')&&style.frame===infantryFrame){
   const b=style.batches[0],m=new THREE.Matrix4();
   for(let i=0;i<b.count;i++){b.getMatrixAt(i,m);caps.push(shape(b.geometry,m,infantryModels.c02.parts[0].records.length))}
  }
  for(const [,e]of bannerCloths)if(e.frame===bannerFrame){
   e.cloth.updateMatrix();cloth.push(shape(e.cloth.geometry,e.cloth.matrix));
  }
  for(const b of appearanceEquipmentBatches.values())if(b.visible){
   const m=new THREE.Matrix4();
   for(let i=0;i<b.count;i++){b.getMatrixAt(i,m);blades.push(shape(b.geometry,m))}
  }
  function test(list){
   let min=Infinity,world=0,hits=0,screen=0,vertical=Infinity,closest=null;
   for(const c of caps)for(const v of list){
    if(c.box.intersectsBox(v.box)){world++;if(touches(c,v))hits++;}
    if(c.screen.intersectsBox(v.screen))screen++;
    const d=new THREE.Vector3().subVectors(c.box.min,v.box.max).max(new THREE.Vector3().subVectors(v.box.min,c.box.max)).max(new THREE.Vector3()).length();
    if(d<min){min=d;closest=[c.box,v.box]}
    vertical=Math.min(vertical,v.box.min.y-c.box.max.y);
   }
   return {count:list.length,min,world,hits,screen,vertical,closest};
  }
  return {time:state.time,heads:caps.length,banners:test(cloth),equipment:test(blades),image:r.image};
 };
 window.clockTick=()=>Math.round(state.time*60);window.stepTick=()=>{lab.advance(1);prepareIndividualVisuals(state.time)};
 window.scenario=k=>{lab.load('lineup');infantryLineup(k)};
}
const html=source.replace('scheduleFrame();\n})();',()=>`(${probe})();(${spacing})();})();`);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const data={sha256:hash(source),runs:[]};
 try{
 const p=await b.newPage({viewport:{width:960,height:480},offline:true});
 p.on('pageerror',e=>{throw e});
 await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
 await p.goto('http://localhost:3000/');await p.waitForFunction(()=>!!window.measures);
 for(const scale of [1.06,1.14,1.22])for(const kind of ['ridge','volley']){
  await p.evaluate(([s,k])=>{lab.scale(s);scenario(k)},[scale,kind]);
  for(const n of (kind==='ridge'?[16,40,30,30,8,6,6,10]:[8,10,12,14,12])){
   const row=await p.evaluate(([k,n])=>{
    if(k==='ridge'&&clockTick()===56)lab.order(2,1);
    for(let i=0;i<n;i++){stepTick()}
    const units=lab.position();lab.camera(units[0][3]+.55,units[0][4]-.15,3.4,k==='ridge'?3.52:.18);
    return measures(k==='ridge'&&clockTick()===130);
   },[kind,n]);
   if(row.image){fs.writeFileSync(dir+'/views/ridge-'+scale+'.png',Buffer.from(row.image,'base64'));delete row.image}
   assert.ok(row.heads&&row.banners.count&&row.equipment.count);
   data.runs.push({scale,kind,...row});
  }
 }
 fs.writeFileSync(dir+'/log/spacing.json',JSON.stringify(data,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
