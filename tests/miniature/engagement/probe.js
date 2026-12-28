let rng=51;
Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
let paths=0;
const originalPF=pf;
pf=(...args)=>{paths++;return originalPF(...args)};
window.setup=([role,mode,dx=0,dz=1])=>{
 state.trainingEnemyAttacks=false;rng=51;chosenRole=role;resetMiniatures();paths=0;events=[];physical=[];
 const s=liveRole(role),x=s.x+3*dx,z=s.z+3*dz;
 $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
 if(mode==='panel')placeTargets();
 else {trainingPlacementArmed=true;trainingSpawnAt(x,z);trainingPlacementArmed=false;}
 const e=state.enemies.find(u=>u.x===x),other=state.squads.find(a=>a!==s);
 const attack=()=>attackDummy(e);
 const ok=mode==='direct'?attack():mode==='am'?miniatureOrder({type:'tactical',mode:'attackMove',x,z}):
  mode==='panel'?marchTo(11):miniatureOrder({type:'move',x,z});
 if(!ok)throw Error(mode);
 window.tick=(i,dt)=>{
  if(i===85&&!['direct','am','move'].includes(mode)){
   if(mode==='ally')Object.assign(other,{x,z:s.z-1.05});
   if(mode==='terrain'){state.trainingCustomObstacles=true;obstacles.add(x+',6');invalidateNavigationCache()}
   if(mode==='blocked')state.enemies.push({...e,id:++state.nextId,z:s.z-1});
   if(mode==='comfortable')s.z=z-s.range+.13;
   if(mode==='moving')e.moveVelocity=.5;
   if(mode==='capture')state.pointControl={};
   if(mode==='fight'||mode==='closing')state.trainingEnemyAttacks=true;
   if(mode==='closing'){miniatureOrder({type:'hold'});e.z+=1}
   else if(mode==='defend')applyAction(s.id,{type:'attack',mode:'defend',x,z,targetId:e.id});
   else if(!attack())throw Error('attack');
   if(mode==='capture')state.pointControl=null;
  }
  if(i>85&&mode==='reclick')attack();
  if(i===90){
   if(mode==='lost')state.enemies=[];
   if(mode==='shift')e.x+=.03;
   if(mode==='hold')miniatureOrder({type:'hold'});
   if(mode==='break')marchTo(4);
   if(mode==='replace'){
    const q={...e,id:++state.nextId,x:x+3};state.enemies.push(q);attackDummy(q);
   }
   if(mode==='intrude')Object.assign(other,{x,z:s.z-1.05});
  }
  miniatureStep(dt);
  const ledger=events.map(x=>JSON.parse(x)[0]),r=trace(''),cue=occupationAttacks.get(s.id)?.main;
  return {t:state.time,d:dist(s,e),pos:[s.x,s.z],face:s.heading,speed:s.moveVelocity,
   active:typeof engagementSteps!=='undefined'&&engagementSteps.has(s.tacticalOrder),
   paths,order:s.tacticalOrder?.kind,mark:s.tacticalOrder?.targetId,route:s.route.length,
   ledger,hp:s.hp,hits:s.mainActionCount,cue:cue?.at,target:cue?.target?.id,auth:r.auth,m:state.time>3.19?r.members:undefined};
 };
};
window.run=async args=>{
 const clock=args.pop();setup(args);let rows=[];
 for(let i=0;i<150;i++)for(const [j,ms] of clock[i%clock.length].entries())rows.push(tick(j?-1:i,ms/1000));
 return pack(rows);
};
