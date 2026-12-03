// ANIM-01 controller fixture. No WebGL, game simulation or physical device claims.
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/engine/04_world_camera_and_rendering.part',import.meta.url),'utf8');
const controller=source.slice(source.indexOf('function localOff('),source.indexOf('function loneCastFigurePose('));
if(!controller.includes('prepareIndividualVisuals'))throw Error('controller source not found');
function runIndividualChecks(){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const stepAngle=(a,b,limit)=>a+clamp(angleDelta(a,b),-limit,limit);
 const easeTurn=t=>{const p=clamp(t,0,1);return p*p*(3-2*p)};
 const phase2RegimentHasBackup=s=>!!s.backup;
 const blocked=(x,z)=>x<0||z<0||x>=19||z>=15;
 const terrain=()=>0,net={mode:'solo'};
 let dirty=false,state={phase:'combat',squads:[],enemies:[],strikes:[]};
 /* CONTROLLER */
 const checks=[];
 function check(name,ok){if(!ok)throw Error(name);checks.push(name);}
 const squad=(id,type='vanguard',archetype='hero')=>({id,archetype,type,soldiers:archetype==='regiment'?5:archetype==='lone'?0:4,alive:true,x:5,z:5,heading:0,bodyHeading:0,range:1.5,formation:'balanced',strikeDir:{x:0,z:1},turnProgress:1,stanceProgress:1});
 const s=squad(1),r=squad(2,'knight','regiment'),l=squad(3,'vanguard','lone');
 r.x=10;l.x=15;
 state.squads=[s,r,l];state.enemies=[{id:11,hp:10,x:4.1,z:4.8},{id:12,hp:10,x:5.9,z:5.1},{id:13,hp:10,x:10.9,z:5}];
 const advance=(a,b)=>{for(let n=a;n<=b;n++)prepareIndividualVisuals(n/60);};
 const before=JSON.stringify(state);
 setIndividualAnimationMode('facing');advance(0,60);
 check('independent opposing facing',Math.abs(angleDelta(individualSoldierPose(s,0).heading,individualSoldierPose(s,1).heading))>1);
 check('regiment five distinct entries',individualVisuals.get(r.id).members.size===5);
 check('Lone Hero excluded',!individualVisuals.has(l.id));
 check('facing-only has zero displacement',[...individualVisuals.values()].every(g=>[...g.members.values()].every(m=>m.x===0&&m.z===0)));
 check('facing-only state unchanged',JSON.stringify(state)===before);
 setIndividualAnimationMode('responsive');setIndividualReactionStrength(1);advance(61,120);
 check('responsive state unchanged',JSON.stringify(state)===before);
 const offsets=[...individualVisuals.get(s.id).members.values()].map(m=>Math.hypot(m.x,m.z));
 check('nonzero bounded movement',offsets.some(x=>x>.005)&&offsets.every(x=>x<=.1800001));
 check('formation reach stations unchanged',individualSlots(s).every(i=>{const m=individualSoldierPose(s,i),off=formationMemberOffset(s,formationLayout(s).soldiers[i],i);return Math.hypot(m.off.x-off.x,m.off.z-off.z)<1e-9;}));
 const maxOffset=Math.max(...offsets);
 s.moveVelocity=1;advance(121,180);
 check('march recovery',[...individualVisuals.get(s.id).members.values()].every(m=>Math.hypot(m.x,m.z)<.001));
 s.moveVelocity=0;s.turnProgress=.4;s.turnFrom=0;s.turnTo=Math.PI;s.heading=.8;
 prepareIndividualVisuals(181/60);
 check('turn station parity',individualSlots(s).every(i=>{const m=individualSoldierPose(s,i),off=formationMemberOffset(s,formationLayout(s).soldiers[i],i);return Math.hypot(m.off.x-off.x,m.off.z-off.z)<1e-9;}));
 s.turnProgress=1;s.heading=0;s.soldiers=2;prepareIndividualVisuals(182/60);
 check('casualty removes slots',individualVisuals.get(s.id).members.size===2);
 s.alive=false;prepareIndividualVisuals(183/60);
 check('downed cache cleared',!individualVisuals.has(s.id));
 s.alive=true;s.soldiers=4;prepareIndividualVisuals(184/60);
 check('restored fresh slots',individualVisuals.get(s.id).members.size===4);
 r.backup=true;r.regimentHalf=0;r.attackPulse=.24;r.strikeDir={x:1,z:0};state.strikes=[{x:r.x,z:r.z,tx:r.x+1,tz:r.z,kind:'bow'}];advance(185,200);
 check('backup bow pulse not copied to melee', [...individualVisuals.get(r.id).members].every(([i,m])=>i===1||m.lunge===0));
 setIndividualReactionStrength(0);prepareIndividualVisuals(201/60);
 check('zero strength removes extra movement',[...individualVisuals.values()].every(g=>[...g.members.values()].every(m=>m.x===0&&m.z===0)));
 setIndividualAnimationMode('original');prepareIndividualVisuals(202/60);
 check('original disables and clears controller',individualVisuals.size===0&&individualSoldierPose(s,0)===null);
 setIndividualAnimationMode('occupation');setIndividualReactionStrength(1);
 const detachment=squad(0,'vanguard','regiment'),target={id:15,hp:20,x:5,z:6},decoy={id:16,hp:20,x:5.15,z:5};
 state.squads=[detachment];state.enemies=[target,decoy];state.strikes=[];state.time=0;
 rememberIndividualAttack(detachment,target,'stab');
 const settled=new Map(),attackPeaks=new Map();
 for(let i=0;i<=110;i++){
  prepareIndividualVisuals(i/60);
  for(const [slot,m] of individualVisuals.get(0).members){
   if(m.gesture.swing>.15&&!attackPeaks.has(slot))attackPeaks.set(slot,i);
   if(i===83)settled.set(slot,{...m.off});
  }
 }
 const occupied=[...individualVisuals.get(0).members.values()];
 check('P02 faces the committed target instead of the nearer decoy',occupied.every(m=>
  Math.abs(angleDelta(m.heading,Math.atan2(target.x-detachment.x-m.off.x,target.z-detachment.z-m.off.z)))<.01));
 check('P02 front and rear ranks occupy distinct combat space',Math.max(...occupied.map(m=>m.off.z))>.71&&
  Math.min(...occupied.map(m=>m.off.z))>-.25&&occupied.every((m,i)=>occupied.slice(i+1).every(p=>Math.hypot(m.off.x-p.off.x,m.off.z-p.off.z)>=.205)));
 check('P02 holds the same stations between swings',occupied.every(m=>Math.hypot(m.off.x-settled.get(m.slot).x,m.off.z-settled.get(m.slot).z)<.008));
 check('P02 melee phases differ between soldiers',attackPeaks.size===5&&new Set(attackPeaks.values()).size>=3);
 target.hp=0;advance(111,168);
 check('P02 invalid target drops the cue and settles at the formation',!occupationAttacks.has(0)&&occupied.every(m=>
  Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)<.01&&Math.abs(m.gesture.swing)<.001));

 const warband=squad(0,'vanguard','hero');state.squads=[warband];state.enemies=[];clearIndividualVisuals();
 advance(0,6);
 const layoutChange=key=>{
  warband.stanceStart=Array.from({length:5},(_,i)=>stanceLocalOffset(warband,i,i===4));
  warband.formation=key;warband.stanceProgress=0;
 };
 layoutChange('shield');
 let authorMax=0,visualMax=0,previous=null;
 for(let i=0;i<130;i++){
  if(i===20){layoutChange('spear');warband.turnFrom=0;warband.turnTo=Math.PI;warband.turnProgress=0;}
  const authoritative=formationLayout(warband).soldiers.map((local,j)=>formationMemberOffset(warband,local,j));
  prepareIndividualVisuals((i+7)/60);
  const display=[0,1,2,3].map(j=>({...individualSoldierPose(warband,j).off}));
  if(previous)for(let j=0;j<4;j++){
   authorMax=Math.max(authorMax,Math.hypot(authoritative[j].x-previous.authoritative[j].x,authoritative[j].z-previous.authoritative[j].z));
   visualMax=Math.max(visualMax,Math.hypot(display[j].x-previous.display[j].x,display[j].z-previous.display[j].z));
  }
  previous={authoritative,display};
  warband.stanceProgress=Math.min(1,warband.stanceProgress+1/(60*.56));
  if(warband.turnProgress<1){warband.turnProgress=Math.min(1,warband.turnProgress+1/(60*.55));warband.heading=Math.PI*easeTurn(warband.turnProgress);}
 }
 check('P02 bounds displayed movement during a reproduced Warband station jump',authorMax>.35&&visualMax<.039);
 check('P02 interrupted turn and stance settle at the final formation',previous.display.every((p,i)=>Math.hypot(p.x-previous.authoritative[i].x,p.z-previous.authoritative[i].z)<.01));

 const archers=squad(0,'archer','regiment'),ranged={id:17,hp:20,x:5,z:8};
 archers.range=3.4;
 state.squads=[archers];state.enemies=[ranged];clearIndividualVisuals();
 rememberIndividualAttack(archers,ranged,'bow');
 const releases=new Map();
 for(let i=0;i<=50;i++){
  prepareIndividualVisuals(i/60);
  for(const [slot,m] of individualVisuals.get(0).members)if(m.arrow&&!releases.has(slot))releases.set(slot,m.arrow.at);
 }
 const spread=Math.max(...releases.values())-Math.min(...releases.values());
 check('P02 archers release a concentrated asynchronous cosmetic volley',releases.size===5&&spread>=.25&&spread<=.4&&state.strikes.length===0);
 archers.soldiers=2;prepareIndividualVisuals(.86);
 check('P02 casualty drops associated animation entries',individualVisuals.get(0).members.size===2);
 archers.alive=false;prepareIndividualVisuals(.88);
 check('P02 defeat discards the volley and stations',!individualVisuals.has(0)&&!occupationAttacks.has(0));
 archers.alive=true;archers.soldiers=5;prepareIndividualVisuals(.90);
 check('P02 restoration starts with clean animation state',individualVisuals.get(0).members.size===5&&
  [...individualVisuals.get(0).members.values()].every(m=>!m.arrow&&m.gesture.draw===0));

 const backupDetachment=squad(0,'knight','regiment');backupDetachment.backup=true;backupDetachment.regimentHalf=0;
 state.squads=[backupDetachment];state.enemies=[ranged];clearIndividualVisuals();
 rememberIndividualAttack(backupDetachment,ranged,'bow',true);
 advance(0,14);
 check('P02 Archer Backup only sequences its designated soldier',individualSoldierPose(backupDetachment,1).arrow&&
  [...individualVisuals.get(0).members.values()].every(m=>m.slot===1||!m.arrow&&m.gesture.swing===0));

 const fastVolley=()=>{
  archers.ordinaryScheduledInterval=.5;
  state.squads=[archers];state.enemies=[ranged];clearIndividualVisuals();
  rememberIndividualAttack(archers,ranged,'bow');
  const fast=new Map();
  for(let i=0;i<30;i++){
   prepareIndividualVisuals(i/60);
   for(const [slot,m] of individualVisuals.get(0).members)if(m.arrow&&!fast.has(slot))fast.set(slot,m.arrow.at);
  }
  return [...fast.values()];
 };
 const faster=fastVolley();
 check('P02 volley compresses deterministically at the minimum attack interval',faster.length===5&&
  Math.max(...faster)-Math.min(...faster)<spread&&JSON.stringify(faster)===JSON.stringify(fastVolley()));

 const healer=squad(0,'healer'),ally=squad(1);ally.x=6;ally.hp=15;
 state.squads=[healer,ally];state.enemies=[];clearIndividualVisuals();
 rememberIndividualAttack(healer,ally,'heal');
 let raised=false;
 for(let i=0;i<90;i++){
  prepareIndividualVisuals(i/60);
  raised||=[...individualVisuals.get(0).members.values()].some(m=>m.gesture.cast>.2);
 }
 check('P02 casting gestures leave the ally HP and simulation strike list unchanged',raised&&ally.hp===15&&state.strikes.length===0);

 const guestArcher={...archers,range:undefined,attackPulse:.28,strikeDir:{x:0,z:1}};
 const guestStrike=()=>({kind:'bow',x:5,z:5,tx:5,tz:8,max:.58,life:.52});
 net.mode='guest';state.squads=[guestArcher];state.enemies=[ranged];state.strikes=[guestStrike()];clearIndividualVisuals();
 prepareIndividualVisuals(.07);
 const cue=occupationAttacks.get(0)?.main;
 check('P02 guest can use an existing unambiguous ranged strike without extra fields',cue?.target.id===ranged.id);
 state.strikes=[guestStrike()];prepareIndividualVisuals(.25);
 check('P02 guest redraws the same published strike without restarting its volley',occupationAttacks.get(0)?.main===cue);
 clearIndividualVisuals();state.enemies=[ranged,{...ranged,id:19,x:5.05}];state.strikes=[guestStrike()];
 prepareIndividualVisuals(.07);
 check('P02 guest ignores ambiguous strike destinations',!occupationAttacks.has(0));
 net.mode='solo';
 setIndividualAnimationMode('original');
 // CPU-only microbenchmark: 40 regiment detachments, 200 soldier stations,
 // 100 enemy candidates, changing route direction and threat positions.
 state.squads=Array.from({length:40},(_,i)=>{const u=squad(i,'vanguard','regiment');u.x=2+(i%8)*2;u.z=2+Math.floor(i/8)*2;return u;});
 state.enemies=Array.from({length:100},(_,i)=>({id:i+100,hp:100,x:1+(i%16),z:1+Math.floor(i/16)}));state.strikes=[];
 const bench=[];
 for(const mode of ['original','facing','responsive']){
  setIndividualAnimationMode(mode);setIndividualReactionStrength(.7);
  let measured=0;
  for(let rep=0;rep<3;rep++){
   clearIndividualVisuals();const start=Date.now();
   for(let frame=0;frame<600;frame++){
    const t=frame/60;
    for(const u of state.squads){u.moveVelocity=frame%180<60?1:0;u.heading=frame%180<30?Math.PI:0;}
    prepareIndividualVisuals(t);
   }
   measured+=Date.now()-start;
  }
  bench.push({mode,frames:1800,totalMs:measured,msPerFrame:measured/1800});
 }
 return {checks,maxOffset,occupation:{authorMax,visualMax,volleySpread:spread},bench};
}
const result=new Function('return ('+runIndividualChecks.toString().replace('/* CONTROLLER */',controller)+')()')();
console.log(JSON.stringify(result,null,2));
