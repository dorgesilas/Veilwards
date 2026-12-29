const tag5=process.argv[2],story=[],audit=[],events5=[],record5=pushCombatEvent;
pushCombatEvent=(...args)=>{events5.push([state.time,...args]);return record5(...args)};
boot();tick(0);
if(state.squads.length!==4||state.enemies.length!==6)throw Error('layout');
const roster=[...state.squads,...state.enemies];
const snap=()=>JSON.stringify([state.time,seed,paths,cameraRig,upgradeLevel(0,'mira-additional-healing'),
 state.squads.map(s=>[s.id,s.type,s.x,s.z,s.route,s.heading,s.moveVelocity,s.owner,s.hp,s.cooldown,s.tacticalOrder,s.attack,s.heal,marchProfile(s)]),
 state.enemies.map(e=>[e.id,e.hp,e.x,e.z]),events5.length]);
function select5(n){
 const before=snap(),stats=JSON.stringify(miraStats);
 controls[n-1].click();
 if(before!==snap()||stats!==JSON.stringify(miraStats)||roster.some((s,i)=>s!==[...state.squads,...state.enemies][i])||
    chosenRole!==Object.keys(lanes)[n-1])throw Error('selection '+n);
 story.push([n,JSON.parse(before)]);
}
select5(1);marchTo(10);select5(4);controls[24].click();controls[17].click();
select5(3);attackLane();select5(2);marchTo(9);
let seam=0,samples=0,lift=[0,0,0,0,0];
for(let i=0;i<180;i++){
 tick(.04);drawMiraLines(state.time,1);
 if(i<5)select5([1,4,3,2,1][i]);
 if(i===10){select5(4);marchTo(7)}
 audit.push(snap());
 const g=individualVisuals.get(liveRole('healer').id);
 for(const [j,m] of [...g.members.values(),g.captain].entries()){
  const wand=new THREE.Matrix4(),hand=new THREE.Matrix4();
  (m.slot===4?staffBatch:rodBatch).getMatrixAt(m.slot===4?0:j,wand);
  palms.getMatrixAt(j*2+1,hand);
  for(const k of [12,13,14])seam=Math.max(seam,Math.abs(wand.elements[k]-hand.elements[k]));
  lift[m.slot]=Math.max(lift[m.slot],m.raise);samples++;
 }
}
if(typeof visualRange==='function'&&(seam>1e-6||lift.some(v=>!(v>.5))))throw Error(JSON.stringify({seam,lift}));
fs.writeFileSync('dist/'+tag5+'-field.json',JSON.stringify([audit,events5]));
console.log(JSON.stringify({tag5,seam,lift,samples,stats:miraStats,story}));
controls[9].click();if(state.squads.length!==4||state.enemies.length!==6)throw Error('reset');
controls[25].click();if(!state.trainingCustomObstacles||state.squads.length!==4)throw Error('ridge');
