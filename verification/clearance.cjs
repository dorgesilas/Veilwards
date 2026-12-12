// Run from the C02 checkout with Three.js 0.180.0 available in Node.
const fs=require('fs'),vm=require('vm'),T=require('three');
const read=name=>fs.readFileSync('src/experiments/infantry/'+name,'utf8');
const parts=JSON.parse(read('c02/soldier.json')).parts;
const pose=read('c02/pose.part'),transform=read('infantry.part');
const matrix=[];
const env={infantryParts:parts,figurineScale:1.14,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
 submitInfantry(style,i,x,y,z,k,angle,pitch,outline,roll){
  matrix[i]=new T.Matrix4().compose(new T.Vector3(x,y,z),
   new T.Quaternion().setFromEuler(new T.Euler(pitch,angle,roll,'YXZ')),new T.Vector3(k,k,k));
 }};
vm.runInNewContext(transform.slice(transform.indexOf('function infantryFloor'),transform.indexOf('function drawInfantry'))+pose,env);
const body=parts[0],verts=body.records.map(r=>new T.Vector3(...r.slice(0,3)));
const surface=body.indices.map(i=>verts[i]);
const ray=new T.Ray(new T.Vector3(),new T.Vector3(1,.129,.293).normalize()),target=new T.Vector3();
function inside(point){
 ray.origin.copy(point);let hits=0;
 for(let i=0;i<surface.length;i+=3)if(ray.intersectTriangle(surface[i],surface[i+1],surface[i+2],false,target))hits++;
 return hits%2;
}
const cases=[];
for(const type of ['vanguard','lancer'])for(const [gait,phase] of [[0,0],[1,-Math.PI/2],[1,0],[1,Math.PI/2]])
 for(const swing of [-.42,0,.5,1]){
  env.drawFigurine(null,0,0,0,.515,0,gait,phase,{swing},false,type,0);
  const inverse=matrix[0].clone().invert();
  const row={type,gait,phase,swing,insideTorso:{}};
  for(let i=1;i<=4;i++){
   const pts=parts[i].records.map(r=>[new T.Vector3(...r.slice(0,3)).applyMatrix4(matrix[i]).applyMatrix4(inverse),r[9]]);
   const name=parts[i].name;
   if(i%2===0)row.insideTorso[name+'_mitt']=pts.filter(([p,r])=>r===3&&inside(p)).length;
   row.insideTorso[name]=pts.filter(([p])=>inside(p)).length;
  }
  cases.push(row);
 }
console.log(JSON.stringify(cases,null,2));
