// C04 local-frame and cache contracts. No engine state or GPU required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('src/experiments/infantry/c02/pose.part','utf8');
const env=vm.createContext({smallSoldierScale:1,state:{enemies:[{}]},clamp:(x,a,b)=>Math.max(a,Math.min(b,x))});
vm.runInContext(src,env);
let reads=0;
const members=new Map(),dir={x:0,z:1};
const group={slots:[3,0,1,2,4],target:{id:9,hp:2},members:{get(i){reads++;return members.get(i)}}};
for(const i of group.slots)members.set(i,{off:{x:.45,z:-.4},lunge:0,gesture:{swing:0}});
const a=members.get(3),b=members.get(0);
a.off={x:0,z:0};
const blocked=(angle=0,held=false)=>env.spearBlocked(group,3,0,0,angle,null,dir,1,held);
assert.equal(blocked(),false);assert.equal(reads,4);
b.off={x:-.135,z:.45};
assert.equal(blocked(),true);
assert.equal(blocked(Math.PI),false);
b.off={x:.45,z:.135};b.isBackup=true;
assert.equal(blocked(),false);assert.equal(blocked(Math.PI/2),true);
b.off={x:.035,z:.45};
assert.equal(blocked(),false);assert.equal(blocked(0,true),true);
b.off={x:-.135,z:.45};
const value=t=>env.memberSpearReady(group,a,3,0,0,0,null,dir,t,1,'line');
assert.equal(value(0),0);
const first=reads;
value(0);value(.1);assert.equal(reads,first);
a.gesture.swing=-.1;value(.11);
b.off.z=-.45;
a.gesture.swing=0;value(.13);
a.gesture.swing=.7;assert.equal(value(.15),0);assert.equal(value(.31),0);
a.gesture.swing=0;value(.38);value(.42);assert.equal(value(.55),1);
b.off.z=.45;group.target.id++;value(.56);value(.62);assert.equal(value(.68),0);
group.slots=[3];value(.7);value(.78);assert.equal(value(.85),1);
group.travelling=true;
assert.equal(env.memberSpearReady(group,a,3,0,0,0,null,dir,1,0,'line'),0);
console.log('PASS direction, slot independence, Backup, hysteresis, four-peer bound, cached stroke, retarget, loss and travel');

// A Warband leader has its own station, outside the four follower slots.
Object.assign(env,{captainPercent:130,followerPercent:80,lungeWave:()=>0});
const leader={squad:{attackPulse:0}};
const band={target:{id:1,hp:1},hero:{x:0,z:0},captainStep:leader,
 slots:[3,0],members:new Map([[3,a],[0,b]])};
a.off={x:-.175,z:.32};b.off={x:.35,z:-.3};
const sample=(time,swing=0)=>env.memberSpearReady(band,leader,null,0,0,0,null,dir,time,1,'line',true,swing);
assert.equal(sample(0),0);
a.off.z=-.32;
assert.equal(sample(.18,.4),.8960000000000001);
a.off.z=.32;
assert.equal(sample(.18,.4),sample(.18,.4));
assert.equal(sample(.28,.5),1);
assert.equal(sample(.39),1);
assert(sample(.40)<1);
assert(sample(.53)<.001);
assert.equal(sample(.55),0);
// Swap the two stations. The rear follower has a clear lane and the
// forward one faces back toward the Captain.
b.off={x:.4,z:-.42};a.off={x:-.108,z:.3};
assert(!env.warbandBlocked(band,0,.4,-.42,0,dir,false));
assert(env.warbandBlocked(band,3,-.108,.3,Math.PI,dir,false));
band.hero.x=.6;
assert(!env.warbandBlocked(band,3,-.108,.3,Math.PI,dir,false));
band.slots=[0];
assert.equal(sample(.66)>.8,true);
band.travelling=true;
assert.equal(env.memberSpearReady(band,leader,null,0,0,0,null,dir,.72,0,'line',true),0);
assert(!vm.runInContext('spearChoices',env).has(leader));
console.log('PASS Warband leader, swapped lanes, stroke latch, casualty and reset');
