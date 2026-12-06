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
 const armyLifecycle=s=>s.lifecycle??(s.alive?'active':'inactive');
 let obstruction=null;
 const blocked=(x,z)=>x<0||z<0||x>=19||z>=15||x===obstruction?.[0]&&z===obstruction?.[1];
 const terrain=()=>0,net={mode:'solo'},cameraRig={yaw:0};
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
 function turnTravel(mode,turn){
  setIndividualAnimationMode(mode);clearIndividualVisuals();
  const army=squad(0,'vanguard','regiment');
  state.squads=[army];state.enemies=[];state.strikes=[];
  prepareIndividualVisuals(0);
  const members=[...individualVisuals.get(0).members.values()];
  let prev=members.map(m=>({...m.off})),distance=0;
  army.turnTo=turn;army.turnProgress=0;
  for(let i=1;i<=120;i++){
   army.turnProgress=Math.min(1,i/34);army.heading=easeTurn(army.turnProgress)*turn;
   prepareIndividualVisuals(i/60);
   for(const [j,m] of members.entries()){
    distance+=Math.hypot(m.off.x-prev[j].x,m.off.z-prev[j].z);prev[j]={...m.off};
   }
  }
  return {distance,members};
 }
 const rightP02=turnTravel('occupation',Math.PI/2).distance,rightP03=turnTravel('coordinated',Math.PI/2).distance;
 const reverseP02=turnTravel('occupation',Math.PI).distance,reverseP03=turnTravel('coordinated',Math.PI);
 check('P03 90-degree turn uses nearer stations',rightP03<rightP02*.65);
 check('P03 180-degree turn preserves equivalent physical stations',reverseP03.distance<reverseP02*.10);
 check('P03 turn retains unique stations',new Set(reverseP03.members.slice(1).map(m=>m.stationSlot)).size===4);

 function blockedTravel(mode){
  setIndividualReactionStrength(.7);
  setIndividualAnimationMode(mode);clearIndividualVisuals();obstruction=[6,6];
  const army={...squad(0,'vanguard','regiment'),hp:145},aim={id:44,x:5,z:6.25,hp:100};
  state.squads=[army];state.enemies=[aim];
  let previous=[],travel=0,moving=0,flagAttack=false,front=0;
  for(let i=0;i<=360;i++){
   state.time=i/60;aim.x=5+(Math.floor(i/12)%2?.085:-.085);
   if(i%120===0)rememberIndividualAttack(army,aim,'stab');
   prepareIndividualVisuals(state.time);
   const next=[...individualVisuals.get(0).members.values()];
   flagAttack||=Math.abs(next[0].gesture.swing)>.05;
   front=Math.max(front,...next.slice(1).map(m=>m.off.z));
   if(i>120)for(const [j,m] of next.entries()){
    const d=Math.hypot(m.off.x-previous[j].x,m.off.z-previous[j].z);
    travel+=d;if(d>.0005)moving++;
   }
   previous=next.map(m=>({...m.off}));
  }
  obstruction=null;
  return {travel,moving,flagAttack,front};
 }
 const p02Blocked=blockedTravel('occupation'),p03Blocked=blockedTravel('coordinated');
 check('P03 obstructed combat stops positional oscillation after settling',p02Blocked.travel>10&&p03Blocked.travel<.01&&p03Blocked.moving===0);
 check('P03 banner skips attack gestures while the regiment still advances',p02Blocked.flagAttack&&!p03Blocked.flagAttack&&p03Blocked.front>.58);
 const army=state.squads[0];army.soldiers=1;advance(361,420);
 const banner=individualSoldierPose(army,0);
 check('P03 surviving banner falls back to the detachment center',Math.hypot(banner.off.x,banner.off.z)<.019);
 army.soldiers=5;advance(421,480);
 check('P03 restoration restores four combatants and one following banner',individualVisuals.get(0).attackers===4&&banner.centroid.count===4&&
  Math.hypot(banner.off.x-banner.centroid.x,banner.off.z-banner.centroid.z)<.42);
 army.backup=true;army.regimentHalf=0;army.turnTo=Math.PI/2;army.turnProgress=.2;
 advance(481,500);
 check('P03 Archer Backup keeps its assigned role through a turn',individualSoldierPose(army,1).isBackup&&individualSoldierPose(army,1).stationSlot===undefined);

 const formationArmy=squad(0,'vanguard','hero');
 state.squads=[formationArmy];state.enemies=[];
 clearIndividualVisuals();prepareIndividualVisuals(0);
 let shieldHero=0,spearHero=0,peakStep=0;
 const display=()=>[...individualVisuals.get(0).members.values()].map(m=>({...m.off}));
 let last=display();
 for(let i=1;i<=140;i++){
  const key=({1:'shield',16:'balanced',23:'shield',62:'spear'})[i];
  if(key){
   formationArmy.stanceStart=Array.from({length:5},(_,id)=>stanceLocalOffset(formationArmy,id,id===4));
   formationArmy.formation=key;formationArmy.stanceProgress=0;
  }
  formationArmy.stanceProgress=Math.min(1,formationArmy.stanceProgress+1/(60*.56));
  prepareIndividualVisuals(i/60);
  const positions=display();
  for(const [j,m] of positions.entries())peakStep=Math.max(peakStep,Math.hypot(m.x-last[j].x,m.z-last[j].z));
  last=positions;
  const hero=individualVisuals.get(0).hero;
  if(i===61)shieldHero=hero.z;
  if(i===140)spearHero=hero.z;
 }
 const finalGroup=individualVisuals.get(0),ordinary=[...finalGroup.members.values()].slice(1);
 check('P03 interrupted Warband transitions preserve the hero stance and bounded motion',
  shieldHero===-.35&&spearHero===.37&&peakStep<=.038&&ordinary.every(m=>Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)<.10));

 setIndividualAnimationMode('continuous');
 const spears={...squad(0,'lancer','regiment'),hp:145,maxHp:145,range:1.9,route:[]};
 const firstBattle={id:201,x:5,z:6,hp:100};
 const secondBattle={id:202,x:10,z:6,hp:100};
 state.squads=[spears];state.enemies=[firstBattle,secondBattle];state.strikes=[];
 const tick=i=>{state.time=i/60;prepareIndividualVisuals(state.time);};
 for(let i=0;i<=17;i++)tick(i);
 const group=individualVisuals.get(0),members=[...group.members.values()];
 const engaged=members.slice(1).map(m=>Math.abs(m.gesture.swing));
 check('P04 first eligible render opens melee before an action and staggers the phases',
  group.opening.at===0&&engaged.some(v=>v>.2)&&engaged.some(v=>v<.12)&&occupationAttacks.size===0&&state.strikes.length===0);
 spears.route=[{x:10,z:5}];
 const farthestDeparture=17/60+.41+1/60;
 tick(18);
 const delayed=members.slice(1).map(m=>m.departAt);
 const displayed=members.map(m=>({x:spears.x+m.off.x,z:spears.z+m.off.z}));
 check('P04 only active ordinary gestures delay departure and the delay is bounded',
  delayed.some(at=>at>state.time+.10)&&delayed.some(at=>at===state.time)&&delayed.every(at=>at<=farthestDeparture+1e-8)&&!members[0].departAt);
 const waiting=members.findIndex(m=>m.departAt>state.time+.10);
 spears.x+=.03;tick(19);
 check('P04 briefly holds the displayed world position during gesture recovery',
  Math.hypot(spears.x+members[waiting].off.x-displayed[waiting].x,spears.z+members[waiting].off.z-displayed[waiting].z)<1e-8);
 const stations=members.map(m=>m.stationSlot);
 for(let i=20;i<=137;i++){
  spears.x=Math.min(10,spears.x+.043);
  if(i===42){spears.route=[{x:11,z:5}];spears.turnProgress=.15;spears.turnTo=Math.PI/2;}
  if(i===81){spears.turnProgress=1;spears.heading=Math.PI/2;}
  tick(i);
 }
 check('P04 repeated march orders keep assignments and a bounded loose Regiment',
  members.every((m,i)=>m.stationSlot===stations[i]&&Math.hypot(m.off.x,m.off.z)<=1.45&&m.gesture.swing<.001)&&
  members.slice(1).some(m=>Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)>.12));
 spears.route=[];tick(138);
 check('P04 battle-to-battle arrival claims the new target immediately',
  group.target===secondBattle&&group.opening.at===138/60&&members[0].gesture.swing===0);
 secondBattle.hp=0;tick(139);
 check('P04 safe arrival aims straight for the selected formation',
  !group.target&&members.slice(1).every(m=>m.home.x===m.goalX&&m.home.z===m.goalZ));
 spears.route=[{x:8,z:5}];tick(140);
 check('P04 a new march can interrupt recovery',group.travelling&&members.slice(1).every(m=>m.marchX!==undefined));
 spears.backup=true;spears.regimentHalf=0;spears.soldiers=2;tick(141);
 check('P04 surviving Regiment banner keeps its lance and Backup keeps its bow',
  group.members.size===2&&group.members.get(0).type==='lancer'&&group.members.get(0).isBanner&&group.members.get(1).type==='archer');
 spears.soldiers=5;tick(142);
 check('P04 restoration restores lance identity independent of destination station',
  group.members.size===5&&[...group.members.values()].every(m=>m.type===(m.slot===1?'archer':'lancer')));

 const wren={...squad(0,'archer'),hp:125,maxHp:125,range:4,route:[]};
 const mira={...squad(1,'healer'),hp:140,maxHp:140,range:3,x:7,route:[]};
 state.squads=[wren,mira];state.enemies=[firstBattle];
 clearIndividualVisuals();
 for(let i=0;i<=45;i++){if(i===30)wren.hp=80;tick(i);}
 const archery=individualVisuals.get(0),healing=individualVisuals.get(1);
 check('P04 bow and healer prepare without premature releases or healing',
  archery.opening.at===0&&healing.opening.at===.5&&wren.hp===80&&state.strikes.length===0&&
  [...archery.members.values()].some(m=>m.gesture.draw>.5)&&[...archery.members.values()].every(m=>!m.arrow)&&
  [...healing.members.values()].some(m=>m.gesture.cast>.2));
 rememberIndividualAttack(wren,firstBattle,'bow',false,45/60);
 const p04Releases=new Map();
 for(let i=46;i<=92;i++){
  tick(i);
  for(const m of archery.members.values())if(m.arrow&&!p04Releases.has(m.slot))p04Releases.set(m.slot,m.arrow.at);
 }
 const p04Spread=Math.max(...p04Releases.values())-Math.min(...p04Releases.values());
 check('P04 committed bow action retains the concentrated asynchronous volley',p04Releases.size===3&&p04Spread>=.25&&p04Spread<=.4);
 wren.route=[{x:6,z:5}];rememberIndividualAttack(wren,firstBattle,'bow',false,93/60);
 for(let i=93;i<=128;i++)tick(i);
 check('P04 disengagement never begins a second volley',!occupationAttacks.has(0)&&[...archery.members.values()].every(m=>!m.arrow));
 const p04Blocked=blockedTravel('continuous');
 check('P04 retains steady positions at an oscillating obstructed frontline',p04Blocked.travel<.01&&p04Blocked.moving===0&&!p04Blocked.flagAttack);

 const optBlocked=blockedTravel('consolidated');
 check('OPT01 still holds the accepted station in obstructed combat',optBlocked.travel<.01&&optBlocked.moving===0&&!optBlocked.flagAttack);
 function interruptedTravel(mode){
  setIndividualAnimationMode(mode);
  const unit={...squad(0,'knight','regiment'),hp:145,route:[{x:10,z:5}]};
  state.squads=[unit];state.enemies=[];
  let maxJitter=0,priorAngles=null;
  for(let i=0;i<24;i++){
   unit.turnProgress=.25;unit.turnTo=i%2?Math.PI:-Math.PI/2;
   unit.heading=i*.018;
   tick(i);
   const angles=[...individualVisuals.get(0).members.values()].slice(1).map(m=>m.heading);
   if(priorAngles)maxJitter+=angles.reduce((sum,h,j)=>sum+Math.abs(angleDelta(priorAngles[j],h)),0);
   priorAngles=angles;
  }
  return maxJitter;
 }
 const oldJitter=interruptedTravel('continuous'),newJitter=interruptedTravel('consolidated');
 check('OPT01 follows the resolved turn heading through alternating orders',newJitter<oldJitter*.25);
 const optGuard={...squad(0,'vanguard','regiment'),hp:145,route:[]};
 state.squads=[optGuard];state.enemies=[firstBattle];clearIndividualVisuals();
 for(let i=0;i<17;i++)tick(i);
 optGuard.route=[{x:9,z:5}];tick(17);
 check('OPT01 preserves the P04 departure cap',
  [...individualVisuals.get(0).members.values()].slice(1).every(m=>m.departAt-state.time<=.41+1e-9));
 check('OPT01 never creates an authoritative attack from its opening',state.strikes.length===0&&occupationAttacks.size===0);

 function replayHeroClearance(mode){
  setIndividualAnimationMode(mode);
  const unit={...squad(0),hp:100,formation:'spear',route:[]};
  state.squads=[unit];state.enemies=[];
  for(let i=0;i<120;i++)tick(i);
  const g=individualVisuals.get(0),poses=[];
  let close=0,maxYield=0,yields=false;
  for(let i=120;i<250;i++){
   if([120,141,175].includes(i)){
    unit.stanceStart=Array.from({length:5},(_,slot)=>stanceLocalOffset(unit,slot,slot===4));
    unit.stanceProgress=0;unit.formation=unit.formation==='spear'?'shield':'spear';
   }
   if(unit.stanceProgress<1)unit.stanceProgress=Math.min(1,unit.stanceProgress+1/33.6);
   const before=[...g.members.values()].map(m=>({...m.off}));
   const prior=[...g.members.values()].map(m=>m.heroYield);
   tick(i);
   poses.push(g.hero);
   if(unit.stanceProgress===1)continue;
   for(const [index,m] of [...g.members.values()].entries()){
    if(Math.hypot(m.off.x-g.hero.x,m.off.z-g.hero.z)<.25)close++;
    if(m.heroYield&&prior[index]!==m.heroYield){
     maxYield=Math.max(maxYield,Math.hypot(m.heroYield.x-before[index].x,m.heroYield.z-before[index].z));
     yields=true;
    }
   }
  }
  return {close,poses,maxYield,yields,settled:[...g.members.values()].every(m=>!m.heroYield)};
 }
 const optHero=replayHeroClearance('consolidated'),correctedHero=replayHeroClearance('hero-clearance');
 check('C01 reserves one bounded yield and reduces close passes through interrupted switches',
  correctedHero.yields&&correctedHero.maxYield<=.26000001&&correctedHero.close<optHero.close&&correctedHero.settled);
 check('C01 hero follows the exact OPT01 transition trajectory',JSON.stringify(optHero.poses)===JSON.stringify(correctedHero.poses));

 const correctedBlocked=blockedTravel('hero-clearance');
 check('C01 keeps the obstructed ordinary combat stations steady',correctedBlocked.travel<.01&&correctedBlocked.moving===0);
 check('C01 inherits the resolved heading under alternating travel commands',
  interruptedTravel('hero-clearance')===newJitter);
 const troop={...squad(1,'lancer','regiment'),hp:145,route:[]};
 state.squads=[troop];state.enemies=[firstBattle];clearIndividualVisuals();
 for(let i=0;i<=95;i++)tick(i);
 const correction=individualVisuals.get(troop.id),flag=correction.members.get(0);
 const centroid=flag.centroid;
 for(const [slot,m] of correction.members)if(slot!==0){m.off.x+=.4;m.off.z+=.35;}
 followFormationCentroid(troop,flag,correction,null,state.time+1,true);
 check('C01 stationary banner aggregates claimed stations rather than changing display offsets',flag.centroid===centroid);
 troop.soldiers=1;
 for(let i=96;i<=195;i++)tick(i);
 check('C01 lone banner bearer returns smoothly to the center and stays exempt from attack gestures',
  Math.hypot(flag.off.x,flag.off.z)<.019&&flag.centroid.count===0&&flag.gesture.swing===0);
 troop.soldiers=5;tick(196);
 check('C01 banner reconstructs its aggregate after restoration',flag.centroid.count===4);

 const simplifiedHero=replayHeroClearance('simplified-clearance');
 check('C02 retains the hero trajectory and skips C01 waypoint planning',
  !simplifiedHero.yields&&JSON.stringify(simplifiedHero.poses)===JSON.stringify(optHero.poses));
 const guard={...squad(0),hp:100},step={off:{x:.32,z:0},home:{x:.32,z:0},profile:occupationProfiles.vanguard};
 const closeGroup={members:new Map([[1,step]])},center={x:0,z:0};
 const blockedByHero=!canMoveOccupation(guard,step,.20,0,closeGroup,center,null);
 closeGroup.relaxedHeroClearance=true;
 check('C02 halves only the ordinary soldier presentation radius',
  blockedByHero&&canMoveOccupation(guard,step,.20,0,closeGroup,center,null)&&
  !canMoveOccupation(guard,step,.12,0,closeGroup,center,null)&&
  !canMoveOccupation(guard,{...step,isBanner:true},.20,0,closeGroup,center,null));
 check('C02 keeps OPT01 ordinary facing during alternating orders',
  interruptedTravel('simplified-clearance')===newJitter);

 const width={};
 const widthDt=1/60;
 for(let i=1;i<=17;i++)stepFormationSpread(width,i/34,0,widthDt);
 const peakWidth=width.formationSpread;
 stepFormationSpread(width,0,Math.PI/2,widthDt);
 check('C03 width retains continuity when a formation switch is interrupted',
  peakWidth>.35&&peakWidth<=.4&&width.formationSpread===peakWidth&&
  Math.abs(width.formationSpreadX)<1e-9&&Math.abs(width.formationSpreadZ+peakWidth)<1e-9);
 for(let i=18;i<=34;i++)stepFormationSpread(width,i/34,0,widthDt);
 for(let i=0;i<25;i++)stepFormationSpread(width,1,0,widthDt);
 check('C03 settles at original formation width',width.formationSpread===0);

 const ordinaryStep=stepCoordinated;
 let freePasses=0,ordinaryChecks=0,bannerChecks=0,resumedChecks=0;
 stepCoordinated=(unit,m,g,hero,...rest)=>{
  if(g.freePassage){
   if(m.isBanner)bannerChecks+=!!hero;
   else{freePasses++;ordinaryChecks+=!!hero;}
  }else if(!m.isBanner&&hero)resumedChecks++;
  return ordinaryStep(unit,m,g,hero,...rest);
 };
 let passageHero;
 try{passageHero=replayHeroClearance('unrestricted-passage');}
 finally{stepCoordinated=ordinaryStep;}
 check('C03 bypasses hero avoidance only for ordinary soldiers during formation transitions',
  freePasses>0&&ordinaryChecks===0&&bannerChecks>0&&resumedChecks>0);
 check('C03 retains the authored hero path and uses zero clearance waypoints',
  !passageHero.yields&&JSON.stringify(passageHero.poses)===JSON.stringify(optHero.poses));
 check('C03 retains the settled heading during alternating travel commands',
  interruptedTravel('unrestricted-passage')===newJitter);

 const formations=['balanced','shield','spear'];
 const unified='unified-formations';
 const prepareWarband=formation=>{
  setIndividualAnimationMode(unified);clearIndividualVisuals();
  const unit={...squad(0),formation,hp:145,route:[]};
  state.squads=[unit];state.enemies=[];tick(0);
  return unit;
 };
 const stance=(unit,key)=>{
  unit.stanceFrom=unit.formation;unit.formation=key;unit.stanceProgress=0;
 };
 const stepStance=(unit,i)=>{
  unit.stanceProgress=Math.min(1,unit.stanceProgress+1/(60*.56));tick(i);
 };
 const settledAtStations=unit=>{
  const g=individualVisuals.get(unit.id),stations=new Set();
  for(const m of g.members.values()){
   const i=m.stationSlot??m.slot,expected=localOff(...g.layout.soldiers[i],unit.heading);
   if(Math.hypot(m.off.x-expected.x,m.off.z-expected.z)>.005)return false;
   stations.add(i);
  }
  return stations.size===unit.soldiers&&g.members.has(0);
 };
 for(const from of formations)for(const to of formations)if(from!==to){
  const unit=prepareWarband(from),g=individualVisuals.get(unit.id);
  const start=g.hero.z,finish=formationLayout(unit,to).hero[1];
  stance(unit,to);
  let direct=true;
  for(let i=1;i<=80;i++){
   const previous=g.hero.z;stepStance(unit,i);
   direct&&=g.hero.x===0&&Math.abs(g.hero.z-previous)<.040&&
    (finish-start)*(g.hero.z-previous)>=0;
  }
  check(`C04 ${from} to ${to} keeps a direct hero path and fills all four stations`,
   direct&&Math.abs(g.hero.z-finish)<.005&&settledAtStations(unit));
 }
 const shifting=prepareWarband('spear'),shiftingGroup=individualVisuals.get(0);
 stance(shifting,'shield');
 for(let i=1;i<=13;i++)stepStance(shifting,i);
 const interruptedAt={...shiftingGroup.hero};
 stance(shifting,'balanced');stepStance(shifting,14);
 check('C04 interrupted hero starts from the last displayed position',
  Math.hypot(shiftingGroup.hero.x-interruptedAt.x,shiftingGroup.hero.z-interruptedAt.z)<.040);
 for(let i=15;i<=85;i++)stepStance(shifting,i);
 check('C04 interrupted soldiers reach an authored station, including slot 0',settledAtStations(shifting));
 shifting.route=[{x:5,z:10}];
 for(let i=86;i<=105;i++){shifting.z+=.012;stepStance(shifting,i);}
 stance(shifting,'spear');
 let continuousMarch=true;
 for(let i=106;i<=200;i++){
  const previous=[...shiftingGroup.members.values()].map(m=>({...m.off}));
  shifting.z+=.012;stepStance(shifting,i);
  continuousMarch&&=shiftingGroup.travelling&&[...shiftingGroup.members.values()].every((m,j)=>
   Math.hypot(m.off.x-previous[j].x,m.off.z-previous[j].z+.012)<.06&&Math.hypot(m.off.x,m.off.z)<=.98);
 }
 check('C04 updates every travelling station without snapping or pausing the route',continuousMarch&&
  [...shiftingGroup.members.values()].every(m=>{
   const [x,z]=shiftingGroup.layout.soldiers[m.stationSlot];
   return m.marchX===x&&m.marchZ===z&&Math.hypot(m.off.x-x,m.off.z-z)<.06;
  }));
 shifting.route=[];
 for(let i=201;i<=270;i++)stepStance(shifting,i);
 check('C04 retains final authored occupancy after loose marching',settledAtStations(shifting));

 const restricted=prepareWarband('balanced'),restrictedGroup=individualVisuals.get(0);
 restricted.z=5.18;obstruction=[5,6];stance(restricted,'shield');
 for(let i=1;i<=85;i++)stepStance(restricted,i);
 check('C04 holds before a wall and retains the blocked authored destinations',
  !settledAtStations(restricted)&&[...restrictedGroup.members.values()].every(m=>
   !blocked(Math.round(restricted.x+m.off.x),Math.round(restricted.z+m.off.z))&&m.goalZ===m.home.z));
 obstruction=null;
 for(let i=86;i<=143;i++)stepStance(restricted,i);
 check('C04 resumes a previously blocked direct approach without a station replan',settledAtStations(restricted));

 const bannerUnit=prepareWarband('balanced'),bannerGroup=individualVisuals.get(0),independentFlag=bannerGroup.banner;
 const bannerTarget={id:17,hp:20,x:5,z:6};
 state.enemies=[bannerTarget];
 const meleeParticipation=new Set();
 for(let i=1;i<=70;i++){
  tick(i);
  for(const m of bannerGroup.members.values())if(Math.abs(m.gesture.swing)>.13)meleeParticipation.add(m.slot);
 }
 check('C04 includes all four Warband soldiers in melee and keeps the banner out of the controller members',
  meleeParticipation.size===4&&meleeParticipation.has(0)&&bannerGroup.attackers===4&&
  [...bannerGroup.members.values()].every(m=>!m.isBanner&&m!==independentFlag));
 bannerTarget.hp=0;
 for(let i=71;i<=150;i++)tick(i);
 check('C04 recovers final authored stations after combat',settledAtStations(bannerUnit));
 bannerUnit.soldiers=2;tick(151);
 check('C04 casualty preserves one independent banner and removes exactly the lost soldiers',
  bannerGroup.banner===independentFlag&&bannerGroup.members.size===2&&bannerGroup.attackers===2);
 bannerUnit.alive=false;tick(152);
 check('C04 defeat discards the viewer banner and all stations',!individualVisuals.has(0));
 bannerUnit.alive=true;bannerUnit.soldiers=4;tick(153);
 check('C04 restoration creates one banner and restores the four ordinary stations',
  individualVisuals.get(0).banner!==independentFlag&&settledAtStations(bannerUnit));

 const unifiedArcher={...squad(0,'archer','regiment'),range:3.4,hp:145};
 state.squads=[unifiedArcher];state.enemies=[ranged];clearIndividualVisuals();
 rememberIndividualAttack(unifiedArcher,ranged,'bow',false,0);
 const unifiedReleases=new Map();
 for(let i=0;i<=50;i++){
  tick(i);
  for(const [slot,m] of individualVisuals.get(0).members)if(m.arrow&&!unifiedReleases.has(slot))unifiedReleases.set(slot,m.arrow.at);
 }
 check('C04 Regiment volley includes all five ordinary archers and remains asynchronous',
  unifiedReleases.size===5&&unifiedReleases.has(0)&&new Set(unifiedReleases.values()).size===5);
 const unifiedBackup={...squad(0,'knight','regiment'),backup:true,regimentHalf:1,hp:145};
 state.squads=[unifiedBackup];state.enemies=[ranged];clearIndividualVisuals();
 rememberIndividualAttack(unifiedBackup,ranged,'bow',true,0);
 const backupReleases=new Set();
 for(let i=0;i<=42;i++){
  tick(i);
  for(const [slot,m] of individualVisuals.get(0).members)if(m.arrow)backupReleases.add(slot);
 }
 check('C04 keeps the Archer Backup in its designated station and gives other Regiment soldiers normal roles',
  backupReleases.size===1&&backupReleases.has(2)&&individualVisuals.get(0).attackers===5&&
  [...individualVisuals.get(0).members.values()].every(m=>m.isBackup===(m.slot===2)));
 const unifiedHealer={...squad(0,'healer'),hp:145,maxHp:145},patient={...squad(1),x:6,hp:40,maxHp:145};
 state.squads=[unifiedHealer,patient];state.enemies=[];clearIndividualVisuals();
 rememberIndividualAttack(unifiedHealer,patient,'heal',false,0);
 const casts=new Set();
 for(let i=0;i<=70;i++){
  tick(i);
  for(const [slot,m] of individualVisuals.get(0).members)if(m.gesture.cast>.2)casts.add(slot);
 }
 check('C04 includes every ordinary healer without altering authoritative healing',
  casts.size===4&&casts.has(0)&&patient.hp===40&&state.strikes.length===0);
 const anchor={members:new Map([[0,{off:{x:-.25,z:.12},lunge:.2}],[1,{off:{x:.25,z:.12},lunge:.1}]])};
 stepIndependentBanner(anchor,0,1/60,false,true);
 anchor.members.get(0).lunge=.7;
 stepIndependentBanner(anchor,.30,1/60,false,false);
 check('C04 independent banner follows the aggregate and ignores temporary attack motion',
  anchor.banner.x===0&&anchor.banner.z===.12);
 anchor.members.delete(0);
 stepIndependentBanner(anchor,.31,1/60,false,true);
 check('C04 independent banner adjusts to the surviving position at the stationary speed cap',
  anchor.banner.x>0&&anchor.banner.x<=.46/60&&anchor.banner.goalX===.25);
 check('C04 retains the consolidated loose march heading during alternating orders',interruptedTravel(unified)===newJitter);

 const recovery='unified-recovery';
 const recoverFixture=(archetype,formation='balanced',backup=false,mode=recovery)=>{
  setIndividualAnimationMode(mode);clearIndividualVisuals();
  const unit={...squad(0,'vanguard',archetype),formation,backup,hp:145,route:[]};
  state.squads=[unit];state.enemies=[];tick(0);
  return [unit,individualVisuals.get(0)];
 };
 const [reversingHero,heroGroup]=recoverFixture('hero','spear');
 reversingHero.route=[{x:5,z:4}];reversingHero.turnTo=Math.PI;
 let directHero=true;
 for(let i=1;i<=17;i++){
  reversingHero.turnProgress=i/35;reversingHero.heading=easeTurn(i/35)*Math.PI;
  tick(i);directHero&&=Math.abs(heroGroup.hero.x)<1e-9;
 }
 check('C05 hero follows the fixed reversal destination throughout the pivot',directHero&&heroGroup.hero.z<0);
 const heroAtInterrupt={...heroGroup.hero};
 reversingHero.turnTo=Math.PI/2;reversingHero.turnProgress=.02;
 tick(18);
 const moveX=heroGroup.hero.x-heroAtInterrupt.x,moveZ=heroGroup.hero.z-heroAtInterrupt.z;
 check('C05 interrupted hero redirects from the displayed position with a bounded direct step',
  Math.hypot(moveX,moveZ)<.040&&Math.abs(moveX*(-heroAtInterrupt.z)-moveZ*(.37-heroAtInterrupt.x))<1e-9);

 const [reversingRegiment,regimentGroup]=recoverFixture('regiment');
 const firstPositions=[...regimentGroup.members.values()].map(m=>({...m.off}));
 reversingRegiment.route=[{x:5,z:4}];reversingRegiment.turnTo=Math.PI;
 for(let i=1;i<=45;i++){
  reversingRegiment.turnProgress=Math.min(1,i/36);reversingRegiment.heading=easeTurn(i/36)*Math.PI;
  tick(i);
 }
 reversingRegiment.route=[];tick(46);
 check('C05 Regiment reversal keeps interchangeable soldiers in place and updates all five stations',
  settledAtStations(reversingRegiment)&&[...regimentGroup.members.values()].every((m,i)=>
   Math.hypot(m.off.x-firstPositions[i].x,m.off.z-firstPositions[i].z)<.001&&Math.abs(angleDelta(m.heading,Math.PI))<.01)&&
   [...regimentGroup.members.values()].map(m=>m.stationSlot).join(',')==='0,4,3,2,1');

 const [blockedRegiment,recoveryGroup]=recoverFixture('regiment');
 blockedRegiment.z=5.18;
 for(const m of recoveryGroup.members.values()){m.off.x=0;m.off.z=-.05;}
 blockedRegiment.route=[{x:5,z:4}];tick(1);
 blockedRegiment.route=[];obstruction=[5,6];
 for(let i=2;i<=95;i++)tick(i);
 check('C05 preserves a distinct recovery destination for every Regiment soldier at a wall',
  !settledAtStations(blockedRegiment)&&!recoveryGroup.stalled&&[...recoveryGroup.members.values()].every(m=>
   m.goalX===m.home.x&&m.goalZ===m.home.z&&!blocked(Math.round(blockedRegiment.x+m.off.x),Math.round(blockedRegiment.z+m.off.z))));
 obstruction=null;
 for(let i=96;i<=180;i++)tick(i);
 check('C05 resumes Regiment recovery on open ground and becomes still at all five destinations',settledAtStations(blockedRegiment)&&
  [...recoveryGroup.members.values()].every(m=>!m.localMoving));

 const [support,supportGroup]=recoverFixture('regiment','balanced',true);
 support.route=[{x:5,z:4}];support.turnTo=Math.PI;support.turnProgress=.2;
 tick(1);support.route=[];support.heading=Math.PI;support.turnProgress=1;
 for(let i=2;i<=95;i++)tick(i);
 support.soldiers=3;tick(96);support.soldiers=5;
 for(let i=97;i<=171;i++)tick(i);
 check('C05 preserves the Archer Backup model and fixed station through a turn, casualty and restoration',
  settledAtStations(support)&&supportGroup.members.get(1).isBackup&&
  (supportGroup.members.get(1).stationSlot??1)===1&&supportGroup.members.get(1).type==='archer');
 const immediateEnemy={id:31,x:5,z:6,hp:100};
 support.route=[{x:5,z:6}];tick(172);state.enemies=[immediateEnemy];support.route=[];tick(173);
 check('C05 creates a cosmetic combat opening on the arrival frame',
  supportGroup.target===immediateEnemy&&supportGroup.opening.at===state.time);

 for(const archetype of ['hero','regiment']){
  const [unit,g]=recoverFixture(archetype),flag=g.banner;
  const maxOffset=Math.hypot(flag.x-flag.centerX,flag.z-flag.centerZ);
  const initial={...flag};
  for(let i=1;i<=75;i++)tick(i);
  check(`C05 ${archetype} banner finds bounded clearance and remains still at rest`,
   independentBannerOpen(g,flag.x,flag.z)&&maxOffset>0&&maxOffset<=.27&&
   flag.x===initial.x&&flag.z===initial.z&&g.members.size===unit.soldiers);
 }
 const oneWay={members:new Map([[0,step]]),banner:{x:.20,z:0}};
 check('C05 banner is absent from soldier collision even when placed at the proposed position',
  canMoveOccupation(guard,step,.20,0,oneWay,null,null));
 const centerReturn={hero:{x:0,z:0},members:new Map([[0,{off:{x:-.4,z:0}}],[1,{off:{x:.4,z:0}}]])};
 stepIndependentBanner(centerReturn,0,1/60,false,true,true);
 const held={...centerReturn.banner};
 centerReturn.hero.z=.24;stepIndependentBanner(centerReturn,.3,1/60,false,false,true);
 check('C05 banner keeps a clear pole offset inside the return dead zone',held.offset!==0&&centerReturn.banner.offset===held.offset);
 centerReturn.hero.z=.48;stepIndependentBanner(centerReturn,.6,1/60,false,false,true);
 check('C05 banner returns smoothly toward a fully cleared centroid',centerReturn.banner.offset===0&&
  Math.hypot(centerReturn.banner.x,centerReturn.banner.z)<Math.hypot(held.x,held.z)&&
  Math.hypot(centerReturn.banner.x-held.x,centerReturn.banner.z-held.z)<=.46/60+1e-9);

 const continuity='movement-continuity';
 const [warbandPivot,pivotGroup]=recoverFixture('hero','balanced',false,continuity);
 const soldiersAtPivot=[...pivotGroup.members.values()];
 const offsetsAtPivot=soldiersAtPivot.map(m=>({...m.off}));
 warbandPivot.route=[{x:5,z:4}];warbandPivot.turnTo=Math.PI;
 for(let i=1;i<=40;i++){
  warbandPivot.turnProgress=Math.min(1,i/36);warbandPivot.heading=Math.PI*easeTurn(i/36);tick(i);
 }
 warbandPivot.route=[];tick(41);
 check('C06 Balanced Warband reversal fills all four stations without exchanging world positions',
  settledAtStations(warbandPivot)&&soldiersAtPivot.every((m,i)=>
   pivotGroup.members.get(i)===m&&Math.hypot(m.off.x-offsetsAtPivot[i].x,m.off.z-offsetsAtPivot[i].z)<.001)&&
  soldiersAtPivot.map(m=>m.stationSlot).join(',')==='3,2,1,0');

 for(const formation of ['shield','spear']){
  const [unit,group]=recoverFixture('hero',formation,false,continuity);
  unit.route=[{x:5,z:4}];unit.turnProgress=.15;unit.turnTo=Math.PI;tick(1);
  const slots=[...group.members.values()].map(m=>m.stationSlot);
  for(let i=2;i<=16;i++){
   unit.turnProgress=i/35;unit.heading=easeTurn(i/35)*Math.PI;tick(i);
  }
  check(`C06 ${formation} keeps its matches throughout a single resolved turn`,
   [...group.members.values()].every((m,i)=>m.stationSlot===slots[i])&&Math.abs(group.hero.x)<1e-9);
  const off=[...group.members.values()].map(m=>({...m.off}));
  unit.turnProgress=.12;unit.turnTo=-Math.PI/2;unit.formation='balanced';tick(17);
  check(`C06 ${formation} retargets an interrupted marching stance from current soldier positions`,
   [...group.members.values()].every((m,i)=>Math.hypot(m.off.x-off[i].x,m.off.z-off[i].z)<.10));
  unit.heading=-Math.PI/2;unit.turnProgress=1;unit.route=[];
  for(let i=18;i<=120;i++)tick(i);
  check(`C06 ${formation} interruption settles all four soldiers`,settledAtStations(unit));
 }

 const [steady,steadyGroup]=recoverFixture('regiment','balanced',false,continuity);
 steady.route=[{x:5,z:7}];
 for(let i=1;i<=30;i++){steady.z+=.013;tick(i);}
 const existing=[...steadyGroup.members.values()],oldPhase=existing.map(m=>m.localPhase);
 steady.route=[];tick(31);
 check('C06 Regiment recovery carries forward each soldier gait and keeps remaining steps active',
  existing.every((m,i)=>m.gait>.8&&Math.abs(angleDelta(oldPhase[i],m.localPhase))<.45));
 for(let i=32;i<=90;i++)tick(i);
 const stoppedPhase=existing.map(m=>m.localPhase);
 for(let i=91;i<=100;i++)tick(i);
 check('C06 Regiment reaches five stations, finishes the gait fade, and stays still',
  settledAtStations(steady)&&existing.every((m,i)=>m.gait===0&&m.localPhase===stoppedPhase[i]));

 const gaitSample={localMoving:true,gait:1};
 gaitSample.localMoving=false;stepOccupationGait(gaitSample,1/60);
 const fading=gaitSample.gait;
 gaitSample.localMoving=true;stepOccupationGait(gaitSample,1/60);
 check('C06 renewal promptly reverses an in-progress gait fade',fading<1&&fading>.8&&gaitSample.gait===1);
 steady.route=[{x:5,z:7}];existing[0].gesture.swing=.9;tick(101);
 check('C06 loose departure preserves the existing phase and 0.41-second cap',
  existing[0].departAt-state.time<=.41+1e-9&&existing[0].localPhase===stoppedPhase[0]);
 for(let i=102;i<=135;i++){steady.z+=.013;tick(i);}
 const arrivalEnemy={id:41,x:steady.x,z:steady.z+1,hp:120};
 state.enemies=[arrivalEnemy];steady.route=[];tick(136);
 check('C06 valid combat opens immediately while individual gait is still active',
  steadyGroup.target===arrivalEnemy&&steadyGroup.opening.at===state.time&&existing.some(m=>m.gait>0));

 const readability='battlefield-readability';
 function measureStraightMarch(mode){
  const [unit,g]=recoverFixture('regiment','balanced',false,mode),members=[...g.members.values()];
  const extent=()=>Math.max(...members.map(m=>Math.hypot(m.off.x-members[1].off.x,m.off.z-members[1].off.z)));
  const restExtent=extent();
  unit.route=[{x:5,z:6}];
  let marchExtent=0;
  for(let i=1;i<=65;i++){unit.z+=.014;tick(i);marchExtent=Math.max(marchExtent,extent());}
  const before=members.map(m=>({x:unit.x+m.off.x,z:unit.z+m.off.z}));
  unit.z+=.024;unit.route=[];tick(66);
  const worldStep=Math.max(...members.map((m,i)=>Math.hypot(unit.x+m.off.x-before[i].x,unit.z+m.off.z-before[i].z)));
  const active=members.some(m=>m.gait>.6);
  for(let i=67;i<=170;i++)tick(i);
  return {restExtent,marchExtent,worldStep,active,settled:settledAtStations(unit)&&members.every(m=>m.gait===0)};
 }
 const oldMarch=measureStraightMarch(continuity),newMarch=measureStraightMarch(readability);
 check('C07 Regiment uses the existing spread without directional expansion from the march response',
  oldMarch.marchExtent>oldMarch.restExtent*1.10&&Math.abs(newMarch.marchExtent-newMarch.restExtent)<.001);
 check('C07 absorbs the last tile step into individual recovery and still reaches all stations',
  newMarch.worldStep<.014&&newMarch.worldStep<oldMarch.worldStep*.6&&newMarch.active&&newMarch.settled);
 const [readable,readableGroup]=recoverFixture('regiment','balanced',false,readability);
 readable.route=[{x:5,z:7}];readableGroup.members.get(0).gesture.swing=.9;tick(1);
 check('C07 keeps the cosmetic departure cap while retaining the member march origin',
  readableGroup.members.get(0).departAt-state.time<=.41+1e-9&&readableGroup.members.get(0).marchX===0);
 for(let i=2;i<=30;i++){readable.z+=.013;tick(i);}
 const activeEnemy={id:42,x:readable.x,z:readable.z+1,hp:120};
 state.enemies=[activeEnemy];readable.route=[];tick(31);
 check('C07 immediate combat arrival keeps the C06 opening and active gait',
  readableGroup.target===activeEnemy&&readableGroup.opening.at===state.time&&
  [...readableGroup.members.values()].some(m=>m.gait>0));

 const warbandVisibility='warband-visibility';
 function warbandArrival(mode,finalStep=.024,enemyAtArrival=false){
  const [unit,group]=recoverFixture('hero','balanced',false,mode);
  unit.route=[{x:5,z:6}];
  for(let i=1;i<=65;i++){unit.z+=.014;tick(i);}
  const members=[...group.members.values()];
  const worldZ=()=>[...members.map(m=>unit.z+m.off.z),unit.z+group.hero.z];
  const before=worldZ(),stations=members.map(m=>m.stationSlot);
  const enemy={id:43,x:unit.x,z:unit.z+finalStep+1,hp:120};
  if(enemyAtArrival)state.enemies=[enemy];
  unit.z+=finalStep;unit.route=[];tick(66);
  const steps=worldZ().map((z,i)=>Math.abs(z-before[i]));
  const opened=group.target===enemy&&group.opening.at===state.time;
  for(let i=67;i<=170;i++)tick(i);
  return {steps,opened,stations,finalStations:members.map(m=>m.stationSlot),
   settled:settledAtStations(unit)&&members.every(m=>m.gait===0)&&!group.warbandRecovery};
 }
 const oldWarband=warbandArrival(readability),newWarband=warbandArrival(warbandVisibility);
 check('C08 absorbs the last Warband step for all four soldiers and the displayed hero',
  newWarband.steps.length===5&&newWarband.steps.every((step,i)=>step<oldWarband.steps[i]*.6));
 check('C08 Warband recovery keeps the selected stations and eventually stops at each destination',
  newWarband.settled&&newWarband.stations.join(',')===newWarband.finalStations.join(','));
 check('C08 does not carry Warband presentation across a large position reset',
  warbandArrival(warbandVisibility,.4).steps[4]===warbandArrival(readability,.4).steps[4]);
 check('C08 Warband combat opening still occurs on the arrival frame',warbandArrival(warbandVisibility,.024,true).opened);
 check('C08 Regiment marching and arrival retain the exact C07 trace summary',
  JSON.stringify(measureStraightMarch(warbandVisibility))===JSON.stringify(newMarch));

 for(const formation of ['balanced','shield','spear']){
  const [unit,group]=recoverFixture('hero',formation,false,warbandVisibility);
  const banner=group.banner,positions=[...group.members.values()].map(m=>[m.off.x,m.off.z]);
  check(`C08 ${formation} banner starts in the clear camera foreground`,
   banner.z-group.hero.z>=.13&&independentBannerOpen(group,banner.x,banner.z));
  cameraRig.yaw=.018;for(let i=1;i<=36;i++)tick(i);
  const {goalX,goalZ}=banner;
  check(`C08 ${formation} banner holds its anchor through tiny camera changes`,
   Math.hypot(banner.x-goalX,banner.z-goalZ)<1e-7);
  cameraRig.yaw=Math.PI;for(let i=37;i<=210;i++)tick(i);
  check(`C08 ${formation} banner follows a changed camera without affecting soldier stations`,
   group.hero.z-banner.z>=.08&&Math.hypot(banner.x-banner.centerX,banner.z-banner.centerZ)<=.781&&
   [...group.members.values()].every((m,i)=>m.off.x===positions[i][0]&&m.off.z===positions[i][1])&&settledAtStations(unit));
  cameraRig.yaw=0;
 }

 const anchoring='warband-anchoring';
 const [anchoredUnit,anchoredGroup]=recoverFixture('hero','balanced',false,anchoring);
 const anchoredFlag=anchoredGroup.banner;
 check('C09 starts in the front-right tactical wedge',anchoredFlag.x===.22&&anchoredFlag.z===.14);
 for(let i=1;i<=110;i++){cameraRig.yaw=i*.09;tick(i);}
 check('C09 camera motion cannot shift the local anchor',anchoredFlag.x===.22&&anchoredFlag.z===.14);
 anchoredUnit.formation='spear';tick(111);
 check('C09 formation change eases inside the shared wedge',anchoredFlag.goalX===.25&&anchoredFlag.goalZ===.20&&
  Math.hypot(anchoredFlag.x-.22,anchoredFlag.z-.14)<=.16/60+1e-9);
 check('C09 uses the exact C08 Warband and Regiment recovery summaries',
  JSON.stringify(warbandArrival(anchoring))===JSON.stringify(newWarband)&&
  JSON.stringify(measureStraightMarch(anchoring))===JSON.stringify(newMarch));

 const crossing={off:{x:.22,z:.04}},localGroup={hero:null,members:new Map([[3,crossing]])};
 const stepFlag=t=>stepIndependentBanner(localGroup,t,1/60,false,false,true,undefined,0);
 stepFlag(0);stepFlag(.28);
 check('C09 waits for a second overlap sample before adjusting',localGroup.banner.goalX===.22);
 stepFlag(.57);
 const shifted=localGroup.banner;
 check('C09 resolves persistent overlap within the wedge at the local speed cap',shifted.goalX===.25&&
  Math.hypot(shifted.x-.22,shifted.z-.14)<=.16/60+1e-9);
 localGroup.members.delete(3);stepFlag(.86);
 check('C09 retains the local goal after the foreground soldier is lost',shifted.goalX===.25&&shifted.goalZ===.20);
 localGroup.hero={x:.25,z:.15};stepFlag(1.15);stepFlag(1.45);
 check('C09 accepts unavoidable local clipping without starting another move',shifted.goalX===.25&&shifted.goalZ===.20&&
  !independentBannerOpen(localGroup,shifted.goalX,shifted.goalZ,-.04));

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
 return {checks,maxOffset,occupation:{authorMax,visualMax,volleySpread:spread},coordinated:{rightP02,rightP03,reverseP02,reverseP03:reverseP03.distance,p02Blocked,p03Blocked},bench};
}
const result=new Function('return ('+runIndividualChecks.toString().replace('/* CONTROLLER */',controller)+')()')();
console.log(JSON.stringify(result,null,2));
