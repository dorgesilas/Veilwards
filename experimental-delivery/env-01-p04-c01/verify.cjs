// node verify.cjs <P03-C02 Solo> <P04 Solo> <output folder> [scenes|checks|live]
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [prev,next,out,scope]=process.argv.slice(2);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const report={},errors=[],network=[];
fs.mkdirSync(out+'/views',{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const open=async(file,w,h,live=false)=>{
  const page=await browser.newPage({viewport:{width:w,height:h}});
  page.setDefaultTimeout(90000);
  const doc=fs.readFileSync(file);
  const url='http://localhost/lab.html'+(live?'':'?envTest=1');
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',r=>{
   if(r.request().url()===url)return r.fulfill({body:doc,contentType:'text/html'});
   network.push(r.request().url());return r.abort();
  });
  await page.goto(url);
  if(!live)await page.waitForFunction(()=>window.lab);
  return page;
 };
 const write=(name,data)=>fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(data,null,2)+'\n');
 try{
 assert.equal(hash(fs.readFileSync(prev)),'7c710c8629f866411a68f6f58f80c7b7da3a887d8ce5e5fe3a160cb10e50f4ee');
 if(!scope||scope==='scenes'){
  const p=await open(next,1344,840),views={};
  for(const [name,layout,x,z,span,yaw,level='medium',palette='vale',n=0,cast=false] of [
    ['field','outpost',0,0,16.6,-.57,'medium','vale',100],
    ['outpost','outpost',-8.5,1.3,7.3,.96],
    ['settlement','village',-7.9,1.3,7.7,-1.27,'medium','heath'],
    ['ruins','ruins',-8.1,1.3,7.3,-1.35],
    ['gallery-west','gallery',-8.2,1.2,8.7,-1.18,'high','slate'],
    ['gallery-east','gallery',8,.1,8.5,-.58],
    ['bridges','gallery',-5.9,7.1,7.3,.24,'medium','heath'],
    ['gates','gallery',4.1,6.8,7.3,.22],
    ['reverse','village',0,0,16.6,2.34,'low','slate',200],
    ['reduced','ruins',0,0,16.6,-.57,'low','vale',200],
    ['distant','gallery',0,0,27,-.57,'medium','vale',100],
    ['shadows','outpost',-8.5,1.3,7.3,.96,'medium','vale',0,true],
    ...[0,1].flatMap(i=>[['wall'+i,'gallery',-8.7,.12,7.3,-1.98],['tower'+i,'gallery',-9,1.2,7.3,-.7],
     ['house'+i,'gallery',8,-1,7.3,-.38],['bridge'+i,'gallery',8,-1,7.3,-.38]])
   ]){
   views[name]=await p.evaluate(({name,layout,x,z,span,yaw,level,palette,n,cast})=>{
    lab.deploy(n,n===200?'combat':'idle');
    if(n===200)for(let i=0;i<350;i++)lab.tick(.03);
    lab.quality(name==='reduced'?'reduced':'auto',true);
    const a=lab.architecture;
    a.configure({...a.defaults,layout,level,palette,cast},true);
    if(/[01]$/.test(name)){
     const big=+name.at(-1),[index,changes]={
      wall:[0,{length:big?5:1,rise:big?2:0}],tower:[2,{floors:big?3:0}],
      house:[4,{bays:big?4:2,wide:big}],bridge:[7,{length:big?5:1}]
     }[name.slice(0,-1)];
     for(const [key,v] of Object.entries(changes))a.change(index,key,v);
    }
    Object.assign(lab.cameraRig,{x,z,span,yaw});lab.resize();lab.render();lab.render();
    const gl=lab.renderer.getContext();
    return {n,settings:{...a.opt},camera:{...lab.cameraRig},buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
     ...a.stats(),props:lab.nature.stats().instances,drawsAll:lab.stats.calls,trianglesAll:lab.stats.triangles};
   },{name,layout,x,z,span,yaw,level,palette,n,cast});
   await p.screenshot({path:out+'/views/'+name+'.png'});
   if(name==='field'){
    await p.click('#env-button');await p.screenshot({path:out+'/views/panel.png'});await p.click('#env-close');
   }
   console.log(name);
  }
  write('scenes',{views,network,errors});await p.close();
 }
 if(!scope||scope==='checks'){
  for(const [tag,file] of [['P03',prev],['P04',next]]){
   const p=await open(file,800,500);
   const result=report[tag]={build:await p.evaluate(()=>lab.build),sha256:hash(fs.readFileSync(file))};
   result.grid=await p.evaluate(()=>{
    const data=[];
    for(let z=0;z<17;z++)for(let x=0;x<23;x++)data.push([lab.terrain(x,z),+lab.blocked(x,z),lab.visibleHeight(x,z)]);
    return data;
   });
   result.obstacles=result.grid.reduce((s,a)=>s+a[1],0);assert.equal(result.obstacles,40);
   result.grid=hash(JSON.stringify(result.grid));
   result.picks=await p.evaluate(()=>{
    lab.deploy(0,'idle');
    const counts=[];
    for(const [span,yaw] of [[7.3,-.57],[16.6,-.57],[22,2.27],[19,1.55]]){
     Object.assign(lab.cameraRig,{span,yaw});lab.render();
     let hits=0,masked=0;
     for(let z=0;z<17;z++)for(let x=0;x<23;x++)if(!lab.blocked(x,z)){
      const pt=lab.project(x,lab.visibleHeight(x,z),z);
      if(pt.x<0||pt.x>=innerWidth||pt.y<0||pt.y>=innerHeight)continue;
      const tile=lab.pick(pt);
      if(!tile)masked++;
      else if(tile.x===x&&tile.z===z)hits++;
      else throw Error('Mispick '+[x,z,tile.x,tile.z]);
     }
     counts.push({span,yaw,hits,masked});
    }
    lab.center();lab.deploy(50,'idle');lab.render();
    return counts;
   });
   const point=async(side,i)=>p.evaluate(([side,i])=>{
    const u=lab.state[side][i];return lab.project(u.x,lab.visibleHeight(u.x,u.z)+.34,u.z);
   },[side,i]);
   const unit=await point('squads',4),enemy=await point('enemies',4);
   await p.mouse.click(unit.x,unit.y);assert(await p.evaluate(()=>lab.selectedSquadIds.has(4)));
   await p.mouse.click(enemy.x,enemy.y,{button:'right'});
   assert(await p.evaluate(()=>lab.state.squads[4].intent===lab.state.enemies[4]));
   await p.evaluate(()=>{lab.deploy(50,'idle');lab.render()});
   await p.mouse.click(unit.x,unit.y);
   await p.evaluate(()=>{
    const u=lab.state.squads[4];
    lab.order({x:5,z:6});
    if(u.route.length||u.intent)throw Error('Accepted blocked order');
   });
   const tile=await p.evaluate(()=>lab.project(10,lab.visibleHeight(10,14),14));
   await p.mouse.click(tile.x,tile.y,{button:'right'});
   result.slope=await p.evaluate(()=>{
    const u=lab.state.squads[4],path=[];
    for(let i=0;i<400;i++)lab.tick(.03);
    if(u.x!==10||u.z!==14)throw Error('Ground order');
    lab.order({x:15,z:14});
    for(let i=0;i<300;i++){
     lab.tick(.03);
     if(i%10===0)path.push([u.x,u.z,lab.visibleHeight(u.x,u.z)]);
     if(u.x===15&&u.z===14)break;
    }
    if(u.x<14||lab.visibleHeight(u.x,u.z)<.35)throw Error('Slope');
    return path;
   });
   result.replays={};
   for(const [mode,ticks] of [['march',1000],['combat',6000]]){
    const replay=await p.evaluate(({mode,ticks})=>{
     lab.deploy(200,mode);
     const {units,squads,enemies}=lab.state;
     const traces=[],models=[],env=lab.nature;
     for(let i=0;i<ticks;i++){
      if(lab.setTreatment&&i%500===0){
       const idx=i/500;
       if(lab.architecture){
        const a=lab.architecture;
        a.configure({layout:['outpost','village','ruins','gallery'][idx%4],show:idx%5!==3,cast:idx%3===0,level:['high','low','medium'][idx%3]});
        if(idx%4===0)a.change(1,'floors',idx%3);
       }
       lab.setTreatment(idx%2?'p03':'p02');
       env.configure({density:[0,50,100][idx%3],level:['high','medium','low','reference'][idx%4],cast:!!(idx%2)});
      }
      lab.tick(.03);
      if(units.length!==72||units.some(u=>u.hp!==u.maxHp||!u.invulnerable||u.alive===false||u.soldiers!==u.soldiersMax||
       lab.blocked(Math.round(u.x),Math.round(u.z))||Object.getOwnPropertyDescriptor(u,'hp').writable))throw Error('Roster or navigation at '+i);
      if(i%25===0||i===ticks-1)traces.push(JSON.stringify([units.map(u=>[u.x,u.z,u.route,u.heading,u.lastGoal,u.attack,u.hp]),lab.state.hits]));
      if(i%500===0||i===ticks-1){
       lab.render();
       const player=[...lab.individualVisuals.values()].reduce((n,v)=>n+v.members.size,0)+squads.filter(u=>u.archetype!=='regiment'&&u.alive&&!u.retired).length;
       const hostile=enemies.reduce((n,u)=>n+lab.enemyVisualGroups.get(u.id).members.filter(m=>m.visible).length,0);
       if(player!==104||hostile!==96)throw Error('Lost models');
       models.push([i+1,player,hostile,...lab.state.hits]);
      }
     }
     env.configure(env.defaults);if(lab.setTreatment)lab.setTreatment('p03');
     return {ticks,seconds:ticks*.03,traces,models,hits:lab.state.hits};
    },{mode,ticks});
    replay.digest=hash(replay.traces.join('\n'));delete replay.traces;
    result.replays[mode]=replay;
    if(mode==='combat')assert(replay.hits.every(x=>x>0));
   }
   console.log(tag,result.picks,result.replays.combat.hits);
   if(tag==='P04'){
    for(const k of ['grid','picks','slope','replays'])assert.deepEqual(result[k],report.P03[k]);
    result.controls=await p.evaluate(()=>{
     const env=lab.nature;
     document.querySelector('#reset').click();lab.architecture.configure({show:false});
     const snapshot=()=>JSON.stringify([lab.state.units,lab.cameraRig,lab.state.time,lab.state.hits,[...env.meshes.values()].map(m=>m.instanceMatrix.array)]);
     const before=snapshot(),triangles=[],views=[];
     const set=(name,value)=>{const el=document.querySelector('#env-'+name);el.value=value;el.dispatchEvent(new Event('input'))};
     for(const level of ['low','medium','high']){
      document.querySelector('[data-lod='+level+']').click();triangles.push(env.stats().triangles);
     }
     let combinations=0;
     for(const id of ['previous','painted']){
      document.getElementById(id).click();
      for(const rocks of ['local','meshy'])for(const trees of ['local','meshy'])
       for(const shape of ['treeBefore','tree'])for(const level of ['reference','low','medium','high']){
        set('rocks',rocks);set('trees',trees);set('shape',shape);
        document.querySelector('[data-lod='+level+']').click();
        for(const [k,b] of env.meshes){
         let key=k==='tree'?(trees==='local'?'local_':'')+shape:k==='bush'?k:(rocks==='local'?'local_':'')+k;
         if(key==='tree'&&id==='painted'&&level!=='reference')key='grove';
         if(b.geometry!==(env.levels[key][level]??env.levels[key].high))throw Error('Geometry '+key);
        }
        combinations++;
       }
     }
     if(before!==snapshot())throw Error('State changed across views');
     env.configure(env.defaults);const density=[0,50,100].map(d=>{set('density',d);return env.stats().instances});
     for(const k of ['tree','rock','bush','cast']){
      const e=document.querySelector('#env-'+k);e.click();if(env.opt[k])throw Error(k);e.click();
     }
     set('palette','autumn');set('width',115);set('depth',85);document.querySelector('#vary').click();
     if(env.opt.seed!==13||env.opt.width!==115||env.opt.depth!==85||env.opt.palette!=='autumn')throw Error('Options');
     document.querySelector('#env-default').click();lab.deploy(0,'idle');env.configure({density:0});
     for(const id of ['pooled','original','previous','painted']){
      document.getElementById(id).click();lab.render();views.push([id,lab.stats.calls,lab.stats.triangles]);
     }
     env.configure(env.defaults);
     return {triangles,combinations,density,views};
    });
    assert.deepEqual(result.controls.triangles,[15128,41840,102592]);
    assert.deepEqual(result.controls.density,[0,78,155]);
    assert.deepEqual(result.controls.views.map(r=>r[1]),[2925,1878,24,24]);
    write('checks',report);
    const cdp=await p.context().newCDPSession(p);
    result.stability=[];
    for(let cycle=0;cycle<4;cycle++){
     const sample=await p.evaluate(()=>{
      const env=lab.nature;
      for(let i=0;i<16;i++){
       lab.setTreatment(i%2?'p02':'p03');
       env.configure({level:['low','medium','high','reference'][i%4],trees:i%3?'meshy':'local',rocks:i%5?'meshy':'local',shape:i%7?'tree':'treeBefore',
        cast:i%3!==0,seed:12+i,density:[50,75,100][i%3]});
       lab.render();
      }
      lab.setTreatment('p03');env.configure(env.defaults);lab.render();
      if(lab.renderer.getContext().getError())throw Error('WebGL');
      return {...lab.renderer.info.memory,programs:lab.renderer.info.programs.length,materials:lab.materials()};
     });
     await cdp.send('HeapProfiler.collectGarbage');
     const heap=await cdp.send('Runtime.getHeapUsage');
     if(cycle)assert.deepEqual(sample,result.stability[0].sample);
     result.stability.push({sample,heap});
    }
   }
   await p.close();
  }
  write('checks',{...report,errors,network,complete:true});
 }
 if(!scope||scope==='live'){
  const p=await open(next,960,600,true);
  await p.waitForFunction(()=>document.querySelector('#arch-total').textContent.includes('77 parts'));
  await p.keyboard.press('Space');await p.keyboard.press('v');
  assert.equal(await p.getAttribute('#pause','aria-pressed'),'true');
  assert.equal(await p.getAttribute('#previous','aria-pressed'),'true');
  await p.keyboard.press('v');await p.keyboard.press('Space');await p.click('#perf');
  await p.selectOption('#quality','reduced');await p.uncheck('#shadows');
  await p.waitForFunction(()=>document.querySelector('#readout').textContent.includes('720 × 450')&&document.querySelector('#readout').textContent.includes('Shadow draws0'));
  const readout=await p.locator('#readout div').allTextContents();
  assert.equal(await p.evaluate(()=>!!window.lab),false);
  await p.click('#env-button');
  await p.selectOption('#arch-layout','gallery');await p.selectOption('#arch-pick','2');
  await p.locator('#size-floors').press('Home');await p.click('#arch-inspect');await p.click('#arch-field');
  await p.click('[data-arch=high]');await p.selectOption('#arch-palette','slate');await p.check('#arch-cast');
  await p.uncheck('#arch-show');await p.click('#natural-tab');
  assert((await p.textContent('#env-total')).includes('41,840'));await p.click('#built-tab');await p.click('#arch-default');
  const layout=[];
  for(const width of [320,390,811,1181,1280]){
   await p.setViewportSize({width,height:790});
   const boxes=await p.evaluate(()=>Array.from(document.querySelector('header').children,el=>{const r=el.getBoundingClientRect();return [r.left,r.right]}));
   layout.push({width,boxes});
   if(width===390)await p.screenshot({path:out+'/views/mobile-layout.png'});
  }
  write('live',{readout,errors,network,layout});
 }
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);console.log('PASS',scope);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
