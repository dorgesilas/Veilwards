// Serial follow-up after the gallery and browser suites exit. Same viewport,
// camera and default casts. Measure the effect of foliage using paired frames.
require('./browser.cjs')(576,360,async(p,fields)=>{
 const result=[];
 for(const id of process.env.BASELINE?['wild']:process.env.REVERSE?fields.slice().reverse():fields){
  console.error(id);
  result.push(await p.evaluate(id=>{
   const gl=lab.renderer.getContext(),pixel=new Uint8Array(4);
   const draw=()=>{lab.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)};
   const n=lab.nature;
   lab.deploy(0,'idle');n.configure({density:100});draw();
   const t=performance.now();lab.chooseField(id);const switchMs=performance.now()-t;
   Object.assign(lab.cameraRig,{x:0,z:0,span:21,yaw:-.39});
   const samples=[];
   for(const density of [100,0]){
    n.configure({density});draw();const times=[];
    for(let i=0;i<3;i++){const t=performance.now();draw();times.push(performance.now()-t)}
    samples.push({density,times,tris:lab.stats.triangles,draws:lab.stats.calls,props:n.stats().instances});
   }
   const ticks=[];
   for(const mode of ['march','combat']){
    const ms=[];
    for(let r=-1;r<3;r++){
     lab.deploy(200,mode);for(let i=0;i<60;i++)lab.tick(1/30);
     const start=performance.now();for(let i=0;i<300;i++)lab.tick(1/30);
     if(r>=0)ms.push((performance.now()-start)/300);
    }
    ticks.push({mode,ms});
   }
   return {id,switchMs,samples,ticks};
  },id));
 }
 return {result};
}).catch(e=>{console.error(e);process.exitCode=1});
