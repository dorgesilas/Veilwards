require('./browser.cjs')(720,450,async(p,fields)=>{
 const checks={};
 for(const id of fields){
  checks[id]=await p.evaluate(id=>{
   lab.chooseField(id);lab.deploy(0,'idle');
   const {W,H}=lab.grid;
   const open=[],miss=[],center={x:(W-1)/2,z:(H-1)/2},types={};
   for(const o of lab.solids.shapes)types[o.kind]=(types[o.kind]||0)+1;
   for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(!lab.blocked(x,z)){
    const route=lab.pf(center,{x,z});
    if(!route.length&&(x!==center.x||z!==center.z))miss.push([x,z]);
    let q=center;
    for(const r of route){if(lab.solids.hit(q.x,q.z,r.x,r.z))throw Error('route hit');q=r}
    open.push([x,z]);
   }
   const gates=[];
   for(const [i,g] of lab.architecture.edits[id].entries())if(g.type==='gate'&&g.kind!=='broken'){
    const x=Math.round(g.x),z=Math.round(g.z),dx=g.angle===0?0:1,dz=1-dx;
    for(const wide of [0,1]){
     if(!lab.architecture.change(i,'wide',wide))throw Error('gate edit');
     const from={x:x-2*dx,z:z-2*dz},to={x:x+2*dx,z:z+2*dz};
     const path=lab.pf(from,to);gates.push({i,wide,from,to,path});
     if(!path.some(w=>w.x===x&&w.z===z))throw Error(g.label+JSON.stringify(gates.at(-1)));
    }
   }
   if(miss.length)throw Error('disconnected '+JSON.stringify(miss));
   return {gates,types,reachable:open.length,pockets:lab.solids.pockets};
  },id);
  console.error(id,checks[id].reachable);
 }
 const congestion=await p.evaluate(()=>{
  lab.deploy(200,'idle');
  const {squads,enemies,units}=lab.state;
  // Stage 24 formations outside the gate and 48 hostile groups west of the test corridor.
  function line(list,x0,z0,n){
   list.forEach((u,i)=>{
    const x=x0-i%n,z=z0+Math.floor(i/n);
    if(lab.blocked(x,z))throw Error('fixture '+x+','+z);
    Object.assign(u,{x,z,home:{x,z},route:[]});
   });
  }
  line(squads,33,8,3);line(enemies,26,8,6);
  for(const s of squads)lab.selectedSquadIds.add(s.id);
  lab.order({x:43,z:12});
  const goals=squads.map(s=>s.route.at(-1));
  if(goals.some(x=>!x))throw Error('no orders');
  const passed=new Set(),snapshots=[];
  let slowdown=0,roots=0,compressed=0;
  for(let i=0;i<3600;i++){
   lab.tick(.03);
   for(const s of units){
    if(lab.solids.hit(s.x,s.z)||lab.blocked(Math.round(s.x),Math.round(s.z)))throw Error('penetration '+s.id);
    if(s.hp!==s.maxHp)throw Error('damage');
    if(s.archetype&&Math.abs(s.x-36)<.25&&Math.abs(s.z-12)<.5)passed.add(s.id);
    if(s.navOccupancyMult<.999)slowdown++;
   }
   if(i%120===0||i===3599){
    lab.render();if(lab.drawnRoots.length!==200)throw Error('missing roots');
    for(const r of lab.drawnRoots){
     if(lab.solids.hit(r.x,r.z))throw Error('individual penetration');
     if(Math.abs(r.x-36)<.24&&Math.abs(r.z-12)<.6)compressed++;
     roots++;
    }
    snapshots.push([i,passed.size,squads.filter((s,j)=>s.x===goals[j].x&&s.z===goals[j].z).length]);
   }
  }
  const reached=snapshots.at(-1)[2];
  if(!slowdown||!compressed||!passed.size||reached!==24)throw Error(JSON.stringify({slowdown,compressed,reached,passed:passed.size,missing:squads.filter((s,i)=>s.x!==goals[i].x||s.z!==goals[i].z).map(s=>[s.x,s.z,s.route.length])}));
  return {goals,passed:passed.size,reached,slowdown,roots,compressed,snapshots};
 });
 console.error('congestion',congestion.passed,congestion.reached);
 const attack=await p.evaluate(()=>{
  lab.deploy(200,'idle');
  const s=lab.state.squads[0],e=lab.state.enemies[0];
  Object.assign(s,{x:34.25,z:12});Object.assign(e,{x:39,z:12});
  lab.selectedSquadIds.add(s.id);lab.order(null,e);
  let through=false;
  for(let i=0;i<800;i++){
   lab.tick(.03);
   if(Math.abs(s.x-36)<.25&&Math.abs(s.z-12)<.4)through=true;
   if(lab.solids.hit(s.x,s.z))throw Error('attack path');
  }
  if(!through||lab.state.hits[0]<1||e.hp!==e.maxHp)throw Error('attack failed');
  return {through,hits:lab.state.hits,full:e.hp===e.maxHp};
 });
 return {checks,congestion,attack};
}).catch(e=>{console.error(e);process.exitCode=1});
