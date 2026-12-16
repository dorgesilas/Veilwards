const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {encode,importCrate,hash}=require('./format.cjs')
const {roles,recipe,pigments,additions}=require('./recipes.cjs')
const tiers=['low','medium','high']
const base='7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca'
const title='Veilwards_PROP-01-P01-C01_Solo.html'
const json=x=>JSON.stringify(x,null,2)+'\n'
async function build(out,custom){
 const save=(name,data)=>{
  const file=path.join(out,name)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,data)
 }
 const refs=fs.existsSync(__dirname+'/../architecture/kit.js')?require('./reference.cjs')():require('./references.json')
 save('source/references.json',JSON.stringify(refs))
 const palettes=Object.fromEntries(Object.entries(refs.palettes).map(([key,colors],i)=>{
  const p=colors.concat(additions)
  p[13]=['b55138','396780','54714d'][i]
  return [key,p]
 }))
 const manifest={schema:'veilwards.prop/1',revision:'PROP-01-P01-C01',base,
  units:'tiles',axes:'right-handed +Y up, +Z front, +X repeat, positive degrees about Y',
  origin:[0,0,0],ground:'local minimum Y=0',rotation:'free yaw',scale:'uniform 1 recommended',
  material:'prop-painted',pigments,palettes,defaultPalette:'vale',encoding:'sRGB hex to linear normalized RGBA8 COLOR_0. Flat normals, opaque matte.',
  tiers,collision:'preview metadata only. Local [xmin,zmin,xmax,zmax], invariant across tiers.',assets:{}}
 const example=await require('./example.cjs')()
 save('example/banded-crate.glb',example)
 const input=custom&&fs.readFileSync(custom)
 const replacement=await importCrate(input||example,palettes.vale)
 if(custom)save('example/input.glb',input)
 const meshes={}
 for(const [id,role,category,solid,functional=false] of roles){
  const swap=id==='crate'&&!!custom
  const asset=manifest.assets[id]={id,role,category,revision:swap?'C01-example':'C01',
   source:swap?'example/input.glb':'source/recipes.cjs',sourceSHA256:hash(swap?input:fs.readFileSync(__dirname+'/recipes.cjs')),
   variant:swap?'banded':'base',passability:solid?'solid':'passable',
   footprint:solid?[solid.map(x=>-x/2).concat(solid.map(x=>x/2))]:[],functional,
   mustShow:!!solid||functional,shadow:true,effect:id==='campfire'?'fire':/^(banner|capture-standard)$/.test(id)?'cloth':null,
   anchors:id==='fence-light'?{left:[-.6,0,0],right:[.6,0,0]}:id==='stakes'?{left:[-.5,0,0],right:[.5,0,0]}:{root:[0,0,0]},
   material:'prop-painted',tiers:{},geometry:{}}
  const known=new Map()
  for(const [q,tier] of tiers.entries()){
   const mesh=swap?replacement:recipe(id,q)
   const {bytes,meta}=await encode(id,mesh,palettes.vale)
   let key=known.get(meta.sha256)
   if(!key){
    key=id+'-'+tier
    const file='glb/'+key+'.glb'
    known.set(meta.sha256,key)
    asset.geometry[key]={...meta,file,pigments:[...new Set(mesh.ink)].sort((a,b)=>a-b)}
    meshes[key]=mesh
    save(file,bytes)
   }
   asset.tiers[tier]=key
  }
  const all=Object.values(asset.geometry)
  const lo=[0,1,2].map(i=>Math.min(...all.map(g=>g.bounds[0][i])))
  const hi=[0,1,2].map(i=>Math.max(...all.map(g=>g.bounds[1][i])))
  asset.bounds=[lo,hi]
  asset.visual=[lo[0],lo[2],hi[0],hi[2]]
  asset.dimensions=hi.map((x,i)=>+(x-lo[i]).toFixed(6))
  for(const g of all)assert(g.bounds.flat().every((x,i)=>Math.abs(x-[...lo,...hi][i])<.04))
 }
 assert.equal(Object.keys(manifest.assets).length,20)
 save('manifest.json',json(manifest))
 // Store per-face slots alongside GLBs for recoverable palette and effect masks.
 save('pigments.json',JSON.stringify(Object.fromEntries(Object.entries(meshes).map(([key,{ink,fx}])=>[key,{ink,fx}]))))
 const bundle=await require('esbuild').build({entryPoints:[__dirname+'/viewer.js'],bundle:true,minify:true,write:false,legalComments:'inline',format:'iife',target:'es2020'})
 const license=fs.readFileSync(path.resolve(require.resolve('three'),'../../LICENSE'),'utf8')
 const data=JSON.stringify({manifest,meshes,figure:refs.figure,arch:refs.arch})
 save(title,fs.readFileSync(__dirname+'/index.html','utf8').replace('/*BUNDLE*/',()=> '/* '+license+' */\nconst DATA='+data+';\n'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')))
 save('THREE-LICENSE.txt',license)
 for(const name of ['recipes.cjs','build.cjs','format.cjs','example.cjs','check.cjs','viewer.js','index.html','package.json','package-lock.json','review.cjs','reference.cjs','README.md']){
  if(fs.existsSync(__dirname+'/'+name))save('source/'+name,fs.readFileSync(__dirname+'/'+name))
 }
 console.log(out,Object.keys(meshes).length,'validated GLBs',hash(fs.readFileSync(path.join(out,title))))
 return manifest
}
if(require.main===module)build(path.resolve(process.argv[2]||__dirname+'/../../../dist/props'),process.argv[3])
module.exports={build,title}
