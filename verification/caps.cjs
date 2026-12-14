const fs=require('fs'),T=require('three'),assert=require('node:assert/strict'),vm=require('vm');
const read=f=>fs.readFileSync('src/experiments/infantry/'+f,'utf8');
const M=JSON.parse(read('c02/soldier.json')),kit=JSON.parse(read('p02/equipment.json')),edits=JSON.parse(read('p03/round.json'));
const {clothHood,tallCrown}=vm.runInNewContext(read('p05/silhouette.part')+'\n;({clothHood,tallCrown})',{THREE:T});
const hood=clothHood(),nasal=kit.helmets.nasal;
const cap={indices:nasal.indices,records:edits.nasal.map((v,j)=>v.concat(nasal.records[j].slice(6)))};
const tall=tallCrown(cap);
function measure(g){
 const vs=g.records,edges=new Map(),idx=g.indices;
 let min=1,area=Infinity;
 for(let i=0;i<idx.length;i+=3){
  let tri=idx.slice(i,i+3).map(j=>vs[j]),[a,b,c]=tri.map(r=>new T.Vector3(...r));
  const n=b.sub(a).cross(c.sub(a));area=Math.min(area,n.length()/2);n.normalize();
  for(let j=0;j<3;j++){
   const p=tri[j].slice(0,3).join(),q=tri[(j+1)%3].slice(0,3).join(),key=[p,q].sort().join(':');
   edges.set(key,(edges.get(key)||0)+1);
   min=Math.min(min,n.dot(new T.Vector3(...tri[j].slice(3,6))));
  }
 }
 const bounds=[0,1,2].map(i=>[Math.min(...vs.map(r=>r[i])),Math.max(...vs.map(r=>r[i]))]);
 return {bounds,triangles:idx.length/3,records:vs.length,bytes:vs.length*37+idx.length*2,min,area,open:[...edges.values()].filter(x=>x!==2).length};
}
function ray(g,x,y){
 const r=new T.Ray(new T.Vector3(x,y,1),new T.Vector3(0,0,-1)),v=new T.Vector3();let high=-Infinity;
 for(let i=0;i<g.indices.length;i+=3){
  const t=g.indices.slice(i,i+3).map(j=>new T.Vector3(...g.records[j]));
  if(r.intersectTriangle(...t,false,v))high=Math.max(high,v.z);
 }
 return high;
}
const head=M.parts[0];for(const [j,...v] of edits.head)head.records[j].splice(0,6,...v);
let faceRays=0,minGuard=1;
for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)if(i*i+j*j<=100){
 const x=i*.008,y=.33+j*.007;
 assert.ok(ray(head,x,y)>ray(hood,x,y));faceRays++;
 if(Math.abs(x)<.020&&y>.27&&y<.348)minGuard=Math.min(minGuard,.154-ray(head,x,y));
}
for(let i=0;i<cap.records.length;i++){
 const v=cap.records[i],w=tall.records[i];
 if(v[1]<=.384)assert.deepEqual(v.slice(0,3),w.slice(0,3));
 assert.deepEqual(v.slice(6),Array.from(w.slice(6)));
}
for(const v of hood.records)assert.ok(v[9]===1);
const data={faceRays,minGuard,base:measure(cap),tall:measure(tall),hood:measure(hood),oldToggle:measure(tallCrown(nasal))};
console.log(JSON.stringify(data,null,2));assert.ok(minGuard>0);
for(const g of [data.tall,data.hood,data.oldToggle])assert.ok(g.open===0&&g.min>0&&g.area>0)
