// Read pinned, unedited figure geometry at build time. No game code runs in the viewer.
const fs=require('node:fs'),vm=require('node:vm'),T=require('three')
module.exports=function reference(){
 const dir=__dirname+'/../'
 const get=(file,...ranges)=>{
  const lines=fs.readFileSync(dir+'../engine/'+file+'.part','utf8').split('\n')
  return ranges.map(([a,b])=>lines.slice(a-1,b).join('\n')).join('\n')
 }
 const {palettes,catalog}=vm.runInNewContext(fs.readFileSync(dir+'architecture/kit.js','utf8')+'\nfieldKit()')
 const figure={pos:[],rgb:[],normal:[]}
 function draw({geometry:g},x,y,z,sx,sy,sz,c,angle,paint,alpha,pitch,roll){
  if(angle||pitch||roll)throw Error('Unexpected pose')
  const geo=g.clone().scale(sx,sy,sz).translate(x,y,z)
  figure.pos.push(...geo.attributes.position.array)
  figure.normal.push(...geo.attributes.normal.array)
  const rgb=new T.Color(c).toArray()
  for(let i=0;i<geo.attributes.position.count;i++)figure.rgb.push(...rgb)
 }
 vm.runInNewContext([
  get('01_scene_assets_and_unit_meshes',[117,129],[137,138],[172,210],[242,243]),
  get('04_world_camera_and_rendering',[828,940]),
  "soldier(0,0,0,'#527885',0,false,'healer',0,0,false,1,0)"
 ].join('\n'),{THREE:T,state:{phase:'showcase'},usesConsolidatedAnimation:()=>false,draw})
 const arch={}
 for(const key of ['tower-foot','tower-floor','lookout']){
  const {v,ink}=catalog[key].tiers.medium
  arch[key]={pos:[...v],ink:[...ink],fx:[...ink].map(()=>0)}
 }
 return {palettes,figure,arch}
}
