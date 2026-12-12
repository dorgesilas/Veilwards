// node surface.cjs <P03 Solo> > surface.json
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:800,height:500}});
 await p.route('**/*',r=>r.fulfill({body:fs.readFileSync(process.argv[2]),contentType:'text/html'}));
 await p.goto('http://localhost/?envTest=1');await p.waitForFunction(()=>window.lab);
 const geo=await p.evaluate(()=>{
  lab.deploy(0,'idle');lab.nature.configure({density:0});
  const cells=[];
  for(let i=0;i<23;i++)for(let j=0;j<17;j++)if(lab.blocked(i,j))cells.push([i,j]);
  let extension=0,caps=0,faces=0,openAboveGround=0,nonmanifold=0;
  const edgeMap=new Map(),found=new Set();
  for(const mesh of lab.land.group.children.slice(3)){
   const a=mesh.geometry.attributes.position;
   for(let i=0;i<a.count;i+=3){
    const f=[i,i+1,i+2].map(k=>[a.getX(k)+11,a.getY(k),a.getZ(k)+8]);
    const u=new lab.THREE.Vector3(...f[1]).sub(new lab.THREE.Vector3(...f[0]));
    const v=new lab.THREE.Vector3(...f[2]).sub(new lab.THREE.Vector3(...f[0]));
    const area=u.cross(v);
    if(area.length()<1e-7)throw Error('Collapsed triangle');
    if(Number.isInteger(f[0][0])&&Number.isInteger(f[0][2])){
     if(area.y<=0)throw Error('Inverted cap');
     if(Math.abs(f[0][1]-lab.terrain(f[0][0],f[0][2]))>1e-6)throw Error('Cap elevation');
     found.add([f[0][0],f[0][2]].join());caps++;
    }
    for(let j=0;j<3;j++){
     const p=f[j],q=f[(j+1)%3],key=[p.join(),q.join()].sort().join('/');
     if(!edgeMap.has(key))edgeMap.set(key,{p,q,n:0});
     edgeMap.get(key).n++;
     const [x,,z]=p;
     extension=Math.max(extension,Math.min(...cells.map(([i,j])=>Math.max(Math.abs(i-x),Math.abs(j-z))-.5)));
    }
    faces++;
   }
  }
  for(const {p,q,n} of edgeMap.values()){
   if(n>2)nonmanifold++;
   if(n===1&&[p,q].some(([x,y,z])=>y>lab.visibleHeight(x,z)))openAboveGround++;
  }
  return {masses:lab.land.group.children.length-3,faces,caps,centers:found.size,extension,openAboveGround,nonmanifold};
 });
 console.error(geo);
 assert.equal(geo.centers,40);assert(geo.extension<1e-5);assert.equal(geo.openAboveGround,0);assert.equal(geo.nonmanifold,0);
 const sampling=await p.evaluate(()=>{
  const gl=lab.renderer.getContext(),stats=[];
  // Follow fixed UV features on the level north paving and the west dirt path.
  // Fractional-pixel translation should change integrated brightness only slightly.
  for(const res of ['auto','reduced']){
   lab.quality(res,false);lab.center();
   Object.assign(lab.cameraRig,{x:-2,z:-2,yaw:-.57,span:16.6});lab.render();
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,rgba=new Uint8Array(w*h*4);
   function sample(x,z){
    const pt=lab.project(x,lab.visibleHeight(x,z),z);
    const px=pt.x*w/innerWidth-.5,py=h-pt.y*h/innerHeight-.5;
    if(px<1||px>w-2||py<1||py>h-2)return null;
    const i=Math.floor(px),j=Math.floor(py),u=px-i,v=py-j;
    const l=(x,y)=>{const m=4*(x+y*w);return rgba[m]*.21+rgba[m+1]*.72+rgba[m+2]*.07};
    return (l(i,j)*(1-u)+l(i+1,j)*u)*(1-v)+(l(i,j+1)*(1-u)+l(i+1,j+1)*u)*v;
   }
   const sequences={slab:[],dirt:[]};
   for(let k=0;k<12;k++){
    lab.cameraRig.x=-2+k*.011;lab.render();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    const s=[],d=[];
    for(let i=0;i<21;i++)for(let j=0;j<40;j++){
     s.push(sample(9.52+i*.048,.22+j*.047));
     d.push(sample(1.4+j*.059,9.03+i*.043));
    }
    sequences.slab.push(s);sequences.dirt.push(d);
   }
   for(const [name,t] of Object.entries(sequences)){
    const ranges=[];
    for(let j=0;j<t[0].length;j++){
     const values=t.map(a=>a[j]);
     if(values.includes(null))continue;
     ranges.push(Math.max(...values)-Math.min(...values));
    }
    ranges.sort((a,b)=>a-b);
    stats.push({res,name,w,h,samples:ranges.length,median:ranges[Math.floor(.5*ranges.length)],p95:ranges[Math.floor(.95*ranges.length)],max:ranges.at(-1)});
   }
  }
  return stats;
 });
 assert(sampling.every(s=>s.samples>400));
 console.log(JSON.stringify({geo,sampling},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
