require('./browser.cjs')(1152,720,async(p,fields)=>{
 const cycles=await p.evaluate(fields=>{
  const results=[],seen={};
  for(let i=0;i<2;i++)for(const id of fields){
   const previous=lab.solids;
   lab.chooseField(id);lab.deploy(200,'idle');
   const {W,H}=lab.grid,g=lab.solids;
   if(previous===g||g.edges.length!==W*H)throw Error('stale survey');
   const fingerprint=JSON.stringify([g.shapes,[...g.nodes],g.edges]);
   if(i&&seen[id]!==fingerprint)throw Error('switch drift');
   seen[id]=fingerprint;
   const kinds={},destinations=[];
   for(const o of g.shapes){
    if(!g.hit(o.x,o.z)||!g.hit(o.x-1,o.z,o.x+1,o.z))throw Error('missed primitive');
    kinds[o.kind]=(kinds[o.kind]||0)+1;
   }
   const u=lab.state.squads[0];lab.selectedSquadIds.add(u.id);
   const goal={x:(W-1)/2,z:(H-1)/2};
   lab.order(goal);
   const route=JSON.stringify(u.route);
   if(!u.route.length)throw Error('no active order');
   for(const k of g.nodes){
    const [x,z]=k.split(',').map(Number);
    lab.order({x,z});
    if(!lab.blocked(x,z)||JSON.stringify(u.route)!==route||lab.pf(goal,{x,z}).length)throw Error('blocked order '+k);
    destinations.push(k);
   }
   for(const pt of g.pockets)if(!destinations.includes(pt.join(',')))throw Error('pocket accepted');
   let nearby=0,nearTrunks=0;
   for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    if(lab.blocked(x,z))continue;
    if(g.plants.some(t=>t.kind==='trunk'&&Math.hypot(t.x-x,t.z-z)<1))nearby++;
   }
   for(const t of g.plants)if(t.kind==='trunk'&&!lab.blocked(Math.round(t.x),Math.round(t.z)))nearTrunks++;
   results.push({id,cycle:i,revision:lab.footprintRevision,kinds,orderRejections:destinations.length,pockets:g.pockets,openNodesWithinOneTileOfTrunk:nearby,treesWithOpenNearestNode:nearTrunks});
  }
  return results;
 },fields);
 await p.evaluate(()=>{
  lab.deploy(200,'idle');
  function line(list,x0,z0,n){
   list.forEach((u,i)=>{
    const x=x0-i%n,z=z0+Math.floor(i/n);
    if(lab.blocked(x,z))throw Error('fixture');
    Object.assign(u,{x,z,home:{x,z},route:[]});
   });
  }
  line(lab.state.squads,33,8,3);line(lab.state.enemies,26,8,6);
  for(const s of lab.state.squads)lab.selectedSquadIds.add(s.id);
  lab.order({x:43,z:12});
  Object.assign(lab.cameraRig,{x:11,z:-.8,span:10.6,yaw:-.45});
 });
 const frames=[];
 for(const ticks of [0,210,210,540]){
  frames.push(await p.evaluate(ticks=>{
   for(let i=0;i<ticks;i++)lab.tick(.03);
   lab.overview();lab.render();
   if(lab.drawnRoots.length!==200||lab.drawnRoots.some(p=>lab.solids.hit(p.x,p.z)))throw Error('root '+JSON.stringify([lab.state.time,lab.drawnRoots.length,lab.drawnRoots.filter(p=>lab.solids.hit(p.x,p.z))]));
   Object.assign(lab.cameraRig,{x:11,z:-.8,span:10.6,yaw:-.45});lab.render();
   if(lab.drawnRoots.some(p=>lab.solids.hit(p.x,p.z)))throw Error("close-up penetration");
   const gl=lab.renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   return {time:lab.state.time,formations:lab.state.squads.map(u=>[u.x,u.z])};
  },ticks));
  await p.screenshot({path:__dirname+'/views/gate-'+frames.length+'.png'});
 }
 return {cycles,frames};
}).catch(e=>{console.error(e);process.exitCode=1});
