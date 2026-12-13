const fs=require('node:fs');
require('./browser.cjs')(1344,840,async(p,fields)=>{
 const data={},surfaces={},before=await p.evaluate(()=>lab.build.buildId.includes('C01'));
 const tag=before?'c01':'c02';
 fs.mkdirSync(__dirname+'/views',{recursive:true});
 for(const id of fields){
  surfaces[id]=await p.evaluate(async id=>{
   lab.chooseField(id);
   const c=lab.land.ground.material.map.image;
   const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
   return {width:c.width,height:c.height,hash};
  },id);
  if(id==='beach'&&process.env.BAKE)fs.writeFileSync(process.env.BAKE,Buffer.from(await p.evaluate(()=>lab.land.ground.material.map.image.toDataURL().split(',')[1]),'base64'));
  const shots=id==='beach'?[['shore',-13,0,-.32,12.2],['transition',-7,0,.25,9.5]]:id==='front'?[['tower',11,-4.4,-.55,7.3],['shadow',11,-4.4,-.55,7.3]]:[];
  if(!before)shots.push([id,0,0,-.39,24],[id+'-combat',0,0,.32,12]);
  for(const [mode,x,z,yaw,span] of shots){
   const name=tag+'-'+mode;
   console.error(name);
   data[name]=await p.evaluate(({id,mode,x,z,yaw,span})=>{
    lab.architecture.configure({cast:mode==='shadow'});
    const combat=mode.endsWith('-combat');
    lab.deploy(mode===id?100:combat?200:0,combat?'combat':'idle');
    if(combat)for(let j=0;j<400;j++)lab.tick(.03);
    Object.assign(lab.cameraRig,{x,z,yaw,span});lab.render();
    const gl=lab.renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    return {camera:{...lab.cameraRig},army:lab.state.count,hits:lab.state.hits,architecture:{...lab.architecture.opt},nature:{...lab.nature.opt},props:lab.nature.stats().instances,modules:lab.architecture.stats().modules,calls:lab.stats.calls,triangles:lab.stats.triangles};
   },{id,mode,x,z,yaw,span});
   await p.screenshot({path:__dirname+'/views/'+name+'.png'});
  }
 }
 return {surfaces,data};
}).catch(e=>{console.error(e);process.exitCode=1});
