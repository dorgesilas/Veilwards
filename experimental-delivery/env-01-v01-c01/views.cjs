const fs=require('node:fs');
require('./browser.cjs')(1100,500,async(p,fields)=>{
 const shots=[];
 for(const id of fields){
  for(const mode of ['top','play','landmark','return']){
   const {png,...detail}=await p.evaluate(({id,mode})=>{
    if(mode==='top'){lab.chooseField(id);lab.deploy(0,'idle');lab.overview()}
    if(mode==='play'){
     lab.deploy(100,'march');for(let i=0;i<70;i++)lab.tick(.03);
     Object.assign(lab.cameraRig,{x:-4,z:0,yaw:-.35,span:15.2});
    }
    if(mode==='landmark'){lab.deploy(0,'idle');document.getElementById('landmark').click()}
    if(mode==='return'){lab.architecture.configure({cast:true});lab.cameraRig.yaw+=Math.PI;lab.cameraRig.span=13}
    lab.render();
    const {renderer:r,scene,THREE:T}=lab;
    if(mode==='top'){
     const cam=new T.OrthographicCamera(-27.5,27.5,12.5,-12.5,.1,120);
     cam.position.set(0,60,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);
     r.render(scene,cam);
    }
    const png=r.domElement.toDataURL().split(',')[1];
    if(r.getContext().getError())throw Error('GL');
    const shot={png,id,mode,view:mode==='top'?'vertical':{...lab.cameraRig},casting:lab.architecture.opt.cast,count:lab.state.count};
    if(mode==='return')lab.architecture.configure({cast:false});
    return shot;
   },{id,mode});
   console.error(id,mode);
   fs.writeFileSync(__dirname+'/views/'+id+'-'+mode+'.png',Buffer.from(png,'base64'));shots.push(detail);
  }
 }
 return {shots};
}).catch(e=>{console.error(e);process.exitCode=1});
