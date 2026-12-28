let rng,requests;
let cueAllocation;
if(typeof cueMemberReason==='function'){
 const assign=assignResponses;
 assignResponses=(s,g,cue,t,cells)=>{
  const fresh=cue&&g.responseSeen!==cue&&g.consumed===cue;
  if(fresh){
   const e=cue.target,radius=s.type==='lancer'?3:2;
   cueAllocation={unit:s.id,t:cue.at,slots:Array.from(g.members.values(),m=>({
    id:m.slot,nearby:cueMemberDistance2(s,m,e)<=radius*radius,
    reason:validResponseTarget(e,cells)?cueMemberReason(s,g,m,e):'invalid',
   }))};
  }
  assign(s,g,cue,t,cells);
  if(fresh)for(const slot of cueAllocation.slots){
   const m=g.members.get(slot.id);
   slot.reserved=m.response===cue;
   slot.exclusion=m.choice;
  }
 };
}
Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
const rawPf=pf;
pf=(...args)=>{requests++;return rawPf(...args)};
window.setup=([role,mode])=>{
 rng=51;cueAllocation=null;chosenRole=role;resetMiniatures(false,true);events=[];physical=[];requests=0;
 const s=liveRole(role),x=s.x;
 const place=(a,b)=>{
  $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
  trainingPlacementArmed=true;
  if(!trainingSpawnAt(a,b))throw Error('spawn');
  trainingPlacementArmed=false;return state.enemies.at(-1);
 };
 const drill=['direct','close','row','return','loss','switch','short','cancel'].includes(mode);
 const e=drill?place(x,8):mode==='lock'?place(x,3):mode==='rear'?place(x,3):mode==='flank'?place(x-2,7):mode==='front'?place(x,10):null;
 if(mode==='row'){place(x-1,7);place(x+1,7)}
 if(mode==='switch')place(x-1,8);
 if(mode==='short')e.z=6;
 if(mode==='lock')e.z=2.5;
 if(mode==='close')miniatureOrder({type:'move',x,z:8});
 else if(drill)attackDummy(e);
 else if(mode!=='lock')marchTo(11);
 let second;
 window.stepTrial=(i,dt)=>{
  if(mode==='lock'){
   if(i===12){second=place(x+1,5);second.x=x+2.1}
   if(i===20)e.z=1.6;
   if(i===30)e.hp=0;
   if(i===40){second.retired=true;e.hp=55}
   if(i===50)e.z=2.4;
   if(i===60)e.z=.7;
   if(i===70){e.z=2.5;second.retired=false}
   if(i===80)state.enemies=[];
  }
  if(mode==='flank'&&i===45)miniatureOrder({type:'hold'});
  if(mode==='flank'&&i===55)marchTo(11);
  if(mode==='front'&&i===50)marchTo(3);
  if(mode==='loss'&&i===60)testDamage(role,'50');
  if(mode==='cancel'&&i===(role==='lancer'?84:95))e.hp=0;
  if(mode==='switch'&&i===43)attackDummy(state.enemies[1]);
  if(mode==='close'&&i===85)attackDummy(e);
  if(mode==='return'&&i===46)marchTo(4);
  if(mode==='return'&&i===120)attackDummy(e);
  miniatureStep(dt);
  const ledger=events.map(v=>JSON.parse(v)[0]).filter(v=>v.actorId===s.id);
  const r=trace(''),g=individualVisuals.get(s.id),cue=occupationAttacks.get(s.id)?.main;
  const members=r.members.map((m,j)=>{
   const adaptive=typeof playResponse==="function",h=g.members.get(m.id),p=miniatureHistory.get(s.id*8+m.id);
   const slot=(state.squads[0]===s?0:state.squads[0].soldiers)+j;
   return {id:m.id,root:m.root,weapon:m.weapon,boots:[0,1].map(k=>read(miniBoots,2*slot+k).slice(12,15)),
    visible:m.visible,base:m.off,lock:h.guardTarget?.id,draw:p.guard,side:p.side,
    at:(adaptive?h.response:h.playCue)?.at,enemy:(adaptive?h.response:h.playCue)?.target.id,started:adaptive?!!h.responseStart:!!h.started,committed:m.committed,
    angle:h.cueAngle,slide:p.slide,preparedBlocked:h.preparedBlocked,
    interruptedDraw:!!h.responseStart&&p.guard>0&&p.guard<.999,
    reason:h.choice,delay:adaptive?h.responseDelay:h.playDelay,end:adaptive?h.responseEnd:h.playEnd,ground:m.ground};
  });
  return {auth:r.auth,t:r.t,root:r.root,paths:requests,step:engagementSteps.has(s.tacticalOrder),
   allocation:cueAllocation?.unit===s.id&&cueAllocation.t===r.t?cueAllocation:null,
   enemies:state.enemies.map(u=>[u.id,u.x,u.z]),ledger,at:cue?.at,target:cue?.target.id,members};
 };
};
window.runTrial=async args=>{
 const clock=args.pop(),count=args.pop();setup(args);
 let rows=[],auth=[];
 for(let i=0;i<count;i++)for(const [j,ms] of clock[i%clock.length].entries()){
  const r=stepTrial(j?-1:i,ms/1000);
  auth.push(r.auth);delete r.auth;rows.push(r);
 }
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(auth)));
 return pack([Array.from(new Uint8Array(digest)),rows]);
};
