require('./browser.cjs')(1344,840,async(p,fields)=>{
 const data={};
 for(const id of fields){
  for(const mode of ['wide','overview','landmark','casting','readability','combat']){
   const name=id+'-'+mode;
   console.error(name);
   data[name]=await p.evaluate(({id,mode})=>{
    if(mode==='wide')lab.chooseField(id);
    lab.architecture.configure({cast:mode==='casting'});
    lab.deploy(mode==='wide'||mode==='readability'?100:mode==='combat'?200:0,mode==='combat'?'combat':'idle');
    if(mode==='combat')for(let j=0;j<400;j++)lab.tick(.03);
    if(mode==='overview')lab.overview();
    else if(['landmark','casting'].includes(mode))document.getElementById('landmark').click();
    else Object.assign(lab.cameraRig,{x:0,z:0,yaw:mode==='readability'?.32:-.39,span:mode==='wide'?24:mode==='readability'?11.8:16.6});
    lab.render();
    const gl=lab.renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    return {camera:{...lab.cameraRig},army:lab.state.count,hits:lab.state.hits,architecture:{...lab.architecture.opt},nature:{...lab.nature.opt},
     props:lab.nature.stats().instances,modules:lab.architecture.stats().modules,calls:lab.stats.calls,triangles:lab.stats.triangles};
   },{id,mode});
   await p.screenshot({path:__dirname+'/views/'+name+'.png'});
  }
 }
 return {data};
}).catch(e=>{console.error(e);process.exitCode=1});
