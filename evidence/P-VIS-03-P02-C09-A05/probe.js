const rng=null; // Required by the inherited recorder. Leave the game RNG alone.
// In-memory observers. Every wrapped function runs once with its original arguments.
let watched, auditFrame, auditObserved, auditScreens;
const originalContact=organicContact,originalStroke=organicStroke,originalRemember=rememberIndividualAttack;
rememberIndividualAttack=function(s,e,kind,backup,at){
 const result=originalRemember(...arguments);
 if(s===watched&&!backup)auditFrame.remember=[occupationAttacks.get(s.id).main.at,e.id,kind];
 return result;
};
organicContact=function(s,g,target,cue,t){
 const audit=s===watched&&cue&&cue!==g.consumed;
 const ranking=audit&&target?[...g.members.values()].map(m=>{
  const distance=Math.hypot(target.x-s.x-m.off.x,target.z-s.z-m.off.z);
  return {id:m.slot,distance,bias:m.contact===target?-.12:0,goal:[s.x+m.goalX,s.z+m.goalZ]};
 }).sort((a,b)=>(a.distance+a.bias)-(b.distance+b.bias)):null;
 const result=originalContact(...arguments);
 if(audit&&cue===g.consumed){
  auditFrame.rank=ranking;auditFrame.at=cue.at;auditFrame.enemy=target.id;
  auditFrame.armed=[...g.members.values()].filter(m=>m.playCue===cue).map(m=>[m.slot,m.playDelay]);
  auditFrame.travelling=g.travelling;
 }
 return result;
};
organicStroke=function(s,g,m,t){
 const c=m.playCue,was=m.started,end=m.playEnd;
 const gap=c?Math.abs(angleDelta(m.heading,Math.atan2(c.target.x-s.x-m.off.x,c.target.z-s.z-m.off.z))):null;
 const result=originalStroke(...arguments);
 if(s===watched&&c)auditFrame.stroke[m.slot]={at:c.at,gap,was:!!was,started:!!m.started,end:m.playEnd,
   expired:!m.playCue&&t>=end,cancelled:!m.playCue&&t<end,swing:m.gesture.swing};
 return result;
};
const auditCrop=document.createElement('canvas');
auditCrop.width=360;auditCrop.height=220;
window.audit=([role,mode])=>{
 chosenRole=role;resetMiniatures();watched=liveRole(role);
 const s=watched,x=s.x,z=8;
 $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
 trainingPlacementArmed=true;
 for(const dx of mode==='row'?[0,-1,1]:[0])if(!trainingSpawnAt(x+dx,z-(dx?1:0)))throw Error('placement');
 trainingPlacementArmed=false;
 const e=state.enemies[0],rows=[];
 events=[];physical=[];auditObserved=-1;auditScreens=[];
 Object.assign(cameraRig,{x:x-9,z:7.25-6.86,yaw:.15,span:CAMERA_DEFAULT_SPAN});resize();
 for(let i=0;i<210;i++){
  auditFrame={stroke:{}};
  if(i===0){
   const ok=mode==='close'?miniatureOrder({type:'move',x,z}):attackDummy(e);
   if(!ok)throw Error('order');
  }
  if(mode==='close'&&i===85&&!attackDummy(e))throw Error('reissue');
  if(mode==='return'&&i===46&&!marchTo(4))throw Error('withdraw');
  if(mode==='return'&&i===120&&!attackDummy(e))throw Error('re-engage');
  miniatureStep(.04);
  auditFrame.events=events.map(v=>JSON.parse(v)[0]).filter(v=>v.actorId===s.id);
  const r=trace(''),g=individualVisuals.get(s.id);
  auditFrame.t=r.t;auditFrame.root=r.root.slice(0,2);auditFrame.step=engagementSteps.has(s.tacticalOrder);
  auditFrame.hp=e.hp;auditFrame.members=r.members.map(m=>{
   const h=g.members.get(m.id),w=m.weapon;
   return {id:m.id,x:m.root[12],z:m.root[14],yaw:m.visible[2],swing:m.visible[6],ready:m.visible[5],
    rank:!!h.spearRank,contact:h.contact?.id,base:m.visible.slice(0,2),axis:[w[12],w[14],w[4],w[6]]};
  });
  if(auditFrame.rank)auditObserved=auditFrame.at;
  if(['direct','close'].includes(mode)&&Math.abs(r.t-auditObserved-.32)<1e-6&&auditObserved>3&&auditObserved<4){
   render();
   const ctx=auditCrop.getContext('2d');
   for(const layer of [canvas,fxLayer])ctx.drawImage(layer,(360-layer.width)/2,(220-layer.height)/2);
   const projectPoint=(a,b)=>{const p=project(a,.32,b);return [p.x+(360-canvas.width)/2,p.y+(220-canvas.height)/2]};
   auditScreens.push({i,points:auditFrame.members.map(m=>projectPoint(m.x,m.z)),png:auditCrop.toDataURL().split(',')[1]});
  }
  rows.push(auditFrame);
 }
 return pack({rows,screens:auditScreens,role,mode,squad:s.id,formation:s.formation,range:s.range,
  enemies:state.enemies.map(u=>[u.id,u.x,u.z]),span:cameraRig.span});
};
