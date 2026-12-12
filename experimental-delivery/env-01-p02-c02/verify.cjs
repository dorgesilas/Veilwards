// node verify.cjs <path to C01 HTML> <path to C02 HTML>
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],network=[],report={};
 async function open(file,test){
  const page=await browser.newPage({viewport:{width:960,height:600}});
  const doc=fs.readFileSync(file);
  const url='http://localhost/solo.html'+(test?'?envTest=1':'');
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await page.route('**/*',route=>{
   if(route.request().url()===url)return route.fulfill({body:doc,contentType:'text/html'});
   network.push(route.request().url());return route.abort();
  });
  await page.goto(url);
  if(test)await page.waitForFunction(()=>window.lab);
  return page;
 }
 try{
  for(const [label,file] of [['C01',process.argv[2]],['C02',process.argv[3]]]){
   const p=await open(file,true);
   report[label]={sha256:hash(fs.readFileSync(file)),build:await p.evaluate(()=>lab.build),local:{}};
   const local=report[label].local;
   await p.evaluate(()=>lab.deploy(0,'idle'));
   for(const id of ['painted','original','pooled']){
    for(const level of ['low','medium','high']){
     const row=await p.evaluate(({id,level})=>{
      document.getElementById(id).click();
      lab.nature.configure({rocks:'local',trees:'local',level,shape:level==='low'?'treeBefore':'tree'});
      lab.render();
      const gl=lab.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const rgba=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      if(gl.getError()||!rgba.some(b=>b))throw Error('Framebuffer');
      const chunks=[];
      for(let i=0;i<rgba.length;i+=16384)chunks.push(String.fromCharCode(...rgba.subarray(i,i+16384)));
      return {calls:lab.stats.calls,triangles:lab.stats.triangles,pixels:btoa(chunks.join(''))};
     },{id,level});
     row.pixels=hash(Buffer.from(row.pixels,'base64'));
     local[id+'-'+level]=row;
    }
   }
   if(label==='C02'){
    assert.deepEqual(local,report.C01.local);
    report[label].checks=await p.evaluate(()=>{
     const env=lab.nature,el=id=>document.getElementById(id);
     const check=(ok,msg)=>{if(!ok)throw Error(msg);};
     const set=(name,value)=>{const e=el('env-'+name);e.value=value;e.dispatchEvent(new Event('input'));};
     el('reset').click();el('env-button').click();
     const versions=()=>[...env.meshes.values()].map(b=>b.instanceMatrix.version).join();
     const initial=versions();
     let tested=0;
     for(const rocks of ['local','meshy'])for(const trees of ['local','meshy'])
      for(const shape of ['treeBefore','tree'])for(const level of ['reference','low','medium','high']){
       set('rocks',rocks);set('trees',trees);set('shape',shape);
       document.querySelector('[data-lod="'+level+'"]').click();
       for(const [k,b] of env.meshes){
        const source=k==='tree'?(trees==='local'?'local_':'')+shape:k==='bush'?k:(rocks==='local'?'local_':'')+k;
        const tier=level==='reference'&&(source.startsWith('local_')||source==='bush')?'high':level;
        check(b.geometry===env.levels[source][tier]&&b.geometry.attributes.color.normalized,'geometry '+source+' '+tier);
       }
       tested++;
      }
     check(initial===versions(),'Transforms changed');
     set('width',125);set('depth',75);set('palette','autumn');el('vary').click();
     check(env.opt.width===125&&env.opt.depth===75&&env.opt.palette==='autumn'&&env.opt.seed!==12,'Options');
     el('env-default').click();
     const density=[0,50,100].map(d=>{set('density',d);return env.stats().instances;});
     check(density.join()==='0,78,155','Density');
     const terrain={};
     for(const id of ['original','pooled','painted']){
      el(id).click();lab.render();
      check(el(id).getAttribute('aria-pressed')==='true'&&lab.painted===(id==='painted'),'Terrain');
      terrain[id]=[lab.stats.calls,lab.stats.triangles];
     }
     const combat=[];
     for(const n of [50,100,200]){
      lab.deploy(n,'combat');
      for(let i=0;i<360;i++)lab.tick(1/30);
      const units=lab.state.units;
      check(units.length===n*18/50&&lab.state.hits.some(x=>x>0),'Population or hits');
      for(const u of units){
       check(u.invulnerable&&u.hp===u.maxHp&&(!u.archetype||(u.alive&&u.soldiers===u.soldiersMax)),'Health');
       for(const key of ['hp','maxHp',...(u.archetype?['alive','soldiers']:[])]){
        const d=Object.getOwnPropertyDescriptor(u,key);
        check(!d.writable&&!d.configurable,'Protection');
       }
      }
      combat.push({models:n,units:units.length,hits:lab.state.hits});
     }
     el('reset').click();lab.render();
     check(JSON.stringify(env.defaults)===JSON.stringify(env.opt)&&lab.state.count===100,'Reset');
     check(!lab.renderer.getContext().getError(),'WebGL error');
     return {tested,density,terrain,combat};
    });
   }
   if(label==='C02'){
    const cdp=await p.context().newCDPSession(p);
    report.afterCollection=[];
    for(let cycle=0;cycle<4;cycle++){
     await p.evaluate(()=>{
      const e=lab.nature;
      lab.deploy(0,'idle');
      for(let i=0;i<24;i++){
       e.configure({...e.defaults,level:['low','medium','high','reference'][i%4],
        shape:i%8<4?'treeBefore':'tree',rocks:i%3?'meshy':'local',trees:i%3===1?'local':'meshy',
        seed:12+i,density:[25,50,75,100][i%4]});
       lab.render();
      }
      e.configure(e.defaults);lab.render();
     });
     await cdp.send('HeapProfiler.collectGarbage');
     const heap=await cdp.send('Runtime.getHeapUsage');
     const resources=await p.evaluate(()=>({...lab.renderer.info.memory,programs:lab.renderer.info.programs.length}));
     if(cycle)assert.deepEqual(resources,report.afterCollection[0].resources);
     report.afterCollection.push({cycle,resources,used:heap.usedSize,backing:heap.backingStorageSize});
    }
   }
   await p.close();
  }
  const live=await open(process.argv[3],false);
  await live.click('#perf');
  await live.waitForFunction(()=>document.querySelector('#readout').textContent.includes('41,840'));
  await live.selectOption('#quality','reduced');
  await live.uncheck('#shadows');
  await live.waitForFunction(()=>document.querySelector('#readout').textContent.includes('720 × 450')&&document.querySelector('#readout').textContent.includes('Shadow draws0'));
  report.live=await live.locator('#readout div').allTextContents();
  assert.equal(await live.evaluate(()=>!!window.lab),false);
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({...report,network,errors},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
