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
 return {checks,maxOffset,bench};
}
const result=new Function('return ('+runIndividualChecks.toString().replace('/* CONTROLLER */',controller)+')()')();
console.log(JSON.stringify(result,null,2));
