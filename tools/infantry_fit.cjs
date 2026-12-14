// Independent geometry checks using the shipped meshes and local transforms.
// Usage from the source checkout: node tools/infantry_fit.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('three');
const read=f=>fs.readFileSync('src/experiments/infantry/'+f,'utf8');
const model=JSON.parse(read('c02/soldier.json')),parts=model.parts,body=parts[0];
const kit=JSON.parse(read('p02/equipment.json'));
for(const [i,...v] of kit.hem)body.records[i].splice(0,6,...v);
// Retain the full previous fit sweep by default; repeat it with the P03 patch.
if(process.argv.includes('--round')){
 const edits=JSON.parse(read('p03/round.json'));
 for(const [i,...v] of edits.head){
  assert.equal(body.records[i][9],2);
  body.records[i].splice(0,6,...v);
 }
 for(const [hat,cap] of Object.entries(kit.helmets)){
  assert.equal(edits[hat].length,cap.records.length);
  edits[hat].forEach((v,i)=>cap.records[i].splice(0,6,...v));
 }
}
const matrices=[];
if(process.argv.includes('--refined')){
 const refine=vm.runInNewContext(read('p04/refinement.part')+'\nrefineLowerLeg');
 for(const i of [1,3])parts[i]=refine(parts[i]);
}
const compact=process.argv.includes('--compact');
if(compact){
 assert.ok(process.argv.includes('--refined'));
 const transform=vm.runInNewContext(read('p04c01/compact.part')+'\ncompactLowerLeg');
 for(const i of [1,3])parts[i]=transform(parts[i]);
}
const p05=process.argv.includes('--p05');
if(p05){
 assert.ok(compact&&process.argv.includes('--round'));
 const patch=vm.runInNewContext(read('p05/silhouette.part')+'\n;({slenderLeg,tallCrown})',{THREE:T});
 for(const i of [1,3])parts[i]=patch.slenderLeg(parts[i]);
 kit.helmets.nasal=patch.tallCrown(kit.helmets.nasal);
}
const env={infantryParts:parts,infantryChoice:'equipped',clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
 submitInfantry(style,i,x,y,z,k,angle,pitch,outline,roll){
  matrices[i]=new T.Matrix4().compose(new T.Vector3(x,y,z),
   new T.Quaternion().setFromEuler(new T.Euler(pitch,angle,roll,'YXZ')),new T.Vector3(k,k,k));
 }};
const common=read('infantry.part');
vm.runInNewContext(common.slice(common.indexOf('function infantryFloor'),common.indexOf('function drawInfantry'))+
 read('c02/pose.part')+read('p02/equipped.part'),env);
const vec=r=>new T.Vector3().fromArray(r);
const summary={fit:{},scales:{},worstLegOverhang:0};
const head=body.records.filter(r=>r[9]===2).map(vec);
for(const [hat,part] of Object.entries(kit.helmets)){
 // All head vertices above the lower edge must lie inside the closed crown.
 const floor=Math.min(...part.records.filter(r=>Math.abs(r[0])>.03).map(r=>r[1]));
 const points=head.filter(v=>v.y>floor),ray=new T.Ray(new T.Vector3(),new T.Vector3(.1973,.984,.0361).normalize());
 const g=part.indices.slice(0,300).map(i=>vec(part.records[i]));
 let outside=0;
 for(const v of points){
  ray.origin.copy(v);let hits=0;
  for(let i=0;i<g.length;i+=3)if(ray.intersectTriangle(g[i],g[i+1],g[i+2],false,new T.Vector3()))hits++;
  if(hits%2!==1)outside++;
 }
 summary.fit[hat]={floor:floor+.5,records:points.length,outside};
 assert.ok(points.length&&head.some(v=>v.y<floor));
}
const hem=body.records.filter(r=>r[1]<-.25).map(vec),low=Math.max(...hem.map(v=>v.y));
const skirt=[];
for(let i=0;i<body.indices.length;i+=3){
 const t=body.indices.slice(i,i+3).map(j=>vec(body.records[j]));
 if(t.some(v=>v.y<-.25)&&t.some(v=>v.y>-.1))skirt.push(t);
}
// Intersect a horizontal slice through the lower tunic and test all leg vertices
// above the hem against the resulting polygon, in torso-local space.
function overhang(v){
 if(v.y<low)return 0;
 let distance=Infinity,crossings=0;
 for(const tri of skirt){
  const pts=[];
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3];
   if((a.y>v.y)!==(b.y>v.y))pts.push(a.clone().lerp(b,(v.y-a.y)/(b.y-a.y)));
  }
  if(pts.length!==2)continue;
  const [a,b]=pts,x=b.x-a.x,z=b.z-a.z,len=Math.hypot(x,z);
  if(len<1e-8)continue;
  if((a.z>v.z)!==(b.z>v.z)&&v.x<a.x+(v.z-a.z)*x/z)crossings++;
  const t=Math.max(0,Math.min(1,((v.x-a.x)*x+(v.z-a.z)*z)/(len*len)));
  distance=Math.min(distance,Math.hypot(v.x-a.x-t*x,v.z-a.z-t*z));
 }
 return crossings%2?0:distance;
}
for(const scale of [1.06,1.14,1.22]){
 env.figurineScale=scale;
 const result={poses:0,swordBottom:Infinity,lanceBottom:Infinity,soleError:0};
 for(const type of (p05?['vanguard','lancer','archer']:['vanguard','lancer']))for(const gait of [0,.5,1])for(let step=0;step<16;step++)
  for(const swing of [-.42,-.254,0,.25,.5,.816,1]){
   const p=env.drawFigurine({compact},0,0,0,.515,.63,gait,step*Math.PI/8,{swing},false,type,0);
   result.poses++;
   const inv=matrices[0].clone().invert();
   let minY=Infinity;
   const test=v=>{
    const excess=overhang(v);
    if(excess>summary.worstLegOverhang){
     summary.worstLegOverhang=excess;summary.example={v,swing,gait,step};
    }
   }
   for(const i of [1,3]){
    const pts=parts[i].records.map(r=>{
     const v=vec(r).applyMatrix4(matrices[i]);
     minY=Math.min(minY,v.y);
     v.applyMatrix4(inv);
     test(v);
     return v;
    });
    const ix=parts[i].indices;
    for(let j=0;j<ix.length;j++){
     const a=pts[ix[j]],b=pts[ix[j%3===2?j-2:j+1]];
     if(a.y<low&&b.y>low)test(a.clone().lerp(b,(low+1e-7-a.y)/(b.y-a.y)));
    }
   }
   result.soleError=Math.max(result.soleError,Math.abs(minY));
   if(type==='vanguard')result.swordBottom=Math.min(result.swordBottom,.515*(p.y-.584*Math.cos(p.swordRoll)));
   else if(type==='lancer')result.lanceBottom=Math.min(result.lanceBottom,.515*(p.y-(p.lanceGrip+.04)*Math.cos(p.lanceTilt)));
  }
 summary.scales[scale]=result;
}
console.log(JSON.stringify(summary,null,2));
for(const r of Object.values(summary.fit))assert.equal(r.outside,0);
for(const r of Object.values(summary.scales))assert.ok(r.soleError<1e-5&&r.swordBottom>0&&r.lanceBottom>0);
assert.ok(skirt.length&&summary.worstLegOverhang<1e-6);
