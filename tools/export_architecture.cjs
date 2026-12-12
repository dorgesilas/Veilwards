// Standalone ENV-01-P04-C01 exporter. Node built-ins only. No runtime asset fetch.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const src=path.join(__dirname,'../src/experiments/architecture');
const out=path.resolve(process.argv[2]||'dist/architecture');
fs.mkdirSync(out,{recursive:true});
const read=(file,fn)=>vm.runInNewContext(fs.readFileSync(path.join(src,file),'utf8')+'\n'+fn+'()');
const {catalog,palettes,tiers}=read('kit.js','fieldKit');
const {layouts,sizes,compose}=read('assemblies.js','fieldPlans');
const material='env04-painted',round=n=>Math.round(n*1e6)/1e6;
function put(name,data){
 const buf=Buffer.isBuffer(data)?data:typeof data==='string'?data:JSON.stringify(data,null,2)+'\n';
 fs.writeFileSync(path.join(out,name),buf);
 return crypto.createHash('sha256').update(buf).digest('hex');
}
const colors=palettes.vale.map(hex=>[0,2,4].map(i=>{
 const x=parseInt(hex.slice(i,i+2),16)/255;
 return Math.round(255*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4));
}));
function exportLevel(id,tier,{v,ink}){
 const n=v.length/3,b=Buffer.alloc(n*28);
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
 assert.equal(n,ink.length*3);
 for(let i=0;i<v.length;i+=9){
  const [x,y,z]=[0,1,2].map(j=>v[i+j+3]-v[i+j]);
  const [u,w,t]=[0,1,2].map(j=>v[i+j+6]-v[i+j]);
  const normal=[y*t-z*w,z*u-x*t,x*w-y*u],length=Math.hypot(...normal);
  assert(length>1e-9,id+' degenerate face');
  for(let k=0;k<9;k++){
   const j=k%3,p=v[i+k];
   min[j]=Math.min(min[j],p);max[j]=Math.max(max[j],p);
   b.writeFloatLE(p,4*(i+k));
   b.writeFloatLE(normal[j]/length,12*n+4*(i+k));
  }
  for(let k=0;k<3;k++)b.set([...colors[ink[i/9]],255],24*n+4*(i/3+k));
 }
 assert.equal(min[1],0);
 const name=id+'-'+tier,file=name+'.glb';
 const doc={asset:{version:'2.0',generator:'Veilwards ENV-01-P04-C01'},scene:0,scenes:[{nodes:[0]}],
  nodes:[{name:id,mesh:0}],meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],
  materials:[{name:material,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}],
  buffers:[{byteLength:b.length}],
  bufferViews:[[0,12],[12,12],[24,4]].map(([offset,size])=>({buffer:0,byteOffset:n*offset,byteLength:n*size,target:34962})),
  accessors:[{bufferView:0,componentType:5126,count:n,type:'VEC3',min,max},
   {bufferView:1,componentType:5126,count:n,type:'VEC3'},
   {bufferView:2,componentType:5121,count:n,type:'VEC4',normalized:true}]};
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32);
 const words=(...xs)=>{const a=Buffer.alloc(xs.length*4);xs.forEach((x,i)=>a.writeUInt32LE(x,i*4));return a};
 const bytes=28+json.length+pad.length+b.length;
 const glb=Buffer.concat([words(0x46546c67,2,bytes,json.length+pad.length,0x4e4f534a),json,pad,words(b.length,0x004e4942),b]);
 return {geometry:name,file,triangles:n/3,bytes,sha256:put(file,glb),bounds:[min,max]};
}
const manifest={units:'tiles',axes:'right-handed +Y up, +Z front, +X repeat, positive yaw around Y in degrees',
 origin:[0,0,0],material,palettes,defaultPalette:'vale',tiers,rectangles:'local [xmin,zmin,xmax,zmax], planning only, never used in navigation',modules:{}};
const csv=['family,id,x,y,z,low,medium,high'];
for(const [id,{family,rule,ports,footprint,tiers:levels}] of Object.entries(catalog)){
 const variants=tiers.map(t=>exportLevel(id,t,levels[t]));
 const [lo,hi]=variants[0].bounds;
 for(const variant of variants)assert.deepEqual(variant.bounds,[lo,hi],id+' bounds');
 const dimensions=hi.map((x,i)=>round(x-lo[i])),visual=[lo[0],lo[2],hi[0],hi[2]].map(round);
 const radius=id==='arch'?.55:id==='wide-arch'?.775:0;
 const future=radius?[[visual[0],visual[1],-radius,visual[3]],[radius,visual[1],visual[2],visual[3]]]:
  footprint==='detail'||/^(stone-crown|tower-floor|lookout|roof-.*|merlons)$/.test(id)?[]:[visual];
 for(const p of Object.values(ports))assert(p.length===3&&p.every((x,j)=>x>=lo[j]-1e-6&&x<=hi[j]+1e-6),id);
 manifest.modules[id]={family,dimensions,ports,rule,visual,footprint,future,variants};
 csv.push([family,id,...dimensions,...variants.map(v=>v.triangles)].join(','));
}
put('manifest.json',manifest);put('triangles.csv',csv.join('\n')+'\n');
const plans={},count={variants:0,joints:0};
function join(a,b){assert(Math.abs(a-b)<1e-6,a+' vs '+b);count.joints++}
function test(s){
 count.variants++;
 const ps=compose(s),get=id=>ps.filter(p=>p.id===id);
 for(const p of ps)assert(catalog[p.id]);
 const port=(p,k)=>catalog[p.id].ports[k],u=s.wide?'large':'small';
 function run(parts,n,start,pitch){
  assert.equal(parts.length,n);
  parts.forEach((p,i)=>{
   join(p.x+port(p,'left')[0],start+i*pitch);
   join(p.x+port(p,'right')[0],start+(i+1)*pitch);
  });
 }
 if(s.type==='wall'){
  run(ps.filter(p=>['breach','curtain'].includes(p.id)&&!p.turn),s.length,0,1);
  for(const p of get('curtain')){
   const top=get('merlons').find(t=>p.x===t.x&&p.z===t.z);
   join(p.y,.32*s.rise);join(top.y,p.y+port(p,'crest')[1]);
  }
  if(['corner','return'].includes(s.kind)){
   const e=get('elbow')[0],side=get('curtain').find(p=>p.turn===90);
   join(e.x,s.length);join(side.x,e.x);join(Math.abs(side.z),.5);
   const end=get('terminal').at(-1);join(end.z,2*side.z);join(end.x,e.x);
  }
 }else if(s.type==='tower'){
  assert.equal(get('tower-floor').length,s.floors);
  ps.slice(1).forEach((p,i)=>join(ps[i].y+port(ps[i],'top')[1],p.y));
 }else if(s.type==='home'){
  for(const id of ['bay-','roof-'])run(get(id+u),s.bays,-.4*s.bays,.8);
  get('bay-'+u).forEach((p,i)=>join(port(p,'eaves')[1],get('roof-'+u)[i].y));
  assert.equal(get('door').length,1);
 }else if(s.type==='bridge'){
  const wood=s.kind==='timber',decks=get(wood?'plank':'span');
  run(decks,s.length,-s.length/2,1);
  const supports=get(wood?'timber-bent':'abutment');assert.equal(supports.length,s.length+1);
  supports.forEach((p,i)=>join(p.x,i-s.length/2));
  for(const p of get(wood?'timber-end':'stone-end')){
   join(Math.abs(p.x)+port(p,'deck')[0],s.length/2);
   join(port(p,'deck')[1],port(decks[0],'left')[1]);
   assert.equal(p.turn,p.x<0?180:0);
  }
 }else if(s.type==='gate'&&s.kind==='fortified'){
  const w=port(ps[0],'right')[0];
  for(const p of get('gate-flank')){
   join(Math.abs(p.x),w+.075);join(port(p,'top')[1],get('stone-crown')[0].y);
   if(s.wings){
    const wing=get('curtain').find(t=>p.x*t.x>0);
    assert(Math.abs(wing.x)-.5<=Math.abs(p.x)+.29);
    assert(Math.abs(wing.x)+.5>=2.12-.31);
    assert((2.12+.31)*s.scale>=2.1-.54*.78);
   }
  }
 }
}
for(const [key,sites] of Object.entries(layouts)){
 plans[key]=sites.map(s=>({...s,parts:compose(s)}));
 for(const site of sites){
  let opts=[site];
  for(const [key,[,a,b]] of Object.entries(sizes[site.type]))
   opts=opts.flatMap(s=>Array.from({length:b-a+1},(_,i)=>({...s,[key]:a+i})));
  opts.forEach(test);
 }
}
put('plans.json',{sizes,plans});
console.log({modules:csv.length-1,files:(csv.length-1)*tiers.length,...count});
