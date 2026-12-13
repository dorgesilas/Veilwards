const assert=require('node:assert/strict');
require('./browser.cjs')(720,450,async(p)=>{const fields=['beach','front'];
 const report={};
 for(const id of fields){
  console.error('grid',id);
  const row=report[id]={};
  row.survey=await p.evaluate(id=>{
   lab.chooseField(id);
   const {W,H,heights,crags}=lab.grid,field=lab.fields[id];
   const expected=new Set();
   for(const [z,y,...spans] of field.cliffs)spans.forEach(([l,r],j)=>{
    for(let x=l;x<=r;x++)expected.add(x+','+(z+j));
   });
   const ground=lab.land.ground.geometry.attributes.position;
   let open=0,count=0,blocked=0;
   for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    const cliff=expected.has(x+','+z);
    if((cliff||lab.solids.nodes.has(x+','+z))!==lab.blocked(x,z))throw Error('unexpected obstacle');
    const top=heights[z][x],base=ground.getY((z+1)*(W+2)+x+1);
    if(lab.terrain(x,z)!==top||Math.abs(lab.visibleHeight(x,z)-base)>1e-5)throw Error('height');
    if(cliff){if(top<=base)throw Error('missing cliff');blocked++}
    else{if(Math.abs(top-base)>1e-5)throw Error('open elevation');if(!lab.blocked(x,z))open++}
    if(x+1<W&&z+1<H){
     const i=(z+1)*(W+2)+x+1;
     for(const [a,b] of [[.2,.6],[.6,.2],[.5,.5]]){
      const h=(1-Math.max(a,b))*base+Math.min(a,b)*ground.getY(i+W+3)+Math.abs(a-b)*ground.getY(i+(a>b?1:W+2));
      if(Math.abs(lab.visibleHeight(x+a,z+b)-h)>1e-5)throw Error('triangle');
      count++;
     }
    }
   }
   // Test eight-neighbor connectivity with the new edge masks. passage.cjs
   // also exercises a real A* route from deployment to each open node.
   const q=[[Math.floor(W/2),Math.floor(H/2)]],seen=new Set([q[0].join()]);
   for(const [x,z] of q)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    const i=x+dx,j=z+dz,key=i+','+j;
    if(lab.blocked(i,j)||seen.has(key)||lab.solids.hit(x,z,i,j))continue;
    if(dx&&dz&&(lab.blocked(x,j)||lab.blocked(i,z)))continue;
    seen.add(key);q.push([i,j]);
   }
   if(q.length!==open)throw Error('isolated ground');
   lab.deploy(50,'idle');lab.center();lab.render();
   const u=lab.state.squads[4];
   return {W,H,open,blocked,connected:q.length,interpolated:count,unit:lab.project(u.x,lab.visibleHeight(u.x,u.z)+.34,u.z)};
  },id);
  await p.mouse.click(row.survey.unit.x,row.survey.unit.y);
  row.order=await p.evaluate(()=>{
   const u=lab.state.squads[4],{W,H,crags}=lab.grid;
   if(!lab.selectedSquadIds.has(4))throw Error('selection');
   const [x,z]=crags[0][0];
   lab.order({x,z});if(u.intent||u.route.length)throw Error('cliff accepted');
   const target={x:Math.floor(W/2)+1,z:Math.floor(H/2)+1};
   const pt=lab.project(target.x,lab.visibleHeight(target.x,target.z),target.z),picked=lab.pick(pt);
   if(!picked||picked.x!==target.x||picked.z!==target.z)throw Error('pick');
   lab.order(target);
   if(!u.route.length)throw Error('no route');
   let ticks=0;
   for(;ticks<700&&(u.x!==target.x||u.z!==target.z);ticks++)lab.tick(.03);
   if(u.x!==target.x||u.z!==target.z)throw Error('ground order');
   return {target,ticks,cliffRejected:true};
  });
  row.controls=await p.evaluate(()=>{
   const a=lab.architecture,e=lab.nature;
   lab.deploy(0,'idle');
   const controls={},ids=['pooled','original','previous','painted'];
   for(const key of ids){
    document.getElementById(key).click();lab.render();
    controls[key]=[lab.stats.calls,lab.stats.triangles];
   }
   if(controls.pooled[0]<=controls.original[0]||controls.previous[1]===controls.painted[1])throw Error('terrain views');
   const change=(id,value)=>{const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('input'))};
   const before=a.stats().modules;
   document.getElementById('arch-show').click();if(a.stats().modules)throw Error('show');
   document.getElementById('arch-show').click();
   const levels=['low','medium','high'];
   controls.kit=levels.map(level=>{document.querySelector('[data-arch='+level+']').click();return a.stats().triangles});
   if(new Set(controls.kit).size!==3||a.stats().modules!==before)throw Error('tiers');
   document.querySelector('[data-arch=medium]').click();
   const key=Object.keys(a.edits[lab.id]).find(i=>a.edits[lab.id][i].type==='wall');
   const pick=document.querySelector('#arch-pick');pick.value=key;pick.onchange();
   const pos=a.plans.get(0);change('size-length',1);
   if(pos!==a.plans.get(0)||a.stats().modules===before)throw Error('wall edit');
   document.getElementById('arch-default').click();if(a.stats().modules!==before)throw Error('reset');
   controls.density=[0,50,100].map(x=>{change('env-density',x);return e.stats().instances});
   if(controls.density[0]||controls.density[1]>=controls.density[2])throw Error('density');
   for(const k of ['tree','rock','bush','cast']){
    const el=document.getElementById('env-'+k);el.click();if(e.opt[k])throw Error(k);el.click();
   }
   let combinations=0;
   for(const treatment of ['p02','p03']){
    lab.setTreatment(treatment);
    for(const trees of ['local','meshy'])for(const rocks of ['local','meshy'])
     for(const shape of ['tree','treeBefore'])for(const level of [...levels,'reference']){
      e.configure({trees,rocks,shape,level});
      for(const [k,b] of e.meshes){
       let expected=k==='tree'?(trees==='local'?'local_':'')+shape:k==='bush'?k:(rocks==='local'?'local_':'')+k;
       if(expected==='tree'&&treatment==='p03'&&level!=='reference')expected='grove';
       if(b.geometry!==(e.levels[expected][level]??e.levels[expected].high))throw Error('geometry '+expected);
      }
      combinations++;
     }
   }
   document.getElementById('env-default').click();lab.render();
   if(lab.renderer.getContext().getError())throw Error('WebGL');
   return {...controls,combinations};
  });
  for(const [mode,ticks] of [['march',1000],['combat',1200]]){
   console.error(id,mode);
   row[mode]=await p.evaluate(({mode,ticks})=>{
    lab.deploy(200,mode);
    const {units,squads,enemies}=lab.state;
    const start=units.map(u=>[u.x,u.z]),samples=[];
    let moving=0;
    for(let i=0;i<ticks;i++){
     lab.tick(.03);
     if(units.length!==72||units.some(u=>u.hp!==u.maxHp||!u.invulnerable||u.alive===false||u.soldiers!==u.soldiersMax||
       lab.solids.hit(u.x,u.z)||lab.blocked(Math.round(u.x),Math.round(u.z))||Object.getOwnPropertyDescriptor(u,'hp').writable))throw Error('Roster/navigation '+i);
     if(i===100)moving=units.filter((u,j)=>Math.hypot(u.x-start[j][0],u.z-start[j][1])>.1).length;
     if([1,Math.floor(ticks/2),ticks-1].includes(i)){
      lab.render();
      const player=[...lab.individualVisuals.values()].reduce((n,v)=>n+v.members.size,0)+squads.filter(u=>u.archetype!=='regiment'&&u.alive&&!u.retired).length;
      const hostile=enemies.reduce((n,u)=>n+lab.enemyVisualGroups.get(u.id).members.filter(m=>m.visible).length,0);
      if(lab.drawnRoots.length!==200||lab.drawnRoots.some(r=>lab.solids.hit(r.x,r.z)))throw Error('root');
      if(player!==104||hostile!==96)throw Error('lost models');
      samples.push({tick:i+1,player,hostile,hits:[...lab.state.hits]});
     }
    }
    if(mode==='march'&&moving<1)throw Error('no movement');
    if(mode==='combat'&&lab.state.hits.some((n,j)=>n<=samples[1].hits[j]))throw Error('combat stalled');
    return {ticks,seconds:ticks*.03,movingAt3s:moving,samples};
   },{mode,ticks});
  }
 }
 assert.deepEqual(fields.map(id=>[report[id].survey.W,report[id].survey.H]),[[41,21],[51,25]]);
 return {report};
}).catch(e=>{console.error(e);process.exitCode=1});
