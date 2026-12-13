require('./browser.cjs')(400,250,async(p,fields)=>{
 const results=[];
 for(const id of fields){
  const result=await p.evaluate(id=>{
   lab.chooseField(id);lab.overview();lab.deploy(200,'idle');lab.render();
   const a=lab.architecture,n=lab.nature;
   const grid=lab.solids,revision=lab.footprintRevision;
   const digest=()=>JSON.stringify([[...lab.solids.nodes],lab.solids.shapes,lab.solids.edges]);
   const first=digest();
   const traces=[];
   for(const [density,show,level] of [[0,false,'low'],[50,true,'high'],[100,true,'medium']]){
    n.configure({density,seed:36,tree:show,rock:show,level,trees:'local',rocks:'local',width:125});
    a.configure({show,level,clear:false,palette:'slate'});
    lab.render();
    if(grid!==lab.solids||revision!==lab.footprintRevision||digest()!==first)throw Error('cosmetic drift');
    traces.push({density,show,level,props:n.stats().instances,modules:a.stats().modules});
   }
   n.configure({...n.defaults,palette:lab.fields[id].season});a.configure({clear:true,palette:lab.fields[id].palette});
   if(lab.drawnRoots.length!==200||lab.drawnRoots.some(pt=>lab.solids.hit(pt.x,pt.z)))throw Error('roots');
   lab.deploy(0,'idle');
   const edits=[];
   for(const [index,s] of a.edits[id].entries()){
    if(!['home','wall','tower','bridge','gate'].includes(s.type))continue;
    const ranges={home:{wide:[0,1],bays:[2,4]},wall:{length:[1,5],rise:[0,2]},tower:{floors:[0,3]},bridge:{length:[1,5]},gate:{wide:[0,1]}};
    for(const [key,values] of Object.entries(ranges[s.type])){
     const prior=s[key];
     const states=[];
     for(const v of values){
      if(!a.change(index,key,v))throw Error('unoccupied edit');
      states.push(JSON.stringify(lab.solids.sites[index]));
     }
     if((states[0]===states[1])!==(['rise','floors'].includes(key)||s.type==='bridge'))throw Error('footprint '+s.label+' '+key);
     a.change(index,key,prior);
     if(digest()!==first)throw Error('stale mask after restore');
     edits.push([s.label,key]);
    }
   }
   return {id,traces,edits};
  },id);results.push(result);console.error(id,result.edits.length);
 }
 const transaction=await p.evaluate(()=>{
  lab.chooseField('beach');lab.deploy(0,'idle');
  const a=lab.architecture,s=a.edits.beach[1];
  const resize=n=>a.change(1,'length',n);
  resize(5);const long=lab.solids;
  resize(1);const short=lab.solids;
  const sweep=[...long.nodes].filter(k=>!short.nodes.has(k)).map(k=>k.split(',').map(Number)).find(([x,z])=>!lab.blocked(x,z)&&long.hit(x,z));
  if(!sweep)throw Error('no swept node');
  lab.deploy(200,'idle');
  // A second formation deploys in the swept area on the short-wall map.
  // Prove rejection first, then use a real move order to clear the test site.
  const other=lab.state.squads[16];
  if(!long.hit(other.x,other.z)||resize(5))throw Error('second formation');
  const from={x:other.x,z:other.z};
  lab.selectedSquadIds.add(other.id);lab.order({x:12,z:9});
  for(let i=0;i<700;i++)lab.tick(.03);
  if(other.x!==12||other.z!==9)throw Error('evacuation '+JSON.stringify([other.x,other.z]));
  lab.selectedSquadIds.clear();lab.render();
  // Squads 8 and 9 have clear centers but members extend into the new wall.
  const edge=lab.state.squads[8];
  const clipped=lab.drawnRoots.filter(p=>long.hit(p.x,p.z));
  if(!clipped.length||long.hit(edge.x,edge.z)||long.hit(lab.state.squads[9].x,lab.state.squads[9].z)||resize(5))throw Error('member rejection');
  lab.selectedSquadIds.add(9);lab.order({x:19,z:4});lab.selectedSquadIds.clear();
  lab.selectedSquadIds.add(edge.id);lab.order({x:18,z:3});
  for(let i=0;i<700;i++)lab.tick(.03);
  lab.selectedSquadIds.clear();lab.render();
  if(!resize(5)||!resize(1))throw Error(JSON.stringify({edge:[edge.x,edge.z],blocked:lab.drawnRoots.filter(p=>long.hit(p.x,p.z)),near:lab.state.units.filter(u=>u.x<17&&u.z<9).map(u=>[u.id,u.x,u.z])}));
  const clearGrid=lab.solids;
  const u=lab.state.squads[0];lab.selectedSquadIds.add(u.id);
  const [x,z]=sweep;
  Object.assign(u,{x,z});lab.render();
  const revision=lab.footprintRevision;
  if(resize(5)||s.length!==1||lab.footprintRevision!==revision||lab.solids!==clearGrid)throw Error('occupied growth');
  Object.assign(u,{x:16,z:9});lab.render();
  lab.order({x,z});
  if(!u.route.length||resize(5)||lab.solids!==clearGrid)throw Error('destination conflict');
  // A clear destination across the extension must replan, including cached legs.
  const v=u;lab.selectedSquadIds.add(v.id);
  Object.assign(v,{x:15,z:9});lab.render();
  const target={x:15,z:4};
  lab.order(target);
  const valid=route=>{
   let prev=v;
   for(const p of route){if(long.hit(prev.x,prev.z,p.x,p.z))return false;prev=p}
   return route.length&&prev.x===target.x&&prev.z===target.z;
  };
  const old=v.route.map(p=>({...p})),cached=lab.pf(v,target);
  if(!old.length||valid(old)||valid(cached))throw Error('fixture must cut future extension');
  if(!resize(5)||!valid(v.route)||!valid(lab.pf(v,target)))throw Error('replan');
  const rerouted=v.route.map(p=>({...p}));
  resize(1);
  if(JSON.stringify(lab.pf(v,target))!==JSON.stringify(cached))throw Error('cache on shrink');
  if(!resize(5))throw Error('repeat resize');
  for(let i=0;i<800;i++){
   lab.tick(.03);
   if(long.hit(v.x,v.z))throw Error('wall penetration');
  }
  if(v.x!==target.x||v.z!==target.z)throw Error('arrival');
  return {sweep,clipped,edgeCleared:[edge.x,edge.z],other:{id:other.id,from,to:[other.x,other.z]},occupiedRejected:true,destinationRejected:true,old,cached,rerouted,reopened:true,arrival:[v.x,v.z]};
 });
 return {results,transaction};
}).catch(e=>{console.error(e);process.exitCode=1});
