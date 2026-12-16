const T=require('three'),assert=require('node:assert/strict')
const validator=require('gltf-validator')
const {pigments}=require('./recipes.cjs')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
async function validate(b){
 const r=await validator.validateBytes(new Uint8Array(b))
 assert.equal(r.issues.numErrors+r.issues.numWarnings,0,JSON.stringify(r.issues))
}
function bounds(pos){
 const b=new T.Box3().setFromArray(pos)
 return [b.min.toArray(),b.max.toArray()]
}
async function encode(id,{pos,ink},palette){
 const n=pos.length/3
 assert(n===ink.length*3&&pos.every(Number.isFinite)&&ink.every(i=>palette[i]))
 const [min,max]=bounds(pos)
 assert(min[1]===0 && max.every((x,i)=>x>min[i]),id+' seating')
 const colors=palette.map(hex=>new T.Color('#'+hex).toArray().map(c=>Math.round(255*c)))
 const b=Buffer.alloc(n*28)
 for(let i=0;i<n;i+=3){
  const point=k=>new T.Vector3().fromArray(pos,(i+k)*3),a=point(0)
  const normal=point(1).sub(a).cross(point(2).sub(a))
  assert(normal.length()>1e-9,id+' degenerate '+i/3)
  const unit=normal.normalize().toArray()
  for(let j=i;j<i+3;j++){
   for(let k=0;k<3;k++){
    b.writeFloatLE(pos[j*3+k],12*j+k*4)
    b.writeFloatLE(unit[k],12*n+12*j+k*4)
   }
   b.set([...colors[ink[i/3]],255],24*n+j*4)
  }
 }
 const doc={asset:{version:'2.0',generator:'Veilwards PROP-01-P01-C01'},scene:0,scenes:[{nodes:[0]}],
  nodes:[{name:id,mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],
  materials:[{name:'prop-painted',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}],
  buffers:[{byteLength:b.length}],
  bufferViews:[[0,12],[12,12],[24,4]].map(([o,s])=>({buffer:0,byteOffset:o*n,byteLength:s*n,target:34962})),
  accessors:[{bufferView:0,componentType:5126,count:n,type:'VEC3',min,max},
   {bufferView:1,componentType:5126,count:n,type:'VEC3'},
   {bufferView:2,componentType:5121,count:n,type:'VEC4',normalized:true}]}
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((-json.length)&3,32)
 const words=(...a)=>{const u=Buffer.alloc(a.length*4);a.forEach((k,i)=>u.writeUInt32LE(k,i*4));return u}
 const l=json.length+pad.length
 const bytes=Buffer.concat([words(0x46546c67,2,28+l+b.length,l,0x4e4f534a),json,pad,words(b.length,0x004e4942),b])
 await validate(bytes)
 return {bytes,meta:{bounds:[min,max],triangles:n/3,vertices:n,primitives:1,materials:1,bytes:bytes.length,sha256:hash(bytes)}}
}
// Strict, offline-only DCC subset. Reject transforms instead of guessing axes.
async function importCrate(bytes,palette){
 const end=20+bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,end)),bin=bytes.subarray(end+8)
 assert(doc.buffers.length===1&&!doc.buffers[0].uri&&!doc.images&&!doc.animations&&!doc.extensionsUsed)
 await validate(bytes)
 function read(i,type){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],t=a.componentType
  assert(!a.sparse&&!a.normalized&&(!v.byteStride||type==='VEC3'&&v.byteStride===12)&&a.type===type)
  assert(type==='VEC3'?t===5126:[5121,5123,5125].includes(t))
  const start=(v.byteOffset||0)+(a.byteOffset||0),size=t===5121?1:t===5123?2:4
  return Array.from({length:a.count*(type==='VEC3'?3:1)},(_,j)=>t===5126?bin.readFloatLE(start+j*4):bin.readUIntLE(start+j*size,size))
 }
 const pos=[],ink=[],seen=new Set()
 function visit(i){
  const node=doc.nodes[i]
  assert(!seen.has(i)&&Object.keys(node).every(k=>['mesh','children','name','extras'].includes(k)),'Apply all transforms')
  seen.add(i)
  for(const child of node.children||[])visit(child)
  if(node.mesh==null)return
  for(const p of doc.meshes[node.mesh].primitives){
   assert((p.mode??4)===4&&!p.targets&&Object.keys(p.attributes).every(k=>['POSITION','NORMAL'].includes(k)))
   const m=doc.materials[p.material],r=m.pbrMetallicRoughness,slot=pigments.indexOf(m.name)
   assert(slot>=0&&r.metallicFactor===0&&(r.roughnessFactor??1)===1&&!m.doubleSided&&
    (m.alphaMode??'OPAQUE')==='OPAQUE'&&!m.emissiveFactor?.some(Boolean)&&!JSON.stringify(m).includes('Texture'),'Unsupported material')
   assert(new T.Color('#'+palette[slot]).toArray().every((c,i)=>Math.abs(c-r.baseColorFactor[i])<.002)&&r.baseColorFactor[3]===1,'Pigment mismatch')
   const a=read(p.attributes.POSITION,'VEC3')
   const indices=p.indices==null?Array.from({length:a.length/3},(_,i)=>i):read(p.indices,'SCALAR')
   for(let j=0;j<indices.length;j++){
    const k=indices[j]*3
    pos.push(...a.slice(k,k+3))
    if(j%3===0)ink.push(slot)
   }
  }
 }
 assert(doc.scenes.length===1)
 doc.scenes[0].nodes.forEach(visit)
 assert(ink.length&&ink.length<=5000)
 const expected=[[-.2,0,-.2],[.2,.34,.2]]
 assert(bounds(pos).every((a,i)=>a.every((x,j)=>Math.abs(x-expected[i][j])<1e-5)),'Crate envelope or orientation')
 for(let i=1;i<pos.length;i+=3)if(Math.abs(pos[i])<1e-6)pos[i]=0
 return {pos,ink,fx:ink.map(()=>0)}
}
module.exports={hash,validate,encode,importCrate,bounds}
