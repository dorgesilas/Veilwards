// Pose regression against the existing C01 transforms, with no camera or frame scheduler.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('three');
const read=f=>fs.readFileSync('src/experiments/infantry/'+f,'utf8');
const model=JSON.parse(read('c02/soldier.json')),parts=model.parts,matrices=[];
for(const [i,...v] of JSON.parse(read('p02/equipment.json')).hem)parts[0].records[i].splice(0,6,...v);
if(process.argv.includes('--refined')){
 const refine=vm.runInNewContext(read('p04/refinement.part')+'\nrefineLowerLeg');
 for(const i of [1,3])parts[i]=refine(parts[i]);
}
const env=vm.createContext({infantryParts:parts,infantryChoice:'equipped',clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
 submitInfantry(style,i,x,y,z,k,angle,pitch,outline,roll){
  matrices[i]=new T.Matrix4().compose(new T.Vector3(x,y,z),
   new T.Quaternion().setFromEuler(new T.Euler(pitch,angle,roll,'YXZ')),new T.Vector3(k,k,k));
 }});
const common=read('infantry.part'),art=fs.readFileSync('src/engine/04a_appearance_rendering.part','utf8');
vm.runInContext(common.slice(common.indexOf('function infantryFloor'),common.indexOf('function drawInfantry'))+
 read('c02/pose.part')+read('p02/equipped.part')+
 art.slice(art.indexOf('const SWORD_GRIP_ANCHOR'),art.indexOf('let refinedSwordParts='))+
 '\nthis.setCarry=on=>{vanguardCarry=on===true?"front":on===false?"prior":on};this.sword=buildSwordParts();this.palm=equippedGrip.vanguard;',env);
const points=env.sword.flatMap(piece=>piece.triangles.flatMap(t=>t.map(([p])=>new T.Vector3(...p))));
assert.equal(points.length,92*3);
const localTip=points.reduce((lowest,v)=>v.y<lowest.y?v:lowest);
const tol=1e-5,base=.515,origin=new T.Vector3(-2.1,.34,1.7),Y=new T.Vector3(0,1,0);
const report={scales:{},worstSocket:0,poses:0,lowest:Infinity};
function sample(on,type,angle,gait=0,phase=0,swing=0){
 env.setCarry(on);
 const pose=env.drawFigurine(null,origin.x,origin.y,origin.z,base,angle,gait,phase,{swing},false,type,0);
 const grip=new T.Vector3(pose.x,pose.y,pose.z).multiplyScalar(base);
 const arm=new T.Vector3(...(type==='vanguard'?env.palm:vm.runInContext('equippedGrip.lancer',env))).applyMatrix4(matrices[2]);
 const err=arm.distanceTo(grip.clone().applyAxisAngle(Y,angle).add(origin));
 report.worstSocket=Math.max(report.worstSocket,err);
 assert.ok(err<tol);
 const blade=new T.Matrix4().compose(grip,new T.Quaternion().setFromEuler(new T.Euler(0,pose.swordYaw,pose.swordRoll,'YXZ')),
  new T.Vector3(base,base,base));
 const tip=localTip.clone().applyMatrix4(blade);
 const ground=Math.min(...points.map(v=>v.clone().applyMatrix4(blade).y));
 if(type==='vanguard'){
  report.poses++;report.lowest=Math.min(report.lowest,ground);
 }
 return {grip:grip.toArray(),tip:tip.toArray(),ground,pose};
}
for(const scale of [1.06,1.14,1.22]){
 env.figurineScale=scale;
 const prior=sample(false,'vanguard',0),front=sample(true,'vanguard',0);
 const r=report.scales[scale]={prior,front,minimum:Infinity};
 // A front rest is still on the weapon side. The entire blade clears the
 // forward envelope of the torso and boots, including the extended hem.
 const bodyFront=Math.max(...[0,1,3].flatMap(i=>parts[i].records.map(v=>
  new T.Vector3().fromArray(v).applyMatrix4(matrices[i]).z-origin.z)));
 const euler=new T.Euler(0,front.pose.swordYaw,front.pose.swordRoll,'YXZ');
 const bladeFront=Math.min(...points.slice(0,env.sword[0].triangles.length*3).map(v=>
  v.clone().applyEuler(euler).multiplyScalar(base).z+front.grip[2]));
 r.forwardGap=bladeFront-bodyFront;
 // At the closest ordinary stations, adjacent guards separate along their
 // tilted local Y axis. Every other pair of pieces separates laterally.
 assert.equal(front.pose.swordYaw,prior.pose.swordYaw);
 const pieces=env.sword.map(piece=>{
  const vertices=piece.triangles.flatMap(t=>t.map(([p])=>new T.Vector3(...p).multiplyScalar(base)));
  const xs=vertices.map(p=>p.clone().applyEuler(euler).x);
  const ys=vertices.map(p=>p.y);
  return {name:piece.name,left:Math.min(...xs),right:Math.max(...xs),height:Math.max(...ys)-Math.min(...ys)};
 });
 r.neighborGap=Math.min(...pieces.flatMap(a=>pieces.map(b=>
  a.name==='crossguard'&&a===b ? .18*Math.cos(euler.y)*Math.sin(euler.z)-a.height : .18+b.left-a.right)));
 assert.ok(r.neighborGap>tol);
 assert.ok(r.forwardGap>tol&&front.grip[0]<0&&front.tip[1]<front.grip[1]);

 assert.ok(Math.abs(front.tip[0])<Math.abs(front.grip[0]));
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  assert.deepEqual(sample(true,'vanguard',angle),front);
  for(const [gait,swing] of [[0,0],[1,0],[.5,-.254],[0,.816],[1,1]]){
   assert.deepEqual(sample(true,'lancer',angle,gait,1,swing),sample(false,'lancer',angle,gait,1,swing));
   if(gait===1||swing>=.8)assert.deepEqual(sample(true,'vanguard',angle,gait,1,swing),sample(false,'vanguard',angle,gait,1,swing));
  }
 }
 for(let i=0;i<=20;i++)for(let j=0;j<12;j++)for(const swing of [-.42,-.25,-.1,0,.08,.2,.4,.6,.8,1]){
  const {ground}=sample(true,'vanguard',.73,i/20,j*Math.PI/6,swing);
  if(ground<r.minimum){r.minimum=ground;r.at=[i/20,j,swing];}
 }
 // C03 keeps C02's idle grip and blade in the Soldier's lateral frame.
 // Check the real socket, moving legs, and blade envelope rather than pose constants.
 const stable=sample('stable','vanguard',0);
 assert.deepEqual(stable,front);
 const sweep=r.stability={samples:0,carrySamples:0,minY:Infinity,maxY:-Infinity,tipDelta:0,gripDelta:0,lead:Infinity,lowest:Infinity};
 const edge=points.slice(0,env.sword[0].triangles.length*3);
 const old=sample(true,'vanguard',0,1);
 sweep.oldGripDelta=old.grip[0]-front.grip[0];sweep.oldTipDelta=old.tip[0]-front.tip[0];
 assert.ok(Math.abs(sweep.oldGripDelta)>tol&&Math.abs(sweep.oldTipDelta)>tol);
 for(let i=0;i<=20;i++)for(let j=0;j<12;j++){
  const gait=i/20,phase=j*Math.PI/6,angle=(i+j)%8*Math.PI/4;
  for(const swing of [-.42,-.25,-.1,0,.08,.2,.4,.6,.8,1]){
   const a=sample('stable','vanguard',angle,gait,phase,swing);
   sweep.samples++;sweep.lowest=Math.min(sweep.lowest,a.ground);
   if(swing>=.7)assert.deepEqual(a,sample(true,'vanguard',angle,gait,phase,swing));
   if(swing)continue;
   sweep.carrySamples++;
   sweep.minY=Math.min(sweep.minY,a.grip[1]);sweep.maxY=Math.max(sweep.maxY,a.grip[1]);
   sweep.gripDelta=Math.max(sweep.gripDelta,Math.abs(a.grip[0]-front.grip[0]));
   sweep.tipDelta=Math.max(sweep.tipDelta,Math.abs(a.tip[0]-front.tip[0]));
   const frontZ=Math.max(...[0,1,3].flatMap(k=>parts[k].records.map(v=>
    new T.Vector3().fromArray(v).applyMatrix4(matrices[k]).sub(origin).applyAxisAngle(Y,-angle).z)));
   const bladeZ=Math.min(...edge.map(v=>v.clone().applyEuler(euler).z*base+a.grip[2]));
   sweep.lead=Math.min(sweep.lead,bladeZ-frontZ);
   assert.equal(a.pose.swordYaw,front.pose.swordYaw);
   assert.equal(a.pose.swordRoll,front.pose.swordRoll);
  }
  assert.deepEqual(sample('stable','lancer',angle,gait,phase,.3),sample(true,'lancer',angle,gait,phase,.3));
 }
 assert.ok(sweep.gripDelta<tol&&sweep.tipDelta<tol&&sweep.maxY-sweep.minY>tol&&sweep.lowest>0);
 assert.ok(sweep.lead>tol,JSON.stringify(sweep));
}
console.log(JSON.stringify(report,null,2));
for(const {front,prior} of Object.values(report.scales))assert.ok(front.ground>prior.ground&&front.grip[1]>prior.grip[1]);
assert.ok(report.lowest>0);
