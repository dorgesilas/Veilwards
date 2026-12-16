const {build,title}=require('./build.cjs')
const {importCrate,hash}=require('./format.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const dir=path.resolve(process.argv[2]||__dirname+'/../../../dist/check')
 const orig=await build(dir+'/original')
 const file=dir+'/original/example/banded-crate.glb'
 const alt=await build(dir+'/replacement',file)
 const compare=a=>Object.fromEntries(Object.entries(a.assets).filter(([id])=>id!=='crate'))
 assert.deepEqual(compare(orig),compare(alt))
 for(const field of ['id','footprint','passability','anchors','bounds','visual','dimensions','functional','mustShow'])
  assert.deepEqual(orig.assets.crate[field],alt.assets.crate[field],field)
 for(const a of Object.values(orig.assets)){
  assert(a.passability!=='solid'&&!a.functional||a.mustShow)
  for(const g of Object.values(a.geometry)){
   assert.equal(hash(fs.readFileSync(dir+'/original/'+g.file)),g.sha256)
   if(a.id!=='crate')assert.equal(hash(fs.readFileSync(dir+'/replacement/'+g.file)),g.sha256)
  }
 }
 const bytes=fs.readFileSync(file)
 for(const mode of ['scale','material','axis']){
  const b=Buffer.from(bytes),end=20+b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,end))
  if(mode==='scale')doc.nodes[0].scale=[2,2,2]
  if(mode==='axis')doc.nodes[0].rotation=[1,0,0,0]
  if(mode==='material')doc.materials[0].name='unknown'
  const j=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((-j.length)&3,32)
  const bad=Buffer.concat([b.subarray(0,20),j,pad,b.subarray(end)])
  bad.writeUInt32LE(bad.length,8);bad.writeUInt32LE(j.length+pad.length,12)
  await assert.rejects(importCrate(bad,orig.palettes.vale),mode==='material'?/Unsupported material/:/Apply all transforms/)
 }
 console.log('PASS: 19 unchanged roles, crate contract retained, rejected scale, rotation and material')
})()
