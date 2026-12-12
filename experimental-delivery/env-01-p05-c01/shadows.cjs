require('./browser.cjs')(720,450,async(p,fields)=>{
 const checks=[];
 for(const id of fields){
  const result=await p.evaluate(id=>{
   const a=lab.architecture,n=lab.nature,gl=lab.renderer.getContext();
   lab.deploy(0,'idle');
   const draw=()=>{
    lab.render();
    const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError())throw Error('WebGL error');
    return pixels;
   };
   function delta(a,b){
    let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;
    return count;
   }
   const landmark=()=>document.querySelector('#landmark').click();
   a.configure({cast:true});draw();
   lab.chooseField(id);a.configure({cast:false});landmark();
   const first=draw(),off=lab.stats.shadow,stale=delta(first,draw());
   if(stale!==0)throw Error('stale field '+id+' '+stale);
   a.configure({cast:true});
   const on=draw(),depth=lab.stats.shadow;
   if(!n.opt.cast||depth<=off)throw Error('independent casting');
   for(const {mesh} of a.batches.values())mesh.receiveShadow=false;
   const castOnly=draw(),receiverPixels=delta(on,castOnly),casterPixels=delta(first,castOnly);
   if(!casterPixels||!receiverPixels)throw Error('shadow response '+id+' '+casterPixels+' '+receiverPixels);
   a.configure({cast:false});
   const restored=delta(first,draw());
   if(restored)throw Error('toggle did not restore '+restored);
   a.configure({cast:true});n.configure({cast:false});draw();
   if(!a.opt.cast||lab.stats.shadow>=depth)throw Error('nature independence');
   lab.quality('auto',false);draw();
   if(lab.stats.shadow!==0)throw Error('master switch');
   lab.quality('auto',true);n.configure({cast:true});
   const masterRestored=delta(on,draw());if(masterRestored)throw Error('master restoration '+masterRestored);
   return {id,stale,restored,masterRestored,receiverPixels,casterPixels,shadowDrawsOff:off,shadowDrawsOn:depth};
  },id);
  console.error(result);checks.push(result);
 }
 return {checks};
}).catch(e=>{console.error(e);process.exitCode=1});
