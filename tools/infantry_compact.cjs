// P04-C01 physical support and local pose checks. Keep P04's invariants separately.
const fs=require('node:fs'),vm=require('node:vm'),T=require('three'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('src/experiments/infantry/'+f,'utf8');
const model=JSON.parse(read('c02/soldier.json')),base=model.parts,old=base.slice(),next=base.slice();
const p05=process.argv.includes('--p05');
const common=read('infantry.part'),matrices=[];
const env=vm.createContext({infantryChoice:'equipped',clamp:(x,l,h)=>Math.max(l,Math.min(h,x)),
 submitInfantry(style,i,x,y,z,k,angle,pitch,outline,roll){
  matrices[i]=new T.Matrix4().compose(new T.Vector3(x,y,z),
   new T.Quaternion().setFromEuler(new T.Euler(pitch,angle,roll,'YXZ')),new T.Vector3(k,k,k));
 }});
vm.runInContext([read('p05/silhouette.part'),read('p04/refinement.part'),read('p04c01/compact.part'),
 common.slice(common.indexOf('function infantryFloor'),common.indexOf('function drawInfantry')),
 read('c02/pose.part'),read('p02/equipped.part'),'this.hand=equippedGrip;'].join('\n'),env);
const report={legs:[],scales:{},maxSupportDelta:0,hipUnchanged:true};
const point=r=>new T.Vector3().fromArray(r);
function dimensions(p){
 const dims=rows=>[0,1,2].map(i=>Math.max(...rows.map(r=>r[i]))-Math.min(...rows.map(r=>r[i])));
 const h=r=>r[1]+p.pivot[1],boot=p.records.filter(r=>h(r)<.09);
 return {boot:dims(boot),shaft:dims(p.records.filter(r=>h(r)>=.09&&h(r)<.20)),leg:dims(p.records)[1],
  toe:Math.max(...boot.map(r=>r[2])),support:p.sole.length};
}
for(const i of [1,3]){
 const refined=env.refineLowerLeg(base[i]),compact=env.compactLowerLeg(refined);
 const p=old[i]=p05?compact:refined,q=next[i]=p05?env.slenderLeg(compact):compact;
 const r={index:i,before:dimensions(p),after:dimensions(q),pitchSamples:0,minFaceDot:1,error:0};
 assert.equal(p.indices,q.indices);assert.equal(p.pivot,q.pivot);
 assert.ok(Math.abs(r.before.leg-r.after.leg)<1e-6);
 for(let j=0;j<p.records.length;j++){
  const a=p.records[j],b=q.records[j];
  if(p05)assert.equal(a[1],b[1]);
  if(a[1]+p.pivot[1]>=.20)assert.equal(a,b);
  assert.deepEqual(Array.from(a.slice(6)),Array.from(b.slice(6)));
  assert.ok(Math.abs(Math.hypot(...b.slice(3,6))-1)<1e-4);
 }
 for(let j=0;j<p.indices.length;j+=3){
  const face=part=>{
   const [a,b,c]=part.indices.slice(j,j+3).map(id=>point(part.records[id]));
   return b.sub(a).cross(c.sub(a)).normalize();
  };
  r.minFaceDot=Math.min(r.minFaceDot,face(p).dot(face(q)));
 }
 assert.ok(r.minFaceDot>0);
 for(let t=-365;t<=365;t++){
  const a=t/1000,support=env.infantryFloor(q,a);
  const actual=Math.min(...q.records.map(v=>q.pivot[1]+Math.fround(v[1])*Math.cos(a)-Math.fround(v[2])*Math.sin(a)));
  r.error=Math.max(r.error,Math.abs(actual-support));r.pitchSamples++;
  assert.ok(Math.abs(actual-support)<1e-7);
  report.maxSupportDelta=Math.max(report.maxSupportDelta,Math.abs(env.infantryFloor(p,a)-support));
 }
 report.legs.push(r);
}
for(const scale of [1.06,1.14,1.22]){
 env.figurineScale=scale;
 const r=report.scales[scale]={samples:0,worstSocket:0,xDrift:0,forward:0,lowest:Infinity,rootDelta:0,shoulderInside:0};
 const right=new T.Vector3(0,1,0);
 function pose(compact,type,a,g,phase,swing){
  const p=env.drawFigurine({compact:compact||p05,parts:compact?next:old},0,0,0,.515,a,g,phase,{swing},false,type,0);
  const socket=new T.Vector3(p.x,p.y,p.z).multiplyScalar(.515).applyAxisAngle(right,a);
  const error=socket.distanceTo(point(env.hand[type]).applyMatrix4(matrices[2]));
  r.worstSocket=Math.max(r.worstSocket,error);assert.ok(error<1e-6);
  return p;
 }
 const idle=pose(true,'vanguard',0,0,0,0);
 for(let i=0;i<16;i++)for(const gait of [0,.25,.5,.75,1])for(let j=0;j<16;j++){
  const a=i*Math.PI/8,phase=j*Math.PI/8;
  const prior=pose(false,'vanguard',a,gait,phase,0);
  const rest=pose(true,'vanguard',a,gait,phase,0);
  for(const k of Object.keys(prior))if(k!=='y')assert.equal(rest[k],prior[k]);
  if(!gait)assert.ok(Math.abs(prior.y-rest.y)<1e-7);
  r.rootDelta=Math.max(r.rootDelta,Math.abs(prior.y-rest.y)*.515);
  for(const swing of [-.42,-.25,0,.07,.2,.4,.6,.816,1,.5,.1,0]){
   const p=pose(true,'vanguard',a,gait,phase,swing);
   assert.equal(p.swordYaw,idle.swordYaw);assert.equal(p.swordRoll,idle.swordRoll);
   if(swing<=0)assert.deepEqual(p,rest);
   assert.ok(p.z>=rest.z);
   r.xDrift=Math.max(r.xDrift,Math.abs(p.x-idle.x)*.515);
   r.forward=Math.max(r.forward,(p.z-rest.z)*.515);
   r.lowest=Math.min(r.lowest,.515*(p.y-.584*Math.cos(p.swordRoll)));
   // A vertex of the shoulder cap must still be embedded in the closed torso.
   if(i===0){
    const arm=matrices[0].clone().invert().multiply(matrices[2]);
    const ray=new T.Ray(new T.Vector3(),new T.Vector3(.151,.297,.904).normalize());
    const inside=base[2].records.some(v=>{
     if(v[1]<0)return false;
     ray.origin.copy(point(v).applyMatrix4(arm));
     let hits=0;
     const {indices,records}=base[0];
     for(let k=0;k<indices.length;k+=3)
      if(ray.intersectTriangle(point(records[indices[k]]),point(records[indices[k+1]]),point(records[indices[k+2]]),false,new T.Vector3()))hits++;
     return hits%2===1;
    });
    assert.ok(inside);r.shoulderInside++;
   }
   const l=pose(false,'lancer',a,gait,phase,swing),m=pose(true,'lancer',a,gait,phase,swing);
   for(const k of Object.keys(l))if(k!=='y')assert.equal(l[k],m[k]);
   r.samples++;
  }
 }
 assert.ok(r.xDrift<1e-6&&r.forward>.02&&r.lowest>0);
}
console.log(JSON.stringify(report,null,2));
