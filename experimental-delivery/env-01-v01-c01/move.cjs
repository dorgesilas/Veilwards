const routes=require('./routes.json');
require('./browser.cjs')(400,250,async(p,fields)=>{
 const rows={};
 for(const id of fields){
  rows[id]=await p.evaluate(({id,single})=>{
   lab.chooseField(id);lab.overview();lab.quality('auto',false);
   const ensure=(v,msg)=>{if(!v)throw Error(id+' '+msg)};
   const g=lab.solids,cliffs=new Set(lab.grid.crags.flat().map(p=>p.join()));
   const ok=r=>!g.hit(r.x,r.z)&&!cliffs.has(Math.round(r.x)+','+Math.round(r.z));
   let roots=0,checks=0;
   const roster=()=>lab.state.units.every(u=>u.hp===u.maxHp&&u.invulnerable&&u.soldiers===u.soldiersMax&&u.alive!==false&&ok(u));
   function tick(){
    lab.tick(.03);checks+=lab.state.units.length;
    ensure(roster(),'hp or center');
   }
   function sample(){
    lab.render();const a=lab.drawnRoots;
    ensure(a.length===lab.state.count&&a.every(ok),'visible roots '+a.length);
    roots+=a.length;
    let i=0,maxSpan=0,compressed=0;
    for(const s of lab.state.squads){
     const n=s.soldiers+(s.archetype==='regiment'?0:1);
     const local=a.slice(i,i+n);i+=n;
     const span=Math.max(...local.flatMap(r=>local.map(t=>Math.hypot(r.x-t.x,r.z-t.z))));
     maxSpan=Math.max(maxSpan,span);
     // Root within 0.005 tile of a solid boundary is a contact proxy.
     if(local.some(r=>[[.005,0],[-.005,0],[0,.005],[0,-.005]].some(([x,z])=>g.hit(r.x+x,r.z+z))))compressed++;
    }
    if(lab.state.count===200)ensure(i===104&&a.length-i===96,'model split');
    return {maxSpan,compressed};
   }
   lab.deploy(50,'idle');
   const u=lab.state.squads[0];lab.selectedSquadIds.add(u.id);
   const journey=[];
   for(const [x,z] of single){
    lab.order({x,z});let n=0;
    while((u.x!==x||u.z!==z)&&n++<1000)tick();
    ensure(u.x===x&&u.z===z,'single '+x+','+z+' got '+[u.x,u.z]);journey.push([x,z,n]);
   }
   lab.deploy(200,'idle');
   const {squads,units,enemies}=lab.state;
   const initial=sample();
   for(const s of squads)lab.selectedSquadIds.add(s.id);
   lab.order({x:6,z:12});
   const goals=squads.map(s=>s.route.at(-1));
   ensure(goals.every(Boolean),'route rejected');
   const reached=()=>squads.filter((s,j)=>s.x===goals[j].x&&s.z===goals[j].z).length;
   let idle=0,slow=0,maxStall=0,steps=0;
   const progress=[],gates=new Set(),trace=[];
   const gate=lab.fields[id].sites.find(s=>s.type==='gate');
   for(let i=0;i<3000;i++){
    if(i%10===0)trace.push(squads.map(s=>[+s.x.toFixed(2),+s.z.toFixed(2)]));
    tick();steps++;
    for(const s of squads){
     if(s.navOccupancyMult<.999)slow++;
     if(s.navBlockedTime>.5)idle++;
     maxStall=Math.max(maxStall,s.navBlockedTime||0);
     if(gate&&Math.abs(s.x-gate.x)<.18&&Math.abs(s.z-gate.z)<.5)gates.add(s.id);
    }
    if(i%150===0||i===2999||reached()===24)progress.push({i,reached:reached(),...sample()});
    if(reached()===24)break;
   }
   const movement={initial,goals,reached:reached(),steps,slow,idle,maxStall,gate:gates.size,progress,trace};
   lab.deploy(200,'idle');
   const s=lab.state.squads[0],e=lab.state.enemies[0];
   Object.assign(e,{x:6,z:12});lab.selectedSquadIds.add(s.id);lab.order(null,e);
   const attackPath=[];
   for(let i=0;i<1500;i++){
    tick();if(i%20===0)attackPath.push([s.x,s.z]);
    if(lab.state.hits[0]>0)break;
   }
   sample();
   const attack={hits:lab.state.hits,attackPath};
   const activity=[];
   for(const [mode,n] of [['march',600],['combat',1500]]){
    lab.deploy(200,mode);
    const start=lab.state.units.map(t=>[t.x,t.z]);let moved=0;
    for(let i=0;i<n;i++){
     tick();
     if(i===90)moved=lab.state.units.filter((t,j)=>Math.hypot(t.x-start[j][0],t.z-start[j][1])>.1).length;
     if(i===90||i===n-1)sample();
    }
    activity.push({mode,moved,ticks:n,hits:lab.state.hits});
    ensure(mode==='march'?moved>0:lab.state.hits.every(x=>x>0),'stalled activity');
   }
   return {journey,movement,attack,activity,roots,checks};
  },{id,single:routes[id].single});
  const {movement:m,attack:a}=rows[id];console.error(id,m.reached,m.steps,m.gate,a.hits);
  require('fs').writeFileSync(__dirname+'/'+id+'-march.json',JSON.stringify(m.trace));delete m.trace;
 }
 return {rows};
}).catch(e=>{console.error(e);process.exitCode=1});
