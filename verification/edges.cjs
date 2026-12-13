// Run from the source checkout, with measure.json as argv[2].
const source=require('fs').readFileSync('tools/infantry_standby.cjs','utf8');
eval(source.replace('console.log(JSON.stringify(report,null,2));','')+`
const stations=JSON.parse(fs.readFileSync(process.argv[2])).transitions.stations.filter(([s,i])=>s<2&&i!==0);
const cap=JSON.parse(read('p02/equipment.json')).helmets.nasal;
function tris(pts){const r=[];for(let i=0;i<pts.length;i+=3)r.push(pts.slice(i,i+3));return r;}
const ray=new T.Ray(),hit=new T.Vector3();
function edges(a,b){
 for(let i=0;i<3;i++){
  const v=a[(i+1)%3].clone().sub(a[i]),len=v.length();
  ray.set(a[i],v.normalize());
  if(ray.intersectTriangle(...b,false,hit)&&hit.distanceTo(a[i])<=len+1e-10)return true;
 }
 return false;
}
function check(a,b,delta){
 const moved=b.map(t=>t.map(p=>p.clone().add(delta)));
 const boxes=moved.map(t=>new T.Box3().setFromPoints(t));
 let n=0;
 for(const t of a){
  const box=new T.Box3().setFromPoints(t);
  for(let j=0;j<moved.length;j++)if(box.intersectsBox(boxes[j])&&(edges(t,moved[j])||edges(moved[j],t)))n++;
 }
 return n;
}
const result=[];
for(const scale of [1.06,1.14,1.22])for(const front of [false,true]){
 env.figurineScale=scale;
 const {pose,grip}=sample(front,'vanguard',0);
 const g=new T.Vector3(...grip),euler=new T.Euler(0,pose.swordYaw,pose.swordRoll,'YXZ');
 const weapon=tris(points.map(p=>p.clone().applyEuler(euler).multiplyScalar(base).add(g)));
 const body=[...parts,cap].map((part,i)=>tris(part.indices.map(ix=>new T.Vector3().fromArray(part.records[ix]).applyMatrix4(matrices[i%5]).sub(origin))));
 const self=body.map(b=>check(weapon,b,new T.Vector3()));
 const adj=[];
 for(const dx of [-.18,.18]){
  const d=new T.Vector3(dx,0,0);
  adj.push({dx,sword:check(weapon,weapon,d),body:body.map(b=>check(weapon,b,d))});
 }
 result.push({scale,front,self,adj});
}
console.log(JSON.stringify({stations,result}));
`);
