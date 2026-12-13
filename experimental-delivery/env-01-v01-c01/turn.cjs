// Follow one fixed crown or roof point using the actual instanced batches.
require('./browser.cjs')(400,250,async(p,fields)=>{
 const runs=[];
 for(const id of fields){
  const run=await p.evaluate(id=>{
   lab.chooseField(id);lab.deploy(0,'idle');lab.nature.configure({density:0});lab.land.group.visible=false;
   const a=lab.architecture,sites=a.edits[id],s=sites.find(s=>s.type==='tower'&&s.kind==='fortified')||sites.find(s=>s.type==='tower');
   const stone=s.kind==='fortified',angle=s.angle*Math.PI/180;
   const y=lab.visibleHeight(s.x,s.z)-.025+s.scale*(1.05+.68*s.floors+(stone?.62:1.52));
   const x=s.x+(stone?.54*s.scale*Math.cos(angle):0),z=s.z-(stone?.54*s.scale*Math.sin(angle):0);
   const gl=lab.renderer.getContext(),pix=new Uint8Array(4);
   lab.quality('auto',false);const reds=[];
   for(let deg=0;deg<=360;deg+=15){
    Object.assign(lab.cameraRig,{x:s.x-27,z:s.z-12,span:7.3,yaw:deg*Math.PI/180});lab.render();
    const pos=lab.project(x,y,z);
    if(pos.y<0||pos.y>=250)throw Error('out of frame');
    gl.readPixels(Math.floor(pos.x),249-Math.floor(pos.y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);reds.push(pix[0]);
   }
   if(gl.getError())throw Error('gl');
   return {id,label:s.label,kind:s.kind,x,y,z,reds,range:Math.max(...reds)-Math.min(...reds)};
  },id);
  console.error(run.id,run.label,run.range);runs.push(run);
 }
 return {runs};
}).catch(e=>{console.error(e);process.exitCode=1});
