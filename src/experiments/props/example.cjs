// Independently authored indexed crate. Only Three's standard GLTFExporter is shared.
const T=require('three')
const {GLTFExporter}=require('three/addons/exporters/GLTFExporter.js')
global.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
async function example(){
 const scene=new T.Scene()
 for (const [name,color,parts] of [
  ['oak',0x926f50,[[0,.17,0,.384,.313,.384]]],
  ['iron',0x454344,[-.124,.124].map(x=>[x,.17,0,.046,.34,.4])],
  ['brass',0xa58b59,[-.12,.12].flatMap(y=>[[0,.17+y,0,.4,.037,.394]])],
  ['wood',0xba8b55,[[0,.17,0,.399,.052,.396]]]
 ]){
  const m=new T.MeshStandardMaterial({name,color,metalness:0,roughness:1})
  for(const [x,y,z,w,h,d] of parts){
   const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
   g.deleteAttribute('uv')
   scene.add(new T.Mesh(g,m))
  }
 }
 return Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true}))
}
module.exports=example
