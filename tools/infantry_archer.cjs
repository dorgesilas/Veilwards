// Numeric regression for the C01 display-only bow and formation transforms.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const base='src/experiments/infantry/';
const read=file=>fs.readFileSync(base+file,'utf8');
const scope=vm.createContext({clamp:(x,a,b)=>Math.max(a,Math.min(b,x))});
vm.runInContext(read('c02/pose.part')+read('p03/presentation.part').replace('__ROUND_DATA__','{}'),scope);
const {archerBowPose,archerBowOffset,archerCombatOffset,infantryInset,insetComponent}=scope;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const rest=archerBowPose(0);
near(rest.yaw,-Math.PI/2);
near(rest.pitch,0);
const forward=archerBowOffset(rest,-.23,0,0);
assert.ok(forward.z<0);
near(forward.x,0);
const up=archerBowOffset(rest,0,.95,0);
near(up.y,.95*.85);
let aimSamples=0;
for(let j=0;j<=1000;j++){
 const pose=archerBowPose(j/1000);
 const offset=archerBowOffset(pose,.13,-.32,.05);
 near(Math.hypot(offset.x,offset.y,offset.z),.85*Math.hypot(.13,-.32,.05));
 if(j>0)assert.ok(Math.abs(pose.yaw-archerBowPose((j-1)/1000).yaw)<.006);
 aimSamples++;
}
let offsetSamples=0;
for(const heading of [0,Math.PI/3,Math.PI,5*Math.PI/3]){
 const c=Math.cos(heading),d=Math.sin(heading);
 const anchor={off:Object.freeze({x:.37,z:-.25})};
 const settled={heading,turnProgress:1,moveVelocity:0,strikeDir:{x:.71,z:.71}};
 const moving={...settled,moveVelocity:1};
 for(let n=-140;n<=140;n++){
  const x=n*.015,z=.28,lunge=.13;
  const a=archerCombatOffset(settled,anchor,x,z,lunge);
  const b=archerCombatOffset(moving,anchor,x,z,lunge);
  const axis=infantryInset(anchor.off.x,anchor.off.z);
  near(b.x,x+insetComponent(anchor.off.x-x)*axis+moving.strikeDir.x*lunge);
  near(b.z,z+insetComponent(anchor.off.z-z)*axis+moving.strikeDir.z*lunge);
  assert.ok(Math.abs(a.x*c-a.z*d)<.427&&Math.abs(a.x*d+a.z*c)<.446);
  const next=archerCombatOffset(settled,anchor,x+.00001,z,lunge);
  assert.ok(Math.hypot(a.x-next.x,a.z-next.z)<.000012);
  offsetSamples++;
 }
}
console.log(JSON.stringify({aimSamples,offsetSamples,uniformScale:.85,standbyYaw:rest.yaw},null,2));
