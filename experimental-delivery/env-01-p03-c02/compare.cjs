// node compare.cjs C01-Solo.html C02-Solo.html output-directory
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [before,after,out]=process.argv.slice(2);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const captures=[
 ['field',0,0,16.6,-.57],['fork',-2.6,1.7,7.3,.32],['junction',2.7,.2,7.3,-.74],
 ['reduced',0,0,16.6,-.57,0,'idle','reduced'],['deployment',0,0,16.6,-.57,100],
 ['battle',0,0,16.6,-.57,200,'combat'],['march',0,0,16.6,-.57,200,'march','auto',false]
];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],requests=[],runs={};
 fs.mkdirSync(out+'/views',{recursive:true});
 try{
  for(const [key,file] of [['c01',before],['c02',after]]){
   const page=await b.newPage({viewport:{width:1280,height:800}}),doc=fs.readFileSync(file);
   const sample=runs[key]={sha:hash(doc),views:{}};
   if(key==='c01')assert.equal(sample.sha,'1f534b6def25f9e37918207c6127c75d02edb34a9f122cdec54210d91e30bb84');
   await page.route('**/*',r=>{
    if(r.request().isNavigationRequest())return r.fulfill({body:doc,contentType:'text/html'});
    requests.push(r.request().url());return r.abort();
   });
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://localhost/?envTest=1');await page.waitForFunction(()=>window.lab);
   sample.build=await page.evaluate(()=>lab.build);assert.equal(sample.build.dirty,false);
   for(const view of captures){
    const name=view[0];
    const value=await page.evaluate(([name,x,z,span,yaw,n=0,mode='idle',scale='auto',shadows=true])=>{
     lab.quality(scale,shadows);lab.deploy(n,mode);
     if(mode!=='idle')for(let i=0;i<200;i++)lab.tick(.03);
     Object.assign(lab.cameraRig,{x,z,span,yaw});lab.render();
     if(lab.state.units.some(u=>!u.invulnerable||u.hp!==u.maxHp||u.alive===false||u.soldiers!==u.soldiersMax))throw Error('Army state');
     const {calls,triangles,geo,textures,shadow}=lab.stats;
     const {instances,draws,triangles:props}=lab.nature.stats();
     return {n,mode,scale,shadows,calls,triangles,geo,textures,shadow,instances,draws,props,hits:lab.state.hits,
      state:JSON.stringify([lab.cameraRig,lab.state.units.map(u=>[u.x,u.z,u.hp,u.route,u.heading,u.attack]),[...lab.nature.meshes.values()].map(m=>m.instanceMatrix.array)])};
    },view);
    value.state=hash(value.state);sample.views[name]=value;
    if(key==='c02')assert.deepEqual(value,runs.c01.views[name]);
    await page.screenshot({path:out+'/views/'+key+'-'+name+'.png',timeout:90000});
    console.log(key,name,value.calls,value.triangles);
   }
   await page.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  fs.writeFileSync(out+'/comparisons.json',JSON.stringify({runs,errors,requests},null,2)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
