const assert=require('node:assert/strict');
require('./browser.cjs')(440,275,async(p,fields)=>{
 const start=await p.evaluate(()=>({id:lab.id,ids:Object.keys(lab.fields),cast:lab.architecture.opt.cast}));
 assert.deepEqual(start,{id:'beach',ids:['beach',...fields,'front'],cast:false});
 const rolls=await p.evaluate(()=>{
  const bins=[0,0,0,0],rolls=[];
  for(let i=0;i<65536;i++)bins[Number(lab.drawVariant(i).slice(1))-1]++;
  if(bins.some(x=>x!==16384))throw Error('bias');
  lab.deploy(0,'idle');
  for(let i=0;i<5;i++){
   document.querySelector('#shuffle').click();
   const {seed,id}=lab.selection;
   if(!Number.isInteger(seed)||lab.drawVariant(seed)!==id||document.querySelector('#field').value!==id)throw Error('seed');
   rolls.push({seed,id});
  }
  return {bins,rolls};
 });
 const cycles=[],keys={},memory={};
 for(let cycle=0;cycle<3;cycle++)for(const id of [...fields,'front','beach']){
  const r=await p.evaluate(async({id,cycle})=>{
   const check=(x,t)=>{if(!x)throw Error(id+' '+t)};
   lab.deploy(50,'idle');const old=lab.solids;
   const u=lab.state.squads[0];lab.selectedSquadIds.add(u.id);
   lab.order({x:Math.floor(lab.grid.W/2),z:Math.floor(lab.grid.H/2)});
   check(u.route.length,'active route');
   const select=document.querySelector('#field');
   select.value=id;select.dispatchEvent(new Event('change'));
   check(lab.solids!==old&&lab.id===id&&!lab.selectedSquadIds.size&&lab.state.units.every(s=>!s.route.length)&&lab.state.time===0,'stale run');
   check(select.selectedOptions[0].textContent.includes(lab.fields[id].title),'name');
   lab.deploy(0,'idle');
   const g=lab.solids,a=lab.architecture,n=lab.nature;
   const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
   const gridKey=()=>hash([g.shapes,[...g.nodes],g.edges,lab.grid.heights]);
   const catalog=await hash(lab.fields[id]),grid=await gridKey();
   const geometry=await hash([Array.from(lab.land.ground.geometry.attributes.position.array),[...a.plans.values()].flat().map(r=>[r.id,r.matrix.elements]),n.active]);
   const gl=lab.renderer.getContext(),pixel=new Uint8Array(4);
   function draw(){lab.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);check(!gl.getError(),'WebGL')}
   const controls=[];
   if(!cycle){
    for(const [level,density,show] of [['low',0,false],['high',50,true],['medium',100,true]]){
     n.configure({density,level,tree:show,rock:show,bush:show,cast:show});a.configure({show,level,cast:level==='high'});
     draw();
     check(lab.solids===g&&await gridKey()===grid,'drift');
     const center={x:lab.grid.W>>1,z:lab.grid.H>>1};
     const count=lab.grid.crags.length;
     check(lab.land.group.visible&&lab.land.group.children.length>=count,'barriers absent');
     for(const k of g.connected){
      const x=k%lab.grid.W,z=Math.floor(k/lab.grid.W);
      if(x===center.x&&z===center.z)continue;
      check(lab.pf(center,{x,z}).length,'lost path');
     }
     controls.push({level,density,show,modules:a.stats().modules,props:n.stats().instances,shadow:lab.stats.shadow,connected:g.connected.size});
    }
    check(!controls[0].props&&!controls[0].modules&&controls[1].shadow>controls[2].shadow,'visibility');
   }
   draw();const resources={...lab.renderer.info.memory,programs:lab.renderer.info.programs.length,materials:lab.materials(),draws:lab.stats.calls,triangles:lab.stats.triangles};
   if(!cycle&&id.startsWith('W')){
    const i=a.edits[id].findIndex(s=>s.type==='gate'),j=a.edits[id].findIndex(s=>s.type==='tower');
    if(i>=0)check(a.change(i,'wide',0),'gate');
    if(j>=0)check(a.change(j,'floors',3),'tower');
   }
   return {id,cycle,catalog,grid,geometry,resources,controls};
  },{id,cycle});
  const key=[r.grid,r.geometry,r.catalog];
  if(cycle)assert.deepEqual(key,keys[id]);else keys[id]=key;
  if(cycle===1)memory[id]=r.resources;
  if(cycle===2)assert.deepEqual(r.resources,memory[id]);
  console.error(cycle,id);cycles.push(r);
 }
 return {start,rolls,cycles};
}).catch(e=>{console.error(e);process.exitCode=1});
