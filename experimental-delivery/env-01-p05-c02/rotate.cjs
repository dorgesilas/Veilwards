// Run with SOLO=path/to/previous.html and without it. Use identical screen
// coordinates and camera trajectory in both builds. Aim at the north bastion.
require('./browser.cjs')(640,400,async p=>{
 const base=await p.evaluate(()=>{
  lab.chooseField('front');lab.deploy(0,'idle');
  const a=lab.architecture;
  // Isolate the actual batches, without a second renderer or replacement material.
  lab.nature.configure({density:0});lab.land.group.visible=false;
  const s=a.edits.front[1];
  const y=lab.visibleHeight(s.x,s.z)-.025+s.scale*(1.05+.68*s.floors+.62);
  window.probes=[];
  for(const i of [-1,0,1])for(const j of [-1,0,1])if(i||j)probes.push([s.x+s.scale*i*.54,y,s.z+s.scale*j*.54]);
  Object.assign(lab.cameraRig,{x:s.x-25,z:s.z-12});
  return {id:lab.build.buildId,tower:s.label};
 });
 const runs=[];
 for(const level of base.id.endsWith('C01')?['medium']:['medium','low','high'])for(const cast of [false,true])for(const span of [7.3,11]){
  const step=level==='medium'?3:6;
  const row=await p.evaluate(({level,span,cast,step})=>{
   const gl=lab.renderer.getContext(),pix=new Uint8Array(4*96*96);
   lab.architecture.configure({level,cast});
   // Directional light and geometry are fixed. Rebuild the shadow map once
   // per run. Normal (live depth pass) toggling is tested in shadows.cjs.
   const sm=lab.renderer.shadowMap;sm.autoUpdate=false;sm.needsUpdate=true;
   const sequence=[];
   for(let deg=0;deg<=360;deg+=step){
    Object.assign(lab.cameraRig,{span,yaw:deg*Math.PI/180});lab.render();
    const projected=probes.map(a=>lab.project(...a));
    const bx=Math.floor(projected[0].x)-48,by=Math.floor(projected[0].y)-48;
    const values=[];
    const cx=Math.floor(projected.reduce((n,p)=>n+p.x,0)/8),cy=Math.floor(projected.reduce((n,p)=>n+p.y,0)/8);
    gl.readPixels(cx-48,400-cy-48,96,96,gl.RGBA,gl.UNSIGNED_BYTE,pix);
    for(const p of projected){
     const x=Math.floor(p.x)-cx+48,y=cy+47-Math.floor(p.y);
     if(x<0||y<0||x>=96||y>=96)throw Error('probe outside crop');
     values.push(pix[4*(y*96+x)]);
    }
    sequence.push(values);
   }
   sm.autoUpdate=true;
   if(gl.getError())throw Error('WebGL error');
   const ranges=probes.map((_,j)=>{const a=sequence.map(r=>r[j]);return Math.max(...a)-Math.min(...a)});
   return {level,span,cast,step,frames:sequence.length,ranges,sequence};
  },{level,span,cast,step});
  console.error(base.id,level,span,cast,row.ranges);runs.push(row);
 }
 return {base,runs};
}).catch(e=>{console.error(e);process.exitCode=1});
