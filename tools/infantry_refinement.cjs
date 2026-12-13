// P04 local regression. Check the actual runtime transform on the accepted mesh.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('three');
const read=f=>fs.readFileSync('src/experiments/infantry/'+f,'utf8');
const model=JSON.parse(read('c02/soldier.json'));
const {refineLowerLeg,unifyHelmetMetal}=vm.runInNewContext(read('p04/refinement.part')+'\n({refineLowerLeg,unifyHelmetMetal})');
const metal=Array.from({length:10},()=>new T.Color());
for(const [i,c] of [0x91a6b2,0x516776,0xc3d2d6].entries())metal[i+7].set(c);
const hex=()=>metal.slice(7).map(c=>c.getHexString());
const report={prior:hex(),legs:[]};
unifyHelmetMetal(metal);
report.refined=hex();
assert.equal(report.refined[0],report.prior[0]);
function bounds(rows){
 return [0,1,2].map(k=>Math.max(...rows.map(v=>v[k]))-Math.min(...rows.map(v=>v[k])));
}
function face(rows,ids){
 const [a,b,c]=ids.map(i=>new T.Vector3(...rows[i].slice(0,3)));
 return b.sub(a).cross(c.sub(a)).normalize();
}
for(const i of [1,3]){
 const p=model.parts[i],q=refineLowerLeg(p);
 assert.equal(q.indices,p.indices);
 assert.equal(q.pivot,p.pivot);
 assert.equal(p.records.length,q.records.length);
 const info={index:i,records:p.records.length,triangles:p.indices.length/3,minFaceDot:1,worstFloorError:0};
 for(const mesh of [p,q]){
  const rings=mesh.records.map(v=>v[1]+p.pivot[1]);
  info[mesh===p?'prior':'refined']={
   boot:bounds(mesh.records.filter((_,j)=>rings[j]<.09)),
   shaft:bounds(mesh.records.filter((_,j)=>rings[j]>=.09&&rings[j]<.20)),
   height:bounds(mesh.records)[1]
  };
 }
 assert.equal(info.prior.height,info.refined.height);
 for(let j=0;j<p.records.length;j++){
  const a=p.records[j],b=q.records[j];
  assert.deepEqual(Array.from(b.slice(6)),a.slice(6));
  if(a[1]+p.pivot[1]>=.20)assert.equal(a,b);
  assert.ok(Math.abs(Math.hypot(...b.slice(3,6))-1)<1e-4);
 }
 for(let j=0;j<p.indices.length;j+=3){
  const tri=p.indices.slice(j,j+3);
  const dot=face(p.records,tri).dot(face(q.records,tri));
  assert.ok(dot>0);
  info.minFaceDot=Math.min(info.minFaceDot,dot);
 }
 for(let j=-365;j<=365;j++){
  const angle=j/1000;
  const floor=rows=>Math.min(...rows.map(([,y,z])=>y*Math.cos(angle)-z*Math.sin(angle)));
  const actual=floor(q.records);
  info.worstFloorError=Math.max(info.worstFloorError,Math.abs(actual-floor(q.sole)));
  assert.equal(actual,floor(p.records));
 }
 assert.ok(info.worstFloorError<1e-6);
 report.legs.push(info);
}
console.log(JSON.stringify(report,null,2));
