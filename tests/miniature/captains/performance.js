// Extract actual local link endpoints from the instance buffers. One
// Warband at a time here. field.js covers the simultaneous submission.
(()=>{
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const clocks=[[20],[40],[9,31,27,13,16,24,33,7]];
const pt=(batch,i,y=0)=>{
 const a=new THREE.Matrix4();batch.getMatrixAt(i<0?batch.count+i:i,a);
 return new THREE.Vector3(0,y,0).applyMatrix4(a);
};
function setup(role,d=1.3,solo=false){
 boot();enterRole(role);unit=liveRole(role);
 const s=unit,a=state.enemies[0];
 state.squads=[s];state.enemies=[a];Object.assign(a,{x:s.x,z:s.z+d});
 clearNavSpatialGrid();miniatureOrder({type:'hold'});
 if(solo){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');check(!s.soldiers,'captain alone')}
 tick(0);return s;
}
let worst=0;
const seam=(a,b)=>worst=Math.max(worst,a.distanceTo(b));
const at=()=>miniatureHistory.get(unit.id*8+4);
const ms=t=>Math.round(t*1000);
for(const role of ['vanguard','lancer'])for(const clock of clocks)for(const fast of [false,true]){
 const s=setup(role,1.25,true),spear=role==='lancer',batch=miniKits[role].weapon;
 // Exercise the existing .5 floor in the harness only.
 if(fast)s.attackSpeedBonus=3;
 const actions=[],ledger=combatLedger().events;
 let prior,ground=0,slide=0,oldFoot,step=0,full=0,prevTip,tipStep=0;
 for(let i=0;i<460;i++){
  tick(clock[i%clock.length]/1000);
  const p=at(),b=captainBeats.get(s);
  if(!b)continue;
  const age=ms(state.time-b.at);
  if(b!==prior){
   actions.push({actor:s.id,id:b.id,variant:b.variant,cue:ms(b.at),peaks:[],motion:[]});
   prior=b;
  }
  const data=actions.at(-1),tip=pt(batch,-1,spear?.54:.306),hand=pt(batch,-1);
  seam(hand,pt(miniSleeves,spear?-3:-1,1));
  if(spear)seam(pt(batch,-1,.145),pt(miniSleeves,-1,1));
  else seam(pt(bucklers,-1),pt(miniSleeves,-3,1));
  const foot=pt(miniBoots,-1,-.057);
  if(oldFoot){
   step=Math.max(step,foot.distanceTo(oldFoot));
   tipStep=Math.max(tipStep,tip.distanceTo(prevTip));
   if(p.stance===1&&full)slide=Math.max(slide,foot.distanceTo(oldFoot));
  }
  oldFoot=foot;prevTip=tip;full=p.stance===1;
  if(full)for(const j of [-1,-2])ground=Math.max(ground,Math.abs(pt(miniBoots,j,-.057).y-p.ground-.004));
  data.motion.push([ms(state.time),+p.extend.toFixed(5),+tip.z.toFixed(5),+hand.z.toFixed(5),+p.rise.toFixed(5)]);
  check(p.open===1&&!b.closed,'lost clear lane');
  if(age>=440&&!data.recovery)data.recovery=ms(state.time);
  if(i%5===0){
   tick(0);check(b===captainBeats.get(s)&&pt(batch,-1).distanceTo(hand)<1e-7,'redraw');
  }
  if(actions.length===4&&age>=440)break;
 }
 check(actions.length===4,'four ticks');
 for(const [index,a] of actions.entries()){
  const rows=ledger.filter(r=>r.actionId===a.id);
  a.counts=['attack','hit','damage'].map(k=>rows.filter(r=>r.event===k).length);
  a.damage=ms(rows.find(r=>r.event==='damage').time);
  check(a.variant===(spear?['heavy','double']:['chop','drive'])[index%2]&&a.counts.join()==='1,1,1','AB / count');
  const q=a.motion;
  for(let j=1;j<q.length-1;j++)if(q[j][1]>.4&&q[j][1]>q[j-1][1]&&q[j][1]>=q[j+1][1]){
   a.peaks.push({time:q[j][0],offset:q[j][0]-a.damage,tipZ:q[j][2],gripZ:q[j][3]});
  }
  if(a.variant==='double'){
   check(a.peaks.length===2,'jabs');
   a.retract=Math.min(...q.filter(r=>r[0]>a.peaks[0].time&&r[0]<a.peaks[1].time).map(r=>r[3]));
   check(a.peaks[0].gripZ-a.retract>.04,'retraction');
  }else check(a.peaks.length===1,'single');
  delete a.motion;
 }
 console.log(JSON.stringify({role,clock,fast,actions,ground,slide,step,tipStep,worst}));
 check(worst<.000002&&ground<.000002&&slide<.000002,'contacts');
}
for(const role of ['lancer','vanguard']){
 for(const offset of [60,240,340]){
  const s=setup(role,1.2,true);
  for(let i=0;i<=offset/20;i++)tick(.02);
  const b=captainBeats.get(s);
  check(marchTo(2),'move');tick(.02);
  check(b.closed&&s.route.length,'cancel '+role+offset);
  for(let i=0;i<14;i++)tick(.02);
  check(at().extend===0&&at().stance===0,'carry');
 }
 const s=setup(role,1.2,true);tick(.04);
 const beat=captainBeats.get(s),old=individualVisuals.get(s.id).members.get(4);
 state.enemies[0].hp=0;tick(.04);check(beat.closed,'death');
 recoverAllyHP(s,s.maxHp);tick(.04);
 check(s.soldiers===4&&individualVisuals.get(s.id).members.get(4)===old,'regrowth');
 boot();check(!captainBeats.has(liveRole(role)),'reset');
 console.log(JSON.stringify({role,departures:[60,240,340],death:true,regrowth:true,reset:true}));
}
for(const clock of clocks)for(const fraction of [.499,.5,.501]){
 const s=setup('archer',2);tick(.04);
 const b=individualVisuals.get(s.id).members.get(4).bow,when=b.start+(b.end-b.start)*fraction;
 let i=0;
 while(state.time<when-1e-8)tick(Math.min(clock[i++%clock.length]/1000,when-state.time));
 check(marchTo(2)&&b.pending===(fraction>=.5)&&b.quick===b.pending,'boundary '+fraction);
 console.log(JSON.stringify({clock,fraction,quick:b.quick}));
}
const s=setup('archer',2),w=miniKits.archer.body,launch=launchStreak;
let clearance=Infinity,height=0,vertical=0,releases=0,rest=0;
launchStreak=(p,b,origin)=>{
 if(p.id===s.id*8+4){
  releases++;seam(origin,pt(bowWood,-4,-.5));
  check(b.shot&&b.pull===1,'phantom');
 }
 launch(p,b,origin);
};
for(let i=0;i<260;i++){
 if(i===95)marchTo(2);
 if(i===140)marchTo(8);
 if(i===186)miniatureOrder({type:'hold'});
 tick(.04);
 const p=at(),lo=pt(bowWood,-3,.5),hi=pt(bowWood,-1,.5);
 vertical=Math.max(vertical,Math.hypot(lo.x-hi.x,lo.z-hi.z));
 clearance=Math.min(clearance,lo.y-p.ground);
 height=Math.max(height,p.pull);
 seam(pt(bowWood,-4,-.5),pt(miniSleeves,-3,1));
 for(const k of [0,1]){
  seam(pt(bowWood,-4+2*k,.5),pt(bowWood,-3+2*k,-.5));
  seam(pt(bowWood,-3+2*k,.5),pt(bowCord,-2+k,-.5));
 }
 seam(pt(bowCord,-1,.5),pt(bowCord,-2,.5));
 if(p.pull===1)seam(pt(bowCord,-1,.5),pt(miniSleeves,-1,1));
 if(!p.pull)rest=Math.max(rest,hi.y-lo.y);
}
console.log(JSON.stringify({releases,clearance,height,vertical,rest,worst,woodRatio:.570/(2*.75*(.139+.129))}));
check(releases&&height===1&&clearance>0&&vertical<.000002&&worst<.000002,'longbow');
})();
