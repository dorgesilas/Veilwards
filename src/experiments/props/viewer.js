import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {manifest:m,meshes,figure,arch}=DATA
const ids=Object.keys(m.assets),pal=Object.keys(m.palettes),tiers=m.tiers
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const start=performance.now(),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,300)
const light=new T.DirectionalLight(0xffeed1,2.12)
light.position.set(-3,6,4)
scene.add(light,new T.HemisphereLight(0xfff8e4,0xc4ac92,1.84))
const world=new T.Group()
scene.add(world)
const uniforms={time:{value:0},cloth:{value:0},fire:{value:0},tones:{value:pal.flatMap(p=>m.palettes[p].map(h=>new T.Color('#'+h)))}}
const painted=new T.MeshLambertMaterial({side:T.DoubleSide})
painted.onBeforeCompile=s=>{
 Object.assign(s.uniforms,uniforms)
 s.vertexShader='attribute float pigment, motion; uniform vec3 tones[72]; uniform float time,cloth,fire; varying vec3 paint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 paint=tones[int(pigment+0.5)+24*int(instanceColor.x+0.5)];
 float alive=instanceColor.y;
 float phase=time*2.6+instanceMatrix[3].x;
 if(motion==1.)transformed.z+=alive*cloth*position.x*.118*sin(phase);
 if(motion==3.)transformed.z+=alive*cloth*(1.01-position.y)*.08*sin(phase);
 if(motion==2.){transformed.y+=alive*fire*max(0.,position.y-.14)*.14*sin(phase*4.+position.x*13.);paint*=1.1+alive*fire*.25;}
 if(motion==4.){float h=fract(time*.51+instanceMatrix[3].x*.1);transformed*=1.-.72*h;transformed.y+=h*.25;transformed.x+=h*h*.14;}`)
 s.fragmentShader='varying vec3 paint;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=paint;')
}
function geometry({pos,ink,fx}){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 for(const [name,arr] of [['pigment',ink],['motion',fx]])g.setAttribute(name,new T.Float32BufferAttribute(arr.flatMap(x=>[x,x,x]),1))
 g.computeVertexNormals()
 return g
}
const cache=new Map(),geo=k=>{
 if(!cache.has(k))cache.set(k,geometry(meshes[k]||arch[k]))
 return cache.get(k)
}
const fg=new T.BufferGeometry()
for(const [k,a] of Object.entries({position:figure.pos,color:figure.rgb,normal:figure.normal}))fg.setAttribute(k,new T.Float32BufferAttribute(a,3))
const soldier=new T.Mesh(fg,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
const shadow=new T.MeshBasicMaterial({color:0x42543d,side:T.DoubleSide})
const meadow=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
function field(){
 const parts=[]
 let seed=195
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function add(g,color,x=0,y=0,z=0){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  const c=new T.Color(color).toArray(),a=[]
  for(let i=0;i<g.attributes.position.count;i++)a.push(...c)
  g.setAttribute('color',new T.Float32BufferAttribute(a,3))
  parts.push(g.translate(x,y,z))
 }
 for(const [top,btm,h,y,c] of [[1,.981,.05,-.026,0x68784a],[.981,.942,.073,-.087,0x514436],[.944,.941,.012,-.129,0xba9557],[.94,.91,.04,-.155,0x313937]]){
  add(new T.CylinderGeometry(top,btm,h,64),c,0,y)
 }
 for(let i=0;i<180;i++){
  const a=rand()*6.283,r=.79+.184*rand(),x=Math.sin(a)*r,z=Math.cos(a)*r
  if(i%6===0)add(new T.DodecahedronGeometry(rand()*.032+.012).scale(1.27,.6,1),i%12?0x88856d:0xa39d7f,x,.004,z)
  else for(let j=0;j<3;j++)add(new T.ConeGeometry(.007,.023+.052*rand(),3).rotateZ((j-1)*.45),[0x98a259,0x596e3a,0x829548][i%3],x+.008*j,.011,z)
 }
 for(let i=0;i<125;i++){
  const a=rand()*6.283,r=Math.sqrt(rand())*.96
  add(new T.CircleGeometry(.012+rand()*.046,5).rotateX(-Math.PI/2).scale(1.3,1,.51),i%2?0x707e4e:0x637548,r*Math.cos(a),-.0007+i*.000004,r*Math.sin(a))
 }
 return mergeGeometries(parts)
}
const plinth=field(),ground=new T.PlaneGeometry(400,400).rotateX(-Math.PI/2)
const grass=new T.MeshLambertMaterial({color:0x697a4d})
const wire=new T.LineBasicMaterial({color:0xace9ff}),obstacle=new T.LineBasicMaterial({color:0xffac55})
const edges=new T.EdgesGeometry(new T.BoxGeometry())
const smokeG=new T.IcosahedronGeometry(.035,0)
smokeG.setAttribute('pigment',new T.Float32BufferAttribute(Array(smokeG.attributes.position.count).fill(23),1))
smokeG.setAttribute('motion',new T.Float32BufferAttribute(Array(smokeG.attributes.position.count).fill(4),1))
const initial=()=>({id:ids[0],mode:'Inspect',tier:'high',palette:'vale',bounds:false,shadows:true,fire:true,cloth:true,slope:false,reference:'None',kind:'Tier',thin:false,count:300})
let s=initial(),yaw,pitch,span,aim,width,height,stats,batches=[],placements=[],radius,zoom
const num=n=>String(n).padStart(2,'0')
const button=(parent,label,click)=>{
 const el=document.createElement('button')
 el.textContent=label;el.onclick=click;$(parent).append(el)
 return el
}
function options(id,values){
 for(const value of values){
  const b=button(id,value[0].toUpperCase()+value.slice(1),()=>update({[id]:value},id==='mode'))
  b.dataset.value=value
  if(id==='palette')b.innerHTML='<span>'+[11,13,5].map(i=>'<i style="background:#'+m.palettes[value][i]+'"></i>').join(' ')+'</span>'+b.textContent
 }
}
options('mode',['Inspect','Compare','Stress']);options('tier',tiers);options('palette',pal)
for(const [key,name] of Object.entries({shadows:'Ground shadows',fire:'Flame & smoke',cloth:'Cloth motion',bounds:'Bounds & footprint',slope:'Slope · 5°'})){
 $('toggles').insertAdjacentHTML('beforeend','<label>'+name+'<input type="checkbox" id="'+key+'"></label>')
}
for(const el of document.querySelectorAll('select,input'))el.onchange=()=>update({[el.id]:el.type==='checkbox'?el.checked:el.id==='count'?+el.value:el.value},['reference','kind'].includes(el.id))
// Miniatures use the actual lowest tier, projected into an SVG for the list.
function icon(id){
 const {pos,ink}=meshes[m.assets[id].tiers.low],faces=[],xs=[],ys=[]
 for(let i=0;i<ink.length;i++){
  const pts=[]
  let depth=0
  for(let j=0;j<3;j++){
   const [x,y,z]=pos.slice(i*9+j*3,i*9+j*3+3),u=.866*x-.5*z,w=.25*x-.866*y+.433*z
   depth+=.433*x+.5*y+.75*z;xs.push(u);ys.push(w);pts.push([u,w])
  }
  const [a,b,c]=pts
  if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))faces.push([depth,pts,m.palettes.vale[ink[i]]])
 }
 const extent=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*1.12
 return '<svg aria-hidden="true" viewBox="'+[(Math.max(...xs)+Math.min(...xs)-extent)/2,(Math.max(...ys)+Math.min(...ys)-extent)/2,extent,extent].join(' ')+'">'+faces.sort((a,b)=>a[0]-b[0]).map(([,pts,h])=>'<polygon fill="#'+h+'" stroke="#'+h+'" stroke-width="'+extent/160+'" points="'+pts.join(' ')+'"/>').join('')+'</svg>'
}
const items={}
for(const cat of new Set(ids.map(i=>m.assets[i].category))){
 $('items').insertAdjacentHTML('beforeend','<h3>'+cat+'</h3>')
 for(const id of ids.filter(i=>m.assets[i].category===cat)){
  const b=items[id]=button('items','',()=>{update({id,mode:s.mode==='Stress'?'Inspect':s.mode},true);hide()})
  b.className='item';b.innerHTML=icon(id)+m.assets[id].role+'<span class="num">'+num(ids.indexOf(id)+1)+'</span>'
 }
}
function ui(){
 const a=m.assets[s.id],stress=s.mode==='Stress',compare=s.mode==='Compare'
 for(const el of document.querySelectorAll('select,input')){
  if(el.type==='checkbox')el.checked=s[el.id];else el.value=s[el.id]
 }
 for(const id of ['mode','tier','palette'])for(const el of $(id).children)el.classList.toggle('active',el.dataset.value===s[id])
 for(const id of ids)items[id].classList.toggle('active',!stress&&s.id===id)
 $('test').hidden=!stress;$('comparison').hidden=!compare;$('scale').hidden=s.mode!=='Inspect'
 $('prev').hidden=$('next').hidden=stress
 $('tag').textContent=stress?'Performance survey':a.category+'   /   '+num(ids.indexOf(s.id)+1)+' of 20'
 document.querySelector('h1').textContent=stress?s.count+' placements':a.role
 $('id').textContent=stress?stats.visible+' drawn · '+s.tier+' · '+s.palette:s.id+'  /  '+a.variant
 const key=a.tiers[s.tier],entry=a.geometry[key]
 $('heading').style.background=stress?'#102222d4':''
 $('heading').style.padding=stress?'8px 16px':''
 $('heading').style.width=stress?'max-content':''
 $('heading').style.margin='auto'
 $('heading').style.borderRadius='8px'
 const geom=compare&&s.kind==='Tier'?tiers.map(t=>a.geometry[a.tiers[t]].triangles).join(' / '):entry.triangles
 $('facts').innerHTML=stress?'<b>'+stats.batches+' prop batches</b><br>'+stats.unique+' unique prop meshes<br>1 shared prop material<br>'+stats.visible+' of '+s.count+' visible<br>Fixed 30 × 20 grid':
 '<b>'+(a.passability==='solid'?'Solid':a.functional?'Passable · functional':'Passable')+'</b> &nbsp;·&nbsp; '+(a.mustShow?'Always shown':'Decorative')+'<br>'+a.dimensions.map(x=>x.toFixed(2)).join(' × ')+' tiles<br><code>'+(compare&&s.kind==='Tier'?'low / medium / high':key)+'</code><br>'+geom+' triangles<br>1 material · '+entry.pigments.length+' pigments'+(s.bounds?'<br>Blue · visual bounds'+(a.footprint.length?'<br>Amber · obstacle':''):'')
 $('labels').innerHTML=compare?(s.kind==='Tier'?tiers:s.kind==='Palette'?pal:['A · 0°','B · 145°']).map(x=>'<span>'+x+'</span>').join(''):''
 for(const k of ['tier','palette'])$(k).hidden=compare&&s.kind.toLowerCase()===k
 for(const k of ['tier','palette'])$(k).previousElementSibling.hidden=$(k).hidden
}
function rebuild(){
 for(const o of batches)o.dispose()
 batches=[];world.clear();placements=[]
 world.rotation.z=s.slope?Math.PI/36:0
 const groups=new Map(),stress=s.mode==='Stress',compare=s.mode==='Compare'
 const a=m.assets[s.id],[w,h,d]=a.dimensions
 const ref=stress||compare?'None':s.reference
 radius=Math.max(.49,Math.hypot(w,d)*.71,h*.72,s.id==='capture-standard'?.93:0,ref==='Soldier'?Math.max(.86,Math.hypot(w,d)*.81):ref==='Watchtower'?1.9:0)
 const spread=radius*2.16
 function place(id,x,z,turn,t=s.tier,p=s.palette,scale=1){
  const asset=m.assets[id],key=asset?asset.tiers[t]:id
  const matrix=new T.Matrix4().makeRotationY(turn*Math.PI/180).scale(new T.Vector3(scale,scale,scale)).setPosition(x,0,z)
  if(asset){
   placements.push({id,key,hash:asset.geometry[key].sha256,matrix:matrix.toArray()})
   if(s.bounds){
    const outline=([lo,hi],material)=>{
     const o=new T.LineSegments(edges,material)
     o.scale.fromArray(hi.map((v,k)=>v-lo[k]))
     o.position.fromArray(hi.map((v,k)=>(v+lo[k])/2))
     o.applyMatrix4(matrix);world.add(o)
    }
    outline(asset.geometry[key].bounds,wire)
    for(const [x0,z0,x1,z1] of asset.footprint)outline([[x0,.008,z0],[x1,.034,z1]],obstacle)
   }
  }
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push([matrix,pal.indexOf(p),t==='low'?0:1])
  if(id==='campfire'&&s.fire&&t!=='low'){
   if(!groups.has('smoke'))groups.set('smoke',[])
   groups.get('smoke').push([matrix.clone().setPosition(x,.379,z),0])
  }
 }
 function base(x){
  const o=new T.Mesh(plinth,meadow)
  o.position.x=x;o.scale.setScalar(radius);world.add(o)
 }
 if(stress){
  world.add(new T.Mesh(ground,grass))
  for(let i=0;i<s.count;i++){
   const id=ids[(i*7)%20],j=(i*193+283)%600
   if(s.thin&&!m.assets[id].mustShow&&Math.floor(i/20)%2===0)continue
   place(id,(j%30-14.5)*2.72,(Math.floor(j/30)-9.5)*2.72,(i*137)%360)
  }
 }else if(compare){
  const list=s.kind==='Tier'?tiers:s.kind==='Palette'?pal:[0,145]
  list.forEach((v,i)=>{
   const x=spread*(i-(list.length-1)/2)
   base(x);place(s.id,x,0,typeof v==='number'?v:0,s.kind==='Tier'?v:s.tier,s.kind==='Palette'?v:s.palette)
  })
 }else{
  base(0)
  place(s.id,ref==='None'?0:-radius*.26,0,0)
  if(ref==='Soldier'){
   soldier.position.set(radius*.54,0,0);world.add(soldier)
  }else if(ref==='Watchtower'){
   const offset=radius*.45
   for(const [k,y] of [['tower-foot',0],['tower-floor',1.05],['lookout',1.73]]){
    place(k,offset,0,90,'medium',s.palette,.78)
    groups.get(k)[0][0].setPosition(offset,y*.78,0)
   }
  }
 }
 const k=ref==='Watchtower'?.085:s.id==='capture-standard'&&!stress?.14:.226
 const projection=new T.Matrix4().set(1,k,0,0, 0,0,0,.0002, 0,-k*.79,1,0, 0,0,0,1)
 for(const [key,instances] of groups){
  const g=key==='smoke'?smokeG:geo(key)
  const batch=new T.InstancedMesh(g,painted,instances.length)
  const cast=s.shadows&&key!=='smoke'?new T.InstancedMesh(g,shadow,instances.length):null
  instances.forEach(([mat,index,active=1],i)=>{
   batch.setMatrixAt(i,mat);batch.setColorAt(i,new T.Color(index,active,1))
   if(cast)cast.setMatrixAt(i,projection.clone().multiply(mat))
  })
  for(const o of [batch,cast])if(o){batches.push(o);world.add(o)}
 }
 uniforms.fire.value=+(s.fire)
 uniforms.cloth.value=+(s.cloth)
 stats={visible:placements.length,batches:groups.size-(groups.has('smoke')?1:0),unique:new Set(placements.map(p=>p.key)).size}
}
function frame(){
 const ratio=width/height,compare=s.mode==='Compare',stress=s.mode==='Stress'
 const heightRef=s.reference==='Watchtower'&&!compare?2.15:s.reference==='Soldier'&&!compare?.6:0
 const h=Math.max(m.assets[s.id].dimensions[1],heightRef)
 aim=stress?0:h*.34-radius*.05
 const scale=compare?(s.kind==='Two placements'?4.7:7.1):2.62
 span=stress?Math.max(66,90/ratio):Math.max((1.35*radius+h*.89)*1.58,scale*radius/ratio)
 zoom=1;yaw=compare?.09:stress?0:.58;pitch=stress?1.06:.45
}
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight
 renderer.setSize(width,height,false);frame()
}
function update(patch={},reset=false){
 Object.assign(s,patch);rebuild();if(reset)frame();ui()
}
function draw(t){
 uniforms.time.value=t/1000
 const dist=span*zoom/2
 cam.left=-(cam.right=dist*width/height);cam.bottom=-(cam.top=dist)
 cam.position.set(Math.sin(yaw)*100*Math.cos(pitch),aim+100*Math.sin(pitch),Math.cos(yaw)*100*Math.cos(pitch))
 cam.lookAt(0,aim,0);cam.updateProjectionMatrix()
 renderer.render(scene,cam)
 const r=renderer.info.render
 Object.assign(stats,{calls:r.calls,triangles:r.triangles,geometries:renderer.info.memory.geometries,materials:new Set(world.children.map(o=>o.material)).size})
}
function step(i){
 const id=ids[(ids.indexOf(s.id)+i+ids.length)%ids.length]
 update({id},true);items[id].scrollIntoView({block:'nearest'})
}
function hide(){for(const k of ['library','settings'])$(k).classList.remove('open')}
for(const [a,b] of [['browse','library'],['tune','settings']])$(a).onclick=()=>{
 const show=!$(b).classList.contains('open')
 hide();if(show)$(b).classList.add('open')
}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('reverse').onclick=()=>yaw+=Math.PI
$('reset').onclick=$('closeup').onclick=frame
$('defaults').onclick=()=>update(initial(),true)
$('rts').onclick=()=>{yaw=Math.atan2(16,20);pitch=Math.atan2(17,Math.hypot(16,20));zoom=16.6/span;aim=0}
addEventListener('keydown',e=>{
 if(e.key==='Escape')hide()
 if(e.target.tagName==='SELECT')return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')step(e.key==='ArrowRight'?1:-1)
 if(e.key==='r')frame()
})
const clamp=T.MathUtils.clamp,points=new Map()
function magnify(f){zoom=clamp(zoom*f,.12,24)}
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(e.deltaY*.001))}
canvas.onpointerdown=e=>{hide();canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
canvas.onpointermove=e=>{
 const old=points.get(e.pointerId)
 if(!old)return
 if(points.size===1){yaw-=(e.clientX-old.clientX)*.009;pitch=clamp(pitch+(e.clientY-old.clientY)*.008,.13,1.51)}
 else{
  const other=[...points.values()].find(p=>p.pointerId!==e.pointerId)
  const distance=p=>Math.max(1,Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY))
  magnify(distance(old)/distance(e))
 }
 points.set(e.pointerId,e)
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>points.delete(e.pointerId)
addEventListener('resize',resize)
resize();update({},true);draw(0)
let last=performance.now(),frames=0
const initMs=last-start
function animate(t){
 draw(t);frames++
 if(t-last>680){
  $('stats').textContent=Math.round(frames*1000/(t-last))+' fps · '+stats.calls+' calls · '+stats.triangles.toLocaleString('en-US')+' tris · '+stats.visible+(stats.visible===1?' prop':' props')+' · '+stats.batches+(stats.batches===1?' batch':' batches')
  last=t;frames=0
 }
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
if(location.search.includes('review'))window.lab={
 set(p){update(p,true);draw(0);return {...stats,placements}},
 info(){return {stats,initMs,ratio:renderer.getPixelRatio(),cache:cache.size,placements,mode:s.mode,id:s.id}},
 async sample(ms){
  const tick=()=>new Promise(r=>requestAnimationFrame(r))
  await tick();await tick();await tick()
  let t=await tick(),t0=t,delta=[]
  while(t-t0<ms){const now=await tick();delta.push(now-t);t=now}
  delta.sort((a,b)=>a-b)
  return {...stats,elapsed:t-t0,frames:delta.length,fps:1000*delta.length/(t-t0),p95:delta[Math.ceil(.95*delta.length)-1]}
 }
}
