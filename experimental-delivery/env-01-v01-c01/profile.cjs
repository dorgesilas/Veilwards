require('./browser.cjs')(576,360,async(p,fields)=>{
 const meta=await p.evaluate(()=>{
  const gl=lab.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),pixel=new Uint8Array(4);
  window.flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  flush();
  return {build:lab.build,renderer:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),kitMs:lab.architecture.preparedMs,
   natureMs:lab.nature.initMs,firstSurveyMs:lab.surveyMs,firstReadbackMs:performance.now()};
 });
 const rows=[],init={};
 for(const id of (process.env.BASELINE?['wild']:fields)){
  init[id]=await p.evaluate(id=>{
   lab.deploy(0,'idle');const t=performance.now();
   lab.chooseField(id);const cpu=performance.now()-t;
   lab.render();flush();const elapsed=performance.now()-t;
   const shapes=new Set(),bytes=a=>a?.array.byteLength||0;
   lab.land.group.traverse(m=>{if(m.geometry)shapes.add(m.geometry)});
   const surfaceBytes=[...shapes].reduce((sum,g)=>sum+bytes(g.index)+Object.values(g.attributes).reduce((v,a)=>v+bytes(a),0),0);
   const kit=lab.architecture.stats(),nature=lab.nature.stats();
   const instances=kit.instancesBytes+[...lab.nature.meshes.values()].reduce((n,m)=>n+bytes(m.instanceMatrix)+bytes(m.instanceColor),0);
   const {width,height}=lab.land.ground.material.map.image;
   function mip(w,h){let n=0;while(true){n+=w*h*4;if(w===1&&h===1)return n;w=Math.max(1,w>>1);h=Math.max(1,h>>1)}}
   const {W,H,texels}=lab.grid;
   const models={};for(const p of lab.nature.active)models[p.key]=(models[p.key]||0)+1;
   return {W,H,texels,width,height,textureBytes:mip(width,height),uncappedBytes:mip(W*96,H*96),cpu,elapsed,
    surfaceBytes,kitBytes:kit.geometryBytes,natureBytes:nature.geometryBytes,instances,geometryBytes:surfaceBytes+kit.geometryBytes+nature.geometryBytes+instances,
    kit,nature,models,cliffCells:lab.grid.crags.flat().length};
  },id);
  for(const [count,mode] of [[0,'idle'],[100,'idle'],[200,'march'],[200,'combat']]){
   console.error(id,count,mode);
   const row=await p.evaluate(({id,count,mode})=>{
    lab.deploy(count,mode);Object.assign(lab.cameraRig,{x:0,z:0,span:21,yaw:-.39});
    for(let i=0;i<(mode==='combat'?600:30);i++)lab.tick(1/30);
    const step=()=>{lab.tick(1/30);lab.render();flush()};
    step();
    const frames=[];
    for(let i=0;i<4;i++){
     const t=performance.now();step();const ms=performance.now()-t;
     frames.push({ms,calls:lab.stats.calls,shadow:lab.stats.shadow,tris:lab.stats.triangles});
    }
    const avg=k=>frames.reduce((s,f)=>s+f[k],0)/frames.length;
    if(lab.renderer.getContext().getError()||lab.state.units.some(u=>u.hp!==u.maxHp))throw Error('state');
    return {id,count,mode,camera:{...lab.cameraRig},nature:{...lab.nature.opt},architecture:{...lab.architecture.opt},
     ms:avg('ms'),fps:1000/avg('ms'),calls:avg('calls'),shadow:avg('shadow'),triangles:avg('tris'),
     geometries:lab.stats.geo,textures:lab.stats.textures,materials:lab.materials(),hits:lab.state.hits,frames};
   },{id,count,mode});
   rows.push(row);
  }
 }
 return {meta,init,rows};
}).catch(e=>{console.error(e);process.exitCode=1});
