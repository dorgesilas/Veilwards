const BENCHMARK_BUILD={"commit":"1a921831b31d97bab57a8a6459e53b3774729487","dirty":false};
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
(()=>{'use strict';
// v4.4: BOTH distributions load this same source. Only the entrypoint changes this flag.
const BUILD_MODE=window.VEILWARDS_BUILD_MODE==='solo'?'solo':'online';
const $=id=>document.getElementById(id);
const canvas=$('scene'),fxLayer=$('fxLayer'),fxCtx=fxLayer.getContext('2d'),stage=$('stage'),toastEl=$('toast'),popup=$('formationPopup');
// v3.4.1 hotfix: renamed the crystal's float offset so it no longer collides with the pointer-hover object; ignores invalid mesh transforms.
// v2.9 tower paint pass: rook beacon now uses exactly the same baked matte
// light/shade geometry and materials as painted soldiers, not Lambert lighting.
// Soldier palette, ground, camera, gameplay and sky are unchanged.
const scene=new THREE.Scene();scene.background=new THREE.Color('#273847');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const RENDER_RESOLUTIONS=Object.freeze({
 auto:{label:'Auto',ratio:null},high:{label:'High',ratio:1.6},
 'balanced-high':{label:'Balanced High',ratio:1.4},balanced:{label:'Balanced',ratio:1.2},
 performance:{label:'Performance',ratio:1}
});
const RENDER_RESOLUTION_KEY='veilwards.renderResolution';
function validRenderResolution(mode){return Object.hasOwn(RENDER_RESOLUTIONS,mode);}
function readRenderResolution(){
 try{
  const saved=window.localStorage.getItem(RENDER_RESOLUTION_KEY);
  if(validRenderResolution(saved))return saved;
 }catch{}
 return 'auto';
}
let renderResolutionPreference=readRenderResolution();
function autoRenderPixelRatio(){return Math.min(window.devicePixelRatio||1,1.6);}
function activeRenderResolution(){return benchmarkRun?.renderResolution??renderResolutionPreference;}
function syncWebGLResolution(w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)){
 if(rendererLoss)return;
 const ratio=(RENDER_RESOLUTIONS[activeRenderResolution()].ratio??autoRenderPixelRatio())*
  (benchmarkRun?.renderVariant==='framebuffer-75'?.75:1);
 if(renderer.getPixelRatio()!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))
  renderer.setDrawingBufferSize(w,h,ratio);
}
function addRenderResolutionOptions(select){
 for(const [id,{label,ratio}] of Object.entries(RENDER_RESOLUTIONS))
  select.add(new Option(ratio===null?'Auto':label+' ('+ratio.toFixed(1)+'×)',id));
}
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.NoToneMapping;
// One directional shadow map; BasicShadowMap means hard-edge cast shadows.
// A device-sensitive cap keeps Android memory and fill costs manageable.
const mobileShadowDevice=window.matchMedia('(pointer:coarse)').matches;
let shadowsEnabled=true;
// OPT-02C development rollout: independent, local-only receiver policy.
// This affects rendering, never simulation, networking, or saved game data.
let selectiveShadowReceiversEnabled=true;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.BasicShadowMap;
const camera=new THREE.OrthographicCamera(-10,10,5.8,-5.8,.1,90);
camera.position.set(16,17,20);camera.lookAt(0,0,0);
// Gentle global fill, with ONE clear warm key light from upper-right.
// This makes the shaded parts of ceramic figurines noticeably darker without using glossy surfaces.
const skyFill=new THREE.HemisphereLight(0xfff9eb,0x82978b,.82);scene.add(skyFill);
const coolFill=new THREE.DirectionalLight(0xe6f1ef,.03);coolFill.position.set(-9,8,12);scene.add(coolFill);
const sun=new THREE.DirectionalLight(0xffedcc,1.32);
sun.position.set(9,15,-10);sun.target.position.set(0,0,0);
scene.add(sun);scene.add(sun.target);
sun.castShadow=true;
const shadowSize=mobileShadowDevice?1024:2048;
sun.shadow.mapSize.set(shadowSize,shadowSize);
sun.shadow.camera.left=-17.5;
sun.shadow.camera.right=17.5;
sun.shadow.camera.top=17.5;
sun.shadow.camera.bottom=-17.5;
sun.shadow.camera.near=.5;
sun.shadow.camera.far=65;
sun.shadow.bias=-.00022;
sun.shadow.normalBias=.035;
sun.shadow.radius=0;
// ShadowMaterial is transparent over the painted, unlit colors, not a replacement material.
// This keeps the deliberately authored face palette while allowing geometry to block sunlight.
const shadowInk=new THREE.ShadowMaterial({color:0x13202b,opacity:.48,side:THREE.DoubleSide});
shadowInk.depthWrite=false;
shadowInk.polygonOffset=true;
shadowInk.polygonOffsetFactor=-1;
shadowInk.polygonOffsetUnits=-1;
const shadowReceivers=[];
const dynamicPools=new Map(),paintedSpherePools=new Map();const materialCache=new Map();
let usedPools=new Map();
function materialFor(color,unlit=false){
 const key=color+(unlit?'u':'l');
 if(!materialCache.has(key)){
  // Matte painted ceramics: no metalness, specular shine, or emissive glow.
  const mat=unlit
   ?new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false})
   :new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide});
  materialCache.set(key,mat);
 }
 return materialCache.get(key);
}
// Baked illustration-style sunlight on large box faces: light top, bright left/front,
// softly shaded opposing side. There is no computed cast shadow or black overlay.
const TERRAIN_SHADOW_CASTER_HEIGHT=2.08;
const GROUND_TILE_COLORS=['#3d5a70','#46647a'];
const PAINTED_TERRAIN=new Set([
 ...GROUND_TILE_COLORS,'#6e8290','#607784','#79909d','#527085','#8e9a96','#bdb8a2','#d8d1ae',
 '#9da7a2','#6a8a81','#58786e','#70898a','#c7c2b1','#efe1bc','#ddd4ad','#c6d7ca','#aac6bb'
]);
const facePalette=[1.07,.61,.81,.69,.91,.65]; // illustrated face values: sunny top, dark underside, then four distinct side faces
function paintedBlockMaterial(color){
 // Opaque checkerboard tiles can submit all six faces with one vertex-color material.
 if(GROUND_TILE_COLORS.includes(color))return paintedVertexMaterial(color);
 const key='PAINT:'+color;
 if(!materialCache.has(key)){
  const c=new THREE.Color(color);
  const faces=facePalette.map(f=>{
   const v=c.clone();v.multiplyScalar(f);
   return new THREE.MeshBasicMaterial({color:v,side:THREE.DoubleSide,toneMapped:false});
  });
  materialCache.set(key,faces);
 }
 return materialCache.get(key);
}
function mesh(data){const p=[],n=[];for(const tri of data)for(const [pos,nor] of tri){p.push(...pos);n.push(...nor)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
 geo.computeBoundingSphere();return {geometry:geo,count:p.length/3,tris:data,id:geo.uuid};
}
function face(a,b,c,d,n){return [[[a,n],[b,n],[c,n]],[[a,n],[c,n],[d,n]]]}
const cube=mesh([
 ...face([-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5],[0,1,0]),
 ...face([-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],[-.5,-.5,-.5],[0,-1,0]),
 ...face([-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[0,0,-1]),
 ...face([.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5],[0,0,1]),
 ...face([.5,-.5,-.5],[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5],[1,0,0]),
 ...face([-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.5,-.5],[-.5,.5,.5],[-1,0,0])
]);
const cubeFaceColors=new Float32Array(cube.geometry.getAttribute('position').count*3);
for(const [side,shade] of facePalette.entries()){
 const start=side*6;
 cube.geometry.addGroup(start,6,side);
 cubeFaceColors.fill(shade,start*3,(start+6)*3);
}
cube.geometry.setAttribute('color',new THREE.BufferAttribute(cubeFaceColors,3));
function sphereMesh(){const tris=[],rows=6,cols=10;for(let j=0;j<rows;j++){let a=-Math.PI/2+j*Math.PI/rows,b=-Math.PI/2+(j+1)*Math.PI/rows;for(let i=0;i<cols;i++){let u=i*2*Math.PI/cols,v=(i+1)*2*Math.PI/cols;let at=(w,t)=>[Math.cos(w)*Math.cos(t),Math.sin(w),Math.cos(w)*Math.sin(t)];let a1=at(a,u),a2=at(a,v),b1=at(b,u),b2=at(b,v);tris.push([[a1,a1],[a2,a2],[b2,b2]],[[a1,a1],[b2,b2],[b1,b1]]);}}return mesh(tris)}
const ball=sphereMesh();
function coneMesh(){let t=[],N=8;for(let i=0;i<N;i++){let a=i*Math.PI*2/N,b=(i+1)*Math.PI*2/N;let p=[Math.cos(a)*.5,-.5,Math.sin(a)*.5],q=[Math.cos(b)*.5,-.5,Math.sin(b)*.5],top=[0,.5,0];let n=[(p[0]+q[0]),.4,(p[2]+q[2])];t.push([[p,n],[top,n],[q,n]],[[q,[0,-1,0]],[p,[0,-1,0]],[[0,-.5,0],[0,-1,0]]]);}return mesh(t)}
const cone=coneMesh();
// A true, continuous elongated hexagonal bipyramid, like the iconic Sims plumbob.
// Flat normals make a different hue on each facet; unlike the old cone stack,
// the top and bottom come to proper tips at one shared equator.
function plumbobMesh(){
 const out=[],sides=6,top=[0,.91,0],bottom=[0,-.84,0],r=.43;
 const point=i=>[r*Math.cos((i+.5)*2*Math.PI/sides),0,r*Math.sin((i+.5)*2*Math.PI/sides)];
 function tri(a,b,c){
  const u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=Math.hypot(...n)||1,norm=n.map(x=>x/len);
  out.push([[a,norm],[b,norm],[c,norm]]);
 }
 for(let i=0;i<sides;i++){
  const a=point(i),b=point((i+1)%sides);
  tri(top,b,a);tri(bottom,a,b);
 }
 return mesh(out);
}
const plumbob=plumbobMesh();
// Optional low-cost glow: one radial-gradient sprite, no extra lights or shadow maps.
let crystalGlow=null;
if(THREE.Sprite&&THREE.SpriteMaterial&&THREE.CanvasTexture){
 const c=document.createElement('canvas');c.width=c.height=128;
 const cx=c.getContext('2d'),g=cx.createRadialGradient(64,64,5,64,64,63);
 g.addColorStop(0,'rgba(196,255,226,0.68)');g.addColorStop(.34,'rgba(102,245,180,0.29)');g.addColorStop(1,'rgba(45,229,163,0)');
 cx.fillStyle=g;cx.fillRect(0,0,128,128);
 const tex=new THREE.CanvasTexture(c);tex.needsUpdate=true;
 const mat=new THREE.SpriteMaterial({map:tex,color:0xc1ffe6,transparent:true,opacity:.72,depthWrite:false,depthTest:true});
 crystalGlow=new THREE.Sprite(mat);crystalGlow.renderOrder=4;scene.add(crystalGlow);
}
// Reusable low-triangle-count ceramics: smoothed vertex normals make these look curved rather than faceted.
function lathe(profile,steps=14){
 const tris=[],v=(r,y,t)=>[r*Math.cos(t),y,r*Math.sin(t)];
 // Share a computed normal at each profile ring so neighboring surfaces shade
 // continuously. Number of actual triangles is unchanged from the v0.6 mesh.
 const normals=profile.map(([r,y],j)=>{
  let rx=0,ny=0;
  for(const k of [j-1,j]){
   if(k<0||k>=profile.length-1)continue;
   const [a,ay]=profile[k],[b,by]=profile[k+1];
   const dr=b-a,dy=by-ay,ln=Math.hypot(dr,dy)||1;
   rx+=dy/ln;ny-=dr/ln;
  }
  const ln=Math.hypot(rx,ny)||1;
  return r===0?[0,ny>=0?1:-1]:[rx/ln,ny/ln];
 });
 const normal=(j,t)=>[Math.cos(t)*normals[j][0],normals[j][1],Math.sin(t)*normals[j][0]];
 for(let j=0;j<profile.length-1;j++){
  const [ra,ya]=profile[j],[rb,yb]=profile[j+1];
  for(let i=0;i<steps;i++){
   const a=2*Math.PI*i/steps,b=2*Math.PI*(i+1)/steps;
   const p=v(ra,ya,a),q=v(ra,ya,b),r=v(rb,yb,b),w=v(rb,yb,a);
   const na=normal(j,a),nb=normal(j,b),nc=normal(j+1,b),nd=normal(j+1,a);
   tris.push([[p,na],[q,nb],[r,nc]],[[p,na],[r,nc],[w,nd]]);
  }
 }
 return mesh(tris);
}
// Smooth faceless blank head, tapered chess-piece robe, and the historically
// recognisable wide-brim kettle/sallet-inspired helmet. Profiles are local units.
const ceramicBody=lathe([[.188,.035],[.190,.06],[.175,.17],[.154,.36],[.121,.58],[.106,.66]],14);
const ceramicHeroCape=lathe([[.222,.055],[.218,.09],[.205,.24],[.183,.47],[.162,.64],[.105,.73]],14);
const ceramicShoulder=lathe([[.153,.57],[.184,.60],[.185,.64],[.154,.715],[.118,.737],[.107,.75]],14);
const ceramicHead=lathe([[.075,.716],[.112,.75],[.139,.831],[.126,.898],[.090,.951],[0,.97]],16);
const ceramicHat=lathe([[.143,.893],[.212,.901],[.242,.918],[.238,.934],[.178,.950],[.166,.978],[.153,1.046],[.108,1.111],[0,1.137]],18);
const ceramicSkirtBand=lathe([[.191,.065],[.195,.068],[.195,.082],[.185,.088]],14);
const ceramicGrip=lathe([[.075,.05],[.072,.12],[.072,.26],[.076,.35]],12);
const spearTip=lathe([[.046,0],[.049,.035],[.065,.06],[.068,.10],[.026,.13],[0,.33]],12);
const swordBlade=lathe([[0,0],[.038,.085],[.042,.45],[.045,.53]],8);
const ceramicRidge=lathe([[0,.0],[.025,.025],[.019,.08],[0,.10]],12);
// Crisp, stylized mesh silhouettes: no shadow textures, no soft filtering or extra WebGL passes.
function flatPolygon(points){const tris=[],normal=[0,1,0],v=([x,z])=>[x,0,z];
 for(let i=1;i<points.length-1;i++)tris.push([[v(points[0]),normal],[v(points[i]),normal],[v(points[i+1]),normal]]);
 return mesh(tris);
}
function diskMesh(n=16){const points=[];for(let i=0;i<n;i++){let a=i*2*Math.PI/n;points.push([Math.cos(a),Math.sin(a)])}return flatPolygon(points)}
const shadowDisk=diskMesh(14);
// Faceted directional tail, aligned with the sun; inspired by flat graphic illustration.
const shadowWedge=flatPolygon([[-.20,-.11],[-.14,-.23],[.44,-.70],[.64,-.63],[.60,-.45],[.19,.13],[.00,.18]]);
const shadowStrip=flatPolygon([[-.08,-.03],[.42,-.03],[.56,.0],[.42,.03],[-.08,.03]]);
const rookBody=lathe([[.36,0],[.40,.045],[.41,.12],[.32,.18],[.255,.30],[.245,.64],[.31,.73],[.35,.795],[.35,.85]],16);
const rookLip=lathe([[.39,.76],[.43,.785],[.43,.84],[.37,.875]],16);
const rookTop=lathe([[.0,.815],[.35,.815],[.35,.84],[.0,.84]],16);
// Bow is one low-poly curved branch, not the previous line of disconnected little spheres.
function curveTube(points,r=.026,sides=7){const tris=[];
 const ring=(i)=>{let p=points[i],before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];let dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;let nx=-dy/len,ny=dx/len;return Array.from({length:sides},(_,j)=>{let a=2*Math.PI*j/sides;return [p[0]+r*nx*Math.cos(a),p[1]+r*ny*Math.cos(a),r*Math.sin(a)]})};
 const rings=points.map((_,i)=>ring(i));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides,a=rings[i][j],b=rings[i][k],c=rings[i+1][k],d=rings[i+1][j];let n=[a[0]-points[i][0],a[1]-points[i][1],a[2]],m=[b[0]-points[i][0],b[1]-points[i][1],b[2]];tris.push([[a,n],[b,m],[c,m]],[[a,n],[c,m],[d,n]])}
 return mesh(tris);
}
const curvedBow=curveTube([[-.04,.50],[.055,.63],[.15,.80],[.19,.99],[.15,1.16],[.055,1.33],[-.04,1.45]],.033,7);
// A simple crescent ribbon, not physically simulated, used for the sword slash.
function makeSlash(){const p=[[-.38,.08],[-.32,.28],[-.18,.51],[.08,.66],[.32,.58],[.42,.38]],w=.075,tris=[];
 for(let i=0;i<p.length-1;i++){let a=[p[i][0],p[i][1]-w/2,.02],b=[p[i][0],p[i][1]+w/2,.02],c=[p[i+1][0],p[i+1][1]+w/2,.02],d=[p[i+1][0],p[i+1][1]-w/2,.02];const n=[0,0,1];tris.push([[a,n],[b,n],[c,n]],[[a,n],[c,n],[d,n]])}
 return mesh(tris);
}
const slashArc=makeSlash();

const ALLY_COLORS=['#466cff','#e52c48','#9be83a','#e638d0']; // cobalt, crimson, lime, magenta
const ALLY_SHADE='#314c73'; // blue-gray tritone shadow, ~50% influence
const colors={ground:'#82b38c',vanguard:'#e97060',lancer:'#3eb6bc',archer:'#edb34b',healer:'#b184df',enemy:'#d64c64',brute:'#b93f5e',swift:'#ee806e'};
function rgb(s){return [parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255]}
function blendHex(base,accent,amount){const a=rgb(base),b=rgb(accent);return '#'+a.map((v,i)=>Math.round((v*(1-amount)+b[i]*amount)*255).toString(16).padStart(2,'0')).join('')}
function otherAllyColor(owner){
 // Never alter simulation data. The same squad renders with the owner's normal
 // class colors on their device, and a team tritone on every OTHER device.
 return owner!==net.slot?ALLY_COLORS[owner%ALLY_COLORS.length]:null;
}
const teamTintCache=new Map();
function teamTint(source,teamColor,cloth=false){
 if(!teamColor)return source;
 // Cache every color/palette combination: hundreds of meshes on mobile must
 // NOT re-run expensive per-component hex blending each animation frame.
 const key=source+'|'+teamColor+'|'+(cloth?1:0);
 if(teamTintCache.has(key))return teamTintCache.get(key);
 // Main cloth clearly follows the owner color; every other piece gets a
 // half-opacity blue/cool overlay, retaining head/weapon material definition.
 const base=blendHex(source,teamColor,cloth?.98:.62);
 const value=blendHex(base,ALLY_SHADE,cloth?.43:.49);
 teamTintCache.set(key,value);return value;
}
const tintCache=new Map();function tint(s){if(!tintCache.has(s))tintCache.set(s,rgb(s));return tintCache.get(s)}
// Units now use the SAME material family as our illustrated terrain: MeshBasicMaterial.
// Light/shade bands are baked into mesh vertex colors, using the fixed scene sun.
// Geometry variants are shared across ALL troops by shape and facing bucket.
// No additional lights, shader patches, textures, or per-frame geometry updates needed.
const paintedVertexMaterialCache=new Map();
const paintedUnitGeometryCache=new Map();
const paintedUnitSun=new THREE.Vector3(9,15,-10).normalize();
const PAINT_DIRECTIONS=16;
function paintedVertexMaterial(color){
 let mat=paintedVertexMaterialCache.get(color);
 if(!mat){
  mat=new THREE.MeshBasicMaterial({color,vertexColors:true,side:THREE.DoubleSide,toneMapped:false});
  paintedVertexMaterialCache.set(color,mat);
 }
 return mat;
}
function paintedUnitGeometry(shape,rotation){
 const bucket=((Math.round(rotation*PAINT_DIRECTIONS/(Math.PI*2))%PAINT_DIRECTIONS)+PAINT_DIRECTIONS)%PAINT_DIRECTIONS;
 const key=shape.id+':'+bucket;
 let geo=paintedUnitGeometryCache.get(key);
 if(geo)return geo;
 geo=shape.geometry.clone();
 const normals=geo.getAttribute('normal');
 const vertexColors=new Float32Array(normals.count*3);
 const angle=bucket*Math.PI*2/PAINT_DIRECTIONS,cs=Math.cos(angle),sn=Math.sin(angle);
 for(let i=0;i<normals.count;i++){
  const nx=normals.getX(i),ny=normals.getY(i),nz=normals.getZ(i);
  const worldX=cs*nx+sn*nz, worldZ=-sn*nx+cs*nz;
  const sunFacing=worldX*paintedUnitSun.x+ny*paintedUnitSun.y+worldZ*paintedUnitSun.z;
  // Shared illustrated light vocabulary: distinct light/mid/shaded bands,
  // but never crush an entire character into v2.7's darker Lambert lighting.
  const paint=sunFacing>.50?1.00:sunFacing>.10?.92:sunFacing>-.36?.83:.75;
  vertexColors[i*3]=paint;
  vertexColors[i*3+1]=paint;
  vertexColors[i*3+2]=paint;
 }
 geo.setAttribute('color',new THREE.BufferAttribute(vertexColors,3));
 shape.onPaintedGeometry?.(geo);
 paintedUnitGeometryCache.set(key,geo);
 return geo;
}

// Sphere Fast packs the parts emitted this frame into one batch per baked facing.
// No slot belongs to a unit beyond the frame that wrote it.
const figureSphereBatches=new Map();
const figureSilhouetteBatches=new Map();
const appearanceEquipmentBatches=new Map();
const figureSilhouetteShapes=new Set([ceramicBody,ceramicHead,ceramicHat,ceramicHeroCape]);
let instanceFigureSilhouettes=false,figureSilhouetteInstancingEnabled=true;
const figureSilhouetteFrame={instances:0,batches:0,capacity:0,uploadBytes:0};
const figureSphereMatrix=new THREE.Matrix4(),figureSphereRotation=new THREE.Quaternion();
const figurePartEuler=new THREE.Euler(0,0,0,'YXZ');
const figureSpherePosition=new THREE.Vector3(),figureSphereScale=new THREE.Vector3();
let instanceFigureSpheres=false,figureSphereInstanceCapacity=0;
function growPaintedFigureBatch(geometry,previous,name){
 const capacity=previous?previous.instanceMatrix.count*2:32;
 const batch=new THREE.InstancedMesh(geometry,paintedVertexMaterial('#ffffff'),capacity);
 batch.name=name;
 // Match the individual meshes in both the camera and light views.
 batch.frustumCulled=false;
 batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  .setUsage(THREE.DynamicDrawUsage);
 batch.count=previous?.count??0;
 if(previous){
  batch.instanceMatrix.array.set(previous.instanceMatrix.array);
  batch.instanceColor.array.set(previous.instanceColor.array);
  scene.remove(previous);
  previous.dispose(); // Release the instance buffers, keeping the shared geometry and material.
 }
 scene.add(batch);
 return batch;
}
function writePaintedFigureInstance(batch,x,y,z,sx,sy,sz,linearColor,rot,pitch,roll){
 const index=batch.count++;
 if(pitch||roll)figureSphereRotation.setFromEuler(figurePartEuler.set(pitch,rot,roll));
 else figureSphereRotation.set(0,Math.sin(rot*.5),0,Math.cos(rot*.5));
 figureSphereMatrix.compose(figureSpherePosition.set(x,y,z),figureSphereRotation,figureSphereScale.set(sx,sy,sz));
 batch.setMatrixAt(index,figureSphereMatrix);
 batch.setColorAt(index,linearColor);
}
function drawFigureSphereInstance(x,y,z,sx,sy,sz,linearColor,rot,pitch=0,roll=0){
 const geometry=paintedUnitGeometry(ball,rot);
 let batch=figureSphereBatches.get(geometry);
 if(!batch||batch.count===batch.instanceMatrix.count){
  const previous=batch;
  batch=growPaintedFigureBatch(geometry,previous,'Figure sphere instances');
  figureSphereInstanceCapacity+=batch.instanceMatrix.count-(previous?.instanceMatrix.count??0);
  figureSphereBatches.set(geometry,batch);
 }
 writePaintedFigureInstance(batch,x,y,z,sx,sy,sz,linearColor,rot,pitch,roll);
}
// The caller supplies the final appearance. A batch is keyed by baked geometry;
// all eligible parts use the same opaque painted material and caster policy.
function drawFigureSilhouetteInstance(shape,x,y,z,sx,sy,sz,linearColor,rot,pitch=0,roll=0){
 const geometry=paintedUnitGeometry(shape,rot);
 let batch=figureSilhouetteBatches.get(geometry);
 if(!batch||batch.count===batch.instanceMatrix.count){
  batch=growPaintedFigureBatch(geometry,batch,'Figure silhouette instances');
  batch.userData.silhouetteShape=shape;
  batch.userData.allocateInstanceBuffers=true;
  figureSilhouetteBatches.set(geometry,batch);
 }
 writePaintedFigureInstance(batch,x,y,z,sx,sy,sz,linearColor,rot,pitch,roll);
}
function drawAppearanceEquipmentInstance(shape,x,y,z,sx,sy,sz,linearColor,rot,pitch=0,roll=0){
 const geometry=paintedUnitGeometry(shape,rot);
 let batch=appearanceEquipmentBatches.get(geometry);
 if(!batch||batch.count===batch.instanceMatrix.count){
  batch=growPaintedFigureBatch(geometry,batch,'Appearance equipment instances');
  appearanceEquipmentBatches.set(geometry,batch);
 }
 writePaintedFigureInstance(batch,x,y,z,sx,sy,sz,linearColor,rot,pitch,roll);
}
function finishAppearanceEquipment(){
 for(const [geometry,batch] of appearanceEquipmentBatches){
  if(!batch.count){scene.remove(batch);batch.dispose();appearanceEquipmentBatches.delete(geometry);continue;}
  batch.visible=true;
  uploadFigureSphereAttribute(batch.instanceMatrix,batch.count);
  uploadFigureSphereAttribute(batch.instanceColor,batch.count);
 }
}
function finishFigureSilhouettes(){
 const metrics=figureSilhouetteFrame;
 metrics.instances=metrics.batches=metrics.capacity=metrics.uploadBytes=0;
 for(const batch of figureSilhouetteBatches.values()){
  const count=batch.count;
  batch.visible=count>0;
  batch.castShadow=batch.visible&&shadowsEnabled;
  metrics.capacity+=batch.instanceMatrix.count;
  if(!count)continue;
  metrics.instances+=count;
  metrics.batches++;
  // Three.js allocates the full buffer on first use and updates the active
  // range on subsequent renders. Matrix and RGB are both Float32 attributes.
  metrics.uploadBytes+=(batch.userData.allocateInstanceBuffers?batch.instanceMatrix.count:count)*19*4;
  batch.userData.allocateInstanceBuffers=false;
  uploadFigureSphereAttribute(batch.instanceMatrix,count);
  uploadFigureSphereAttribute(batch.instanceColor,count);
 }
 if(!metrics.instances&&figureSilhouetteBatches.size){
  for(const batch of figureSilhouetteBatches.values()){
   scene.remove(batch);batch.dispose();
  }
  figureSilhouetteBatches.clear();
  metrics.capacity=0;
 }
}
function uploadFigureSphereAttribute(attribute,count){
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(0,count*attribute.itemSize);
 attribute.needsUpdate=true;
}

// Selection is rendered as a true SCREEN-SPACE silhouette border, not as
// enlarged luminous geometry. Selected figure parts are drawn into a separate
// transparent mask, then an edge-only shader composites outside that mask.
// The ordinary painted figure is NEVER recolored or enlarged by selection.
// This pass runs only while a locally owned, living squad is selected.
const selectedOutlineMaskScene=new THREE.Scene();
const selectedOutlineMaskMaterial=new THREE.MeshBasicMaterial({
 color:0xffffff,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false
});
const selectedOutlineMaskMeshes=[];
let selectedOutlineParts=0;
let selectedOutlineColor='#a9e7f1';
const selectedOutlineMaskTarget=new THREE.WebGLRenderTarget(1,1,{
 format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,
 depthBuffer:true,stencilBuffer:false
});
selectedOutlineMaskTarget.texture.generateMipmaps=false;
const selectedOutlineScreenScene=new THREE.Scene();
const selectedOutlineScreenCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const selectedOutlineMaterial=new THREE.ShaderMaterial({
 uniforms:{
  uMask:{value:selectedOutlineMaskTarget.texture},
  uTexel:{value:new THREE.Vector2(1,1)},
  uColor:{value:new THREE.Color(selectedOutlineColor)}
 },
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
 fragmentShader:`
  uniform sampler2D uMask;
  uniform vec2 uTexel;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main(){
   float inside=texture2D(uMask,vUv).a;
   // Eight neighbours merge all body/head/hat meshes into ONE exterior edge.
   // Discard the interior: selected characters retain their exact painted colors.
   float nearMask=0.0;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    if(x==0&&y==0)continue;
    nearMask=max(nearMask,texture2D(uMask,vUv+vec2(float(x),float(y))*uTexel*1.35).a);
   }
   float outside=(1.0-smoothstep(0.06,0.4,inside))*smoothstep(0.08,0.7,nearMask);
   if(outside<0.01)discard;
   gl_FragColor=vec4(uColor,0.88*outside);
   #include <colorspace_fragment>
  }
 `,
 transparent:true,depthTest:false,depthWrite:false,toneMapped:false
});
const selectedOutlineScreenQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),selectedOutlineMaterial);
selectedOutlineScreenQuad.frustumCulled=false;
selectedOutlineScreenScene.add(selectedOutlineScreenQuad);
const selectedOutlineDrawSize=new THREE.Vector2();
// Three r180 creates new GPU managers on restoration. Dispose their old
// registrations while the lost generation still owns them. These objects
// keep their CPU data and their existing scene/cache owners for lazy upload.
function releaseLostRenderResources(){
 const geometries=new Set(paintedUnitGeometryCache.values());
 const materials=new Set(paintedVertexMaterialCache.values());
 const instances=new Set();
 function collectMaterials(value){
  if(Array.isArray(value))for(const material of value)materials.add(material);
  else if(value)materials.add(value);
 }
 for(const material of materialCache.values())collectMaterials(material);
 function collect(obj){
  if(obj.geometry)geometries.add(obj.geometry);
  if(obj.isInstancedMesh)instances.add(obj);
  collectMaterials(obj.material);
  collectMaterials(obj.userData.baseMaterial);
  collectMaterials(obj.userData.fadeMaterials);
 }
 scene.traverse(collect);
 selectedOutlineMaskScene.traverse(collect);
 selectedOutlineScreenScene.traverse(collect);
 for(const instance of instances)instance.dispose();
 for(const geometry of geometries)geometry.dispose();
 const textures=new Set();
 for(const material of materials){
  if(material.map)textures.add(material.map);
  material.dispose();
 }
 for(const texture of textures)texture.dispose();
 sun.shadow.dispose();
 selectedOutlineMaskTarget.dispose();
 for(const batch of figureSilhouetteBatches.values())batch.userData.allocateInstanceBuffers=true;
}
function resetSelectedOutline(){selectedOutlineParts=0}
function addSelectedOutlinePart(shape,x,y,z,sx,sy,sz,rot,pitch=0,roll=0){
 if(![x,y,z,sx,sy,sz,rot,pitch,roll].every(Number.isFinite))return;
 let obj=selectedOutlineMaskMeshes[selectedOutlineParts];
 if(!obj){
  obj=new THREE.Mesh(shape.geometry,selectedOutlineMaskMaterial);
  obj.frustumCulled=false;
  obj.castShadow=false;obj.receiveShadow=false;
  selectedOutlineMaskScene.add(obj);selectedOutlineMaskMeshes.push(obj);
 }
 obj.geometry=shape.geometry;obj.position.set(x,y,z);obj.rotation.set(pitch,rot,roll,'YXZ');
 obj.scale.set(sx,sy,sz);obj.visible=true;selectedOutlineParts++;
}
const outlineRestoreColor=new THREE.Color();
const outlineMaskState={target:null,face:0,level:0,color:new THREE.Color(),alpha:0,autoClear:true};
const outlineCompositeState={autoClear:true};
function restoreOutlineRendererState(){
 const saved=outlineRestorePending;
 if(!saved)return;
 if('target' in saved){
  try{
   try{renderer.setRenderTarget(saved.target,saved.face,saved.level);}
   finally{renderer.setClearColor(saved.color,saved.alpha);}
  }finally{if(renderer.autoClear!==saved.autoClear)renderer.autoClear=saved.autoClear;}
  if(renderer.getRenderTarget()!==saved.target||renderer.getActiveCubeFace()!==saved.face||
    renderer.getActiveMipmapLevel()!==saved.level||renderer.getClearAlpha()!==saved.alpha||
    !renderer.getClearColor(outlineRestoreColor).equals(saved.color))
   throw Error('The outline mask left unexpected render target or clear state.');
 }else renderer.autoClear=saved.autoClear;
 if(renderer.autoClear!==saved.autoClear)throw Error('The outline left unexpected auto-clear state.');
 outlineRestorePending=null;outlineRestoreError=null;
}
function finishOutlinePass(failed){
 try{restoreOutlineRendererState();}
 catch(error){
  outlineRestoreError=error;
  if(!failed)throw error;
 }
}
function renderSelectedOutline(capture=null){
 if(!selectedOutlineParts)return;
 framePhase='outline-mask';
 for(let i=selectedOutlineParts;i<selectedOutlineMaskMeshes.length;i++)selectedOutlineMaskMeshes[i].visible=false;
 renderer.getDrawingBufferSize(selectedOutlineDrawSize);
 // Half/three-quarter resolution is sufficient for a 1-2 screen-pixel stroke;
 // avoid an additional full-resolution fill pass on Android devices.
 const ratio=mobileShadowDevice?.7:.85;
 const width=Math.max(1,Math.ceil(selectedOutlineDrawSize.x*ratio));
 const height=Math.max(1,Math.ceil(selectedOutlineDrawSize.y*ratio));
 if(selectedOutlineMaskTarget.width!==width||selectedOutlineMaskTarget.height!==height)
  selectedOutlineMaskTarget.setSize(width,height);
 // Keep the sampling radius in the same CSS-space units as Auto while
 // resizing the mask with the WebGL buffer.
 const autoRatio=autoRenderPixelRatio();
 const strokeWidth=Math.max(1,Math.ceil(Math.floor(canvas.clientWidth*autoRatio)*ratio));
 const strokeHeight=Math.max(1,Math.ceil(Math.floor(canvas.clientHeight*autoRatio)*ratio));
 selectedOutlineMaterial.uniforms.uTexel.value.set(1/strokeWidth,1/strokeHeight);
 selectedOutlineMaterial.uniforms.uColor.value.set(selectedOutlineColor);
 outlineMaskState.target=renderer.getRenderTarget();
 outlineMaskState.face=renderer.getActiveCubeFace();
 outlineMaskState.level=renderer.getActiveMipmapLevel();
 renderer.getClearColor(outlineMaskState.color);
 outlineMaskState.alpha=renderer.getClearAlpha();
 outlineMaskState.autoClear=renderer.autoClear;
 outlineRestorePending=outlineMaskState;
 let failed=false;
 try{
  renderer.setRenderTarget(selectedOutlineMaskTarget);
  renderer.setClearColor(0x000000,0);
  renderer.clear(true,true,true);
  const maskBefore=capture?renderer.info.render.calls:0;
  renderer.render(selectedOutlineMaskScene,camera);
  if(capture)capture.stat('outlineMaskCalls',renderer.info.render.calls-maskBefore);
 }catch(error){failed=true;throw error;}
 finally{finishOutlinePass(failed);}
 if(net.frameRecovery)framePresentationPassed('outline-mask');
 framePhase='outline-composite';
 outlineCompositeState.autoClear=renderer.autoClear;outlineRestorePending=outlineCompositeState;
 try{
  renderer.autoClear=false; // composite the border; do not clear the gameplay image
  const compositeBefore=capture?renderer.info.render.calls:0;
  renderer.render(selectedOutlineScreenScene,selectedOutlineScreenCamera);
  if(capture)capture.stat('outlineCompositeCalls',renderer.info.render.calls-compositeBefore);
 }catch(error){
  failed=true;outlineRestorePending=outlineMaskState;
  throw error;
 }
 finally{finishOutlinePass(failed);}
 if(net.frameRecovery)framePresentationPassed('outline-composite');
}
function draw(shape,x,y,z,sx,sy,sz,color,rot=0,paintUnit=false,opacity=1,pitch=0,roll=0){
 // Reject invalid transforms before they reach Three.js or the shadow map.
 if(![x,y,z,sx,sy,sz,rot,pitch,roll].every(Number.isFinite))return;
 const slot=typeof color==='object'?color:null;
 const matte=paintUnit==='matte';
 if(shape===ball&&paintUnit===true&&instanceFigureSpheres&&opacity>=.995&&sx>0&&sy>0&&sz>0){
  drawFigureSphereInstance(x,y,z,sx,sy,sz,slot?.painted.color??paintedVertexMaterial(color).color,rot,pitch,roll);
  return;
 }
 if(shape.appearanceEquipment&&paintUnit===true&&instanceFigureSilhouettes&&opacity>=.995&&sx>0&&sy>0&&sz>0){
  drawAppearanceEquipmentInstance(shape,x,y,z,sx,sy,sz,slot?.painted.color??paintedVertexMaterial(color).color,rot,pitch,roll);
  return;
 }
 const soldierPart=paintUnit&&figureSilhouetteShapes.has(shape);
 // Material modes other than the existing baked paint, and transforms that
 // cannot be instanced with the original face orientation, stay pooled.
 if(soldierPart&&paintUnit===true&&instanceFigureSilhouettes&&opacity>=.995&&sx>0&&sy>0&&sz>0){
  drawFigureSilhouetteInstance(shape,x,y,z,sx,sy,sz,slot?.painted.color??paintedVertexMaterial(color).color,rot,pitch,roll);
  return;
 }
 const isSeam=color==='#fff0b1';
 const isEffect=shape===shadowDisk||shape===shadowWedge||shape===shadowStrip||shape===slashArc;
 const unlit=isSeam||isEffect;
 const key=shape.id+'|'+(slot?.key??color)+'|'+(matte?'matte':paintUnit?'painted':unlit?'u':'l');
 let pool=dynamicPools.get(key);
 if(!pool){
  pool=[];dynamicPools.set(key,pool);
  if(shape===ball&&paintUnit&&!matte)paintedSpherePools.set(key,pool);
 }
 const index=usedPools.get(key)||0;let obj=pool[index];
 const paintedBox=shape===cube&&PAINTED_TERRAIN.has(color);
 if(!obj){
  const mat=matte?(slot?.matte??materialFor(color)):paintUnit?(slot?.painted??paintedVertexMaterial(color)):paintedBox?paintedBlockMaterial(color):materialFor(color,unlit);
  obj=new THREE.Mesh(paintUnit&&!matte?paintedUnitGeometry(shape,rot):shape.geometry,mat);
  obj.frustumCulled=false;obj.userData.baseMaterial=mat;scene.add(obj);pool.push(obj);
 }
 if(paintUnit&&!matte)obj.geometry=paintedUnitGeometry(shape,rot);
 usedPools.set(key,index+1);obj.visible=true;obj.position.set(x,y,z);obj.rotation.set(pitch,rot,roll,'YXZ');obj.scale.set(sx,sy,sz);
 // Camera-only occlusion fades on individual terrain objects. Never mutate
 // the globally shared painted materials (other walls would fade too).
 if(opacity<.995){
  if(!obj.userData.fadeMaterials){
   const clone=m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;return c};
   const base=obj.userData.baseMaterial;
   obj.userData.fadeMaterials=Array.isArray(base)?base.map(clone):clone(base);
  }
  obj.material=obj.userData.fadeMaterials;
  for(const mat of (Array.isArray(obj.material)?obj.material:[obj.material]))mat.opacity=opacity;
 }else obj.material=obj.userData.baseMaterial;
 // v4.33: keep the silhouette from the ceramic body/hat/cape in the depth
 // pass, but avoid a second draw for every tiny shoulder, tip, blade and bow.
 // The actual visible 3D parts and animations are COMPLETELY unchanged.
 const tallBlock=paintedBox&&sy>TERRAIN_SHADOW_CASTER_HEIGHT;
 const towerPart=shape===rookBody||shape===rookLip||shape===rookTop||shape===cone||shape===ball;
 obj.castShadow=shadowsEnabled&&(tallBlock||towerPart||soldierPart);
 obj.receiveShadow=false; // The illustrated material is deliberately unlit.
 // Overlay the SAME geometry with Three.js's transparent ShadowMaterial.
 // It receives real cast shadows while leaving the custom baked color bands intact.
 const canReceive=paintedBox||towerPart;
 if(canReceive){
  let receiver=obj.userData.shadowReceiver;
  if(!receiver){
   receiver=new THREE.Mesh(obj.geometry,shadowInk);
   receiver.castShadow=false;receiver.receiveShadow=true;
   receiver.renderOrder=6;
   receiver.frustumCulled=false;
   obj.add(receiver);
   obj.userData.shadowReceiver=receiver;
   shadowReceivers.push(receiver);
  }
  if(receiver.geometry!==obj.geometry)receiver.geometry=obj.geometry;
  receiver.visible=shadowsEnabled&&opacity>=.995;
 }else if(obj.userData.shadowReceiver){obj.userData.shadowReceiver.visible=false;}

}
function startDraw(useFigureSphereInstances,useFigureSilhouetteInstances=false){
 usedPools.clear();
 instanceFigureSpheres=useFigureSphereInstances;
 instanceFigureSilhouettes=useFigureSilhouetteInstances;
 for(const batch of figureSphereBatches.values())batch.count=0;
 for(const batch of figureSilhouetteBatches.values())batch.count=0;
 for(const batch of appearanceEquipmentBatches.values())batch.count=0;
}
function finishDraw(){
 for(const [key,pool] of dynamicPools){
  const n=usedPools.get(key)||0;
  for(let i=n;i<pool.length;i++)pool[i].visible=false;
 }
 let sphereInstances=0;
 for(const batch of figureSphereBatches.values()){
  const count=batch.count;
  batch.visible=count>0;
  batch.castShadow=batch.visible&&shadowsEnabled;
  if(!count)continue;
  sphereInstances+=count;
  uploadFigureSphereAttribute(batch.instanceMatrix,count);
  uploadFigureSphereAttribute(batch.instanceColor,count);
 }
 finishFigureSilhouettes();
 finishAppearanceEquipment();
 return sphereInstances;
}
// v4.13 map: wider authored arena; preserve the original central obstacle pattern
// while adding navigable outer approaches. Shared grid data is host-authoritative.
const W=19,H=15,MAP_CENTER={x:(W-1)/2,z:(H-1)/2};
const CRYSTAL_TILE={x:MAP_CENTER.x,z:MAP_CENTER.z};
const INNER_OBSTACLES=['2,2','2,3','3,2','9,1','10,1','10,2','1,7','2,7','9,7','10,7','8,8','4,1','5,1','11,5'];
const OUTER_OBSTACLES=['1,2','2,2','16,2','17,3','1,11','2,12','16,11','17,12','7,1','12,13','1,6','17,8'];
const obstacles=new Set([...INNER_OBSTACLES.map(s=>{const [x,z]=s.split(',').map(Number);return `${x+3},${z+2}`;}),...OUTER_OBSTACLES]);

const heights=Array.from({length:H},(_,j)=>Array.from({length:W},(_,i)=>{if(obstacles.has(`${i},${j}`))return 1.25+((i+j)%3)*.38;return ((i*19+j*13)%11<3)? .34:((i*7+j*3)%19===0?.58:0)}));
// Training Ground overrides ONLY the presentation/navigation terrain. The normal map
// remains unchanged and instantly returns when a regular run begins.
function isTrainingGround(){return !!state?.training;}
function isFlatBattlefield(){return isTrainingGround()||state?.phase==='showcase'&&state.flatTerrain;}
const terrain=(x,z)=>isFlatBattlefield()?0:heights[Math.max(0,Math.min(H-1,Math.round(z)))][Math.max(0,Math.min(W-1,Math.round(x)))];
const blocked=(x,z)=>x<0||z<0||x>=W||z>=H||(!isFlatBattlefield()&&obstacles.has(`${x},${z}`));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const form={
 shield:{name:'Shieldwall',damage:.76,damageReduction:.30,speed:.82},
 balanced:{name:'Balanced',damage:1,speed:1},
 spear:{name:'Spearhead',damage:1.32,vulnerability:.45,speed:1.25}
};
// March speeds intentionally differ from instant v4.6 movement.  Keep the preexisting
// unit.speed and formation modifiers so upgrades and aggressive builds still matter.
// Turns happen on the HOST; formation member transitions are lightweight rendering.
const MARCH_PROFILES={
 hero:{pace:.65,accel:3.0,brake:5.4,turn:.43},
 regiment:{pace:.58,accel:2.6,brake:5.0,turn:.52},
 lone:{pace:.84,accel:4.8,brake:6.5,turn:.29}
};
// Enemies should obey the same visible march rules, but their profiles retain
// role-specific identities. Base speed is still data-driven in spawn().
const ENEMY_MARCH_PROFILES={
 grunt:{pace:.86,accel:3.15,brake:5.1,turn:.30},
 brute:{pace:.86,accel:2.25,brake:4.5,turn:.39},
 swift:{pace:.91,accel:5.5,brake:7.2,turn:.18}
};
function enemyMarchProfile(e){return ENEMY_MARCH_PROFILES[e.kind]||ENEMY_MARCH_PROFILES.grunt}
function enemyMarchMaxSpeed(e){return Math.max(.18,(e.speed||1)*enemyMarchProfile(e).pace*(e.branSlowed?.35:e.intimidated?.5:1))}
function marchProfile(s){return MARCH_PROFILES[s.archetype]||MARCH_PROFILES.hero}
function marchMaxSpeed(s){
 const p=marchProfile(s),horse=s.type==='knight'?1.7:1;
 const training=s.archetype==='lone'&&upgradeLevel(s.owner,'lone-movement-training')>0?1.10:1;
 return Math.max(.2,(s.speed||1)*p.pace*horse*(form[s.formation]?.speed||1)*training);
}

// Offense shares are distinct from the Batch 2A HP allocation.
const COMBAT_ATK_PROFILE=Object.freeze({warbandHero:.60,warbandSoldier:.10,warbandMaxSoldiers:4,regimentMaxModels:5});
function compensateAlliedBaseATK(atk,oldInterval){return oldInterval>0&&oldInterval<2?atk*2/oldInterval:atk;}
const specs=[
{id:0,name:'Bran',type:'vanguard',role:'AoE melee',hp:185,damage:compensateAlliedBaseATK(19,1.12),range:1.5,rate:2,speed:2.0,cd:13,ability:'Roundhouse'},
{id:1,name:'Kael',type:'lancer',role:'2-tile spear',hp:169,damage:compensateAlliedBaseATK(31,1.05),range:2,rate:2,speed:2.2,cd:12,ability:'Long Thrust'},
{id:2,name:'Wren',type:'archer',role:'4-tile bow',hp:125,damage:compensateAlliedBaseATK(28,.86),range:4,rate:2,speed:2.3,cd:12,ability:'Bullseye'},
{id:3,name:'Mira',type:'healer',role:'3-tile single heal',hp:140,damage:compensateAlliedBaseATK(17,1.9),range:3,rate:2,speed:2.2,cd:13,ability:'Focused Mend'}];
// A healer-only opening draft cannot defeat wave one; Mira is guaranteed in the shop instead.
const OFFENSIVE=['vanguard','lancer','archer'];
const CRYSTAL_HEAL_RADIUS=2,CRYSTAL_HEAL_PER_SECOND=.05;
function inCrystalHealZone(s){return Math.hypot(s.x-CRYSTAL_TILE.x,s.z-CRYSTAL_TILE.z)<=CRYSTAL_HEAL_RADIUS+1e-9;}
function healFromCrystal(s,dt){
 // Invulnerable to overhealing, not a resurrection or a beacon repair.
 // The host runs this during the authoritative combat update; guests see synced HP.
 if(!s?.alive||s.retired||s.hp>=s.maxHp||!inCrystalHealZone(s)||dt<=0)return 0;
 return recoverAllyHP(s,s.maxHp*CRYSTAL_HEAL_PER_SECOND*dt,ALLY_RECOVERY.DIRECT,{source:'recovery-zone'});
}
const REGIMENTS=['vanguard','lancer','archer','knight'];
const MAX_SLOTS=4,MAX_WAVES=3;
// Small wave-one baseline gives a solo regiment time to establish its two detachments.
// A shared scaling curve is applied to ENEMY COUNTS, not HP or damage.
const SOLO_WAVE_COUNTS=[3,6,10];
// 2P: +75% over solo, 3P: +125%, 4P: +175%.
const PLAYER_THREAT=[1,1.75,2.25,2.75];
function waveDifficulty(wave,playerCount){
 const p=Math.max(1,Math.min(4,Math.round(playerCount)||1));
 const n=Math.max(1,Math.min(MAX_WAVES,Math.round(wave)||1));
 const base=SOLO_WAVE_COUNTS[n-1],factor=PLAYER_THREAT[p-1];
 return {players:p,base,multiplier:factor,count:Math.round(base*factor)};
}
const KIND_NAMES={vanguard:'Swords',lancer:'Spears',archer:'Bows',knight:'Knights'};
// v4.3 P2P: the peer who presses CREATE is the authoritative host.
// Trystero only uses public signaling relays to discover peers; gameplay uses WebRTC.
const net={mode:'solo',room:'',slot:0,members:[],channel:null,actions:null,hostPeer:null,
 frameFatal:null,frameRecovery:null,localMutation:false,
 peers:new Map(),disconnectedRunPeers:new Map(),snapshotTransfers:new Map(),lastSend:0,session:0,waitingSince:0,waitingNotified:false,
 focusPeers:new Map(),focusEpoch:null,focusSeq:0,lastFocusSerial:0,lastLoneCastSerial:0,
 lastReceive:0,recvCount:0,txBytes:0,rxBytes:0,remoteTargets:new Map(),
 guestConnectedAt:null,guestAuthorityStale:false,
 pendingMoves:new Map(),pendingTargets:new Map(),navigationVersion:1,manualTargetSupported:false,tacticalSupported:false,hostTacticalConfig:null,nextMoveSeq:0,moveAckMs:null,lastMoveAck:0,
 lastPing:0,pingSequence:0,pingSent:0,rttMs:null,
 intent:null,candidates:new Set(),lastHello:0,lastNetError:null};
let state,selected=-1,lastTime=performance.now(),hover=null,pointerDown=null,currentPopup=null,dirty=true,toastTimeout=0,uiStamp='',cardsStamp='';
// A synchronous local operation owns the catch. Nested commands must unwind
// to that owner so a group never resumes after a partially applied action.
function runLocalMutation(phase,handler,...args){
 if(net.frameFatal)return false;
 if(net.localMutation)return handler(...args);
 const classification=net.mode==='guest'?'guest-state-failure':'authoritative-failure';
 net.localMutation=true;
 try{return handler(...args);}
 catch(error){stopFailedFrame(classification,1,error,phase);return false;}
 finally{net.localMutation=false;}
}
function localMutationHandler(phase,handler){
 return (...args)=>runLocalMutation(phase,handler,...args);
}
// Viewer-local command intentions: never serialized or shown to other players.
const localMoveTargets=new Map();
const TACTICAL_MODES=['neutral','attackMove','defend'];
// PROVISIONAL playtest distances in map tiles, measured from the fixed anchor.
// Pursuit constrains BOTH the squad center/path and its automatic target.
const TACTICAL_CONFIG={defensiveDetectionRadius:3,defensivePursuitRadius:4.5};
let armedTacticalMode='neutral'; // One-use viewer-local input, never an assigned order.
const TACTICAL_KEYBINDS={z:'attackMove',x:'defend',c:'neutral'};
const FORMATION_KEY_MODIFIER='shiftKey';
function disarmTacticalCommand(){armedTacticalMode='neutral';hover=null;dirty=true;}

function validTacticalMode(mode){return TACTICAL_MODES.includes(mode);}
function squadTacticalMode(s){return validTacticalMode(s?.tacticalMode)?s.tacticalMode:'neutral';}
function defensiveConfig(){return net.mode==='guest'&&net.hostTacticalConfig?net.hostTacticalConfig:TACTICAL_CONFIG;}
// v4.45 viewer-local organization. Stable squad IDs, never card/array sort slots.
// Objects may be reconstructed at an encounter boundary or every guest snapshot.
const selectedSquadIds=new Set();
const MAX_CONTROL_GROUPS=8; // Independent of MAX_SLOTS deployment capacity.
const controlGroups=Array.from({length:MAX_CONTROL_GROUPS},()=>new Set());
const rosterOrder=[];
const knownControlSquads=new Set();
let controlRunId=null,controlOwner=0,initialSelectionPending=true;
const GROUP_DESTINATION_GAP=1.25; // Center spacing at command time; no formation/stat change.
function commandableSquad(s){return !!s?.alive&&!s.retired&&s.owner===net.slot;}
function clearViewerControls(){
 cancelSessionInput();
 selectedSquadIds.clear();for(const group of controlGroups)group.clear();knownControlSquads.clear();rosterOrder.length=0;
 controlRunId=state?.run?.id??null;controlOwner=net.slot;initialSelectionPending=true;selected=-1;disarmTacticalCommand();
}
function squadControlGroup(id){const index=controlGroups.findIndex(group=>group.has(id));return index<0?null:index+1;}
function controlGroupMembers(number){
 const group=controlGroups[number-1];return group?[...group].filter(id=>commandableSquad(state.squads[id])).sort((a,b)=>a-b):[];
}
function isSquadSelected(id){return selectedSquadIds.has(id);}
function replaceViewerSelection(ids,focus=null){
 const locked=viewerFocusSession();
 if(locked){ids=[locked.squad.id];focus=locked.squad.id;}
 initialSelectionPending=false;
 const valid=[...new Set(ids)].filter(id=>commandableSquad(state?.squads?.[id])).sort((a,b)=>a-b);
 selectedSquadIds.clear();for(const id of valid)selectedSquadIds.add(id);
 selected=valid.includes(focus)?focus:valid.includes(selected)?selected:valid[0]??-1;
 disarmTacticalCommand();dirty=true;
 return valid.length;
}
function reconcileViewerControls(){
 const runId=state?.run?.id??null;
 if(controlOwner!==net.slot||controlRunId!==runId){clearViewerControls();controlRunId=runId;}
 const previousFocus=selected,previousCount=selectedSquadIds.size;
 const own=(state?.squads||[]).filter(s=>s.owner===net.slot&&!s.retired);
 const present=new Set(own.map(s=>s.id));
 // Assigned identities occupy their group even while dead. Only explicit Set
 // replacement, retirement or permanent removal releases that membership.
 for(const group of controlGroups)for(const id of group)if(!present.has(id))group.delete(id);
 for(const id of selectedSquadIds)if(!commandableSquad(state.squads[id]))selectedSquadIds.delete(id);
 if(!selectedSquadIds.has(selected))selected=[...selectedSquadIds][0]??-1;
 const additions=own.filter(s=>!knownControlSquads.has(s.id)).sort((a,b)=>a.id-b.id);
 for(const s of additions)knownControlSquads.add(s.id);
 for(const s of additions){
  const index=controlGroups.findIndex(group=>group.size===0);
  if(index>=0)controlGroups[index].add(s.id); // Alpha/Bravo each consume one number.
 }
 const deployments=own.filter(s=>s.cost>0),deploymentIds=new Set(deployments.map(s=>s.id));
 for(let i=rosterOrder.length-1;i>=0;i--)if(!deploymentIds.has(rosterOrder[i]))rosterOrder.splice(i,1);
 for(const s of deployments)if(!rosterOrder.includes(s.id))insertRosterDeployment(s);
 if(initialSelectionPending&&own.some(s=>s.alive)){replaceViewerSelection([own.find(s=>s.alive).id]);}
 if(previousFocus!==selected||previousCount!==selectedSquadIds.size)disarmTacticalCommand();
}
function assignControlGroup(number,add=false){
 if(!Number.isInteger(number)||number<1||number>MAX_CONTROL_GROUPS)return false;
 reconcileViewerControls();const ids=selectedCommandableSquads().map(s=>s.id),target=controlGroups[number-1];
 if(!add)target.clear();
 for(const id of ids){for(const group of controlGroups)group.delete(id);target.add(id);}
 disarmTacticalCommand();dirty=true;return true;
}
function selectedCommandableSquads(){
 return [...selectedSquadIds].sort((a,b)=>a-b).map(id=>state?.squads?.[id]).filter(commandableSquad);
}

function ownSquads(owner=net.slot){return state.squads.filter(s=>!s.retired&&s.owner===owner)}
// A regiment consists of TWO independent detachments, but costs ONE deployment slot.
function ownDeployments(owner=net.slot){return ownSquads(owner).filter(s=>s.cost>0)}
function partnerOf(s){return s?.archetype==='regiment'?state.squads.find(t=>t!==s&&!t.retired&&t.groupId===s.groupId):null}
function deploymentOf(s){return s?.archetype==='regiment'&&s.regimentHalf===1?state.squads[s.groupId]:s} 
function owns(id){const s=state.squads[id];return !!s&&!s.retired&&s.owner===net.slot}
function usedSlots(owner){return ownSquads(owner).reduce((n,s)=>n+s.cost,0)}
function freeSlots(owner){return isTrainingGround()?Infinity:Math.max(0,MAX_SLOTS-usedSlots(owner))}
// Explicit viewer-local card order. Only newly discovered deployments insert;
// group reassignment never sorts this array. Future manual card switching can
// edit this list without touching simulation IDs or group membership.
function rosterGroupReference(s){
 const family=s.archetype==='regiment'?[s,partnerOf(s)].filter(Boolean):[s];
 const numbers=family.map(t=>squadControlGroup(t.id)).filter(Number.isInteger);
 return numbers.length?Math.min(...numbers):Infinity;
}
function insertRosterDeployment(s){
 if(rosterOrder.includes(s.id))return;
 const reference=rosterGroupReference(s);
 if(!Number.isFinite(reference)){rosterOrder.push(s.id);return;}
 const references=rosterOrder.map(id=>rosterGroupReference(state.squads[id]));
 // Minimize numeric inversions without moving ANY existing card. Earliest
 // position wins ties. A numerically ordered roster gets its exact gap slot.
 let lowerRight=references.filter(n=>n<reference).length,higherLeft=0;
 let best=lowerRight,at=0;
 for(let i=0;i<references.length;i++){
  if(references[i]<reference)lowerRight--;
  if(references[i]>reference)higherLeft++;
  const cost=higherLeft+lowerRight;
  if(cost<best){best=cost;at=i+1;}
 }
 rosterOrder.splice(at,0,s.id);
}
function deploymentRoster(owner=net.slot){
 if(owner!==net.slot)return ownDeployments(owner); // Other viewers' private layout is not shared.
 return rosterOrder.map(id=>state.squads[id]).filter(s=>s&&!s.retired&&s.owner===owner&&s.cost>0);
}
// A 'slot' in the UI/hotkey sense is one selectable deployment, irrespective
// of cost. Empty cards show only genuinely UNUSED capacity (not reserved cells).
function slotAssignments(owner=net.slot){
 const roster=deploymentRoster(owner);
 return isTrainingGround()?roster:[...roster,...Array(Math.max(0,MAX_SLOTS-usedSlots(owner))).fill(null)];
}
function deploymentCapacityRange(s){
 if(!s||s.retired)return null;
 const base=deploymentOf(s);let start=1;
 for(const unit of deploymentRoster(s.owner)){
  if(unit.id===base.id)return {start,end:start+unit.cost-1};
  start+=unit.cost;
 }
 return null;
}
// Roster position remains a display-only helper; control membership is local.
function deploymentSlotIndex(s){
 if(!s||s.retired)return 0;
 const base=deploymentOf(s),i=deploymentRoster(s.owner).findIndex(entry=>entry.id===base?.id);
 return i<0?0:i+1;
}
function fieldSlotLabel(s,viewer=net.slot){
 if(!s||s.retired)return '';
 return s.owner===viewer?String(squadControlGroup(s.id)??'?'):`P${s.owner+1}`;
}
function regimentHalfForKey(s,key){
 if(s?.archetype!=='regiment')return null;
 const base=deploymentOf(s);
 return key==='q'?base:key==='e'?partnerOf(base):null;
}
function shouldDrawOwnedPath(s,viewer=net.slot){return state.phase==='combat'&&!!s?.alive&&!s.retired&&s.owner===viewer;}
function players(){return state.players||[0]}
function roll(arr,rng=Math.random){return arr[Math.floor(rng()*arr.length)]}
function randomDraft(rng){return{hero:roll(OFFENSIVE,rng),regiment:roll(REGIMENTS,rng)}}
function makeState(){return{expeditionRecovery:newExpeditionRecovery(),training:false,trainingEnemyAttacks:false,trainingDummyInvincible:true,trainingFastActives:false,pendingSecondaryArrows:[],run:null,phase:'menu',time:0,wave:0,beacon:220,maxBeacon:220,paused:false,speed:1,ended:false,win:false,squads:[],enemies:[],nextId:0,queue:[],defeated:0,effects:[],strikes:[],terrainImpacts:[],skillAreas:[],players:[0],drafts:{},ready:{},wallet:{},upgradeLevels:{},upgradeOffers:{},rewardDone:{},rewardStage:0,offers:{},shopUsed:{},shopRolls:{},shopConsolationClaimed:{},shopVersion:0,roundDoneAt:0,wavePlan:null,aiOwners:[],aiNextThink:0,controlNextThink:0}}
function reset(){stopViewerFocus(false,false,'battlefield-replaced');if(state?.phase==='showcase')closeVisualShowcase();if(typeof stopCombatRecording==='function')stopCombatRecording('battlefield-replaced');clearViewerControls();clearWalkingVisuals();disarmTacticalCommand();resetCameraView();localMoveTargets.clear();net.pendingTargets.clear();state=makeState();selected=-1;uiStamp='';cardsStamp='';lastTime=performance.now();$('endOverlay').hidden=true;dirty=true;makeCards();syncHUD();renderFlow();net.frameRecovery=null;}
function notify(str,sec=2){toastEl.textContent=str;toastEl.classList.add('show');toastTimeout=performance.now()+sec*1000}
function spawnPoint(owner,idx){const starts=[{x:CRYSTAL_TILE.x-2,z:CRYSTAL_TILE.z},{x:CRYSTAL_TILE.x+1,z:CRYSTAL_TILE.z-1},{x:CRYSTAL_TILE.x-2,z:CRYSTAL_TILE.z+1},{x:CRYSTAL_TILE.x-1,z:CRYSTAL_TILE.z}];const p=starts[owner]||starts[0];const near=[[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1]];for(let j=idx;j<near.length;j++){const x=p.x+near[j][0],z=p.z+near[j][1];if(!blocked(x,z)&&!state.squads.some(s=>!s.retired&&Math.hypot(s.x-x,s.z-z)<.55))return{x,z}}return p}
function recruit(owner,archetype,type,options=null){const cost=archetype==='lone'?2:1;if(freeSlots(owner)<cost)return false;
 const base=specs.find(s=>s.type===type)||specs[0];const army=archetype==='regiment';const lone=archetype==='lone';const point=options?.position||spawnPoint(owner,ownDeployments(owner).length);
 const name=lone?'Lone Swordsman':army?`${KIND_NAMES[type]} Regiment`:base.name;
 const maxHp=lone?335:army?(type==='knight'?164:145):base.hp;
 const s={...base,lastCombatAt:state.time,regenTicksPaid:0,regenActive:false,id:state.squads.length,owner,archetype,cost,type,name,x:point.x,z:point.z,role:lone?'2-slot • two skills':army?'Two detachments · banner visual only':'Hero + soldiers',hp:maxHp,maxHp,cadenceStatVersion:1,attackSpeedBonus:0,ordinaryScheduledInterval:2,damage:lone?compensateAlliedBaseATK(49,.83):army?compensateAlliedBaseATK(type==='knight'?19:17,1.08):base.damage,range:army?(type==='archer'?3.4:type==='lancer'?1.9:1.45):base.range,rate:2,speed:lone?2.7:base.speed,cd:lone?8:base.cd,ability:lone?'Wide Slash':army?'Aura (passive)':base.ability,formation:'balanced',tacticalMode:'neutral',stanceFrom:null,stanceStart:null,stanceProgress:1,stanceDuration:.54,soldiers:lone?0:army?5:4,soldiersMax:lone?0:army?5:4,alive:true,retired:false,level:0,mutation:null,cooldown:0,cooldown2:0,cooldown3:0,cooldown4:0,attack:.15,heal:1,heading:0,bodyHeading:0,turnFrom:0,turnTo:0,turnProgress:1,turnDuration:.3,moveVelocity:0,combatFaceTime:0,aimHeading:0,route:[],motion:0,flash:0,attackPulse:0,strikeDir:{x:0,z:1},hitCount:0,mainActionCount:0,groupId:army?state.squads.length:null,regimentHalf:army?0:null};
 state.squads.push(s);
 if(army){
  const second=options?.position?{x:point.x<W-1?point.x+1:point.x-1,z:point.z}:spawnPoint(owner,ownDeployments(owner).length);
  state.squads.push({...s,id:state.squads.length,cost:0,regimentHalf:1,x:second.x,z:second.z,
   hp:s.maxHp,maxHp:s.maxHp,route:[],strikeDir:{x:0,z:1},name:s.name+' · Bravo'});
 }
 reconcileViewerControls();
 if(owner===net.slot&&(selected<0||options?.select))replaceViewerSelection([s.id],s.id);cardsStamp='';dirty=true;return true}
function startDraft(owners=[0],draftRandom){if(net.frameFatal)return;net.frameRecovery=null;net.disconnectedRunPeers.clear();clearViewerControls();clearWalkingVisuals();disarmTacticalCommand();localMoveTargets.clear();net.pendingTargets.clear();state=makeState();state.run=createRun(owners);state.phase='draft';state.players=[...owners];for(const owner of owners){state.drafts[owner]=randomDraft(draftRandom);state.ready[owner]=false;state.wallet[owner]=0;state.upgradeLevels[owner]={};}selected=-1;uiStamp='';cardsStamp='';$('lobby').hidden=true;dirty=true;makeCards();syncHUD();renderFlow();}
function beginWave(){suspendTacticalOrders();state.phase='combat';state.paused=false;state.wave++;state.queue=[];state.roundDoneAt=0;
 // Every wave gives solo companions an immediate fresh tactical update.
 state.aiNextThink=state.time;state.controlNextThink=state.time;
 for(const s of state.squads)if(s.alive&&s.archetype==='hero'&&s.type==='lancer')s.coordinationDue=state.time+5;
 const n=state.wave;
 // Lock the threat multiplier when the wave starts. Roster changes only affect NEXT wave.
 state.wavePlan=waveDifficulty(n,players().length);
 const enc=currentEncounter(),stageThreat=enc?.threat||1;
 state.wavePlan.count=Math.max(1,Math.round(state.wavePlan.count*stageThreat));
 state.wavePlan.encounterMultiplier=stageThreat;
 if(typeof benchmarkWaveStart!=='undefined')benchmarkWaveStart={run:state.run?.id??null,encounter:state.run?.encounterIndex??null,wave:n,time:state.time,source:'authoritative'};
 const {count,players:playerCount,multiplier}=state.wavePlan;
 const interval=n===1?1.05:n===2?.86:.73;
 for(let i=0;i<count;i++)state.queue.push({at:state.time+1.15+i*interval,
  kind:n===1?'wisp':i%5===0?'brute':i%4===0?'swift':'wisp',side:(i+n)%4});
 uiStamp='';dirty=true;
 notify(`Wave ${n} · ${count} enemies · ${playerCount}P (${Math.round(multiplier*stageThreat*100)}%)`,2.3);renderFlow()}
// v4.32 — three random, player-owned shop offers per roll. Each is single-use.
// The provisional reroll price is a centralized balance constant, not an upgrade
// cost: the 50% invalid-offer discount ONLY changes this fee.
const SHOP_OFFER_COUNT=3,SHOP_BUY_COST=3,SHOP_RETIRE_COST=2,SHOP_REROLL_BASE_COST=2,SHOP_FALLBACK_SUPPLY=1;
function shopOfferKey(offer){return offer.kind==='promote'?`promote:${offer.unitId}`:`${offer.kind}:${offer.type||''}`;}
function shopOfferEligible(owner,offer){
 if(!offer)return false;
 if(offer.kind==='supply')return !state.shopConsolationClaimed?.[owner];
 if(offer.kind==='hero'||offer.kind==='regiment')return freeSlots(owner)>=1;
 if(offer.kind==='promote'){
  const u=state.squads[offer.unitId];
  return !!u&&!u.retired&&u.alive&&u.owner===owner&&u.archetype==='lone'&&u.cost<4&&freeSlots(owner)>=1;
 }
 return false;
}
function shopCatalog(owner){
 const catalog=[];
 if(freeSlots(owner)>=1){
  for(const type of [...OFFENSIVE,'healer'])catalog.push({kind:'hero',type});
  for(const type of REGIMENTS)catalog.push({kind:'regiment',type});
  for(const u of ownDeployments(owner))if(u.archetype==='lone'&&u.alive&&u.cost<4)
   catalog.push({kind:'promote',unitId:u.id});
 }
 return catalog;
}
function rollShopOffers(owner,rng=Math.random){
 const pool=shopCatalog(owner);const result=[];
 // The Fisher-Yates draw can be seeded by a deterministic test RNG.
 while(result.length<SHOP_OFFER_COUNT&&pool.length){
  const i=Math.min(pool.length-1,Math.max(0,Math.floor(rng()*pool.length)));
  result.push(pool.splice(i,1)[0]);
 }
 // One single free +1 supply fallback maximum per player PER WAVE shop,
 // including any number of rerolls. Never spawn duplicate consolation cards.
 if(result.length<SHOP_OFFER_COUNT&&!state.shopConsolationClaimed?.[owner])
  result.push({kind:'supply',amount:SHOP_FALLBACK_SUPPLY});
 state.offers[owner]=result;
 state.shopUsed[owner]=[];
 state.shopRolls[owner]=(state.shopRolls[owner]||0)+1;
 uiStamp='';dirty=true;return result;
}
function invalidShopOffers(owner){
 return (state.offers[owner]||[]).some((o,i)=>!state.shopUsed?.[owner]?.[i]&&
  o.kind!=='supply'&&!shopOfferEligible(owner,o));
}
function shopRerollPrice(owner){return invalidShopOffers(owner)?Math.ceil(SHOP_REROLL_BASE_COST/2):SHOP_REROLL_BASE_COST;}
function shopOfferPrice(offer){return offer?.kind==='supply'?0:SHOP_BUY_COST;}
function enterShop(){suspendTacticalOrders();state.phase='shop';state.shopVersion++;for(const owner of players()){state.wallet[owner]=(state.wallet[owner]||0)+3;state.ready[owner]=false;state.shopConsolationClaimed[owner]=false;rollShopOffers(owner);for(const s of ownSquads(owner)){recoverAllyHP(s,Math.round(s.maxHp*.22),ALLY_RECOVERY.DIRECT,{source:'shop-recovery'})}}
 // The final wave shop is also the encounter reward boundary. Ordinary
 // +3 supply income remains exactly as before; it is NOT a second coin grant.
 if(state.run&&state.wave>=encounterWaveLimit()&&(state.run.encounterIndex+1)%2===1){
  openEncounterUpgradeRewards();
 }else notify('Supply caravan arrived. Spend or save your supplies.',2);
 uiStamp='';dirty=true;if(state.phase==='shop')aiShop();renderFlow()}
function draftPick(owner,choice){if(net.frameFatal||state.phase!=='draft'||!players().includes(owner)||state.ready[owner])return false;
 const d=state.drafts[owner];const ar=choice==='lone'?'lone':choice==='hero'?'hero':choice==='regiment'?'regiment':null;
 if(!ar)return false;const type=ar==='lone'?'vanguard':ar==='hero'?d.hero:d.regiment;
 if(!recruit(owner,ar,type))return false;state.ready[owner]=true;
 if(players().every(p=>state.ready[p]))beginWave();uiStamp='';dirty=true;return true}
function processShop(owner,action){
 if(net.frameFatal||state.phase!=='shop'||!players().includes(owner)||!action)return false;
 if(action.kind==='ready'){
  if(state.ready[owner])return false;
  state.ready[owner]=true;uiStamp='';dirty=true;return true;
 }
 if(action.kind==='unready'){
  if(!state.ready[owner])return false;
  state.ready[owner]=false;uiStamp='';dirty=true;return true;
 }
 if(action.kind==='start'){
  if(owner!==0||net.mode==='guest'||!players().every(p=>state.ready[p])||
     players().some(p=>state.upgradeOffers?.[p]?.length))return false;
  if(state.wave>=encounterWaveLimit()){
   if(!finishRunEncounter())return false;
   if(state.phase==='intermission')beginNextRunEncounter();
  }else beginWave();
  uiStamp='';dirty=true;return true;
 }
 const wallet=state.wallet[owner]||0;
 if(action.kind==='reroll'){
  if(action.roll!==undefined&&action.roll!==state.shopRolls[owner])return false;
  const cost=shopRerollPrice(owner);
  if(wallet<cost||!shopCatalog(owner).length&&!(!state.shopConsolationClaimed[owner]))return false;
  state.wallet[owner]-=cost;
  rollShopOffers(owner);state.ready[owner]=false;
  cardsStamp='';uiStamp='';dirty=true;return true;
 }
 if(action.kind==='buy'){
  if(!Number.isInteger(action.index)||action.index<0||action.index>=SHOP_OFFER_COUNT||
     (action.roll!==undefined&&action.roll!==state.shopRolls[owner]))return false;
  const offer=state.offers[owner]?.[action.index];
  if(!offer||state.shopUsed[owner]?.[action.index]||!shopOfferEligible(owner,offer))return false;
  const price=shopOfferPrice(offer);
  if(wallet<price)return false;
  if(offer.kind==='supply'){
   state.shopConsolationClaimed[owner]=true;
   state.wallet[owner]+=SHOP_FALLBACK_SUPPLY;
  }else if(offer.kind==='hero'||offer.kind==='regiment'){
   if(!recruit(owner,offer.kind,offer.type))return false;
   state.wallet[owner]-=price;
  }else if(offer.kind==='promote'){
   const unit=state.squads[offer.unitId];
   if(!unit)return false;
   unit.cost++;changeAllyMaxHP(unit,Math.round(unit.maxHp*1.2));
   unit.damage*=1.16;
   unit.role=unit.cost===3?'Champion • 3 skills':'Legend • 4 skills';
   unit.name=unit.cost===3?'Champion Swordsman':'Legendary Swordsman';
   state.wallet[owner]-=price;
  }else return false;
  (state.shopUsed[owner]||(state.shopUsed[owner]=[]))[action.index]=true;
 }else if(action.kind==='retire'){
  // Retirement is deliberately outside the three offers. Its transaction is
  // still confirmed by the client before this authoritative host operation.
  const unit=state.squads[action.unitId];
  if(!unit||unit.retired||unit.owner!==owner||unit.cost<=0||
     ownDeployments(owner).length<=1||wallet<SHOP_RETIRE_COST)return false;
  state.wallet[owner]-=SHOP_RETIRE_COST;
  for(const u of [unit,partnerOf(unit)].filter(Boolean)){
   overrideArmyAssist(u);releaseRescueAssignments(u);
   for(const target of state.squads)clearRescueCancellation(target,u.id);
   u.retired=true;u.alive=false;u.route=[];clearTacticalOrder(u);
  }
 }else return false; // No direct promotion or legacy purchasable stat upgrades.
 state.ready[owner]=false;
 reconcileViewerControls();cardsStamp='';uiStamp='';dirty=true;return true;
}
// Eight-neighbor A*: geometric costs and deterministic tie-breaking on the
// fixed tile grid. No entity-collision system or unit-speed multiplier added.
const NAVIGATION_STEPS=[[0,1,1],[1,0,1],[-1,0,1],[0,-1,1],[1,1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2],[1,-1,Math.SQRT2]];
function navigationCost(a,b){const x=Math.abs(a.x-b.x),z=Math.abs(a.z-b.z);return Math.max(x,z)+(Math.SQRT2-1)*Math.min(x,z);}
function pf(from,target,allowed=null,diagonal=net.mode!=='guest'||net.navigationVersion>=2,source=null){
 const capture=typeof benchmarkCapture==='undefined'?null:benchmarkCapture;
 if(!capture||capture.pathDepth)return findPath(from,target,allowed,diagonal);
 const started=performance.now();
 if(!capture.includes(started))return findPath(from,target,allowed,diagonal);
 capture.pathDepth++;
 try{return findPath(from,target,allowed,diagonal);}
 finally{
  capture.pathDepth--;
  const kind=source||capture.pathScope||(net.mode==='guest'?'guestCommand':'authoritativeCommand');
  capture.add('pathfinding.'+kind,performance.now()-started);
 }
}
function findPath(from,target,allowed,diagonal){
 if(!Number.isFinite(from?.x)||!Number.isFinite(from?.z)||!Number.isFinite(target?.x)||!Number.isFinite(target?.z))return [];
 const sx=clamp(Math.round(from.x),0,W-1),sz=clamp(Math.round(from.z),0,H-1),tx=Math.round(target.x),tz=Math.round(target.z);
 const passable=(x,z)=>!blocked(x,z)&&(!allowed||allowed(x,z));
 if(!passable(tx,tz))return [];
 const start=sz*W+sx,goal=tz*W+tx,count=W*H;
 const costs=new Float64Array(count).fill(Infinity),parent=new Int16Array(count).fill(-1),status=new Uint8Array(count),open=[start];
 const heuristic=id=>{const x=Math.abs(id%W-tx),z=Math.abs(Math.floor(id/W)-tz);return diagonal?Math.max(x,z)+(Math.SQRT2-1)*Math.min(x,z):x+z;};
 costs[start]=0;status[start]=1;
 while(open.length){
  let best=0;
  for(let i=1;i<open.length;i++){
   const a=open[i],b=open[best],fa=costs[a]+heuristic(a),fb=costs[b]+heuristic(b);
   if(fa<fb-1e-9||(Math.abs(fa-fb)<1e-9&&(heuristic(a)<heuristic(b)-1e-9||(Math.abs(heuristic(a)-heuristic(b))<1e-9&&a<b))))best=i;
  }
  const id=open.splice(best,1)[0];if(id===goal){
   const route=[];for(let at=goal;at!==start;at=parent[at])route.push({x:at%W,z:Math.floor(at/W)});
   return route.reverse();
  }
  status[id]=2;const x=id%W,z=Math.floor(id/W);
  for(let i=0;i<(diagonal?8:4);i++){
   const [dx,dz,cost]=NAVIGATION_STEPS[i],nx=x+dx,nz=z+dz;
   if(!passable(nx,nz)||(dx&&dz&&(!passable(x+dx,z)||!passable(x,z+dz))))continue;
   const next=nz*W+nx;if(status[next]===2)continue;
   const candidate=costs[id]+cost;if(candidate>=costs[next]-1e-9)continue;
   parent[next]=id;costs[next]=candidate;
   if(status[next]===0){status[next]=1;open.push(next);}
  }
 }
 return [];
}
function move(s,x,z){if(!s||!s.alive||blocked(x,z))return false;let path=pf(s,{x,z});if(!path.length&&dist(s,{x,z})>.65){notify('Cannot reach that tile.',1);return false;}s.route=path;dirty=true;return true;}
// Smooth but authoritative tile marching.  The pathfinder remains grid-based;
// each waypoint is approached through a facing -> march -> braking transition.
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const easeTurn=t=>{const p=clamp(t,0,1);return p*p*(3-2*p)};
const turnAngle=(from,to,t)=>from+angleDelta(from,to)*t;
const stepAngle=(from,to,limit)=>from+clamp(angleDelta(from,to),-limit,limit);
function beginMarchTurn(s,heading){
 const turn=Math.abs(angleDelta(s.heading||0,heading));
 s.turnFrom=s.heading||0;s.turnTo=heading;
 s.turnProgress=turn<.38?1:0;
 const profile=marchProfile(s);
 s.turnDuration=profile.turn*(.55+turn/Math.PI*.8);
 if(s.turnProgress>=1)s.heading=heading;
}
function stepSquadMovement(s,dt){return stepMarchRoute(s,dt,marchProfile(s),marchMaxSpeed(s),s.tacticalOrder?.rollingGoal===true);}
// Shared turning/acceleration movement controller. No full-speed teleporting
// on the first frame for either team; host alone evaluates authoritative travel.
function stepMarchRoute(s,dt,profile,maxSpeed,rollingEnd=false){
 s.moveVelocity=Math.max(0,s.moveVelocity||0);
 const next=s.route?.[0];
 if(!next){s.moveVelocity=Math.max(0,s.moveVelocity-profile.brake*dt);return;}
 const distance=Math.hypot(next.x-s.x,next.z-s.z);
 if(distance<.025){s.x=next.x;s.z=next.z;s.route.shift();return;}
 const desired=Math.atan2(next.x-s.x,next.z-s.z);
 // Start a new maneuver only for an actual tile-direction change.
 if(Math.abs(angleDelta(s.turnTo??s.heading??0,desired))>.34){
  // Enemy turns use their own preparation duration; friendly units preserve
  // the original squad turning profile and lane-switching animation.
  if(s.kind){
   const turn=Math.abs(angleDelta(s.heading||0,desired));
   s.turnFrom=s.heading||0;s.turnTo=desired;
   s.turnProgress=turn<.38?1:0;
   s.turnDuration=profile.turn*(.55+turn/Math.PI*.8);
   if(s.turnProgress>=1)s.heading=desired;
  }else beginMarchTurn(s,desired);
 }
 if((s.turnProgress??1)<1){
  s.turnProgress=Math.min(1,s.turnProgress+dt/Math.max(.06,s.turnDuration));
  s.heading=turnAngle(s.turnFrom,s.turnTo,easeTurn(s.turnProgress));
 }else s.heading=desired;
 const turning=(s.turnProgress??1)<.999;
 // Ease into the FINAL destination, but do not brake at every intermediate path tile.
 const stoppingCap=!rollingEnd&&s.route.length===1?Math.sqrt(2*profile.brake*.28*distance):Infinity;
 const wanted=turning?0:Math.min(maxSpeed,stoppingCap);
 const rate=wanted>s.moveVelocity?profile.accel:profile.brake;
 s.moveVelocity+=clamp(wanted-s.moveVelocity,-rate*dt,rate*dt);
 // No sideways translation during a hard turn: the unit visibly pivots first.
 if(turning)return;
 const step=Math.min(distance,s.moveVelocity*dt);
 if(step>=distance-.00001){s.x=next.x;s.z=next.z;s.route.shift()}
 else {s.x+=(next.x-s.x)/distance*step;s.z+=(next.z-s.z)/distance*step}
}
function faceSquadDuringCombat(s,dt,enemy){
 if(enemy){
  s.aimHeading=Math.atan2(enemy.x-s.x,enemy.z-s.z);
  s.combatFaceTime=.38;
 }else s.combatFaceTime=Math.max(0,(s.combatFaceTime||0)-dt);
 const facing=(s.combatFaceTime||0)>0?s.aimHeading:s.heading;
 const turnRate=(s.combatFaceTime||0)>0?19:7.5; // attack reaction much faster than march turns
 s.bodyHeading=stepAngle(s.bodyHeading??s.heading,facing,turnRate*dt);
}
function reactToHit(s,e){
 if(!s?.alive)return;
 s.aimHeading=Math.atan2(e.x-s.x,e.z-s.z);
 s.combatFaceTime=.75;
 // The unit may snap its head/body toward an attacker without shifting slots.
}
// v4.4 solo companions: lightweight decision rules (no ML, no extra renderers).
function startSoloWithAI(draftRandom){
 if(net.frameFatal)return;
 const count=BUILD_MODE==='solo'?Math.max(0,Math.min(3,Number($('soloAiCount')?.value||0))):Math.max(0,Math.min(3,Number($('soloAiCount')?.value||0)));
 const owners=Array.from({length:count+1},(_,i)=>i);
 startDraft(owners,draftRandom);
 state.aiOwners=owners.slice(1);
 // Bots select a mix of regiments, heroes and lone fighters; only the human drafts manually.
 for(const owner of state.aiOwners)draftPick(owner,owner%3===1?'regiment':owner%3===2?'hero':'lone');
 renderFlow();
}
function aiShop(){
 if(net.mode!=='solo'||!state.aiOwners?.length||state.phase!=='shop')return;
 for(const owner of state.aiOwners){
  if(state.ready[owner])continue;
  const wallet=state.wallet[owner]||0;
  if(wallet>=3){const i=(state.offers[owner]||[]).findIndex((o,idx)=>!state.shopUsed[owner]?.[idx]&&shopOfferEligible(owner,o)&&o.kind!=='supply');if(i>=0)processShop(owner,{kind:'buy',index:i,roll:state.shopRolls[owner]});}
  processShop(owner,{kind:'ready'});
 }
}
// Avoid allocating and sorting enemy arrays for every AI squad each think.
// The first entry wins equal-distance ties, matching stable sort behavior.
function closestLivingEnemy(s,maxRange=Infinity){
 let best=null,bestDistance=maxRange+1e-6;
 for(const enemy of state.enemies){
  if(enemy.hp<=0)continue;
  const d=dist(s,enemy);
  if(d<bestDistance){best=enemy;bestDistance=d;}
 }
 return best;
}
function closestActiveAlly(enemy,maxRange=Infinity){
 let best=null,bestDistance=maxRange+1e-6;
 for(const squad of state.squads){
  if(!squad.alive||squad.retired||(state.training&&squad.owner!==0))continue;
  const d=dist(enemy,squad);
  if(d<bestDistance){best=squad;bestDistance=d;}
 }
 return best;
}
function aiTacticalThink(){
 if(net.mode!=='solo'||!state.aiOwners?.length||state.phase!=='combat')return;
 // The encounter clock resets to zero between stages. A deadline retained
 // from the old clock must never silence ALL friendly AI indefinitely.
 if(!Number.isFinite(state.aiNextThink)||state.aiNextThink>state.time+1.06)
  state.aiNextThink=state.time;
 if(state.time<state.aiNextThink)return;
 state.aiNextThink=state.time+1.05;
 for(const s of state.squads){
  if(!state.aiOwners.includes(s.owner)||!s.alive||s.retired)continue;
  if(s.assistTargetId!==undefined||s.pendingAssistTargetId!==undefined||
     state.squads.some(t=>automaticRescueCandidate(s,t,canRequestArmyAssist)))continue;
  const target=closestLivingEnemy(s);
  if(target){
   const d=dist(s,target),preferred=Math.max(1.0,s.range*.78);
   if(d>preferred){
    const tx=Math.round(target.x),tz=Math.round(target.z);
    // Replan only when the enemy's destination tile changes or the path
    // finishes. Reapplying the identical order every second prevented the
    // march controller from building consistent momentum under load.
    if(!blocked(tx,tz)&&(!s.route?.length||s.aiGoalX!==tx||s.aiGoalZ!==tz)){
     move(s,tx,tz);
     s.aiGoalX=tx;s.aiGoalZ=tz;
    }
   }
   if(s.archetype==='hero'&&s.cooldown<=0&&d<=s.range+1.2)skill(s.id,0);
  }else if(!s.route?.length){
   const anchor=[{x:CRYSTAL_TILE.x-3,z:CRYSTAL_TILE.z-1},{x:CRYSTAL_TILE.x+2,z:CRYSTAL_TILE.z},{x:CRYSTAL_TILE.x,z:CRYSTAL_TILE.z+2}][(s.owner-1)%3];
   if(dist(s,anchor)>1.8)move(s,anchor.x,anchor.z);
  }
 }
}
// Gameplay formation stats change immediately. Presentation alone staggers
// the hero and soldiers toward their new stations, even during repeated swaps.
function change(id,key){
 const s=state.squads[id];
 if(!s?.alive||s.archetype!=='hero'||!['shield','balanced','spear'].includes(key)||s.formation===key)return;
 s.stanceStart=Array.from({length:5},(_,i)=>stanceLocalOffset(s,i,i===4));
 s.stanceFrom=s.formation;s.formation=key;s.stanceProgress=0;s.stanceDuration=.56;
 combatRecorderMarker('formation-change');
 dirty=true;
}
function stepStanceTransition(s,dt){
 if(s.archetype!=='hero'||(s.stanceProgress??1)>=1)return;
 s.stanceProgress=Math.min(1,s.stanceProgress+dt/Math.max(.08,s.stanceDuration||.56));
 if(s.stanceProgress>=1){s.stanceStart=null;s.stanceFrom=null;}
}
function effect(x,z,c,life=.45,size=.4){state.effects.push({x,z,c,life,max:life,size})}
function hurt(e,dmg){if(e.hp<=0)return;e.hp-=dmg;e.flash=.2;effect(e.x,e.z,'#f7cf9a',.24,.42);if(e.hp<=0){e.hp=0;state.defeated++;effect(e.x,e.z,'#e99bab',.55,.85)}}
// Today's defeat semantics, shared by every ally-hit caller. Returning a
// transition flag keeps caller-specific feedback from firing more than once.
function applyAllyDefeatIfNeeded(t){
 if(!t?.alive||!Number.isFinite(t.hp)||t.hp>0)return false;
 enterArmyDBNO(t);
 return true;
}
function resolveIncomingAllyDamage(action,target,raw,attacker=null,
  defense=damageDefenseAtImpact(target,'ally',action?.offense?.defenseIgnore)){
 const resolved=resolveDamageAmount(raw,defense);
 if(action?.source==='training-damage')action.incoming={raw,resolved,defense};
 return resolveCombatAllyHit(action,target,resolved,attacker,{raw,defense});
}
function resolveBeaconHit(action){
 const defense=damageDefenseAtImpact(state.beaconDefense,'objective',action.offense.defenseIgnore);
 const resolved=resolveDamageAmount(action.offense.combinedATK,defense);
 if(resolved===null)return false;
 const before=state.beacon;
 state.beacon=Math.max(0,before-resolved);
 pushCombatEvent({event:'damage',kind:'enemy',actionId:action.id,actorId:action.actorId,targetId:'beacon',amount:before-state.beacon,source:action.source});
 effect(CRYSTAL_TILE.x,CRYSTAL_TILE.z,'#fa9c88',.4,1.2);
 return checkCriticalObjectiveFailure();
}
function healTarget(s){return state.squads.filter(t=>t.alive&&!t.retired&&t.hp>0&&t.hp<t.maxHp&&dist(s,t)<=3).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id)[0]}
// Purely visual attack feedback. Combat stays resolved by the original squad simulation.
function strike(from,to,kind){
 if(!from||!to)return;
 let dx=to.x-from.x,dz=to.z-from.z,len=Math.hypot(dx,dz)||1;
 from.attackPulse=.34;from.strikeDir={x:dx/len,z:dz/len};
 if(!state.strikes)state.strikes=[];
 state.strikes.push({x:from.x,z:from.z,tx:to.x,tz:to.z,kind,life:['bow','piercing'].includes(kind)?.58:.35,max:['bow','piercing'].includes(kind)?.58:.35});
}
// v4.18: A three-beat cosmetic skill timeline. The attack still applies damage
// immediately; the client plays a short upward flash, holds the sweep VFX for
// 0.30s, THEN depresses the rendered terrain. Never write gameplay heights.
const SKILL_FLASH_DURATION=.105;
const SKILL_SLASH_DURATION=.30;
const SKILL_RIPPLE_START=.43;
// v4.20: a readable traveling wave (~1.9s overall), not a quick shock.
// Cast/flash/slash timing is unchanged; only the visual terrain recovery changes.
const TERRAIN_IMPACT_DURATION=2.10;
const TERRAIN_PRESS_TIME=.155;
const TERRAIN_RELEASE_TIME=.87;
// v4.30: exact user-confirmed After Effects keyframe cadence at 29.97 fps.
// Individual group: down 10 frames, recover 31 frames (41 total);
// consecutive ripple groups start exactly 5 frames apart. These timings
// replace the mistaken v4.29 fast 0.325s action / 60%-of-cycle stagger.
// A ripple is never forced to fit one global end time.
const PHASE2_RIPPLE_REFERENCE_FPS=29.97;
const PHASE2_RIPPLE_PRESS_FRAMES=10;
const PHASE2_RIPPLE_RELEASE_FRAMES=31;
const PHASE2_RIPPLE_STAGGER_FRAMES=5;
const PHASE2_RIPPLE_PRESS_TIME=PHASE2_RIPPLE_PRESS_FRAMES/PHASE2_RIPPLE_REFERENCE_FPS;
const PHASE2_RIPPLE_RELEASE_TIME=PHASE2_RIPPLE_RELEASE_FRAMES/PHASE2_RIPPLE_REFERENCE_FPS;
const PHASE2_RIPPLE_TILE_LIFETIME=PHASE2_RIPPLE_PRESS_TIME+PHASE2_RIPPLE_RELEASE_TIME;
const PHASE2_RIPPLE_STEP_DELAY=PHASE2_RIPPLE_STAGGER_FRAMES/PHASE2_RIPPLE_REFERENCE_FPS;
const PHASE2_RIPPLE_RHYTHM='ae-2997-5frames';
function phase2RippleDuration(steps){
 return SKILL_RIPPLE_START+(steps-1)*PHASE2_RIPPLE_STEP_DELAY+PHASE2_RIPPLE_TILE_LIFETIME+.08;
}
// Normalized speed profiles from the user's motion-graph reference:
// sharp descending velocity peak around 2/3 of the press, then an early,
// smaller rebound velocity hump followed by a long soft deceleration.
function phase2RipplePress(u){const v=clamp(u,0,1);return v*v*v*(4-3*v);}
function phase2RippleRecover(u){const v=clamp(u,0,1);return 1-(1-v)**3*(1+3*v);}
// v4.21: the public impact footprint remains readable until halfway through
// the traveling compression, then fades gently rather than blinking away.
const SKILL_AREA_START=SKILL_RIPPLE_START;
const SKILL_AREA_HOLD_TIME=.78;
const SKILL_AREA_FADE_TIME=.45;
const SKILL_AREA_DURATION=SKILL_AREA_HOLD_TIME+SKILL_AREA_FADE_TIME;
function queueTerrainImpact(caster,kind='sweep',radius=2,center=null,style=null){
 if(!caster||state.phase!=='combat')return false;
 const cx=center?.x??caster.x,cz=center?.z??caster.z;
 if(![cx,cz,radius].every(Number.isFinite)||radius<=0)return false;
 const heading=Number.isFinite(caster.bodyHeading)?caster.bodyHeading:(caster.heading||0);
 // v4.22: snapshot the world-space cast origin. Moving/rotating the caster
 // after release must NOT drag the delayed ground wave or cast stroke along.
 const evt={x:cx,z:cz,castX:cx,castZ:cz,heading,kind,radius,at:state.time,
  duration:style==='whirlwind-final'||kind==='lane'?phase2RippleDuration(kind==='lane'?3:4):TERRAIN_IMPACT_DURATION,
  ...(style==='whirlwind-final'||kind==='lane'?{rhythm:PHASE2_RIPPLE_RHYTHM}:{}),
  // Stronger than v4.17, but clamped for overlap/mobile performance.
  depth:Math.min(.315,.245+radius*.023)};
 // Cosmetic timeline is host-authored and piggybacks on the existing snapshots.
 const effects=state.terrainImpacts||(state.terrainImpacts=[]);
 effects.push(evt);if(effects.length>16)effects.splice(0,effects.length-16);
 return true;
}
function impactOrigin(impact){
 // Backward-compatible with older snapshots that only provided x/z.
 return {x:impact.castX??impact.x,z:impact.castZ??impact.z};
}
// Three tiles ACROSS the face of the Hero, one row ahead, swept left to
// right. These are not three tiles of FORWARD depth or a 180-degree cone.
// Facing snaps to eight directions so diagonals have the same exact width.
// For north (+z): [x-1,z+1], [x,z+1], [x+1,z+1].
function wideSlashSweepCells(cx,cz,heading){
 const octant=Math.round(Math.atan2(Math.sin(heading||0),Math.cos(heading||0))/(Math.PI/4));
 const angle=octant*Math.PI/4;
 const fx=Math.round(Math.sin(angle)),fz=Math.round(Math.cos(angle));
 const rx=Math.round(Math.cos(angle)),rz=-Math.round(Math.sin(angle));
 const x=Math.round(cx)+fx,z=Math.round(cz)+fz;
 return [-1,0,1].map((offset,i)=>({x:x+rx*offset,z:z+rz*offset,step:i+1}));
}
function wideSlashSweepStep(cx,cz,heading,x,z){
 const cellX=Math.round(x),cellZ=Math.round(z);
 const cell=wideSlashSweepCells(cx,cz,heading).find(t=>t.x===cellX&&t.z===cellZ);
 return cell?cell.step:null;
}
function impactTileTime(impact,x,z){
 const origin=impactOrigin(impact);
 const dx=x-origin.x,dz=z-origin.z,d=Math.hypot(dx,dz),r=Math.max(.001,impact.radius);
 const gx=Math.round(origin.x),gz=Math.round(origin.z),ax=Math.abs(x-gx),az=Math.abs(z-gz);
 if(impact.kind==='lane'){
  const step=wideSlashSweepStep(origin.x,origin.z,impact.heading,x,z);
  return step===null?null:{delay:(step-1)*PHASE2_RIPPLE_STEP_DELAY,weight:1-.075*(step-1),ring:step-1};
 }
 if(impact.kind==='square9'){
  // Future exact 3x3 spell: center, cardinal neighbors, then corners.
  if(ax>1||az>1)return null;
  const ring=ax+az;
  return {delay:ring*.205,weight:ring===0?1:ring===1?.93:.83,ring};
 }
 if(impact.kind==='radial'||impact.kind==='diamond13'){
  // Whirlwind video: red center -> blue inner cross -> yellow diagonals ->
  // purple outer cross. 1 + 4 + 4 + 4 = 13 cosmetic tiles.
  if(impact.rhythm===PHASE2_RIPPLE_RHYTHM){
   let stage=-1;
   if(ax===0&&az===0)stage=0;
   else if(ax+az===1)stage=1;
   else if(ax===1&&az===1)stage=2;
   else if((ax===2&&az===0)||(ax===0&&az===2))stage=3;
   return stage<0?null:{delay:stage*PHASE2_RIPPLE_STEP_DELAY,weight:[1,.93,.86,.80][stage],ring:stage};
  }
  // Historical 1/2/3 diamond: 1 center + 4 cardinal + 8 outer = 13.
  // Smaller targeted impacts (Falling Blade) stop after the first ring.
  const ring=ax+az,maxRing=Math.min(2,Math.max(0,Math.round(r)));
  if(ring>maxRing)return null;
  return {delay:ring*((impact.rhythm==='full-cycle-60')?PHASE2_RIPPLE_STEP_DELAY:.205),
   weight:ring===0?1:ring===1?.93:.83,ring};
 }
 if(d>r+.001)return null;
 if(impact.kind==='sweep'){
  // Legacy wide sweep ripple retained for older skill effects.
  // New Wide Slash uses the explicit 3-cell lane above.
  if(!inFrontHalfArc(dx,dz,impact.heading))return null;
  // Heading 0 faces +z; local left is -x. Respect facing, not camera yaw.
  const right=dx*Math.cos(impact.heading)-dz*Math.sin(impact.heading);
  return {delay:clamp((right/r+1)/2,0,1)*.42,weight:.77+.23*(1-d/r)};
 }
 return {delay:clamp(d/r,0,1)*.42,weight:.77+.23*(1-d/r)};
}
function tileCompressionAt(x,z,now=state.time){
 if(x<0||z<0||x>=W||z>=H||obstacles.has(`${x},${z}`))return 0;
 let compressed=0;
 for(const impact of state.terrainImpacts||[]){
  const sample=impactTileTime(impact,x,z);if(!sample)continue;
  const t=now-impact.at-SKILL_RIPPLE_START-sample.delay;
  const referenceMotion=impact.rhythm===PHASE2_RIPPLE_RHYTHM;
  const cycle60=referenceMotion||impact.rhythm==='full-cycle-60';
  const pressTime=cycle60?PHASE2_RIPPLE_PRESS_TIME:TERRAIN_PRESS_TIME;
  const releaseTime=cycle60?PHASE2_RIPPLE_RELEASE_TIME:TERRAIN_RELEASE_TIME;
  if(t<=1e-9||t>=pressTime+releaseTime)continue;
  // The four-stage / three-stage reference animation uses the original
  // easing curve across fixed 10f down / 31f up keyframes; groups begin 5f apart.
  const down=referenceMotion?phase2RipplePress(t/pressTime):cycle60?clamp(t/pressTime,0,1):1-Math.pow(1-clamp(t/pressTime,0,1),2.15);
  const release=clamp((t-pressTime)/releaseTime,0,1);
  compressed+=impact.depth*sample.weight*down*(referenceMotion?1-phase2RippleRecover(release):cycle60?1-release:Math.pow(1-release,1.7));
 }
 return clamp(compressed,0,.42);
}
// Area indicators are separate from 13-cell cosmetic displacement patterns.
// Wide Slash uses the same 3-cell transverse sweep for hits, highlights and ripple.
// The legacy front-half-plane helper below supports older arc effects.
function inFrontHalfArc(dx,dz,heading){
 return dx*Math.sin(heading||0)+dz*Math.cos(heading||0)>=-1e-7;
}
function skillAreaTiles(area){
 const tiles=[],origin=impactOrigin(area),cx=origin.x,cz=origin.z,r=area.radius||0;
 if(![cx,cz,r].every(Number.isFinite)||r<0)return tiles;
 const xmin=Math.max(0,Math.floor(cx-r-1)),xmax=Math.min(W-1,Math.ceil(cx+r+1));
 const zmin=Math.max(0,Math.floor(cz-r-1)),zmax=Math.min(H-1,Math.ceil(cz+r+1));
 if(area.kind==='lane')return wideSlashSweepCells(cx,cz,area.heading).filter(({x,z})=>!blocked(x,z));
 for(let z=zmin;z<=zmax;z++)for(let x=xmin;x<=xmax;x++){
  if(blocked(x,z))continue;
  // Targeted effects show one affected tile, not an invented splash radius.
  const distance=Math.hypot(x-cx,z-cz);
  const inArc=area.kind!=='arc'||inFrontHalfArc(x-cx,z-cz,area.heading);
  if(area.kind==='target'?(x===Math.round(cx)&&z===Math.round(cz)):
     distance<=r+1e-6&&inArc)tiles.push({x,z});
 }
 return tiles;
}
// Return only OUTER tile edges, never internal grid lines. The visible outline
// therefore reads as one skill footprint, instead of a jumble of bright boxes.
function skillAreaBoundaryEdges(tiles){
 const cells=new Set(tiles.map(p=>`${p.x},${p.z}`)),edges=[];
 for(const {x,z} of tiles){
  if(!cells.has(`${x},${z-1}`))edges.push({x,z,ax:x-.5,az:z-.5,bx:x+.5,bz:z-.5});
  if(!cells.has(`${x+1},${z}`))edges.push({x,z,ax:x+.5,az:z-.5,bx:x+.5,bz:z+.5});
  if(!cells.has(`${x},${z+1}`))edges.push({x,z,ax:x+.5,az:z+.5,bx:x-.5,bz:z+.5});
  if(!cells.has(`${x-1},${z}`))edges.push({x,z,ax:x-.5,az:z+.5,bx:x-.5,bz:z-.5});
 }
 return edges;
}
function queueSkillArea(caster,area){
 if(!caster||!area||state.phase!=='combat')return false;
 const evt={x:area.x,z:area.z,castX:area.x,castZ:area.z,radius:area.radius??0,kind:area.kind||'aoe',heading:area.heading??caster.bodyHeading??caster.heading??0,
  color:colors[caster.type]||'#e3d5ad',at:state.time,duration:SKILL_AREA_START+SKILL_AREA_DURATION};
 if(!skillAreaTiles(evt).length)return false;
 const areas=state.skillAreas||(state.skillAreas=[]);areas.push(evt);
 if(areas.length>16)areas.splice(0,areas.length-16);
 return true;
}
// v4.25 — Two manually-cast Lone Hero skills with discrete windup/impact.
// These are host simulation states; spectators still see ordinary replicated
// body facing, strikes, timed terrain, and area presentation.
const WIDE_SLASH_RADIUS=3; // Three transverse grid tiles, one row ahead.
const WHIRLWIND_RADIUS=2.3;
const LONE_RADIAL_SKILL_RADIUS={1:WHIRLWIND_RADIUS,2:2.45,3:3.2};
const PHASE2_SKILL_TIMINGS={0:{windup:.37,duration:.77,cooldown:8},1:{windup:.42,duration:1.01,cooldown:12,bonusDelay:.26}};
const PHASE2_ATTACK_ANIMATION=.34;
let loneCastSerial=0;
function wireLoneCast(cast){
 return {serial:cast.serial,which:cast.which,elapsed:cast.elapsed,heading:cast.heading,
  firstHit:cast.firstHit,secondHit:cast.secondHit,extraSpin:cast.extraSpin};
}
function announceLoneCast(s,cast){
 if(net.mode!=='host'||!net.focusPeers.size)return;
 const packet={kind:'loneCast',id:s.id,battle:focusBattleKey(),cast:wireLoneCast(cast)};
 for(const [peer,auth] of net.focusPeers)p2pSend('focus',{...packet,epoch:auth.epoch},peer);
}
// A training-only ACTIVE cooldown override. Passive timers, main attack rate,
// Kael coordination and autonomous Archer Backup stay unchanged.
function activeSkillCooldown(base){return state.training&&state.trainingFastActives?1:base;}

function phase2SkillTargets(s,which,heading=s.bodyHeading??s.heading){
 const radius=which===0?WIDE_SLASH_RADIUS:WHIRLWIND_RADIUS;
 return state.enemies.filter(e=>e.hp>0&&(which===0?
  wideSlashSweepStep(s.x,s.z,heading,e.x,e.z)!==null:dist(s,e)<=radius+1e-6));
}
function phase2MarkedTarget(s){return state.enemies.find(e=>e.id===s.selectedEnemyId&&e.hp>0)||null;}
function phase2CastHeading(s,which){
 if(which!==0)return s.bodyHeading??s.heading;
 const marked=phase2MarkedTarget(s);
 return marked?Math.atan2(marked.x-s.x,marked.z-s.z):s.bodyHeading??s.heading;
}
function phase2StartLoneSkill(s,which,fromQueue=false,directedHeading){
 if(battlefieldRecoveryPaused()||!s?.alive||s.assistTargetId!==undefined||s.archetype!=='lone'||which>1||which<0||which>=s.cost)return false;
 if((s[which===0?'cooldown':'cooldown2']||0)>0||s.skillCast)return false;
 if(!fromQueue&&(s.ordinaryBusyRemaining||0)>0){
  // Queue only behind an already-started basic attack, NEVER behind a skill.
  if(s.skillRequested===undefined)s.skillRequested=which;
  return false;
 }
 const heading=directedHeading??phase2CastHeading(s,which);
 if(!phase2SkillTargets(s,which,heading).length){notify('No enemy in that skill area.',1.2);return false;}
 const timing=PHASE2_SKILL_TIMINGS[which];
 cancelRespawnProtection(s,'offensive-action');deferOrdinaryAction(s,'active-skill');
 s.skillCast={serial:++loneCastSerial,which,elapsed:0,heading,extraSpin:which===1&&upgradeLevel(s.owner,'hero-extra-whirlwind-spin')>0,initialTargetId:directedHeading===undefined?(phase2MarkedTarget(s)?.id??null):null,firstHit:false,secondHit:false};
 s[which===0?'cooldown':'cooldown2']=activeSkillCooldown(timing.cooldown);
 s.moveVelocity=0;
 s.aimHeading=heading;s.bodyHeading=heading;s.combatFaceTime=timing.duration;
 announceLoneCast(s,s.skillCast);
 notify(`${s.name} · ${which===0?'Wide Slash':'Whirlwind'}!`,1.2);
 dirty=true;return true;
}
function phase2ResolveLoneSpin(s,cast,bonus=false){
 const which=cast.which;
 // First authoritative swing is commitment, after the existing windup.
 const offense=cast.offense||(cast.offense=captureOffense(s));
 const damage=offense.combinedATK*(which===0?1.5:1);
 const action=beginCombatAction(s,bonus?'secondary':'skill',{
  source:bonus?'hero-extra-whirlwind-spin':which===0?'wide-slash':'whirlwind',
  parent:bonus?cast.firstAction:null,offense
 });
 if(!action)return;
 if(!bonus)cast.firstAction=action;
 const enemies=phase2SkillTargets(s,which,cast.heading);
 for(const enemy of enemies)resolveCombatEnemyHit(action,enemy,damage);
 const aim=enemies[0]||{x:s.x+Math.sin(cast.heading)*1.1,z:s.z+Math.cos(cast.heading)*1.1};
 strike(s,aim,which===0?'slash':'skill');
 // A two-spin Whirlwind must produce ONE ripple, AFTER the entire casting
 // motion (not one shock per hit). Wide Slash keeps its hit-time front cue.
 if(which===0){
  queueTerrainImpact(s,'lane',WIDE_SLASH_RADIUS);
  queueSkillArea(s,{x:s.x,z:s.z,radius:WIDE_SLASH_RADIUS,kind:'lane',heading:cast.heading});
 }
 if(bonus)pushCombatEvent({event:'trigger',kind:'secondary',actionId:action.id,actorId:s.id,
  source:'hero-extra-whirlwind-spin'});
}
function phase2UpdateLoneCast(s,dt){
 const cast=s.skillCast;
 if(!cast)return;
 cast.elapsed+=dt;
 const timing=PHASE2_SKILL_TIMINGS[cast.which];
 // Track the explicitly marked target during windup; commit on the swing.
 if(cast.which===0&&!cast.firstHit&&cast.initialTargetId!==null){
  const target=state.enemies.find(e=>e.id===cast.initialTargetId&&e.hp>0);
  if(target)cast.heading=Math.atan2(target.x-s.x,target.z-s.z);
 }
 s.aimHeading=cast.heading;s.bodyHeading=cast.heading;
 if(!cast.firstHit&&cast.elapsed>=timing.windup){
  cast.firstHit=true;phase2ResolveLoneSpin(s,cast);
  announceLoneCast(s,cast);
 }
 if(cast.which===1&&cast.firstHit&&!cast.secondHit&&
    upgradeLevel(s.owner,'hero-extra-whirlwind-spin')>0&&
    cast.elapsed>=timing.windup+timing.bonusDelay){
  cast.secondHit=true;phase2ResolveLoneSpin(s,cast,true);
  announceLoneCast(s,cast);
 }
 if(cast.elapsed>=timing.duration){
  if(cast.which===1&&!cast.finalRippleQueued){
   cast.finalRippleQueued=true;
   // Snapshot the final cast position, only after the last spin ends.
   queueTerrainImpact(s,'radial',WHIRLWIND_RADIUS,null,'whirlwind-final');
   queueSkillArea(s,{x:s.x,z:s.z,radius:WHIRLWIND_RADIUS,kind:'aoe',heading:cast.heading});
  }
  delete s.skillCast;s.combatFaceTime=0;
 }
}
// Pure effective inputs: percentage bonuses are fractions, not formatted UI values.
// Generic stat-item aggregation remains Batch3; no new progression is activated.
function evaluateCombinedATK(baseATK,flatATK=0,percentageATK=0,contribution=1){
 if(![baseATK,flatATK,percentageATK,contribution].every(Number.isFinite))return NaN;
 return Math.max(0,(baseATK+flatATK)*contribution*(1+percentageATK));
}
function unitAttackContribution(s){
 if(!s||s.retired||s.alive===false||s.hp<=0)return 0;
 const count=Number.isFinite(s.soldiers)?Math.max(0,Math.floor(s.soldiers)):0;
 if(s.archetype==='hero')return COMBAT_ATK_PROFILE.warbandHero+
  COMBAT_ATK_PROFILE.warbandSoldier*Math.min(count,COMBAT_ATK_PROFILE.warbandMaxSoldiers);
 if(s.archetype==='regiment'){
  const maximum=Number.isFinite(s.soldiersMax)&&s.soldiersMax>0?s.soldiersMax:COMBAT_ATK_PROFILE.regimentMaxModels;
  return Math.min(count,maximum)/maximum;
 }
 return 1; // Lone Heroes and current single-model enemies have no soldier dependency.
}
function evaluateUnitCombinedATK(s,{flatATK=0,percentageATK=0,heroFlatATK=0}={}){
 const contribution=unitAttackContribution(s);
 const general=evaluateCombinedATK(s?.damage,flatATK,percentageATK,contribution);
 // An already-effective, explicitly hero-targeted flat amount belongs to the
 // surviving hero, not to all five members. No current item supplies this input.
 const individual=s?.archetype==='hero'&&contribution>0&&Number.isFinite(heroFlatATK)&&Number.isFinite(percentageATK)?heroFlatATK*(1+percentageATK):0;
 return Math.max(0,general+individual);
}
function currentCombinedATK(s,modifiers={}){
 const base=evaluateUnitCombinedATK(s,modifiers);
 if(!s?.archetype)return base; // Existing enemies do not receive allied support auras.
 const nearby=state.squads.filter(a=>a!==s&&a.alive&&!a.retired&&a.archetype==='regiment'&&dist(a,s)<=2.6);
 const aura=Math.min(.36,nearby.reduce((v,a)=>v+(a.type==='knight'?.04:.05),0));
 return base*(form[s.formation]?.damage??1)*(1+aura);
}
function offensiveDamageMultiplier(s,rank=upgradeLevel(s?.owner,'lone-damage-training')){
 return s?.archetype==='lone'?1+.1*rank:1;
}
function captureOffense(s,modifiers={}){
 return Object.freeze({combinedATK:currentCombinedATK(s,modifiers),
  damageMultiplier:offensiveDamageMultiplier(s,modifiers.damageTrainingRank),
  formationMultiplier:form[s?.formation]?.damage??1,
  defenseIgnore:sumDamageModifiers(s?.defenseIgnoreSources)});
}
function hasOffensiveAttackCapability(s){
 return !!s&&s.type!=='healer'&&unitAttackContribution(s)>0;
}
// Compatibility wrapper: one formula, no rounding and no actions/counters/UI writes.
function phase2SurvivingPower(s){return currentCombinedATK(s);}
function phase2RegimentHasBackup(s){return s.archetype==='regiment'&&['vanguard','lancer','knight'].includes(s.type)&&
 upgradeLevel(s.owner,'regiment-archer-backup')>0;}
function phase2MemberCanReach(s,target){
 if(!s.alive||s.retired)return false;
 const layout=formationLayout(s);
 if(s.archetype==='lone')return dist(s,target)<=s.range+.001;
 if(s.archetype==='hero'){
  if(dist(s,target)<=s.range+.001)return true; // Hero is always present.
  for(let i=0;i<s.soldiers;i++){
   const off=formationMemberOffset(s,layout.soldiers[i%layout.soldiers.length],i,false);
   if(dist({x:s.x+off.x,z:s.z+off.z},target)<=s.range+.001)return true;
  }
  return false;
 }
 const meleeCount=phase2RegimentHasBackup(s)?Math.max(0,s.soldiers-1):s.soldiers;
 for(let i=0;i<meleeCount;i++){
  const slots=phase2RegimentHasBackup(s)?(s.regimentHalf===0?[0,2,3,4]:[0,1,3,4]):[0,1,2,3,4];
  const off=formationMemberOffset(s,layout.soldiers[slots[i]],slots[i],false);
  if(dist({x:s.x+off.x,z:s.z+off.z},target)<=s.range+.001)return true;
 }
 return false;
}
function eligibleCoordinationAllies(kael,target){
 return state.squads.filter(s=>s!==kael&&s.alive&&!s.retired&&s.owner===kael.owner&&
  dist(s,kael)<=9+1e-6&&(!phase2RegimentHasBackup(s)||s.soldiers>1)&&
  phase2MemberCanReach(s,target));
}
function coordinateSingleAttack(s,target,parent,kael){
 if(!hasOffensiveAttackCapability(s))return false;
 const offense=captureOffense(s),amount=offense.combinedATK*.2;
 if(amount<=0)return false;
 const action=beginCombatAction(s,'secondary',{source:'kael-coordinated-attack',parent,offense});
 if(!action)return false;
 strike(s,target,s.type==='archer'?'bow':'stab');
 // Tactical pulse, same lightweight strikes array already sent to guests.
 state.strikes.push({kind:'coord',x:kael.x,z:kael.z,tx:s.x,tz:s.z,life:.32,max:.32});
 if(s.type==='archer'){
  state.pendingSecondaryArrows.push({action,targetId:target.id,amount,at:state.time+.58});
 }else resolveCombatEnemyHit(action,target,amount);
 return true;
}
function phase2UpdateSecondaryArrows(){
 const remains=[];
 for(const arrow of state.pendingSecondaryArrows||[]){
  if(arrow.at>state.time){remains.push(arrow);continue;}
  const target=state.enemies.find(e=>e.id===arrow.targetId&&e.hp>0);
  if(target)resolveCombatEnemyHit(arrow.action,target,arrow.amount);
 }
 state.pendingSecondaryArrows=remains;
}
// Wren's fifth MAIN action is replaced, not followed by, this one piercing
// strike. Combined warband power already accounts for lost soldier models.
function phase2WrenPiercingStrike(s,target,action){
 const dx=target.x-s.x,dz=target.z-s.z,mag=Math.hypot(dx,dz)||1;
 const ux=dx/mag,uz=dz/mag;
 const amount=action.offense.combinedATK*.70;
 const hits=state.enemies.filter(e=>{
  if(e.hp<=0)return false;
  const ex=e.x-s.x,ez=e.z-s.z;
  const along=ex*ux+ez*uz,across=Math.abs(ex*uz-ez*ux);
  return along>=-.01&&along<=5+.01&&across<=.52;
 });
 for(const e of hits)resolveCombatEnemyHit(action,e,amount);
 strike(s,{x:s.x+ux*5,z:s.z+uz*5},'piercing');
 pushCombatEvent({event:'trigger',kind:'main',actionId:action.id,actorId:s.id,
  source:'wren-piercing-strike',targetId:target.id,targets:hits.map(e=>e.id),amount});
 return hits.length;
}
function phase2UpdateBackupArcher(s,dt){
 if(!phase2RegimentHasBackup(s)||!s.alive||s.soldiers<1){s.backupAttack=0;return;}
 s.backupAttack=(s.backupAttack??0)-dt;
 if(s.backupAttack>0)return;
 const inRange=state.enemies.filter(e=>e.hp>0&&dist(s,e)<=3.4+1e-6)
  .sort((a,b)=>dist(s,a)-dist(s,b));
 if(!inRange.length)return;
 const melee=state.enemies.filter(e=>e.hp>0&&dist(s,e)<=s.range+.001)
  .sort((a,b)=>dist(s,a)-dist(s,b))[0];
 const target=inRange.find(e=>e!==melee)||inRange[0];
 s.backupAttack=1.08;
 const action=beginCombatAction(s,'secondary',{source:'regiment-archer-backup'});
 resolveCombatEnemyHit(action,target,action.offense.combinedATK*.5);
 strike(s,target,'bow');
}

function skill(id,which=0,directedHeading,focusGeneration){
 const s=state.squads[id];if(net.mode==='guest'||battlefieldRecoveryPaused()||state.ended||!s||!s.alive||s.assistTargetId!==undefined||s.pendingAssistTargetId!==undefined||state.phase!=='combat')return;
 const cdKey=which===0?'cooldown':`cooldown${which+1}`;
 if((s[cdKey]||0)>0||s.archetype==='regiment'||s.skillCast||s.activeSkillBusyRemaining>0)return;
 if(s.archetype!=='lone'&&which!==0)return;
 if(s.archetype==='lone'&&which>=s.cost)return;
 if(s.ordinaryBusyRemaining>0){
  if(s.skillRequested===undefined)s.skillRequested=focusGeneration===undefined&&directedHeading===undefined?
   which:{which,heading:directedHeading,focusGeneration};
  return;
 }
 if(s.archetype==='lone'&&which<=1){
  if(which===0&&focusGeneration!==undefined){
   const focus=focusSessionFor(s);
   if(focus?.generation!==focusGeneration)return;
   const aim=acquireFocusSlash(s,focus,directedHeading);
   const started=phase2StartLoneSkill(s,which,false,aim.heading);
   if(focusAttackTrace)recordFocusAttackTrace('skill-target-acquired',s,focus,aim.source,
    {which,targetId:aim.targetId,heading:aim.heading,started});
  }else phase2StartLoneSkill(s,which,false,directedHeading);
  return;
 }
 const nearest=state.enemies.filter(e=>e.hp>0&&dist(s,e)<=s.range+1.6).sort((a,b)=>dist(s,a)-dist(s,b))[0];let used=false,skillName='',areaPlan=null;
 const offense=captureOffense(s);
 let skillAttack=null;const skillDamage=(target,amount)=>{if(!skillAttack)skillAttack=beginCombatAction(s,'skill',{source:'skill-'+which,offense});return resolveCombatEnemyHit(skillAttack,target,amount)};
 const strikeEnemies=(range,dmg,impactKind='radial')=>{const near=state.enemies.filter(e=>e.hp>0&&dist(s,e)<=range);for(const e of near)skillDamage(e,dmg);if(near.length){strike(s,near[0],'skill');queueTerrainImpact(s,impactKind,range);areaPlan={x:s.x,z:s.z,radius:range,kind:'aoe'}}return !!near.length};
 if(s.archetype==='lone'){
  if(which===2){used=strikeEnemies(LONE_RADIAL_SKILL_RADIUS[which],120+16*s.level,'radial');skillName='Champion Whirl';}
  if(which===3){used=strikeEnemies(LONE_RADIAL_SKILL_RADIUS[which],220+24*s.level,'radial');skillName='Legendfall';}
 }else{
  const mult=offense.formationMultiplier;
  if(s.type==='vanguard'){used=strikeEnemies(1.9,48*mult,'radial');skillName='Roundhouse';}
  else if(s.type==='lancer'&&nearest){skillDamage(nearest,100*mult);strike(s,nearest,'stab');used=true;areaPlan={x:nearest.x,z:nearest.z,kind:'target'};skillName='Long Thrust';}
  else if(s.type==='archer'&&nearest){skillDamage(nearest,112*mult);strike(s,nearest,'bow');used=true;areaPlan={x:nearest.x,z:nearest.z,kind:'target'};skillName='Bullseye';}
  else if(s.type==='healer'){const friend=healTarget(s);if(friend){
   const heal=beginCombatAction(s,'skill',{source:'focused-mend'});heal.primaryHealPower=heal.offense.combinedATK*(72/17);
   recordCombatHeal(heal,friend,heal.primaryHealPower);strike(s,friend,'heal');used=true;
   areaPlan={x:friend.x,z:friend.z,kind:'target'};skillName='Focused Mend';
  }}
 }
 if(!used){notify('No target in range for that skill.',1.3);return}
 s.activeSkillBusyRemaining=ORDINARY_ACTION_CONFIG.executionDuration;deferOrdinaryAction(s,'active-skill');
 queueSkillArea(s,areaPlan);
 s[cdKey]=activeSkillCooldown(which===0?s.cd:which===1?11:which===2?15:22);notify(`${s.name} · ${skillName}!`,1.3);dirty=true
}
// Tactical modes are independent of formation and of the viewer's armed choice.
function manualOrderTarget(s){
 const o=s?.tacticalOrder;
 return o?.kind==='manualAttack'&&o.stage==='target'?state.enemies.find(e=>e.id===o.targetId&&e.hp>0)||null:null;
}
function tacticalCombatTarget(s){
 if(!s?.tacticalOrder)return null;
 return manualOrderTarget(s)||state.enemies.find(e=>e.id===s.tacticalOrder?.engagementTargetId&&e.hp>0)||null;
}
function validTacticalDestination(s,a,owner){
 return net.mode!=='guest'&&state.phase==='combat'&&!state.ended&&!!s?.alive&&!s.retired&&s.owner===owner&&
  validTacticalMode(a?.mode)&&Number.isInteger(a.x)&&Number.isInteger(a.z)&&!blocked(a.x,a.z)&&
  (pf(s,a).length>0||dist(s,a)<=.65);
}
function validManualTarget(s,a,owner){
 return net.mode!=='guest'&&state.phase==='combat'&&!state.ended&&!!s?.alive&&!s.retired&&s.owner===owner&&
  a?.type==='attack'&&(a.mode===undefined||validTacticalMode(a.mode))&&Number.isSafeInteger(a.targetId)&&a.targetId>0&&
  Number.isInteger(a.x)&&Number.isInteger(a.z)&&!blocked(a.x,a.z)&&state.enemies.some(e=>e.id===a.targetId&&e.hp>0);
}
function clearTacticalOrder(s){
 if(!s)return;
 s.tacticalMode='neutral';
 if(!s.tacticalOrder)return;
 delete s.tacticalOrder;s.route=[];
}
function clearTacticalOrders(){
 disarmTacticalCommand();
 for(const s of state?.squads||[])clearTacticalOrder(s);
 net.pendingTargets.clear();
}
function assignedTacticalOrder(mode,destination){
 const o={kind:mode,destination:{...destination},stage:'advance',arrived:false};
 if(mode==='defend')o.anchor={...destination};
 return o;
}
function resumeAssignedTacticalOrder(s){
 const previous=s.tacticalOrder,mode=squadTacticalMode(s);
 if(mode==='neutral'){clearTacticalOrder(s);return;}
 s.tacticalOrder=assignedTacticalOrder(mode,previous.anchor||previous.destination);s.route=[];
}
function suspendTacticalOrders(){
 disarmTacticalCommand();
 // Between waves the map/positions are unchanged: keep assigned modes/anchors.
 for(const s of state?.squads||[]){
  if(!s.alive||s.retired||s.assistTargetId!==undefined){clearTacticalOrder(s);continue;}
  const o=s.tacticalOrder;if(!o)continue;
  if(o.kind==='manualAttack')resumeAssignedTacticalOrder(s);
  else if(o.engagementTargetId!==undefined){delete o.engagementTargetId;o.stage='return';s.route=[];delete o.goalX;delete o.goalZ;}
 }
 net.pendingTargets.clear();
}
function applyManualTarget(s,a,owner){
 if(!validManualTarget(s,a,owner))return false;
 const mode=a.mode??squadTacticalMode(s),previous=s.tacticalOrder;
 // Ordinary targeting overrides the enemy, not the squad's fixed base order.
 // Explicitly armed Attack-Move/Defense still designates a new destination.
 const base=a.mode===undefined&&mode!=='neutral'&&previous?(previous.anchor||previous.destination):a;
 const destination={x:base.x,z:base.z};s.tacticalMode=mode;
 s.tacticalOrder={kind:'manualAttack',targetId:a.targetId,destination,stage:'target'};
 if(mode==='defend')s.tacticalOrder.anchor={...destination};
 localMoveTargets.delete(s.id);s.route=[];updateManualTargetOrder(s);dirty=true;return true;
}
function applyTacticalDestination(s,a,owner){
 if(!validTacticalDestination(s,a,owner))return false;
 clearTacticalOrder(s);s.tacticalMode=a.mode;localMoveTargets.delete(s.id);
 if(a.mode==='neutral')move(s,a.x,a.z);
 else{s.tacticalOrder=assignedTacticalOrder(a.mode,{x:a.x,z:a.z});updateManualTargetOrder(s);}
 dirty=true;return true;
}
// Navigation tolerances only: these never change the strict combat range gate.
const PURSUIT_REPLAN_SECONDS=.25,PURSUIT_RANGE_INSET=.12;
function manualTargetRoute(s,target,allowed=null){
 const collect=radius=>{
  const tiles=[];
  for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(!blocked(x,z)&&(!allowed||allowed(x,z))&&dist({x,z},target)<=radius+.001)tiles.push({x,z});
  tiles.sort((a,b)=>navigationCost(s,a)-navigationCost(s,b)||dist(target,a)-dist(target,b)||a.z-b.z||a.x-b.x);
  for(const point of tiles){
   const route=pf(s,point,allowed);
   if(route.length)return route;
   if(dist(s,point)>.025&&dist(s,point)<=.65)return [{...point}];
  }
  return null;
 };
 // Approach a reachable firing position, not a repeatedly moving enemy center.
 // Keep a strict-range fallback for terrain where only the edge is reachable.
 return collect(Math.max(.05,s.range-PURSUIT_RANGE_INSET))||collect(s.range);
}
function pursueTacticalTarget(s,o,target,allowed=null){
 const distance=dist(s,target),range=s.range+.001,settledRange=Math.max(.05,s.range-PURSUIT_RANGE_INSET);
 // Settle a little INSIDE legal range, restart at the actual range edge.
 // The combat loop still attacks only within its unchanged strict range.
 if(distance<=settledRange||(o.inAttackPosition&&distance<=range)){
  if(s.route.length)s.route=[];
  o.inAttackPosition=true;o.rollingGoal=false;return true;
 }
 o.inAttackPosition=false;
 const x=Math.round(target.x),z=Math.round(target.z);
 const validRoute=s.route.length&&(!allowed||s.route.every(p=>allowed(p.x,p.z)));
 o.rollingGoal=(target.moveVelocity||0)>.09;
 if(validRoute&&((o.goalX===x&&o.goalZ===z)||state.time<(o.nextRepathAt||0)))return true;
 const route=manualTargetRoute(s,target,allowed);if(!route){
  o.rollingGoal=false;
  if(distance<=range){if(s.route.length)s.route=[];o.inAttackPosition=true;return true;}
  return false;
 }
 s.route=route;o.goalX=x;o.goalZ=z;o.nextRepathAt=state.time+PURSUIT_REPLAN_SECONDS;return true;
}
function travelToTacticalDestination(s,o){
 o.rollingGoal=false;
 const destination=o.anchor||o.destination;
 if(dist(s,destination)<.025){s.route=[];o.stage='idle';o.arrived=true;return;}
 if(!s.route.length){
  const route=pf(s,destination);
  if(!route.length&&dist(s,destination)<=.65&&!blocked(destination.x,destination.z))route.push({...destination});
  if(!route.length){o.stage='blocked';return;}
  s.route=route;
 }
}
function updateAssignedTacticalOrder(s,o){
 // Mira's automatic combat is healing, not an offensive basic attack. Keep
 // support squads travelling/healing rather than trapping them in a chase
 // they cannot resolve. Explicit manual pursuit is handled above this stage.
 if(s.type==='healer'){delete o.engagementTargetId;travelToTacticalDestination(s,o);return;}
 const defending=squadTacticalMode(s)==='defend',anchor=o.anchor||o.destination;
 const radius=defensiveConfig().defensivePursuitRadius;
 const inside=p=>dist(p,anchor)<=radius+1e-7;
 const allowed=defending?(x,z)=>inside({x,z}):null;
 let target=state.enemies.find(e=>e.id===o.engagementTargetId&&e.hp>0)||null;
 if(target&&defending&&(!inside(target)||!inside(s))){
  // En-route encounters outside the boundary may fire, but never chase there.
  if(o.arrived||dist(s,target)>s.range+.001)target=null;
 }
 if(target&&!pursueTacticalTarget(s,o,target,defending?allowed:null)){
  (o.unreachableTargets??={})[target.id]=`${Math.round(target.x)},${Math.round(target.z)}`;target=null;
 }
 if(target){o.stage='engage';return;}
 if(o.engagementTargetId!==undefined){
  delete o.engagementTargetId;delete o.goalX;delete o.goalZ;s.route=[];
  o.stage=defending&&o.arrived?'return':'advance';
 }
 // Complete a defensive return before starting another automatic pursuit.
 if(defending&&o.stage==='return'&&dist(s,anchor)>=.025){travelToTacticalDestination(s,o);return;}
 const candidates=state.enemies.filter(e=>{
  if(e.hp<=0)return false;
  if(o.unreachableTargets?.[e.id]===`${Math.round(e.x)},${Math.round(e.z)}`)return false;
  if(!defending)return dist(s,e)<=Math.max(1.3,s.range+.3);
  if(o.arrived)return inside(s)&&inside(e)&&dist(e,anchor)<=defensiveConfig().defensiveDetectionRadius+1e-7;
  return (inside(s)&&inside(e)&&dist(s,e)<=Math.max(1.3,s.range+.3))||dist(s,e)<=s.range+.001;
 }).sort((a,b)=>dist(s,a)-dist(s,b)||a.id-b.id);
 for(const candidate of candidates){
  // Outbound squads outside the circle can stop and fire, not pursue outside it.
  const canPursue=!defending||(inside(s)&&inside(candidate));
  if(!canPursue&&dist(s,candidate)>s.range+.001)continue;
  if(pursueTacticalTarget(s,o,candidate,defending&&canPursue?allowed:null)){
   o.engagementTargetId=candidate.id;o.stage='engage';return;
  }
  (o.unreachableTargets??={})[candidate.id]=`${Math.round(candidate.x)},${Math.round(candidate.z)}`;
 }
 if(o.stage==='engage')o.stage='advance';
 travelToTacticalDestination(s,o);
}
function updateManualTargetOrder(s){
 if(net.mode==='guest'||!s.tacticalOrder)return;
 if(!s.alive||s.retired){clearTacticalOrder(s);return;}
 let o=s.tacticalOrder;
 if(o.kind==='manualAttack'){
  const target=manualOrderTarget(s);
  if(target&&pursueTacticalTarget(s,o,target))return;
  // Neutral stops on target loss. The other modes resume the fixed issued tile.
  resumeAssignedTacticalOrder(s);o=s.tacticalOrder;if(!o)return;
 }
 updateAssignedTacticalOrder(s,o);
}
function action(sid,a){
 return runLocalMutation('local-squad-action',applyLocalSquadAction,sid,a);
}
function applyLocalSquadAction(sid,a){
 const focus=viewerFocusSession();
 if(focus)return sid===focus.squad.id&&a.type==='skill'?requestFocusSkill(focus,a.which):false;
 if(['assist','skip-dbno'].includes(a.type)){
  if(net.mode==='guest'){
   const sent=sendGuestCommand(sid,a);
   if(rescueTrace&&a.type==='assist')rescueTraceEvent('guest-assist',{helperId:sid,targetId:a.targetId,result:sent?'sent':'send-failed'});
   return true;
  }
  return a.type==='assist'?commandArmyAssist(sid,a.targetId,net.slot):skipArmyDBNO(sid,net.slot);
 }
 if(!owns(sid)||state.phase!=='combat'||state.ended)return false;
 const s=state.squads[sid];
 if(['move','hold','attack','tactical'].includes(a.type)&&(!s.alive||s.retired))return false;
 if(a.type==='tactical'){
  if(net.mode==='guest'&&!net.tacticalSupported){notify('This host does not support tactical modes.',1.8);return false;}
  if(!validTacticalMode(a.mode)||!Number.isInteger(a.x)||!Number.isInteger(a.z)||blocked(a.x,a.z)||(!pf(s,a).length&&dist(s,a)>.65))return false;
 }
 if(a.type==='attack'){
  if(a.mode!==undefined&&(!validTacticalMode(a.mode)||(net.mode==='guest'&&!net.tacticalSupported))){notify('This host does not support that tactical mode.',1.8);return false;}
  if(net.mode==='guest'&&!net.manualTargetSupported){notify('This host does not support manual targeting.',1.8);return false;}
  if(!Number.isSafeInteger(a.targetId)||a.targetId<=0||!state.enemies.some(e=>e.id===a.targetId&&e.hp>0)||!Number.isInteger(a.x)||!Number.isInteger(a.z)||blocked(a.x,a.z))return false;
  if(net.mode==='guest'&&!net.tacticalSupported)notify('Legacy host: target-loss behavior requires a v4.43 host.',2);
 }
 if(a.type==='move'){
  if(!Number.isInteger(a.x)||!Number.isInteger(a.z)||blocked(a.x,a.z))return false;
  if(!pf(s,a).length&&dist(s,a)>.65){notify('Cannot reach that tile.',1);return false;}
  if(net.mode!=='guest')localMoveTargets.set(sid,{x:a.x,z:a.z});
 }else if(a.type==='hold')localMoveTargets.delete(sid);
 const issued=net.mode==='guest'?sendGuestCommand(sid,a):applyAction(sid,a,net.slot);
 if(issued&&['move','hold','attack','tactical'].includes(a.type)){disarmTacticalCommand();updateTacticalDock();}
 return issued;
}
function predictGuestOrder(sid,a,seq){
 // Presentation-only movement prediction. Damage, collisions and the official route
 // still come from the host's state. Each prediction expires if the host rejects it.
 if(!['move','hold'].includes(a.type))return true;
 const s=state.squads[sid];if(!s?.alive||s.retired)return false;
 let route=[];
 if(a.type==='move'){
  if(!Number.isInteger(a.x)||!Number.isInteger(a.z)||blocked(a.x,a.z))return false;
  route=pf(s,{x:a.x,z:a.z});
  if(!route.length&&dist(s,{x:a.x,z:a.z})>.65){notify('Cannot reach that tile.',1);return false}
 }
 const prediction={seq,issuedAt:performance.now(),x:s.x,z:s.z,route:route.map(p=>({...p})),
  heading:s.heading,bodyHeading:s.bodyHeading,turnFrom:s.turnFrom,turnTo:s.turnTo,
  turnProgress:s.turnProgress,turnDuration:s.turnDuration,moveVelocity:s.moveVelocity,kind:a.type};
 // Keep the last host route independently of mutable visual/predicted routes.
 if(!guestMoveAuthority.has(sid))rememberGuestMoveAuthority(s);
 net.pendingMoves.set(sid,prediction);
 if(a.type==='move')localMoveTargets.set(sid,{x:a.x,z:a.z,seq});
 net.remoteTargets.delete('s'+sid);
 // Makes the selected squad respond on the next animation frame, rather than
 // waiting for its next network state snapshot.
 s.route=prediction.route;s.motion=(s.motion||0)+.09;dirty=true;
 return true;
}
function sendGuestCommand(sid,a){
 if(net.mode!=='guest'||!net.hostPeer){notify('Still waiting for a host connection.',2);return false;}
 // Only the room creator decides authoritative combat. A guest predicts the
 // visual route of their OWN squad and sends the same command to that host.
 const sequenced=['move','hold','attack','tactical'].includes(a.type);
 if(sequenced&&net.nextMoveSeq>=Number.MAX_SAFE_INTEGER){notify('The order sequence limit has been reached.',2);return false;}
 const seq=sequenced?++net.nextMoveSeq:undefined;
 if(a.type==='attack'||a.type==='tactical'){
  if(a.type==='tactical'&&!net.tacticalSupported){notify('This host does not support tactical modes.',1.8);return false;}
  if(a.type==='attack'&&!net.manualTargetSupported){notify('This host does not support manual targeting.',1.8);return false;}
  const old=net.pendingMoves.get(sid);if(old)discardGuestMove(sid,old.seq);
  net.pendingTargets.set(sid,{seq,issuedAt:performance.now()});
 }else if(sequenced)net.pendingTargets.delete(sid);
 if(seq!==undefined&&!predictGuestOrder(sid,a,seq))return false;
 const sent=p2pSend('cmd',{squadId:sid,action:a,...(seq!==undefined?{seq}:{})},net.hostPeer);
 if(sent===false){
  if(net.pendingMoves.get(sid)?.seq===seq)discardGuestMove(sid,seq);
  if(net.pendingTargets.get(sid)?.seq===seq)net.pendingTargets.delete(sid);
  return false;
 }
 return true;
}
function applyAction(sid,a,owner=net.slot){if(net.frameFatal||!a||net.mode==='guest'||battlefieldRecoveryPaused()||state.phase!=='combat'||state.ended)return;const s=state.squads[sid];if(a.type==='assist')return commandArmyAssist(sid,a.targetId,owner);if(a.type==='skip-dbno')return skipArmyDBNO(sid,owner);if(!s||!s.alive||s.retired||s.owner!==owner||focusSessionFor(s))return;
 if(a.type==='attack'||a.type==='tactical'){
  const accepted=a.type==='attack'?applyManualTarget(s,a,owner):applyTacticalDestination(s,a,owner);
  if(accepted)overrideArmyAssist(s);
  return accepted;
 }
 if(a.type==='move'){
  if(!Number.isInteger(a.x)||!Number.isInteger(a.z)||!move(s,a.x,a.z))return false;
  const route=s.route;clearTacticalOrder(s);s.route=route;
  overrideArmyAssist(s);return true;
 }
 if(a.type==='formation'&&s.archetype==='hero')change(sid,a.key);
 if(a.type==='skill')skill(sid,Number.isInteger(a.which)?a.which:0);
 if(a.type==='hold'){overrideArmyAssist(s);clearTacticalOrder(s);s.route=[];return true;}}
function playerAction(a){
 return runLocalMutation('local-player-action',applyLocalPlayerAction,a);
}
function applyLocalPlayerAction(a){
 if(net.mode==='guest'){sendGuestCommand(-1,a);return;}
 applyPlayerAction(net.slot,a);
}
function applyPlayerAction(owner,a){if(net.frameFatal||!players().includes(owner))return;
 if(a.type==='draft')draftPick(owner,a.choice);
 if(a.type==='purchase')processShop(owner,a.purchase||{});
 if(a.type==='reward'&&typeof a.id==='string')claimEncounterReward(owner,a.id);
 if(a.type==='continue')readyNextRunEncounter(owner);
 dirty=true;renderFlow();}
function spawn(info){const edge=[{x:0,z:Math.floor(Math.random()*H)},{x:W-1,z:Math.floor(Math.random()*H)},{x:Math.floor(Math.random()*W),z:0},{x:Math.floor(Math.random()*W),z:H-1}];let p=info.position||edge[info.side];if(blocked(p.x,p.z))p=edge.find(q=>!blocked(q.x,q.z))||{x:0,z:CRYSTAL_TILE.z};const st=info.kind==='brute'?{hp:120,dmg:11,speed:.82,rate:1.3}:info.kind==='swift'?{hp:45,dmg:7,speed:1.8,rate:.95}:info.kind==='patrol'?{hp:55,dmg:0,speed:1.45,rate:99}:{hp:55,dmg:7,speed:1.2,rate:1.2};state.enemies.push({id:++state.nextId,kind:info.kind,x:p.x,z:p.z,invulnerable:!!info.invulnerable,trainingDummy:!!info.trainingDummy,hp:st.hp,maxHp:st.hp,damage:st.dmg,speed:st.speed,rate:st.rate,attack:Math.random(),route:[],lastGoal:0,flash:0,motion:Math.random()*5,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}})}
function travel(o,goal,dt){
 // AI target changes invalidate an old destination. Keep the remaining route
 // otherwise, so enemies do not continually restart their acceleration.
 const gx=Math.round(goal.x),gz=Math.round(goal.z);
 o.lastGoal-=dt;
 if(!o.route.length||o.lastGoal<0||o.goalX!==gx||o.goalZ!==gz){
  o.route=pf(o,{x:gx,z:gz});o.lastGoal=1.1;o.goalX=gx;o.goalZ=gz;
 }
 stepMarchRoute(o,dt,enemyMarchProfile(o),enemyMarchMaxSpeed(o));
}
function update(dt,uncappedDelta=dt){
 if(net.mode==='guest')return;
 pruneHeroFocus();
 if(state.phase!=='combat'||state.ended)return updateCombatInterval(dt,uncappedDelta);
 let remaining=Math.min(Math.max(0,dt),.06);
 if(remaining===0)return updateCombatInterval(0,uncappedDelta);
 // Preserve fresh-respawn quantization across every interval of this outer update.
 const frameRespawns=new Set(state.squads.filter(u=>!u.retired&&armyLifecycle(u)==='respawning'));
 while(remaining>0){
  if(state.ended||checkCriticalObjectiveFailure())return;
  if(state.phase!=='combat')return updateCombatInterval(remaining,uncappedDelta,frameRespawns);
  if(battlefieldRecoveryPaused()){
   const step=Math.min(remaining,expeditionRecovery().pauseRemaining);
   advanceLastStand(step);dirty=true;remaining=recoveryCountdown(remaining,step);
   continue;
  }
  if(state.paused)return;
  // Settle endpoint recoveries before grace expiry; this also initiates new grace.
  const settleParty=expeditionRecovery().phase!=='idle'||state.squads.some(u=>!u.retired);
  updateArmyLifecycles(0,undefined,state.time,settleParty,frameRespawns);
  if(state.ended)return;
  if(battlefieldRecoveryPaused())continue;
  let step=remaining;const r=expeditionRecovery();
  if(partyGraceClockRunning()){
   const firstRecovery=Math.min(...state.squads.filter(u=>!u.retired&&armyLifecycle(u)==='respawning'&&frameRespawns.has(u)).map(u=>u.respawnRemaining));
   // With no active helper, only ordinary respawn can be the first party recovery.
   // Do not split at a grace deadline that a prior/tied recovery will cancel.
   if(!(Number.isFinite(firstRecovery)&&recoveryCountdown(firstRecovery,r.graceRemaining)===0))step=Math.min(step,r.graceRemaining/state.speed);
  }
  updateCombatInterval(step,uncappedDelta,frameRespawns);
  remaining=recoveryCountdown(remaining,step);
 }
}
function updateOrdinarySquadAction(s,dt,marked,focus,focusTarget){
 const attackReason=!focus?'rts-auto':focus.inputSuspended?null:focus.profile==='touch'?
  (focusTarget&&!focus.skillAiming?(focus.touchMoving&&focus.attackHeld?'touch-held':focus.attackTap?'touch-tap':
   focus.attackArmed&&!focus.touchMoving?'touch-armed-lock':null):null):
  focus.attackHeld?'pc-held':focus.attackTap?'pc-tap':null;
 const tap=focus?.attackTap;
 if(focus)focus.attackTap=false;
 if(!ordinaryActionEligible(s)){deferOrdinaryAction(s,s.skillCast||s.activeSkillBusyRemaining>0?'active-skill':'ordinary-action-executing');return;}
 if(s.type==='healer'){if(s.heal<=0){const t=healTarget(s);if(t){
  const heal=beginCombatAction(s,'skill',{source:'healer-basic'});scheduleOrdinaryAction(s,heal);heal.primaryHealPower=heal.offense.combinedATK;
  recordCombatHeal(heal,t,heal.primaryHealPower);strike(s,t,'heal');effect(t.x,t.z,'#99d6bf',.35,.65);
 }else deferOrdinaryAction(s,'no-healing-target');}return}
 if(!attackReason){deferOrdinaryAction(s,'focus-manual-input');return;}
 if(s.attack<=0&&!s.skillCast&&hasOffensiveAttackCapability(s)&&!(phase2RegimentHasBackup(s)&&s.soldiers<=1)){
  const legacyFocusSplash=focus?.profile==='pc'&&focus.targetSource==='direction'&&
   (s.mutation==='cleave'||s.mutation==='pierce');
  const enemies=focus&&!legacyFocusSplash?(focusTarget?[focusTarget]:[]):state.enemies
   .filter(e=>e.hp>0&&dist(s,e)<=s.range+.001&&(!legacyFocusSplash||focusTargetInCone(s,e,focus.aim)))
   .sort((a,b)=>dist(s,a)-dist(s,b));
  const kaelReady=s.archetype==='hero'&&s.type==='lancer'&&upgradeLevel(s.owner,'kael-coordinated-attack')>0&&state.time>=s.coordinationDue;
  if(kaelReady)enemies.reverse();
  // Explicit basic-attack priority only; skills, Backup and hit math are unchanged.
  const targetIndex=marked?enemies.findIndex(e=>e.id===marked.id):-1;
  if(targetIndex>0)enemies.unshift(enemies.splice(targetIndex,1)[0]);
  if(enemies.length){
   if(focus){faceFocusedHero(s,dt,focus,focusTarget,true);s.moveVelocity=0;}
   s.hitCount++;
   const wrenPierce=s.archetype==='hero'&&s.type==='archer'&&
     upgradeLevel(s.owner,'wren-piercing-strike')>0&&((s.mainActionCount||0)+1)%5===0;
   const basicAction=beginCombatAction(s,'main',{source:wrenPierce?'wren-piercing-strike':'basic'});
   scheduleOrdinaryAction(s,basicAction);
   if(focusAttackTrace&&s.archetype==='lone')traceBasicStart(s,focus,attackReason,basicAction.id,enemies[0].id,tap);
   const power=basicAction.offense.combinedATK;
   if(kaelReady)basicAction.kaelCoordinationReady=true;
   if(wrenPierce){phase2WrenPiercingStrike(s,enemies[0],basicAction);}
   else if(s.type==='vanguard'||s.type==='knight'){
     // Lone Hero starts with a SINGLE-TARGET basic attack; its AoE belongs
     // exclusively to manually cast skills. Legacy cleave remains mutation-only.
     const sweep=s.mutation==='cleave'&&s.hitCount%3===0;
     (sweep?enemies:enemies.slice(0,1)).forEach(e=>resolveCombatEnemyHit(basicAction,e,power));strike(s,enemies[0],sweep?'slash':'stab');
   }else{resolveCombatEnemyHit(basicAction,enemies[0],power);if(s.mutation==='double'&&s.type==='lancer')resolveCombatEnemyHit(beginCombatAction(s,'secondary',{source:'legacy-double',parent:basicAction,offense:basicAction.offense}),enemies[0],power*.55);
     if(s.mutation==='pierce'&&s.type==='archer'&&enemies[1])resolveCombatEnemyHit(beginCombatAction(s,'secondary',{source:'legacy-pierce',parent:basicAction,offense:basicAction.offense}),enemies[1],power*.6);
     strike(s,enemies[0],s.type==='archer'?'bow':'stab');if(s.type==='archer')effect(enemies[0].x,enemies[0].z,'#f1ce9d',.5,.6)}
  }else deferOrdinaryAction(s,'no-attack-target');}else if(s.attack<=0)deferOrdinaryAction(s,'no-ordinary-offense');
}
function updateCombatInterval(dt,uncappedDelta=dt,frameRespawns){if(net.mode==='guest')return;if(state.phase!=='combat'||state.ended){
 if(!state.ended&&!state.paused&&['shop','reward','intermission'].includes(state.phase)){for(const u of state.squads)advanceOrdinaryCountdown(u,Math.min(Math.max(0,dt),.06)*state.speed,false);dirty=true;}if(!state.ended&&['shop','reward'].includes(state.phase))suspendTacticalOrders();else clearTacticalOrders();return;}if(checkCriticalObjectiveFailure())return;
 const recoveryStep=Math.min(Math.max(0,dt),.06);
 if(battlefieldRecoveryPaused()){advanceLastStand(recoveryStep);dirty=true;return;}
 if(state.paused)return;const partyClockWasRunning=partyGraceClockRunning();dt=recoveryStep*state.speed;state.time+=dt;
 const rescueExecutionDelays=new Map();
 for(const s of state.squads)if(!s.retired){rescueExecutionDelays.set(s.id,Math.max(0,s.ordinaryBusyRemaining||0,s.activeSkillBusyRemaining||0));for(const k of ['cooldown','cooldown2','cooldown3','cooldown4'])s[k]=Math.max(0,(s[k]||0)-dt);updateRespawnProtection(s,dt);advanceOrdinaryCountdown(s,dt,uncappedDelta<=ORDINARY_ACTION_CONFIG.maximumOvershoot);}
 phase2UpdateSecondaryArrows();
 while(state.queue.length&&state.queue[0].at<=state.time)spawn(state.queue.shift());
 updateArmyLifecycles(dt,rescueExecutionDelays,state.time-dt,partyClockWasRunning,frameRespawns);
 updatePartyWipe(0);
 if(state.ended||battlefieldRecoveryPaused())return;
 aiTacticalThink();
 phase2UpdateBattlefieldControl();
 for(const s of state.squads){if(!s.alive||s.retired){clearTacticalOrder(s);continue;}s.motion+=dt*((s.moveVelocity||0)>.09?6.2:2.5);s.flash=Math.max(0,s.flash-dt);s.attackPulse=Math.max(0,(s.attackPulse||0)-dt);
  if(s.assistTargetId!==undefined){deferOrdinaryAction(s,'assisting');updateArmyRegeneration(s);continue;}
  const hadOrder=!!(s.route?.length||s.tacticalOrder||s.skillCast||s.skillRequested!==undefined);
  if(s.archetype==='lone')phase2UpdateLoneCast(s,dt);
  updateQueuedActiveSkill(s);
  const focus=focusSessionFor(s);
  const focusTarget=focus?acquireFocusTarget(s,focus):null;
  if(!focus){
   updateManualTargetOrder(s);
   if(!s.skillCast)stepSquadMovement(s,dt);
  }
  stepStanceTransition(s,dt);
  const marked=manualOrderTarget(s);
  if(!focus){
   const tacticalFacing=tacticalCombatTarget(s);
   const opponent=tacticalFacing&&dist(s,tacticalFacing)<=Math.max(1.3,s.range+.3)?tacticalFacing:closestLivingEnemy(s,Math.max(1.3,s.range+.3));
   faceSquadDuringCombat(s,dt,opponent);
  }
  if(s.skillCast){s.bodyHeading=s.skillCast.heading;s.aimHeading=s.skillCast.heading;}
  // Recovery evaluated before this action loop. If an order or cast finished
  // inside the loop, give that next evaluation priority over a fresh attack.
  const rescueHandoff=hadOrder&&!automaticRescueOrderBlock(s)&&armyRescueExecutionFree(s)&&
   state.squads.some(t=>automaticRescueCandidate(s,t,canRequestArmyAssist));
  if(s.archetype==='hero'&&s.type==='lancer'&&upgradeLevel(s.owner,'kael-coordinated-attack')>0&&s.coordinationDue===undefined)s.coordinationDue=state.time+5;
  if(s.archetype==='regiment'&&!rescueHandoff)phase2UpdateBackupArcher(s,dt);
  if(!state.training)healFromCrystal(s,dt);
  updateArmyRegeneration(s);
  if(!rescueHandoff)updateOrdinarySquadAction(s,dt,marked,focus,focusTarget);
  // Resolve eligible attacks at the start position, then move only when free.
  if(focus&&!s.skillCast&&!s.ordinaryBusyRemaining){
   stepFocusMovement(s,dt,focus);
   faceFocusedHero(s,dt,focus,focus.profile==='touch'?focusTarget:null);
  }
  if(focus?.peerId)publishFocusOrdinaryTransition(focus);
 }
 for(const e of state.enemies){if(e.hp<=0)continue;e.flash=Math.max(0,e.flash-dt);e.attack-=dt;e.attackPulse=Math.max(0,(e.attackPulse||0)-dt);e.motion+=dt*((e.moveVelocity||0)>.09?5.9:2.0);
 if(state.training&&e.trainingPatrol){trainingStepPatrolEnemy(e,dt);continue;}
 if(state.training&&e.trainingDummy&&!state.trainingEnemyAttacks){e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);continue;}
 const near=closestActiveAlly(e,(state.training?99:2.5)-1e-7);const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});if(!t){e.route=[];continue;}const d=dist(e,t);
 if(d<1.1){
  // Engaged enemies stop marching and snap to the threat as readily as allies.
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);
  e.heading=stepAngle(e.heading||0,Math.atan2(t.x-e.x,t.z-e.z),19*dt);
  if(e.attack<=0){
   e.attack=e.rate;e.attackPulse=.23;const enemyAction=beginCombatAction(e,'enemy',{source:'enemy-basic'});
   const dx=t.x-e.x,dz=t.z-e.z,dl=Math.hypot(dx,dz)||1;e.strikeDir={x:dx/dl,z:dz/dl};
   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}
   else resolveIncomingAllyDamage(enemyAction,t,enemyAction.offense.combinedATK,e);
  }}
 else travel(e,t,dt)}
 state.enemies=state.enemies.filter(e=>e.hp>0||(state.training&&e.trainingDummy));state.effects=state.effects.filter(e=>(e.life-=dt)>0);state.strikes=(state.strikes||[]).filter(e=>(e.life-=dt)>0);state.terrainImpacts=(state.terrainImpacts||[]).filter(e=>state.time<e.at+e.duration);state.skillAreas=(state.skillAreas||[]).filter(e=>state.time<e.at+e.duration);
 if(state.training){renderTrainingEventLog();dirty=true;return;}
 if(checkCriticalObjectiveFailure())return;
 updatePartyWipe(0);if(state.ended||battlefieldRecoveryPaused())return;
 if(expeditionRecovery().phase==='idle'&&encounterWaveCleared()){if(!state.roundDoneAt)state.roundDoneAt=state.time;if(state.time-state.roundDoneAt>.85)enterShop();}else state.roundDoneAt=0;
 dirty=true}
function end(win){
 if(state.ended)return;
 clearTacticalOrders();
 if(state.run){
  if(!win&&state.run.status!=='lost'){const enc=currentEncounter();if(enc)state.run.completed.push({encounterId:enc.id,outcome:'defeat',defeated:state.defeated,beaconHp:state.beacon,duration:Math.round(state.time*100)/100});}
  state.run.status=win?'won':'lost';
 }
 state.phase='ended';state.ended=true;state.win=win;$('endOverlay').hidden=false;$('endTitle').textContent=win?'Outpost secured!':state.expeditionRecovery?.failureReason==='party-wipe'?'Expedition failed — party wiped':'The Beacon has fallen';$('endText').textContent=win?`Run completed: ${state.run?.completed.length||1} encounters secured, ${state.run?.completed.reduce((n,c)=>n+c.defeated,0)||state.defeated} enemies stopped.`:`Run ended at encounter ${(state.run?.encounterIndex||0)+1}. ${state.defeated} enemies repelled in the final defense.`;dirty=true;renderFlow()}
// Veilwards v4.24 / Phase 1: combat events + general-upgrade infrastructure.
// This section is deliberately independent of rendering, UI, networking and
// movement. It installs NO gameplay-changing effects yet. Phase 2 registers
// the three approved upgrades and adds the reward / Training Ground UI.
// Source files are concatenated into one lexical scope by build.py.

const COMBAT_EVENT_LOG_LIMIT=240;
const COMBAT_TRIGGER_DEPTH_LIMIT=3;
const COMBAT_TRIGGER_BUDGET=32;
const UPGRADE_DEFAULT_OFFER_COUNT=3;
const upgradeRegistry=new Map();
const combatEffectRegistry=new Map();
const LONE_SKILL_IDS=['wide-slash','whirlwind','champion-whirl','legendfall'];

function combatLedger(s=state){
 if(!s.combatLedger)s.combatLedger={nextId:0,events:[],triggerBudgets:{},activeTriggers:new Set()};
 return s.combatLedger;
}
function pushCombatEvent(event,s=state){
 const log=combatLedger(s).events;
 log.push({time:s.time||0,...event});
 if(log.length>COMBAT_EVENT_LOG_LIMIT)log.splice(0,log.length-COMBAT_EVENT_LOG_LIMIT);
 if(s===state)combatRecorderLedger(event);
 return event;
}
function registeredCombatEffect(id,config){
 if(typeof id!=='string'||!id||combatEffectRegistry.has(id))throw Error('Duplicate/invalid combat effect: '+id);
 if(!config||!['attack','hit','damage','heal'].includes(config.event)||typeof config.handle!=='function')throw Error('Invalid combat effect: '+id);
 const spec=Object.freeze({id,...config,kinds:Object.freeze([...(config.kinds||['main'])])});
 combatEffectRegistry.set(id,spec);return spec;
}
function dispatchCombatEffects(event,action,payload={}){
 if(!action)return;
 const ledger=combatLedger();
 const budgetKey=String(action.rootId);
 for(const fx of combatEffectRegistry.values()){
  if(fx.event!==event||!fx.kinds.includes(action.kind))continue;
  // Any explicit Secondary -> Secondary interaction needs an opt-in.  Without
  // it, AoE hits, skill hits and coordinated follow-ups cannot recurse.
  if(action.kind==='secondary'&&fx.allowSecondary!==true)continue;
  if(fx.upgradeId&&upgradeLevel(action.owner,fx.upgradeId)<=0)continue;
  if(action.depth>=COMBAT_TRIGGER_DEPTH_LIMIT)continue;
  if((ledger.triggerBudgets[budgetKey]||0)>=COMBAT_TRIGGER_BUDGET)continue;
  const lock=`${action.rootId}:${fx.id}`;
  if(ledger.activeTriggers.has(lock))continue;
  ledger.triggerBudgets[budgetKey]=(ledger.triggerBudgets[budgetKey]||0)+1;
  ledger.activeTriggers.add(lock);
  try{fx.handle({event,action,...payload});}
  finally{ledger.activeTriggers.delete(lock)}
 }
}
function beginCombatAction(attacker,kind='main',options={}){
 if(!attacker||!['main','secondary','skill','enemy'].includes(kind))throw Error('Invalid combat action kind');
 // Reject inactive allied actors before counters or effects; enemy IDs can overlap.
 if(battlefieldRecoveryPaused()||state.ended||(kind!=='enemy'&&(!attacker.alive||attacker.retired||['dbno','respawning'].includes(armyLifecycle(attacker)))))return null;
 // Reject empty detachments before counters, ledger entries or attack effects.
 if(kind==='main'&&attacker.archetype==='regiment'&&unitAttackContribution(attacker)<=0)return null;
 const offense=options.offense||captureOffense(attacker);
 const parent=options.parent||null,depth=parent?parent.depth+1:0;
 if(depth>COMBAT_TRIGGER_DEPTH_LIMIT)return null;
 // Offensive initiation cancels ordinary respawn protection, before hit resolution.
 if(kind!=='enemy'&&!['healer-basic','focused-mend','mira-additional-healing'].includes(options.source))cancelRespawnProtection(attacker,'offensive-action');
 const ledger=combatLedger();const id=++ledger.nextId;
 const action={id,rootId:parent?parent.rootId:id,parentId:parent?parent.id:null,depth,
  actorId:attacker.id,owner:attacker.owner??null,kind,source:options.source||'basic',hits:0,offense,
  lifestealEligible:options.lifestealEligible??lifestealActionEligible(kind,options.source||'basic')};
 combatRecorderAction(action,attacker);
 if(kind==='main')attacker.mainActionCount=(attacker.mainActionCount||0)+1;
 pushCombatEvent({event:'attack',kind,actionId:id,rootId:action.rootId,parentId:action.parentId,actorId:attacker.id,owner:action.owner,source:action.source});
 dispatchCombatEffects('attack',action);
 // Keep only bounded per-root budget state, even over long training sessions.
 if(Object.keys(ledger.triggerBudgets).length>COMBAT_EVENT_LOG_LIMIT){
  for(const old of Object.keys(ledger.triggerBudgets).slice(0,COMBAT_EVENT_LOG_LIMIT/2))delete ledger.triggerBudgets[old];
 }
 return action;
}
function validDamageModifier(value){
 return Number.isFinite(value)&&value>0?value:0;
}
function sumDamageModifiers(sources){
 return Array.isArray(sources)?sources.reduce((total,source)=>total+validDamageModifier(source),0):0;
}
function damageReductionSourceValue(source){
 if(typeof source==='number')return Math.min(1,validDamageModifier(source));
 // A defensive upgrade supplies one source with its base rate and owned copy count.
 const copies=source?.copies;
 if(!Number.isSafeInteger(copies)||copies<1)return 0;
 const retention=.75;
 const total=validDamageModifier(source.rate)*(1-retention**copies)/(1-retention);
 return Math.min(1,total);
}
function damageImmunity(target,side){
 const respawnProtection=side==='ally'&&(target?.respawnProtectionRemaining||0)>0;
 return {invulnerable:target?.invulnerable===true||respawnProtection,respawnProtection};
}
function damageDefenseAtImpact(target,side,defenseIgnore=0){
 const damageReductionSources=Array.isArray(target?.damageReductionSources)?
  target.damageReductionSources.map(damageReductionSourceValue).filter(Boolean):[];
 const vulnerabilitySources=Array.isArray(target?.vulnerabilitySources)?
  target.vulnerabilitySources.map(validDamageModifier).filter(Boolean):[];
 const formation=side==='ally'?form[target?.formation]:null;
 const formationDR=damageReductionSourceValue(formation?.damageReduction);
 const formationVulnerability=validDamageModifier(formation?.vulnerability);
 let knightAuraDR=0;
 if(side==='ally'&&target){
  const guards=state.squads.filter(u=>u!==target&&u.alive&&!u.retired&&armyLifecycle(u)==='active'&&
   u.archetype==='regiment'&&u.type==='knight'&&dist(u,target)<=2.6).length;
  knightAuraDR=Math.min(.45,guards*.13);
 }
 if(formationDR)damageReductionSources.push(formationDR);
 if(knightAuraDR)damageReductionSources.push(knightAuraDR);
 if(formationVulnerability)vulnerabilitySources.push(formationVulnerability);
 const accumulatedDR=1-damageReductionSources.reduce((retained,source)=>retained*(1-source),1);
 const vulnerability=sumDamageModifiers(vulnerabilitySources);
 const uncappedNetDR=accumulatedDR-vulnerability-defenseIgnore;
 const netDR=Math.min(.95,uncappedNetDR);
 const immunity=damageImmunity(target,side);
 return {damageReductionSources,vulnerabilitySources,formationDR,formationVulnerability,knightAuraDR,
  accumulatedDR,vulnerability,defenseIgnore,uncappedNetDR,netDR,...immunity,
  damageMultiplier:immunity.invulnerable?0:1-netDR};
}
function resolveDamageAmount(raw,defense){
 if(!Number.isFinite(raw)||raw<0)return null;
 if(defense.invulnerable||raw===0)return 0;
 const amount=raw*defense.damageMultiplier;
 return Number.isFinite(amount)&&amount>=0?amount:null;
}
function resolveCombatEnemyHit(action,target,amount){
 if(battlefieldRecoveryPaused()||state.ended||!action||!target||target.hp<=0)return 0;
 const actorUnit=state.squads.find(u=>u.id===action.actorId);if(action.kind!=='enemy'&&actorUnit&&['dbno','respawning'].includes(armyLifecycle(actorUnit)))return 0;
 // The committed offensive multiplier applies once, without live attacker
 // lookups or rounding. Target validity/defeat and hit/damage order stay intact.
 amount*=action.offense?.damageMultiplier??1;
 const defense=damageDefenseAtImpact(target,'enemy',action.offense?.defenseIgnore);
 const resolved=resolveDamageAmount(amount,defense);
 if(resolved===null)return 0;
 const diagnosticBefore=combatRecorderBefore(target,'enemy');
 action.hits++;
 pushCombatEvent({event:'hit',kind:action.kind,actionId:action.id,actorId:action.actorId,targetId:target.id,hitIndex:action.hits,source:action.source});
 dispatchCombatEffects('hit',action,{target,amount});
 const old=target.hp;
 hurt(target,resolved);
 // Invincible training dummies log the committed hit while preserving HP.
 const actual=defense.invulnerable&&target.trainingDummy?amount:Math.max(0,old-target.hp);
 combatRecorderDamage(action,target,diagnosticBefore,amount,resolved,defense,actual);
 pushCombatEvent({event:'damage',kind:action.kind,actionId:action.id,actorId:action.actorId,targetId:target.id,amount:actual,source:action.source});
 // Training dummy display damage remains a legacy metric; sustain uses real HP removed.
 const removed=Math.max(0,old-target.hp);
 const damageInstance={actionId:action.id,hitId:action.hits,targetId:target.id,actualDamage:removed};
 const actor=state.squads.find(u=>u.id===action.actorId);
 if(removed>0&&!target.trainingDummy&&actor&&action.kind!=='enemy')resetArmyRegeneration(actor,'outgoing-damage',damageInstance);
 applyDamageLifesteal(action,target,removed,damageInstance);
 dispatchCombatEffects('damage',action,{target,amount:actual});
 return actual;
}
// CF2 Batch 2A: one shared HP pool; soldiers is persistent living-model state.
// A Warband's hero owns 40% HP (60% offense); its four soldiers own 15% each.
// Damage and restoration deliberately have different equality boundaries.
const ALLY_RECOVERY=Object.freeze({DIRECT:'direct',SELF_SUSTAIN:'self-sustain'});
function allySoldierLimit(unit){return unit.archetype==='hero'?4:unit.archetype==='regiment'?5:0;}
function allySurvivorCapacity(unit,count=unit.soldiers){
 if(unit.archetype==='lone'||count>=allySoldierLimit(unit))return unit.maxHp;
 return unit.maxHp*(unit.archetype==='hero'?40+15*count:20*count)/100;
}
// Treat only a small binary64 comparison window around positive segment
// boundaries as equality. HP, damage and healing arithmetic remain untouched.
// Zero retains exact semantics: never remove the last Regiment soldier at
// positive HP or change the existing HP-depleted lifecycle rule.
function compareAllyHPBoundary(hp,boundary){
 const delta=hp-boundary;
 if(boundary>0&&Math.abs(delta)<=4*Number.EPSILON*boundary)return 0;
 return delta>0?1:delta<0?-1:0;
}
function applyAllyCasualties(unit){
 const limit=allySoldierLimit(unit);
 if(!limit)return;
 let remaining=0;
 for(let n=1;n<=limit;n++){
  const threshold=unit.archetype==='hero'?40+15*(n-1):20*(n-1);
  if(compareAllyHPBoundary(unit.hp,unit.maxHp*threshold/100)>0)remaining=n;
 }
 unit.soldiers=Math.min(unit.soldiers,remaining); // Damage can never restore.
}
function restoreAllyModels(unit){
 const limit=allySoldierLimit(unit);
 while(unit.soldiers<limit&&compareAllyHPBoundary(unit.hp,allySurvivorCapacity(unit,unit.soldiers+1))>=0)unit.soldiers++;
}
function recoverAllyHP(unit,amount,classification=ALLY_RECOVERY.DIRECT,options={}){
 // Ordinary recovery cannot resurrect or repair a retired/dead unit.
 if(!unit?.alive||unit.retired||!Number.isFinite(unit.hp)||unit.hp<=0||
    !Number.isFinite(unit.maxHp)||unit.maxHp<=0||!Number.isFinite(amount)||amount<=0||
    !Object.values(ALLY_RECOVERY).includes(classification))return 0;
 const baseAmount=amount,policy=recoverySourcePolicy(options.source,classification);
 const sourceUnit=options.sourceUnit||state.squads.find(u=>u.id===options.action?.actorId);
 const dealt=policy.dealt?recoveryStat(sourceUnit,'healingDealt',1):1;
 const received=policy.received?recoveryStat(unit,'healingReceived',1):1;
 amount*=dealt*received;
 if(!Number.isFinite(amount)||amount<0)return 0;
 const before=combatRecorderBefore(unit,'ally'),old=unit.hp;
 let ceiling=unit.maxHp;
 if(classification===ALLY_RECOVERY.SELF_SUSTAIN){
  ceiling=allySurvivorCapacity(unit);
  // HP above living capacity is the entire restoration permission. Damage
  // that removes this partial segment automatically removes that permission.
  if(compareAllyHPBoundary(old,ceiling)>0&&unit.soldiers<allySoldierLimit(unit))ceiling=allySurvivorCapacity(unit,unit.soldiers+1);
 }
 // A ceiling limits added recovery only; never clamp existing HP downward.
 unit.hp=old+Math.min(amount,Math.max(0,ceiling-old));
 const actual=unit.hp-old;if(actual>0)unit.damageCompensation=0;
 if(actual>0)restoreAllyModels(unit);
 combatRecorderHealing(options.action||null,unit,before,amount,options.source||'direct-recovery',
  {classification,source:options.source||'direct-recovery',sourceId:sourceUnit?.id??(options.source==='recovery-zone'?'recovery-crystal':null),
   sourceUnitKey:before&&sourceUnit?combatRecorderUnit(sourceUnit,'ally').unitKey:null,
   baseRecovery:baseAmount,healingDealt:dealt,healingReceived:received,ceiling,discardedRecovery:Math.max(0,amount-actual),
   originatingDamage:options.originatingDamage||null});
 return actual;
}
function changeAllyMaxHP(unit,newMaximum){
 if(!unit||!Number.isFinite(unit.maxHp)||unit.maxHp<=0||!Number.isFinite(unit.hp)||
    !Number.isFinite(newMaximum)||newMaximum<=0)return false;
 const before=combatRecorderBefore(unit,'ally'),atCapacity=unit.hp===allySurvivorCapacity(unit);
 const scaledHP=unit.hp*(newMaximum/unit.maxHp);if(!Number.isFinite(scaledHP))return false;
 unit.hp=scaledHP;unit.maxHp=newMaximum;
 // Re-express an exact segment boundary using the new maximum. This is the
 // same percentage-preserving value, without ratio-product binary residue
 // falsely opening a missing segment. No fractional progress is rounded.
 if(atCapacity)unit.hp=allySurvivorCapacity(unit);
 if(before)combatRecorderAppend('maximum-hp-change',{before,after:combatRecorderUnit(unit,'ally')});
 return true; // No casualty/restoration transition, even on a boundary.
}

function resolveCombatAllyHit(action,target,amount,attacker=null,incoming=null){
 if(battlefieldRecoveryPaused()||state.ended||!action||!target?.alive||target.retired||!Number.isFinite(amount)||amount<0)return 0;
 const defense=incoming?.defense??damageImmunity(target,'ally');
 if(defense.invulnerable){
  const before=combatRecorderBefore(target,'ally');
  combatRecorderDamage(action,target,before,incoming?.raw??amount,0,defense,0);return 0;
 }
 const diagnosticBefore=combatRecorderBefore(target,'ally');
 action.hits++;
 pushCombatEvent({event:'hit',kind:action.kind,actionId:action.id,actorId:action.actorId,targetId:target.id,hitIndex:action.hits,source:action.source});
 dispatchCombatEffects('hit',action,{target,amount});
 const old=target.hp;
 // Preserve precise damage and reaction order; use approved HP segments for casualties.
 const tracked=target.damageTrackedHP===target.hp,precise=tracked?target.damagePreciseHP:target.hp;
 const debit=amount+(tracked?target.damageCompensation||0:0),next=precise-debit;
 target.damageCompensation=(next-precise)+debit;target.damagePreciseHP=next;
 const legacy=target.hp-amount;target.hp=Math.max(0,next<=0?next:legacy);target.damageTrackedHP=target.hp;
 if(target.hp<old)applyAllyCasualties(target);
 target.flash=.16;
 const actual=Math.max(0,old-target.hp);
 if(actual>0&&action.source!=='training-damage')resetArmyRegeneration(target,'incoming-damage',{actionId:action.id,hitId:action.hits,actualDamage:actual});
 pushCombatEvent({event:'damage',kind:action.kind,actionId:action.id,actorId:action.actorId,targetId:target.id,amount:actual,source:action.source});
 dispatchCombatEffects('damage',action,{target,amount:actual});
 // Keep the ordinary enemy's reaction-before-defeat ordering. Synthetic
 // incoming hits have no enemy object and must not invent a facing reaction.
 if(attacker)reactToHit(target,attacker);
 const defeated=applyAllyDefeatIfNeeded(target);
 if(defeated&&attacker)notify(`${target.name} was routed!`,2);
 combatRecorderDamage(action,target,diagnosticBefore,incoming?.raw??null,amount,incoming?.defense??null,actual);
 return actual;
}
function recordCombatHeal(action,target,amount){
 if(!action||!target?.alive||target.retired||target.hp<=0||!Number.isFinite(amount)||amount<=0)return 0;
 const actual=recoverAllyHP(target,amount,ALLY_RECOVERY.DIRECT,{action,source:'combat-heal'});
 pushCombatEvent({event:'heal',kind:action.kind,actionId:action.id,actorId:action.actorId,targetId:target.id,amount:actual,source:action.source});
 dispatchCombatEffects('heal',action,{target,amount:actual});
 return actual;
}

// A single upgrade record is player-wide (including future recruits); it is
// never copied onto each squad. Regiment Q/E share eligibility as one deployment.
function registerUpgradeDefinition(def){
 if(!def||typeof def.id!=='string'||!def.id||upgradeRegistry.has(def.id))throw Error('Duplicate/invalid upgrade ID');
 if(!Number.isSafeInteger(def.maxLevel)||def.maxLevel<1)throw Error('Upgrade needs positive maxLevel');
 if(!['lone','hero','regiment'].includes(def.archetype))throw Error('Invalid upgrade archetype');
 const value=Object.freeze({...def,enabled:def.enabled===true,repeatable:def.maxLevel>1});
 upgradeRegistry.set(def.id,value);return value;
}
function ownerUpgrades(owner,s=state){
 if(!s.upgradeLevels)s.upgradeLevels={};
 if(!s.upgradeLevels[owner])s.upgradeLevels[owner]={};
 return s.upgradeLevels[owner];
}
function upgradeLevel(owner,id,s=state){return s.upgradeLevels?.[owner]?.[id]||0;}
function unlockedSkillIds(s){
 if(s.archetype==='lone')return LONE_SKILL_IDS.slice(0,s.cost);
 if(s.archetype==='hero')return [s.ability].filter(Boolean);
 return [];
}
function eligibleForUpgrade(owner,def,s=state){
 if(!def?.enabled||!s.players.includes(owner))return false;
 const units=s.squads.filter(u=>u.owner===owner&&!u.retired&&u.alive&&u.archetype===def.archetype);
 if(!units.length)return false;
 return units.some(u=>(!def.unitType||u.type===def.unitType)&&(!def.skillId||unlockedSkillIds(u).includes(def.skillId))&&
  (!['regiment-archer-backup','regiment-intimidating-banner'].includes(def.id)||['vanguard','lancer','knight'].includes(u.type)));
}
function possibleUpgradeDefinitions(owner,s=state){
 return [...upgradeRegistry.values()].filter(def=>eligibleForUpgrade(owner,def,s)&&upgradeLevel(owner,def.id,s)<def.maxLevel);
}
// The default is three different choices. Maxed/absent archetypes/locked
// skills are never rolled. The temporary coin fallback is included as a
// machine-readable reward; Phase 2 connects it to the approved reward UI.
function rollGeneralUpgradeOffers(owner,count=UPGRADE_DEFAULT_OFFER_COUNT,rng=Math.random,s=state){
 if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid offering size');
 const eligible=possibleUpgradeDefinitions(owner,s);
 const pool=[...eligible],result=[];
 while(pool.length&&result.length<count){
  const value=rng();if(!(value>=0&&value<1))throw Error('Random source must return [0,1)');
  const [def]=pool.splice(Math.floor(value*pool.length),1);
  result.push({kind:'upgrade',id:def.id,level:upgradeLevel(owner,def.id,s)+1});
 }
 if(!result.length)return [{kind:'coin',amount:1,id:'fallback-coin'}];
 while(result.length<count)result.push({kind:'coin',amount:1,id:`fallback-coin-${result.length}`});
 return result;
}
// These two functions are intentionally NOT attached to the live stage flow
// until Phase 2. The offer is host-owned, single-use, and revalidated at claim.
function prepareGeneralUpgradeOffer(owner,count=UPGRADE_DEFAULT_OFFER_COUNT,rng=Math.random,s=state){
 if(net.mode==='guest'||!s.players.includes(owner))return null;
 if(!s.upgradeOffers)s.upgradeOffers={};
 const offers=rollGeneralUpgradeOffers(owner,count,rng,s);
 s.upgradeOffers[owner]=offers;return offers;
}
function chooseGeneralUpgradeOffer(owner,id,s=state){
 if(net.mode==='guest'||!s.players.includes(owner))return false;
 const offer=s.upgradeOffers?.[owner]?.find(x=>x.id===id);
 if(!offer)return false;
 if(offer.kind==='upgrade'){if(!gainGeneralUpgrade(owner,offer.id,s))return false;}
 else if(offer.kind==='coin'&&offer.amount===1){s.wallet[owner]=(s.wallet[owner]||0)+1;}
 else return false;
 delete s.upgradeOffers[owner]; // No duplicate claiming / replayed commands.
 return true;
}
function gainGeneralUpgrade(owner,id,s=state){
 const def=upgradeRegistry.get(id);
 if(!def||!eligibleForUpgrade(owner,def,s))return false;
 const existing=upgradeLevel(owner,id,s);
 if(existing>=def.maxLevel)return false;
 ownerUpgrades(owner,s)[id]=existing+1;
 return true;
}
function resetGeneralUpgrades(owner,s=state){
 if(!s.training)return false;ownerUpgrades(owner,s);s.upgradeLevels[owner]={};return true;
}
// Phase 2, first three playable upgrades. Every upgrade is player-wide.
registerUpgradeDefinition({id:'hero-extra-whirlwind-spin',archetype:'lone',skillId:'whirlwind',maxLevel:1,enabled:true});
registerUpgradeDefinition({id:'kael-coordinated-attack',archetype:'hero',unitType:'lancer',maxLevel:1,enabled:true});
registerUpgradeDefinition({id:'regiment-archer-backup',archetype:'regiment',maxLevel:1,enabled:true});
// v4.34: first varied general upgrade batch, based on the owner datapool.
registerUpgradeDefinition({id:'lone-damage-training',archetype:'lone',maxLevel:5,enabled:true});
registerUpgradeDefinition({id:'wren-piercing-strike',archetype:'hero',unitType:'archer',maxLevel:1,enabled:true});
registerUpgradeDefinition({id:'regiment-inspired-strike',archetype:'regiment',maxLevel:4,enabled:true});
// v4.36: tactical-control batch from the datapool; player-owned and single rank.
registerUpgradeDefinition({id:'lone-movement-training',archetype:'lone',maxLevel:1,enabled:true});
registerUpgradeDefinition({id:'bran-blocking-presence',archetype:'hero',unitType:'vanguard',maxLevel:1,enabled:true});
registerUpgradeDefinition({id:'regiment-intimidating-banner',archetype:'regiment',maxLevel:1,enabled:true,
 unitType:null});
// v4.38: third mixed upgrade batch; both normal rewards and Training Ground.
registerUpgradeDefinition({id:'lone-out-of-combat-regeneration',archetype:'lone',maxLevel:1,enabled:true});
registerUpgradeDefinition({id:'mira-additional-healing',archetype:'hero',unitType:'healer',maxLevel:2,enabled:true});
registerUpgradeDefinition({id:'regiment-veterancy-training',archetype:'regiment',maxLevel:3,enabled:true});

// v4.38: compact one-tile neighborhood (3x3) for both control auras.
// A unit in an adjacent tile can stand up to 1.5 world units from the center;
// Chebyshev distance includes diagonals without expanding to a 3-tile radius.
const PHASE2_CONTROL_INTERVAL=.20;
function phase2InThreeByThree(center,enemy){
 return Math.abs(center.x-enemy.x)<=1.5+1e-6&&Math.abs(center.z-enemy.z)<=1.5+1e-6;
}
function phase2IsMeleeRegiment(s){return s.archetype==='regiment'&&['vanguard','lancer','knight'].includes(s.type);}
function phase2UpdateBattlefieldControl(){
 if(state.time<(state.controlNextThink||0))return;
 state.controlNextThink=state.time+PHASE2_CONTROL_INTERVAL;
 const living=state.enemies.filter(e=>e.hp>0);
 const branSlow=new Set();
 for(const bran of state.squads){
  if(!bran.alive||bran.retired||bran.archetype!=='hero'||bran.type!=='vanguard'||
     upgradeLevel(bran.owner,'bran-blocking-presence')<=0){
   bran.branHeldIds=[];continue;
  }
  const previous=bran.branHeldIds||[];
  // Keep the FIRST three eligible arrivals. Do not constantly select the
  // closest or replace an existing lock merely because somebody walks closer.
  const retained=previous.filter(id=>{
   const enemy=living.find(e=>e.id===id);
   return !!enemy&&phase2InThreeByThree(bran,enemy)&&!branSlow.has(id);
  }).slice(0,3);
  for(const id of retained)branSlow.add(id);
  for(const enemy of living){
   if(retained.length>=3)break;
   if(branSlow.has(enemy.id)||!phase2InThreeByThree(bran,enemy))continue;
   retained.push(enemy.id);branSlow.add(enemy.id);
   effect(enemy.x,enemy.z,'#a4e6ff',.30,.34);
   pushCombatEvent({event:'trigger',kind:'passive',actorId:bran.id,targetId:enemy.id,
    owner:bran.owner,source:'bran-blocking-presence'});
  }
  bran.branHeldIds=retained;
 }
 // A real AoE, not a 3-target lock: ALL enemies in a melee detachment's
 // 3x3 area are slowed. Multiple banners never stack.
 const bannerSlow=new Map();
 for(const squad of state.squads){
  if(!squad.alive||squad.retired||!phase2IsMeleeRegiment(squad)||
     upgradeLevel(squad.owner,'regiment-intimidating-banner')<=0)continue;
  for(const enemy of living)if(phase2InThreeByThree(squad,enemy)&&!bannerSlow.has(enemy.id))bannerSlow.set(enemy.id,squad);
 }
 for(const enemy of state.enemies){
  const hadBanner=!!enemy.intimidated;
  const hadBran=!!enemy.branSlowed;
  enemy.branSlowed=enemy.hp>0&&branSlow.has(enemy.id);
  enemy.intimidated=enemy.hp>0&&bannerSlow.has(enemy.id);
  // Only the strongest slow applies: 35% with Bran, otherwise 50% with banner.
  if(enemy.intimidated&&!hadBanner){
   effect(enemy.x,enemy.z,'#d4b4fc',.24,.26);
   pushCombatEvent({event:'trigger',kind:'passive',actorId:bannerSlow.get(enemy.id)?.id??null,targetId:enemy.id,
    owner:bannerSlow.get(enemy.id)?.owner,source:'regiment-intimidating-banner'});
  }
  if(enemy.branSlowed&&!hadBran)effect(enemy.x,enemy.z,'#a4e6ff',.24,.3);
  if(enemy.branSlowed||enemy.intimidated)enemy.moveVelocity=Math.min(enemy.moveVelocity||0,enemyMarchMaxSpeed(enemy));
 }
}

// Batch 2B source policy. Shop recovery retains its existing balance; Training
// fixtures bypass ordinary modifiers. Initialization never calls this pipeline.
function recoverySourcePolicy(source,classification){
 if(source?.startsWith('training-')||source==='shop-recovery')return {dealt:false,received:false};
 if(['regeneration','lone-out-of-combat-regeneration','lifesteal','recovery-zone'].includes(source))return {dealt:false,received:true};
 return {dealt:classification===ALLY_RECOVERY.DIRECT,received:true};
}
function recoveryStat(unit,key,fallback){
 const value=unit?.[key];return Number.isFinite(value)?Math.max(0,value):fallback;
}
function armyRegenerationStats(unit){
 return {rate:recoveryStat(unit,'regenerationRate',.01)*recoveryStat(unit,'regenerationRateModifier',1),
  delay:recoveryStat(unit,'regenerationDelay',5)*recoveryStat(unit,'regenerationDelayModifier',1)};
}
function resetArmyRegeneration(unit,reason,damage=null){
 if(!unit?.alive||unit.retired)return;
 unit.lastCombatAt=state.time;unit.regenTicksPaid=0;unit.regenActive=false;
 if(combatRecorderActive())combatRecorderAppend('regeneration-reset',{sourceId:unit.id,recipient:combatRecorderUnit(unit,'ally').unitKey,reason,originatingDamage:damage});
}
function updateArmyRegeneration(s){
 if(net.mode==='guest'||!s?.alive||s.retired||s.hp<=0||!Number.isFinite(state.time))return 0;
 if(!Number.isFinite(s.lastCombatAt)||s.lastCombatAt>state.time){s.lastCombatAt=state.time;s.regenTicksPaid=0;s.regenActive=false;}
 const {rate,delay}=armyRegenerationStats(s);
 if(!Number.isFinite(rate)||!Number.isFinite(delay))return 0;
 const elapsed=Math.max(0,state.time-s.lastCombatAt-delay);
 if(!s.regenActive&&state.time-s.lastCombatAt>=delay){
  s.regenActive=true;
  if(combatRecorderActive())combatRecorderAppend('regeneration-active',{sourceId:s.id,recipient:combatRecorderUnit(s,'ally').unitKey,rate,delay});
 }
 // Existing whole-second settlement: first 1% payout at delay+1 seconds.
 const payable=Math.floor(elapsed+1e-9),paid=Number.isFinite(s.regenTicksPaid)?Math.max(0,s.regenTicksPaid):0;
 const pending=Math.max(0,payable-paid);if(!pending)return 0;
 s.regenTicksPaid=payable;
 return recoverAllyHP(s,pending*s.maxHp*rate,ALLY_RECOVERY.SELF_SUSTAIN,{source:'regeneration',sourceUnit:s});
}
// Compatibility entry point delegates to the same timer; an owned legacy rank
// never adds a second recovery stream or stacks another 1%.
function phase2UpdateLoneRegeneration(s){return updateArmyRegeneration(s);}
function lifestealActionEligible(kind,source){
 if(!['main','skill','secondary'].includes(kind))return false;
 return ['basic','wide-slash','whirlwind','skill-0','skill-1','skill-2','skill-3',
  'hero-extra-whirlwind-spin','kael-coordinated-attack','wren-piercing-strike',
  'regiment-archer-backup','regiment-inspired-strike','regiment-veterancy-training',
  'legacy-double','legacy-pierce'].includes(source);
}
function applyDamageLifesteal(action,target,removed,damageInstance){
 if(!['main','skill','secondary'].includes(action.kind)||!(action.lifestealEligible??lifestealActionEligible(action.kind,action.source))||
    target.trainingDummy||!Number.isFinite(removed)||removed<=0)return 0;
 const actor=state.squads.find(u=>u.id===action.actorId);
 if(!actor?.alive||actor.retired)return 0;
 const rate=recoveryStat(actor,'lifesteal',0);if(!rate)return 0;
 return recoverAllyHP(actor,removed*rate,ALLY_RECOVERY.SELF_SUSTAIN,
  {source:'lifesteal',sourceUnit:actor,action,originatingDamage:damageInstance});
}
// Combat effect registry is post-damage: Kael's spear must land AND leave its
// target alive before the other warbands attack. Never trigger on Secondary.
registeredCombatEffect('kael-spear-coordination',{
 event:'damage',kinds:['main'],upgradeId:'kael-coordinated-attack',handle({action,target}){
  if(!action.kaelCoordinationReady)return;
  const kael=state.squads[action.actorId];
  if(!kael?.alive||kael.retired||kael.type!=='lancer'||kael.archetype!=='hero')return;
  if(target.hp<=0){kael.coordinationDue=state.time+5;return;}
  const allies=eligibleCoordinationAllies(kael,target);
  if(!allies.length)return; // Stay ready, not a failed activation.
  kael.coordinationDue=state.time+5;
  pushCombatEvent({event:'trigger',kind:'main',actionId:action.id,actorId:kael.id,targetId:target.id,
   source:'kael-coordinated-attack',participants:allies.map(u=>u.id)});
  for(const ally of allies)coordinateSingleAttack(ally,target,action,kael);
 }
});


// v4.34: the triggering main hit resolves BEFORE Inspired Strike, including
// killing blows. One Main Attack action, one trigger, even for multi-hit main
// attacks. Detachment Q/E each have their own mainActionCount.
registeredCombatEffect('regiment-inspired-strike-effect',{
 event:'damage',kinds:['main'],upgradeId:'regiment-inspired-strike',handle({action,target}){
  if(action.inspiredResolved)return;
  const squad=state.squads[action.actorId];
  if(!squad?.alive||squad.retired||squad.archetype!=='regiment')return;
  if((squad.mainActionCount||0)%3!==0)return;
  action.inspiredResolved=true;
  const rank=upgradeLevel(squad.owner,'regiment-inspired-strike');
  const damage=action.offense.combinedATK*rank*.10;
  const center={x:Math.round(target.x),z:Math.round(target.z)};
  const cells=[[0,0],[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dz])=>({x:center.x+dx,z:center.z+dz}));
  const child=beginCombatAction(squad,'secondary',{source:'regiment-inspired-strike',parent:action,offense:action.offense});
  if(!child)return;
  pushCombatEvent({event:'trigger',kind:'main',actionId:action.id,actorId:squad.id,
   targetId:target.id,source:'regiment-inspired-strike',rank,damage,cells:cells.map(c=>[c.x,c.z])});
  // The center is the original Main Attack hit (no second center hit).
  // Secondary splash reaches exactly FOUR cardinal neighboring tiles.
  // The five-tile cross cue still depicts all five affected footprint cells.
  for(const enemy of [...state.enemies])if(enemy.hp>0&&cells.slice(1).some(c=>Math.round(enemy.x)===c.x&&Math.round(enemy.z)===c.z)){
   resolveCombatEnemyHit(child,enemy,damage);
  }
  for(const tile of cells)effect(tile.x,tile.z,'#e8b97b',.36,.42);
  strike(squad,center,'inspired');
 }
});

// v4.38: Mira's existing heal action is the ONLY primary heal. Extra targets
// are distinct wounded allies selected by HP %, each at 70% NOMINAL heal
// power even if the primary target only lacked a tiny amount of HP.
registeredCombatEffect('mira-additional-heal-effect',{
 event:'heal',kinds:['skill'],upgradeId:'mira-additional-healing',handle({action,target}){
  if(action.extraHealingResolved||!['healer-basic','focused-mend'].includes(action.source))return;
  const mira=state.squads[action.actorId];
  if(!mira?.alive||mira.retired||mira.archetype!=='hero'||mira.type!=='healer')return;
  action.extraHealingResolved=true;
  const rank=upgradeLevel(mira.owner,'mira-additional-healing');
  const candidates=state.squads.filter(u=>u!==target&&u.alive&&!u.retired&&u.hp>0&&u.hp<u.maxHp&&dist(mira,u)<=3+1e-6)
   .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id).slice(0,rank);
  const power=(action.primaryHealPower??action.offense.combinedATK)*(action.source==='focused-mend'?50/72:12/17);
  for(const friend of candidates){
   const extra=beginCombatAction(mira,'secondary',{source:'mira-additional-healing',parent:action});
   if(extra)recordCombatHeal(extra,friend,power);
   effect(friend.x,friend.z,'#99d6bf',.28,.42);
  }
  if(candidates.length)pushCombatEvent({event:'trigger',kind:'skill',actorId:mira.id,actionId:action.id,
   owner:mira.owner,source:'mira-additional-healing',targets:candidates.map(u=>u.id),power});
 }
});
// All eligible enemies are unique and in the detachment's NORMAL attack
// range. These are additional Secondary attack actions, not Main hits, and
// do not advance Inspired Strike or trigger any further combat passives.
registeredCombatEffect('regiment-veterancy-training-effect',{
 event:'damage',kinds:['main'],upgradeId:'regiment-veterancy-training',handle({action,target}){
  if(action.veterancyResolved)return;
  const unit=state.squads[action.actorId];
  if(!unit?.alive||unit.retired||unit.archetype!=='regiment')return;
  action.veterancyResolved=true;
  const rank=upgradeLevel(unit.owner,'regiment-veterancy-training');
  const candidates=state.enemies.filter(e=>e.hp>0&&e.id!==target.id&&dist(unit,e)<=unit.range+1e-6)
   .sort((a,b)=>dist(unit,a)-dist(unit,b)||a.id-b.id).slice(0,rank);
  const power=action.offense.combinedATK;
  for(const enemy of candidates){
   const extra=beginCombatAction(unit,'secondary',{source:'regiment-veterancy-training',parent:action,offense:action.offense});
   if(extra)resolveCombatEnemyHit(extra,enemy,power);
  }
  if(candidates.length)pushCombatEvent({event:'trigger',kind:'main',actionId:action.id,actorId:unit.id,
   owner:unit.owner,source:'regiment-veterancy-training',targets:candidates.map(e=>e.id),power});
 }
});

// Viewer-local, bounded diagnostic observer. No network or gameplay writes.
const COMBAT_RECORDER_EVENT_LIMIT=5000,COMBAT_RECORDER_BYTE_LIMIT=4*1024*1024;
let combatRecording=null;
function combatRecorderAllowed(){return !!state?.training&&net.mode==='solo'&&net.slot===0&&state.phase==='combat'&&!state.ended;}
function combatRecorderActive(){
 if(combatRecording?.status!=='recording')return false;
 if(!combatRecorderAllowed()){stopCombatRecording('left-solo-training',true);return false;}
 return true;
}
function combatRecorderNumber(n){return Number.isFinite(n)?n:null;}
function combatRecorderKey(unit,side){
 const r=combatRecording;if(!r.keys.has(unit))r.keys.set(unit,`${side}:${unit.id}:${++r.entitySerial}`);
 return r.keys.get(unit);
}
function combatRecorderUnit(unit,side){
 side=side||(state.squads.includes(unit)?'ally':'enemy');
 const alive=side==='ally'?!!unit.alive:unit.hp>0;
 const models=alive?(side==='enemy'||unit.archetype==='lone'?1:(unit.soldiers||0)+(unit.archetype==='hero'?1:0)):0;
 return {unitKey:combatRecorderKey(unit,side),id:unit.id,side,owner:unit.owner??null,name:unit.name||unit.kind||null,
  archetype:unit.archetype||unit.kind||null,hp:combatRecorderNumber(unit.hp),maxHP:combatRecorderNumber(unit.maxHp),alive,retired:!!unit.retired,
  lifecycleState:unit.retired?'retired':side==='ally'?armyLifecycle(unit):alive?'active':'defeated',livingModels:models,maxModels:side==='enemy'||unit.archetype==='lone'?1:(unit.soldiersMax||0)+(unit.archetype==='hero'?1:0),
  soldiers:unit.soldiers??null,soldiersMax:unit.soldiersMax??null,formation:unit.formation??null};
}
function combatRecorderSnapshot(){
 const units=[...state.squads.map(u=>[u,'ally']),...state.enemies.map(u=>[u,'enemy'])].map(([u,side])=>({
  ...combatRecorderUnit(u,side),...(side==='ally'?{ordinaryCadence:ordinaryActionStats(u)}:{}),currentOffensivePower:combatRecorderNumber(currentCombinedATK(u)),
  effectiveIncomingModifiers:damageDefenseAtImpact(u,side),
  activeEffects:{branSlowed:!!u.branSlowed,intimidated:!!u.intimidated,mutation:u.mutation??null,lastCombatAt:u.lastCombatAt??null,regenTicksPaid:u.regenTicksPaid??null}}));
 return {gameTime:state.time,expeditionRecovery:{...expeditionRecovery()},units,upgradeRanks:JSON.parse(JSON.stringify(state.upgradeLevels||{})),
  trainingOptions:{enemyAttacks:!!state.trainingEnemyAttacks,invincibleDummies:!!state.trainingDummyInvincible,fastActives:!!state.trainingFastActives}};
}
function combatRecorderBefore(unit,side){return combatRecorderActive()?combatRecorderUnit(unit,side):null;}
function combatRecorderActionData(action){
 if(!action)return null;
 const sourceUnitKey=combatRecording.actions.get(`${combatRecording.epoch}:${action.id}`)?.sourceUnit?.unitKey??null;
 return {id:action.id??null,actionKey:action.id===undefined?null:`${combatRecording.epoch}:${action.id}`,
  sourceUnitKey,
  rootId:action.rootId??null,parentId:action.parentId??null,epoch:combatRecording.epoch,actorId:action.actorId??null,owner:action.owner??null,
  classification:action.kind,source:action.source||null,hitId:action.hits??null,offense:action.offense?{...action.offense}:null};
}
function combatRecorderAction(action,attacker){
 if(!combatRecorderActive())return;
 combatRecording.actions.set(`${combatRecording.epoch}:${action.id}`,{...combatRecorderActionData(action),sourceUnit:combatRecorderUnit(attacker,action.kind==='enemy'?'enemy':'ally')});
}
function combatRecorderAppend(type,data={}){
 if(!combatRecorderActive())return false;
 const r=combatRecording;
 if(r.events.length>=COMBAT_RECORDER_EVENT_LIMIT-1){stopCombatRecording('event-limit',true);return false;}
 const event={eventId:r.events.length+1,type,elapsedMs:Math.max(0,performance.now()-r.startedClock),gameTime:state.time,epoch:r.epoch,...data};
 // Serialize only an observed event, never idle frames. Detach mutable engine references.
 const text=JSON.stringify(event),estimate=text.length*3;
 if(r.bytes+estimate>COMBAT_RECORDER_BYTE_LIMIT){stopCombatRecording('byte-limit',true);return false;}
 r.events.push(JSON.parse(text));r.bytes+=estimate;renderCombatRecorderControls();return true;
}
function combatRecorderLedger(event){
 if(!combatRecorderActive()||['damage','heal'].includes(event.event))return;
 const action=combatRecording.actions.get(`${combatRecording.epoch}:${event.actionId}`)||null;
 combatRecorderAppend(event.event,{ledger:{...event},action:action?{...action,hitId:event.hitIndex??action.hitId}:null});
}
function combatRecorderDamage(action,target,before,raw,resolved,defense,legacyAmount){
 if(!before||!combatRecorderActive())return;
 const after=combatRecorderUnit(target,before.side),actual=Math.max(0,before.hp-after.hp);
 const detail={action:combatRecorderActionData(action),target:after.unitKey,sourceId:action.actorId??null,
  classification:action.source==='training-damage'?'training':action.kind,ability:action.source||null,
  rawIncomingDamage:raw,resolvedDamage:resolved,defensiveModifiers:defense,
  damagePrevented:raw===null?null:Math.max(0,raw-resolved),amplification:raw===null?null:Math.max(0,resolved-raw),
  actualHPLost:actual,lostModels:Math.max(0,before.livingModels-after.livingModels),overkill:Math.max(0,resolved-before.hp),legacyLoggedDamage:legacyAmount,before,after};
 if(combatRecorderAppend('damage',detail)&&before.alive&&!after.alive)combatRecorderAppend('defeat',{target:after.unitKey,action:combatRecorderActionData(action),reason:'hp-depleted',damageEventId:combatRecording.events.at(-1).eventId,before,after});
}
function combatRecorderHealing(action,target,before,calculated,source,recovery=null){
 if(!before||!combatRecorderActive())return;
 const after=combatRecorderUnit(target,before.side),actual=Math.max(0,after.hp-before.hp);
 combatRecorderAppend('healing',{action:combatRecorderActionData(action),sourceId:recovery?.sourceId??action?.actorId??null,ability:action?.source||source,
  target:after.unitKey,calculatedHealing:calculated,effectiveHealing:actual,restoredModels:Math.max(0,after.livingModels-before.livingModels),overheal:Math.max(0,calculated-Math.max(0,before.maxHP-before.hp)),healingModifiers:recovery?{dealt:recovery.healingDealt,received:recovery.healingReceived}:null,recovery,before,after});
}
function combatRecorderMarker(reason,before=null){
 if(!combatRecorderActive())return;
 if(reason==='combat-reset')combatRecording.epoch++;
 const after=combatRecorderSnapshot();
 combatRecorderAppend(reason,{before,after});
 if(reason==='training-heal-all'&&before)for(const unit of after.units){
  const old=before.units.find(u=>u.unitKey===unit.unitKey);
  if(old&&unit.hp>old.hp)combatRecorderAppend('healing',{action:null,sourceId:null,ability:'training-heal-all',target:unit.unitKey,
   calculatedHealing:unit.maxHP-old.hp,effectiveHealing:unit.hp-old.hp,restoredModels:Math.max(0,unit.livingModels-old.livingModels),overheal:0,healingModifiers:null,recovery:{classification:'fixture'},before:old,after:unit});
 }
 // Only these explicit Training utilities can revive defeated fixtures today.
 // Observe a real before/after transition; do not call it battlefield resurrection.
 if(before&&['training-heal-all','combat-reset'].includes(reason))for(const unit of after.units){
  const old=before.units.find(u=>u.unitKey===unit.unitKey);
  if(old&&!old.alive&&!old.retired&&unit.alive&&!unit.retired)combatRecorderAppend('fixture-revival',{target:unit.unitKey,reason,before:old,after:unit});
 }
}
function startCombatRecording(){
 if(!combatRecorderAllowed()||combatRecording&&!combatRecording.exported)return false;
 combatRecording={status:'recording',exported:false,startedAt:new Date().toISOString(),startedClock:performance.now(),stoppedAt:null,durationMs:null,
  initialState:null,finalState:null,events:[],epoch:0,entitySerial:0,keys:new WeakMap(),pendingRescueEvaluations:new WeakSet(),actions:new Map(),bytes:0,truncated:false,stopReason:null};
 combatRecording.initialState=combatRecorderSnapshot();combatRecorderAppend('session-start');renderCombatRecorderControls();return true;
}
function stopCombatRecording(reason='user',truncated=false){
 const r=combatRecording;if(!r||r.status!=='recording')return false;
 if(!combatRecorderAllowed()){truncated=true;reason='left-solo-training';}
 r.finalState=combatRecorderAllowed()?combatRecorderSnapshot():null;r.stoppedAt=new Date().toISOString();r.durationMs=Math.max(0,performance.now()-r.startedClock);
 r.truncated=truncated;r.stopReason=reason;r.status=truncated?'limit':'stopped';
 r.events.push({eventId:r.events.length+1,type:'session-stop',elapsedMs:r.durationMs,gameTime:state.time,epoch:r.epoch,reason,truncated});
 renderCombatRecorderControls();return true;
}
function clearCombatRecording(){combatRecording=null;renderCombatRecorderControls();return true;}
function combatRecorderReport(){
 const r=combatRecording;if(!r||r.status==='recording')return null;
 const summary={damageEvents:0,healingEvents:0,defeatEvents:0,fixtureRevivalEvents:0,effectiveDamageBySource:{},effectiveDamageByTarget:{},effectiveHealing:0};
 for(const e of r.events){
  if(e.type==='damage'){
   summary.damageEvents++;const source=e.action?.sourceUnitKey||(e.sourceId===null?`effect:${e.ability}`:`${e.action?.epoch}:${e.action?.classification}:${e.sourceId}`);
   summary.effectiveDamageBySource[source]=(summary.effectiveDamageBySource[source]||0)+e.actualHPLost;
   summary.effectiveDamageByTarget[e.target]=(summary.effectiveDamageByTarget[e.target]||0)+e.actualHPLost;
  }else if(e.type==='healing'){summary.healingEvents++;summary.effectiveHealing+=e.effectiveHealing;}
  else if(e.type==='defeat')summary.defeatEvents++;
  else if(e.type==='fixture-revival')summary.fixtureRevivalEvents++;
 }
 return {schema:'veilwards-combat-report/1.0',metadata:{buildId:'cf3-damage-reduction',parentCandidateId:'cf2-bug-01-resurrection-override',
  parentSourceId:'0236240821a83883509f600efb7da4fa4209a477',mode:'solo',trainingGround:'local-training-ground',
  lifecycleCoverage:{defeat:true,trainingFixtureRevival:true,dbno:true,battlefieldResurrection:true,ordinaryRespawn:true,lastStand:true},
  startedAt:r.startedAt,stoppedAt:r.stoppedAt,durationMs:r.durationMs,eventCount:r.events.length,complete:!r.truncated,truncated:r.truncated,stopReason:r.stopReason,
  limits:{events:COMBAT_RECORDER_EVENT_LIMIT,estimatedEventBytes:COMBAT_RECORDER_BYTE_LIMIT}},
  limitations:['Null means unavailable; no inferred modifier breakdown.','Offense snapshots are authoritative committed values; live aura/item decomposition is unavailable.',
   'Direct ally-resolver callers without the incoming wrapper have unavailable raw damage/defense breakdown.',
   'Recovery policy exposes effective dealt/received multipliers; fixture utilities bypass ordinary healing modifiers.','Batch 2B recovery on preserved Batch 2A HP/casualty/restoration rules; Training heal/reset remain explicit fixture utilities.',
   'DBNO, assisted resurrection and ordinary respawn are army lifecycles; Training fixture revival is distinct. Last Stand preserves the battlefield and freezes ordinary simulation; recovery events use a separate countdown.',
   'Event-limit/byte-limit stops are incomplete; final snapshot is at that observation boundary.','Reports contain no network credentials, player names or device identifiers.'],
  initialState:r.initialState,events:r.events,finalState:r.finalState,summary};
}

// CF2 Batch 2C — authoritative army lifecycle. alive remains the legacy active flag.
function armyLifecycle(u){return u?.lifecycle|| (u?.alive?'active':'inactive');}
// Opt-in field diagnostics. Keep the most recent transitions, including across
// waves and encounters, so a long expedition can be captured after a failure.
const RESCUE_TRACE_LIMIT=512;
let rescueTrace=null;
function startRescueTrace(){
 rescueTrace={startedAt:new Date().toISOString(),startedMs:performance.now(),events:[],count:0,pairs:new WeakMap(),battlefield:null,context:null};
}
function rescueTraceEvent(type,detail){
 const trace=rescueTrace;
 const index=trace.count++;
 trace.events[index%RESCUE_TRACE_LIMIT]={type,...detail,ms:Math.round(performance.now()-trace.startedMs),
  role:net.mode,phase:state.phase,wave:state.wave,encounter:state.run?.encounterIndex??null,gameTime:state.time};
}
function recordRescueTraceContext(){
 const trace=rescueTrace;
 const context=[net.mode,net.slot,state.phase,state.wave,state.run?.encounterIndex,!!state.paused,
  state.expeditionRecovery?.phase,!!net.guestAuthorityStale].join('|');
 if(trace.battlefield===state&&trace.context===context)return;
 trace.battlefield=state;trace.context=context;
 rescueTraceEvent('battlefield',{slot:net.slot,training:!!state.training,paused:!!state.paused,
  recoveryPhase:state.expeditionRecovery?.phase??null,authorityStale:!!net.guestAuthorityStale});
}
function rescueTraceArmy(s){
 return {id:s.id,owner:s.owner,x:s.x,z:s.z,lifecycle:armyLifecycle(s),hp:s.hp,retired:!!s.retired,
  dbnoRemaining:s.dbnoRemaining??null,respawnRemaining:s.respawnRemaining??null,resurrectionProgress:s.resurrectionProgress??null,
  canceledHelperIds:[...(s.rescueCanceledHelperIds||[])],helperIds:[...(s.rescueHelperIds||[])],helperCount:s.rescueHelperCount??0,
  assistTargetId:s.assistTargetId??null,pendingAssistTargetId:s.pendingAssistTargetId??null,tacticalOrder:s.tacticalOrder?.kind??null,
  routeLength:s.route?.length||0,skillCast:!!s.skillCast,queuedSkill:s.skillRequested!==undefined,
  ordinaryBusyRemaining:s.ordinaryBusyRemaining||0,activeSkillBusyRemaining:s.activeSkillBusyRemaining||0};
}
function rescueTraceReport(){
 recordRescueTraceContext();
 const {startedAt,events,count}=rescueTrace;
 const retained=Math.min(count,RESCUE_TRACE_LIMIT),dropped=count-retained;
 return {schema:'veilwards-rescue-trace/1.0',build:BENCHMARK_BUILD,startedAt,dropped,
  events:Array.from({length:retained},(_,i)=>events[(i+dropped)%RESCUE_TRACE_LIMIT]),
  finalState:{role:net.mode,slot:net.slot,phase:state.phase,wave:state.wave,encounter:state.run?.encounterIndex??null,
   gameTime:state.time,recoveryPhase:state.expeditionRecovery?.phase??null,armies:state.squads.map(rescueTraceArmy)}};
}
function lifecycleEvent(type,u,reason,extra={}){
 if(combatRecorderActive())combatRecorderAppend(type,{army:combatRecorderUnit(u,'ally'),owner:u.owner,reason,helperCount:u.rescueHelperCount||0,...extra});
 if(rescueTrace){
  if(type==='dbno-entry')rescueTrace.pairs.delete(u);
  rescueTraceEvent(type,{armyId:u.id,owner:u.owner,reason,x:u.x,z:u.z,...extra});
 }
}
function releaseRescueAssignments(target){
 for(const h of state.squads){if(h.pendingAssistTargetId===target.id)delete h.pendingAssistTargetId;}
 for(const h of state.squads)if(h.assistTargetId===target.id){delete h.assistTargetId;lifecycleEvent('helper-withdraw',target,'target-transition',{helperId:h.id});}
 target.rescueHelperCount=0;target.rescueHelperIds=[];delete target.rescueCanceledHelperIds;
}
function enterArmyDBNO(u){
 if(net.mode==='guest'||battlefieldRecoveryPaused()||state.ended||!u||u.retired||!u.alive||armyLifecycle(u)!=='active')return false;
 delete u.rescueCanceledHelperIds;
 u.hp=0;u.alive=false;u.lifecycle='dbno';u.dbnoRemaining=20;u.resurrectionProgress=0;u.rescueHelperCount=0;u.rescueHelperIds=[];
 u.route=[];clearTacticalOrder(u);delete u.skillCast;delete u.skillRequested;u.activeSkillBusyRemaining=0;u.ordinaryBusyRemaining=0;u.ordinaryOvershoot=0;delete u.pendingAssistTargetId;delete u.assistTargetId;u.damageCompensation=0;
 clearArmyTemporaryEffects(u);cancelRespawnProtection(u,'dbno');
 if(combatRecorderActive())combatRecording.pendingRescueEvaluations.add(u);
 lifecycleEvent('dbno-entry',u,'lethal-damage');
 state.controlNextThink=0;phase2UpdateBattlefieldControl();updatePartyWipe(0);return true;
}
function beginArmyRespawn(u,reason='dbno-expired'){
 if(armyLifecycle(u)!=='dbno'||u.retired)return false;
 releaseRescueAssignments(u);u.lifecycle='respawning';u.dbnoRemaining=0;u.resurrectionProgress=0;
 u.respawnRemaining=u.archetype==='lone'?15:u.archetype==='hero'?10:5;
 lifecycleEvent('respawn-start',u,reason);return true;
}
function skipArmyDBNO(id,owner){
 const u=state.squads[id];if(net.mode==='guest'||battlefieldRecoveryPaused()||state.phase!=='combat'||state.ended||!u||u.owner!==owner||u.retired||armyLifecycle(u)!=='dbno')return false;
 lifecycleEvent('dbno-skip',u,'owner-command');return beginArmyRespawn(u,'voluntary-skip');
}
function armyAssistRequestBlock(h,t){
 if(!h?.alive||h.retired||!(h.hp>0))return 'inactive';
 if(h===t||armyLifecycle(t)!=='dbno'||t.retired)return 'target-not-dbno';
 return dist(h,t)<=3?null:'out-of-range';
}
function canRequestArmyAssist(h,t){return armyAssistRequestBlock(h,t)===null;}
function armyRescueExecutionFree(h){return !h.skillCast&&!(h.ordinaryBusyRemaining>0)&&!(h.activeSkillBusyRemaining>0);}
function canAssistArmy(h,t){return canRequestArmyAssist(h,t)&&armyRescueExecutionFree(h);}
function commandArmyAssist(id,targetId,owner){
 const h=state.squads[id],t=state.squads[targetId];
 const block=net.mode==='guest'?'non-authority':battlefieldRecoveryPaused()?'last-stand':
  state.phase!=='combat'||state.ended?'outside-combat':!h||h.owner!==owner?'ownership':
  focusSessionFor(h)?'hero-focus':armyAssistRequestBlock(h,t)||
  (h.assistTargetId===t.id||h.pendingAssistTargetId===t.id?'already-assigned':null);
 if(rescueTrace)rescueTraceEvent('manual-assist',{helperId:h?.id??null,targetId:t?.id??null,owner,
  result:block||(armyRescueExecutionFree(h)?'active':'pending')});
 if(block)return false;
 overrideArmyAssist(h);clearRescueCancellation(t,h.id);
 clearTacticalOrder(h);h.route=[];
 if(armyRescueExecutionFree(h)){delete h.pendingAssistTargetId;h.assistTargetId=t.id;}else{delete h.assistTargetId;h.pendingAssistTargetId=t.id;}return true;
}
function clearRescueCancellation(target,helperId){
 const ids=target.rescueCanceledHelperIds;
 if(!ids?.includes(helperId))return;
 const remaining=ids.filter(id=>id!==helperId);
 if(remaining.length)target.rescueCanceledHelperIds=remaining;
 else delete target.rescueCanceledHelperIds;
}
function setArmyRescueHelpers(t,ids){
 const old=t.rescueHelperIds||[];
 for(const id of old)if(!ids.includes(id))lifecycleEvent('helper-withdraw',t,'ineligible-or-command',{helperId:id});
 for(const id of ids)if(!old.includes(id))lifecycleEvent('helper-join',t,'assisting',{helperId:id});
 if(!old.length&&ids.length)lifecycleEvent('dbno-pause',t,'assistance');
 if(old.length&&!ids.length){t.resurrectionProgress=0;lifecycleEvent('resurrection-progress-reset',t,'all-helpers-withdrew');lifecycleEvent('dbno-resume',t,'no-helpers');}
 t.rescueHelperIds=ids;t.rescueHelperCount=ids.length;
}
function overrideArmyAssist(h){
 const active=h.assistTargetId,pending=h.pendingAssistTargetId;
 if(active===undefined&&pending===undefined)return;
 delete h.pendingAssistTargetId;delete h.assistTargetId;
 for(const id of new Set([active,pending])){
  const target=state.squads[id];
  if(armyLifecycle(target)!=='dbno'||target.retired)continue;
  const canceled=target.rescueCanceledHelperIds||[];
  if(!canceled.includes(h.id))target.rescueCanceledHelperIds=[...canceled,h.id];
  if(rescueTrace)rescueTraceEvent('assist-canceled',{targetId:target.id,helperId:h.id});
  if(target.rescueHelperIds?.includes(h.id))setArmyRescueHelpers(target,target.rescueHelperIds.filter(id=>id!==h.id));
 }
}
function automaticRescueOrderBlock(h){
 if(!h.alive||h.retired||!(h.hp>0))return 'inactive';
 if(h.assistTargetId!==undefined||h.pendingAssistTargetId!==undefined)return 'assigned-assistance';
 if(focusSessionFor(h))return 'hero-focus';
 if(h.tacticalOrder)return 'tactical-order';
 if(h.skillCast)return 'skill-cast';
 if((h.route?.length||h.skillRequested!==undefined)&&!(net.mode==='solo'&&state.aiOwners?.includes(h.owner))){
  return h.route?.length?'movement-route':'queued-skill';
 }
 return null;
}
function automaticRescueCandidate(h,t,eligible){
 return !t.rescueCanceledHelperIds?.includes(h.id)&&eligible(h,t);
}
function automaticRescueReason(h,t,eligible,distance=dist(h,t)){
 return automaticRescueOrderBlock(h)||(distance>3?'out-of-range':
  t.rescueCanceledHelperIds?.includes(h.id)?'canceled-this-dbno':eligible(h,t)?null:'execution-locked');
}
function recordAutomaticRescueEvaluation(target,armies,eligible,executionDelays,elapsed){
 if(!combatRecording.pendingRescueEvaluations.delete(target))return;
 const candidates=armies.filter(h=>h!==target).map(h=>{
  const distance=dist(h,target),canceled=!!target.rescueCanceledHelperIds?.includes(h.id);
  const reason=automaticRescueReason(h,target,eligible,distance);
  return {helperId:h.id,x:h.x,z:h.z,distance,eligible:reason===null,reason,canceled,
   routeLength:h.route?.length||0,moveVelocity:h.moveVelocity||0,tacticalOrder:h.tacticalOrder?.kind??null,
   tacticalMode:h.tacticalMode??null,assistTargetId:h.assistTargetId??null,pendingAssistTargetId:h.pendingAssistTargetId??null,
   skillCast:!!h.skillCast,ordinaryBusyRemaining:h.ordinaryBusyRemaining||0,activeSkillBusyRemaining:h.activeSkillBusyRemaining||0,
   executionDelayRemaining:executionDelays?recoveryCountdown(executionDelays.get(h.id)||0,elapsed):Math.max(h.ordinaryBusyRemaining||0,h.activeSkillBusyRemaining||0)};
 });
 lifecycleEvent('automatic-rescue-evaluation',target,'first-evaluation',{position:{x:target.x,z:target.z},candidates});
}
function recordRescueTraceEvaluation(target,armies,eligible,executionDelays,elapsed,clock){
 let pairs=rescueTrace.pairs.get(target);
 if(!pairs){pairs=new Map();rescueTrace.pairs.set(target,pairs);}
 for(const h of armies){
  if(h===target||h.retired)continue;
  const distance=dist(h,target),wasNear=pairs.has(h.id);
  if(distance>3&&!wasNear)continue;
  const executionDelayRemaining=recoveryCountdown(executionDelays.get(h.id)||0,elapsed);
  let reason=distance>3?'out-of-range':automaticRescueReason(h,target,eligible,distance);
  if(reason==='execution-locked')reason=h.activeSkillBusyRemaining>0?'active-skill-execution':
   h.ordinaryBusyRemaining>0?'ordinary-execution':'execution-unlock-boundary';
  const key=[reason,h.tacticalOrder?.kind,h.tacticalOrder?.arrived,h.assistTargetId,h.pendingAssistTargetId].join('|');
  if(wasNear&&pairs.get(h.id)===key)continue;
  if(distance<=3)pairs.set(h.id,key);else pairs.delete(h.id);
  rescueTraceEvent('auto-evaluation',{targetId:target.id,dbnoRemaining:target.dbnoRemaining,helper:rescueTraceArmy(h),
   evaluatedAt:clock(),distance,reason:reason||'eligible',executionDelayRemaining});
 }
}
function completeArmyRecovery(u,resurrect,recoveredAt=state.time){
 if(net.mode==='guest'||battlefieldRecoveryPaused()||state.ended||u.retired||!['dbno','respawning'].includes(armyLifecycle(u)))return false;
 releaseRescueAssignments(u);
 if(!resurrect){const p=state.respawnLocation||CRYSTAL_TILE;u.x=p.x;u.z=p.z;}
 u.hp=u.maxHp*(resurrect?.5:1);u.soldiers=allySoldierLimit(u);if(resurrect)applyAllyCasualties(u);
 u.rescueHelperIds=[];u.lifecycle='active';u.alive=true;u.dbnoRemaining=0;u.respawnRemaining=0;u.resurrectionProgress=0;
 u.damageCompensation=0;delete u.pendingAssistTargetId;delete u.assistTargetId;u.lastCombatAt=recoveredAt;u.regenTicksPaid=0;u.regenActive=false;
 lifecycleEvent(resurrect?'resurrection-complete':'respawn-complete',u,resurrect?'assisted':'countdown-complete');
 if(!resurrect)startRespawnProtection(u);
 updatePartyWipe(0);return true;
}
function updateArmyLifecycles(dt,executionDelays,frameStart,partyClock=false,frameRespawns){
 if(net.mode==='guest'||battlefieldRecoveryPaused()||state.ended||!Number.isFinite(dt)||dt<0)return;
 if(partyClock&&checkCriticalObjectiveFailure())return;
 const armies=[...state.squads].sort((a,b)=>a.id-b.id);
 // Only countdowns already respawning at entry tick in this outer update.
 const tickingRespawns=frameRespawns||new Set(armies.filter(u=>!u.retired&&armyLifecycle(u)==='respawning'));
 const newProtection=new Set();let elapsed=0,completed=[];
 const eligible=(h,t)=>canRequestArmyAssist(h,t)&&!h.skillCast&&
  (executionDelays?recoveryCountdown(executionDelays.get(h.id)||0,elapsed)===0:armyRescueExecutionFree(h));
 const clock=()=>frameStart===undefined?state.time:frameStart+elapsed;
 while(true){
  // Resolve the entire simultaneous event batch before assigning any helpers.
  // DBNO expiration precedes completion/unlock handoffs, including exact ties.
  for(const t of armies)if(!t.retired&&armyLifecycle(t)==='dbno'&&recoveryCountdown(t.dbnoRemaining,0)===0)beginArmyRespawn(t);
  for(const t of completed)if(armyLifecycle(t)==='dbno')completeArmyRecovery(t,true,clock());
  completed=[];
  for(const u of tickingRespawns)if(armyLifecycle(u)==='respawning'&&recoveryCountdown(u.respawnRemaining,0)===0){
   completeArmyRecovery(u,false,clock());newProtection.add(u);
  }
  // Army recovery wins an exact party-grace tie; expired DBNO still wins unlock ties.
  if(partyClock){updatePartyWipe(0);if(state.ended||battlefieldRecoveryPaused())return;}
  const targets=armies.filter(u=>!u.retired&&armyLifecycle(u)==='dbno');
  for(const h of armies){
   if(h.pendingAssistTargetId!==undefined){const pending=state.squads[h.pendingAssistTargetId];
    if(!canRequestArmyAssist(h,pending)){
     if(rescueTrace)rescueTraceEvent('pending-assist-cleared',{helperId:h.id,targetId:h.pendingAssistTargetId,reason:armyAssistRequestBlock(h,pending)});
     delete h.pendingAssistTargetId;
    }
    else if(eligible(h,pending)){h.assistTargetId=pending.id;delete h.pendingAssistTargetId;}
   }
   const old=h.assistTargetId,t=state.squads[old];
   if(old!==undefined&&!eligible(h,t))delete h.assistTargetId;
  }
  if(targets.length&&combatRecorderActive())for(const t of targets)recordAutomaticRescueEvaluation(t,armies,eligible,executionDelays,elapsed);
  if(rescueTrace&&executionDelays)for(const t of targets)recordRescueTraceEvaluation(t,armies,eligible,executionDelays,elapsed,clock);
  for(const h of armies)if(!automaticRescueOrderBlock(h)){
   const nearby=targets.filter(t=>automaticRescueCandidate(h,t,eligible)).sort((a,b)=>dist(h,a)-dist(h,b)||a.id-b.id)[0];
   if(nearby)h.assistTargetId=nearby.id;
  }
  for(const t of targets){
   const helpers=armies.filter(h=>h.assistTargetId===t.id&&eligible(h,t));
   setArmyRescueHelpers(t,helpers.map(h=>h.id));
   for(const h of helpers){h.route=[];h.moveVelocity=0;}
   if(helpers.length&&t.resurrectionProgress>=1-8*Number.EPSILON)completed.push(t);
  }
  if(completed.length)continue;
  if(elapsed>=dt)break;
  // Advance everyone to the earliest actual recovery event, then recompute rates.
  let interval=dt-elapsed;
  if(partyClock&&partyGraceClockRunning())interval=Math.min(interval,expeditionRecovery().graceRemaining);
  if(executionDelays)for(const delay of executionDelays.values())if(Number.isFinite(delay)&&recoveryCountdown(delay,elapsed)>0)interval=Math.min(interval,delay-elapsed);
  for(const t of targets)interval=Math.min(interval,t.rescueHelperCount?
   (1-(t.resurrectionProgress||0))*Math.max(2,10-2*t.rescueHelperCount):t.dbnoRemaining);
  for(const u of tickingRespawns)if(armyLifecycle(u)==='respawning')interval=Math.min(interval,u.respawnRemaining);
  for(const t of targets){
   if(t.rescueHelperCount){t.resurrectionProgress=Math.min(1,(t.resurrectionProgress||0)+interval/Math.max(2,10-2*t.rescueHelperCount));
    if(t.resurrectionProgress>=1-8*Number.EPSILON)completed.push(t);
   }else t.dbnoRemaining=recoveryCountdown(t.dbnoRemaining,interval);
  }
  for(const u of tickingRespawns)if(armyLifecycle(u)==='respawning')u.respawnRemaining=recoveryCountdown(u.respawnRemaining,interval);
  for(const u of newProtection)updateRespawnProtection(u,interval);
  if(partyClock&&partyGraceClockRunning())expeditionRecovery().graceRemaining=recoveryCountdown(expeditionRecovery().graceRemaining,interval);
  elapsed=Math.min(dt,elapsed+interval);
 }
}

// CF2-36..47. Host-owned expedition state; ordinary simulation has its own clock.
function newExpeditionRecovery(){return {version:1,lastStandAvailable:true,phase:'idle',graceRemaining:0,pauseRemaining:0,activation:0,failureReason:null};}
function expeditionRecovery(s=state){return s.expeditionRecovery||(s.expeditionRecovery=newExpeditionRecovery());}
function battlefieldRecoveryPaused(){return state?.expeditionRecovery?.phase==='last-stand';}
function partyGraceClockRunning(){return state.phase==='combat'&&!state.ended&&expeditionRecovery().phase==='grace'&&(!state.training||state.squads.some(u=>!u.retired));}
function recoveryCountdown(remaining,dt){const n=Math.max(0,remaining-dt);return n<=128*Number.EPSILON*Math.max(5,remaining,dt)?0:n;}
function expeditionRecoveryEvent(type,reason,extra={}){
 if(combatRecorderActive())combatRecorderAppend(type,{reason,recovery:{...expeditionRecovery()},...extra});
}
function criticalObjectiveFailed(s=state){
 return (activeObjective(s).failureCritical===true&&activeObjective(s).failed(s))||
  (s.objectives||[]).some(o=>o.failureCritical===true&&Number.isFinite(o.hp)&&o.hp<=0);
}
function checkCriticalObjectiveFailure(){
 if(net.mode==='guest'||state.ended||state.phase!=='combat'||!criticalObjectiveFailed())return false;
 expeditionRecoveryEvent('critical-objective-failure','objective-destroyed');
 return failExpedition('critical-objective');
}
function failExpedition(reason){
 if(net.mode==='guest'||state.ended)return false;
 const r=expeditionRecovery();r.failureReason=reason;r.phase='failed';r.graceRemaining=0;r.pauseRemaining=0;
 expeditionRecoveryEvent('expedition-failure',reason);
 if(combatRecorderActive())stopCombatRecording('expedition-failure');
 end(false);dirty=true;return true;
}
function updatePartyWipe(dt){
 if(net.mode==='guest'||state.ended||state.phase!=='combat')return;
 if(checkCriticalObjectiveFailure())return;
 const r=expeditionRecovery();if(r.phase==='last-stand'||r.phase==='failed')return;
 const eligible=state.squads.filter(u=>!u.retired);
 const active=eligible.some(u=>u.alive&&u.hp>0&&armyLifecycle(u)==='active');
 if(active){if(r.phase==='grace'){r.phase='idle';r.graceRemaining=0;expeditionRecoveryEvent('party-wipe-grace-cancel','army-active');}return;}
 if(!eligible.length&&state.training)return;
 if(r.phase==='idle'){r.phase='grace';r.graceRemaining=5;expeditionRecoveryEvent('party-wipe-grace-start','no-active-allies');return;}
 r.graceRemaining=recoveryCountdown(r.graceRemaining,dt);
 if(r.graceRemaining>0){dirty=true;return;}
 expeditionRecoveryEvent('party-wipe-grace-expiry','five-seconds');
 if(!r.lastStandAvailable){failExpedition('party-wipe');return;}
 r.lastStandAvailable=false;r.activation++;r.phase='last-stand';r.pauseRemaining=5;
 expeditionRecoveryEvent('last-stand-charge-consumed','expedition-charge');
 expeditionRecoveryEvent('last-stand-activation','party-wipe');
 expeditionRecoveryEvent('battlefield-pause','last-stand');dirty=true;
}
function advanceLastStand(dt){
 if(net.mode==='guest'||state.ended||!battlefieldRecoveryPaused()||checkCriticalObjectiveFailure())return false;
 const r=expeditionRecovery();r.pauseRemaining=recoveryCountdown(r.pauseRemaining,dt);
 if(r.pauseRemaining>0)return false;
 // One synchronous authoritative transaction. No stage/controller/reward reset.
 const restored=[];
 for(const u of state.squads){if(u.retired)continue;
  releaseRescueAssignments(u);clearTacticalOrder(u);u.route=[];delete u.skillCast;delete u.skillRequested;u.activeSkillBusyRemaining=0;u.ordinaryBusyRemaining=0;u.ordinaryOvershoot=0;delete u.pendingAssistTargetId;delete u.assistTargetId;
  const p=state.respawnLocation||CRYSTAL_TILE;u.x=p.x;u.z=p.z;
  u.hp=u.maxHp;u.soldiers=allySoldierLimit(u);u.alive=true;u.lifecycle='active';
  u.dbnoRemaining=0;u.respawnRemaining=0;u.resurrectionProgress=0;u.rescueHelperCount=0;u.rescueHelperIds=[];
  u.respawnProtectionRemaining=0;u.damageCompensation=0;delete u.damagePreciseHP;delete u.damageTrackedHP;
  u.lastCombatAt=state.time;u.regenTicksPaid=0;u.regenActive=false;u.moveVelocity=0;
  restored.push(u.id);
 }
 expeditionRecoveryEvent('party-restoration','last-stand',{armyIds:restored});
 r.phase='idle';r.pauseRemaining=0;
 expeditionRecoveryEvent('battlefield-resume','last-stand');dirty=true;return true;
}
function clearArmyTemporaryEffects(u){
 // No current skill writes permanent statistics as a temporary buff. This
 // explicit bucket holds temporary/stacking effects; upgrade ownership and
 // intrinsic mutation/passive definitions are deliberately outside it.
 const cleared=(u.temporaryEffects||[]).length;u.temporaryEffects=[];
 delete u.branHeldIds;delete u.branSlowed;delete u.intimidated;
 if(cleared)lifecycleEvent('temporary-effects-cleared',u,'dbno',{count:cleared});
}
function startRespawnProtection(u){
 if(net.mode==='guest'||!u.alive||u.retired)return false;
 u.respawnProtectionRemaining=3;lifecycleEvent('respawn-protection-start',u,'ordinary-respawn',{duration:3});return true;
}
function cancelRespawnProtection(u,reason){
 if(net.mode==='guest'||!(u?.respawnProtectionRemaining>0))return false;
 u.respawnProtectionRemaining=0;lifecycleEvent('respawn-protection-end',u,reason);
 if(reason!=='duration-expired')lifecycleEvent('respawn-protection-cancel',u,reason);return true;
}
function updateRespawnProtection(u,dt){
 if(net.mode==='guest'||!(u.respawnProtectionRemaining>0))return;
 const remaining=recoveryCountdown(u.respawnProtectionRemaining,dt);
 if(remaining===0)cancelRespawnProtection(u,'duration-expired');else u.respawnProtectionRemaining=remaining;
}
function syncExpeditionRecoveryHUD(){
 const el=$('expeditionRecoveryHUD');if(!el)return;
 const r=expeditionRecovery(),show=state.phase==='combat'&&['grace','last-stand'].includes(r.phase);
 el.hidden=!show;
 if(show)el.textContent=r.phase==='last-stand'?`LAST STAND · ${Math.ceil(r.pauseRemaining)}s · Battlefield paused`:
  `PARTY DOWN · ${Math.ceil(r.graceRemaining)}s to recover · ${r.lastStandAvailable?'Last Stand ready':'Last Stand spent'}`;
}

// CF2-48..59: ordinary allied scheduling only. Enemy and secondary clocks
// retain their own cadence. Bonus is a fraction: +100% == 1.
const ORDINARY_ACTION_CONFIG={baseInterval:2,minimumInterval:.5,maximumOvershoot:.12,executionDuration:.34};
function ordinaryCountdownKey(u){return u.type==='healer'?'heal':'attack';}
function ordinaryAttackSpeedBonus(u){const n=u.attackSpeedBonus;return Number.isFinite(n)&&n>-1?n:0;}
function ordinaryActionInterval(u){return Math.max(ORDINARY_ACTION_CONFIG.minimumInterval,ORDINARY_ACTION_CONFIG.baseInterval/(1+ordinaryAttackSpeedBonus(u)));}
function ordinaryActionStats(u){
 const key=ordinaryCountdownKey(u),bonus=ordinaryAttackSpeedBonus(u),interval=ordinaryActionInterval(u);
 return {baseInterval:ORDINARY_ACTION_CONFIG.baseInterval,effectiveInterval:interval,
  scheduledInterval:u.ordinaryScheduledInterval??ORDINARY_ACTION_CONFIG.baseInterval,
  attackSpeedBonus:bonus,effectiveAttackSpeedBonus:ORDINARY_ACTION_CONFIG.baseInterval/interval-1,
  baseATK:u.damage,effectiveATK:currentCombinedATK(u)*offensiveDamageMultiplier(u),
  remaining:Math.max(0,Number.isFinite(u[key])?u[key]:0),ready:!(u[key]>0),
  ordinaryBusyRemaining:u.ordinaryBusyRemaining||0,activeSkillBusyRemaining:u.activeSkillBusyRemaining||0};
}
function ordinaryCadenceEvent(type,u,extra={}){
 if(combatRecorderActive())combatRecorderAppend(type,{army:combatRecorderUnit(u,'ally'),cadence:ordinaryActionStats(u),phase:state.phase,...extra});
}
function deferOrdinaryAction(u,reason){
 u.ordinaryOvershoot=0;
 if(u[ordinaryCountdownKey(u)]>0)return;
 if(u.ordinaryDeferredReason!==reason){u.ordinaryDeferredReason=reason;ordinaryCadenceEvent('ordinary-action-deferred',u,{reason});}
}
function advanceOrdinaryCountdown(u,dt,validStep=true){
 if(u.retired)return;
 const key=ordinaryCountdownKey(u),old=Math.max(0,Number.isFinite(u[key])?u[key]:0);
 const wasSkillBusy=!!u.skillCast||(u.activeSkillBusyRemaining||0)>0;
 const remaining=Math.max(0,old-dt);
 u[key]=remaining<=64*Number.EPSILON*Math.max(2,old,dt)?0:remaining;
 u.ordinaryOvershoot=0;
 u.ordinaryBusyRemaining=Math.max(0,(u.ordinaryBusyRemaining||0)-dt);
 if(focusAttackTrace&&u.ordinaryBusyRemaining===0&&focusAttackCommitment.has(u))traceBasicCompletion(u);
 u.activeSkillBusyRemaining=Math.max(0,(u.activeSkillBusyRemaining||0)-dt);
 if(old>0&&u[key]===0){
  if(validStep&&dt<=ORDINARY_ACTION_CONFIG.maximumOvershoot&&u.alive&&armyLifecycle(u)==='active'&&
     !wasSkillBusy&&u.assistTargetId===undefined)
   u.ordinaryOvershoot=Math.min(ORDINARY_ACTION_CONFIG.maximumOvershoot,Math.max(0,dt-old));
  ordinaryCadenceEvent('ordinary-action-ready',u);
 }
 if(!u.alive||armyLifecycle(u)!=='active')deferOrdinaryAction(u,'inactive');
}
function ordinaryActionEligible(u){
 return u.alive&&!u.retired&&armyLifecycle(u)==='active'&&u.assistTargetId===undefined&&u.pendingAssistTargetId===undefined&&
  !u.skillCast&&!(u.activeSkillBusyRemaining>0)&&!(u.ordinaryBusyRemaining>0);
}
function scheduleOrdinaryAction(u,action){
 const key=ordinaryCountdownKey(u),interval=ordinaryActionInterval(u),overshoot=u.ordinaryOvershoot||0;
 u[key]=Math.max(0,interval-overshoot);u.ordinaryScheduledInterval=interval;
 u.ordinaryBusyRemaining=ORDINARY_ACTION_CONFIG.executionDuration;u.ordinaryOvershoot=0;delete u.ordinaryDeferredReason;
 ordinaryCadenceEvent('ordinary-action-execute',u,{actionId:action.id,source:action.source,executedAt:state.time,retainedOvershoot:overshoot});
}
function updateQueuedActiveSkill(u){
 if(u.pendingAssistTargetId!==undefined||u.skillRequested===undefined||u.skillCast||u.activeSkillBusyRemaining>0||u.ordinaryBusyRemaining>0)return;
 const request=u.skillRequested;delete u.skillRequested;
 if(typeof request==='number')skill(u.id,request);
 else if(request.focusGeneration===undefined||focusSessionFor(u)?.generation===request.focusGeneration){
  skill(u.id,request.which,request.heading,request.focusGeneration);
 }
}
function setTrainingAttackSpeed(u,bonus){
 if(!state.training||net.mode!=='solo'||net.slot!==0||u?.owner!==0||!state.squads.includes(u)||
    state.phase!=='combat'||state.ended||battlefieldRecoveryPaused()||!Number.isFinite(bonus)||bonus<=-1)return false;
 if(u.attackSpeedBonus!==bonus){u.attackSpeedBonus=bonus;ordinaryCadenceEvent('ordinary-attack-speed-change',u,{policy:'finish-current-countdown'});}
 dirty=true;return true;
}
function restoreCadenceStats(raw){
 // Old checkpoints store underlying (upgrade-inclusive) damage, never the
 // casualty/formation/aura-derived ATK. Migrate once, then preserve exactly.
 if(raw.cadenceStatVersion===1)return {...raw};
 return {...raw,damage:Number.isFinite(raw.damage)&&Number.isFinite(raw.rate)?compensateAlliedBaseATK(raw.damage,raw.rate):raw.damage,rate:2,cadenceStatVersion:1};
}
// Focus sessions are transient battlefield input, outside saves and combat records.
const heroFocusSessions=new Map();
const focusView={session:null,keys:new Set(),pointer:null,lastMouse:null,attackPointer:null,attackDrag:null,stick:null,skillDrag:null,
 canvasTouches:new Map(),canvasTap:null,pinchDistance:null};
const FOCUS_MOVE_KEYS=new Set(['w','a','s','d']);
const FOCUS_STICK_DEADZONE=.02;

function focusEligible(s,owner,detached=false){
 return !net.frameFatal&&state.phase==='combat'&&!state.ended&&!battlefieldRecoveryPaused()&&
  s?.owner===owner&&(detached||state.players.includes(owner))&&s.archetype==='lone'&&s.alive&&!s.retired&&s.hp>0&&armyLifecycle(s)==='active';
}
function focusSessionFor(s){
 const session=heroFocusSessions.get(s?.owner);
 return session?.battlefield===state&&session.squad===s&&session.wave===state.wave&&
  session.runId===state.run?.id&&session.encounter===state.run?.encounterIndex&&focusEligible(s,s.owner,session.detached)?session:null;
}
function beginHeroFocus(s,owner,profile='pc'){
 if(!focusEligible(s,owner)||heroFocusSessions.has(owner)){
  recordFocusAttackTrace('entry-rejected',s,null,heroFocusSessions.has(owner)?'session-already-active':'hero-ineligible',{owner,requestedProfile:profile});
  return null;
 }
 clearTacticalOrder(s);overrideArmyAssist(s);
 s.route=[];s.moveVelocity=0;s.turnProgress=1;s.turnTo=s.heading;
 delete s.selectedEnemyId;delete s.skillRequested;
 localMoveTargets.delete(s.id);
 const session={battlefield:state,squad:s,profile,wave:state.wave,runId:state.run?.id,encounter:state.run?.encounterIndex,
  generation:++focusGeneration,inputSeq:0,dx:0,dz:0,aim:null,targetId:null,manualTargetId:null,
  attackHeld:false,attackTap:false,attackArmed:false,attackHeading:null,touchMoving:false,skillAiming:false,inputSuspended:false};
 heroFocusSessions.set(owner,session);
 recordFocusAttackTrace('entry',s,session,'focus-entered');
 dirty=true;
 return session;
}
function clearHeroFocusInput(session){
 session.dx=0;session.dz=0;session.aim=null;session.attackHeld=false;session.attackTap=false;session.skillAiming=false;
 if(session.profile==='touch'){session.touchMoving=false;session.attackArmed=false;}
}
function endHeroFocus(session,reason='explicit-exit',send=true){
 if(heroFocusSessions.get(session.squad.owner)!==session)return;
 recordFocusAttackTrace('exit',session.squad,session,reason);
 heroFocusSessions.delete(session.squad.owner);
 if(send&&session.peerId)p2pSend('focus',{kind:'ended',epoch:session.epoch,beginSeq:session.beginSeq,generation:session.generation},session.peerId);
 clearHeroFocusInput(session);session.targetId=null;session.manualTargetId=null;session.attackArmed=false;session.attackHeading=null;
 if(session.battlefield===state){
  const s=session.squad;
  s.moveVelocity=0;s.turnTo=s.heading;s.combatFaceTime=0;delete s.skillRequested;
 }
 dirty=true;
}
function suspendFocusInput(session,reason='input-timeout'){
 if(!session.inputSuspended){
  recordFocusAttackTrace('timeout',session.squad,session,reason);
  session.inputSuspended=true;dirty=true;
 }
 clearHeroFocusInput(session);
}
function detachTouchFocus(session){
 session.detached=true;session.peerId=null;
 suspendFocusInput(session,'peer-departure');
}
function pruneHeroFocus(){
 for(const session of heroFocusSessions.values()){
  const s=session.squad;
  if(state.squads[s.id]!==s||focusSessionFor(s)!==session){
   endHeroFocus(session,s.alive?'battlefield-invalidated':'hero-inactive');
  }else if(session.peerId&&performance.now()-session.lastInputAt>FOCUS_INPUT_TIMEOUT)suspendFocusInput(session);
  else if(state.paused)clearHeroFocusInput(session);
 }
}
function viewerFocusSession(){
 const session=focusView.session;
 if(!session||session.squad.owner!==net.slot)return null;
 if(net.mode==='guest')return session.epoch!==undefined&&session.epoch===net.focusEpoch&&focusEligible(state.squads[session.squad.id],net.slot)?session:null;
 return focusSessionFor(session.squad)===session?session:null;
}
function resetViewerFocusInput(send=true){
 const session=focusView.session;
 const captures=[
  ['scene',focusView.attackPointer],['focusStick',focusView.stick?.id],
  ['focusTarget',focusView.attackDrag?.id],['focusSkill'+focusView.skillDrag?.which,focusView.skillDrag?.id]
 ];
 if(send&&(focusView.attackPointer!==null||session?.attackTap))requestPCFocusAttack(session,'cancel');
 if(focusView.skillDrag){if(send)setFocusSkillAiming(session,false);$('focusCancel').hidden=true;}
 if(send&&session?.profile==='touch'&&!session.touchDisarmPending&&(session.attackArmed||session.attackHeld||session.touchMoving||focusView.attackDrag||
    (session.touchArmSeq||0)>(session.touchDisarmSeq||0)))requestTouchFocusAttack(session,'reset');
 focusView.keys.clear();focusView.pointer=null;focusView.attackPointer=null;focusView.attackDrag=null;
 focusView.stick=null;focusView.skillDrag=null;
 resetFocusCanvasTouches();
 for(const [id,pointer] of captures){
  if(pointer!=null){try{$(id).releasePointerCapture(pointer);}catch{}}
 }
 if(session)clearHeroFocusInput(session);
}
function onFocusViewerVisibilityChange(){
 if(document.hidden)resetViewerFocusInput();
}
function stopViewerFocus(send=true,restore=true,reason='explicit-exit'){
 const session=focusView.session;
 if(!session)return;
 document.removeEventListener('visibilitychange',onFocusViewerVisibilityChange);
 resetViewerFocusInput(send);focusView.session=null;
 if(session.epoch){
  recordFocusAttackTrace('viewer-exit',session.squad,session,reason);
  if(send)sendGuestFocus(session,'end',{beginSeq:session.beginSeq});
  if(restore)restoreGuestFocusPosition(session);
  session.attackArmed=false;session.attackHeading=null;session.targetId=null;session.manualTargetId=null;
 }else endHeroFocus(session,reason);
 dirty=true;
}
function canEnterViewerFocus(){
 return net.mode==='solo'||net.mode==='host'||net.mode==='guest'&&!!net.focusEpoch;
}
function enterViewerFocus(profile='pc'){
 const s=state.squads[selected],current=viewerFocusSession();
 if(!canEnterViewerFocus()||current||!focusEligible(s,net.slot)){
  recordFocusAttackTrace('viewer-entry-rejected',s,current,current?'session-already-active':'viewer-ineligible',{requestedProfile:profile});
  return false;
 }
 const session=net.mode==='guest'?beginGuestFocus(s,profile):beginHeroFocus(s,net.slot,profile);
 if(!session)return false;
 if(net.mode==='guest'){
  net.pendingMoves.delete(s.id);net.pendingTargets.delete(s.id);localMoveTargets.delete(s.id);
  net.remoteTargets.delete('s'+s.id);
  if(!guestMoveAuthority.has(s.id))rememberGuestMoveAuthority(s);
  s.route=[];s.moveVelocity=0;
 }
 replaceViewerSelection([s.id],s.id);
 focusView.session=session;
 document.addEventListener('visibilitychange',onFocusViewerVisibilityChange);
 if(session.epoch)recordFocusAttackTrace('viewer-entry-request',s,session,'awaiting-host');
 if(profile==='pc')focusView.pointer=focusView.lastMouse;
 return true;
}
function focusWorldDirection(right,forward){
 const yaw=cameraRig.yaw,cos=Math.cos(yaw),sin=Math.sin(yaw);
 const scale=Math.max(1,Math.hypot(right,forward));
 return {dx:(right*cos-forward*sin)/scale,dz:(-right*sin-forward*cos)/scale};
}
function updateViewerFocusInput(){
 if(!focusView.session)return;
 const session=viewerFocusSession();
 if(!session){stopViewerFocus(true,true,'viewer-invalidated');return;}
 if(session.viewStale)return;
 if(state.paused||!$('lobby').hidden){resetViewerFocusInput();return;}
 if(session.profile==='touch'){
  updateViewerTouchMovement(session);
  updateTouchAttackGesture(session);
  const gesture=focusView.skillDrag;
  session.aim=gesture?.cancelled?null:gesture?.heading??null;
  return;
 }
 const right=(focusView.keys.has('d')?1:0)-(focusView.keys.has('a')?1:0);
 const forward=(focusView.keys.has('w')?1:0)-(focusView.keys.has('s')?1:0);
 Object.assign(session,focusWorldDirection(right,forward));
 if(focusView.pointer){
  const s=session.squad,p=cameraScreenGround(focusView.pointer,terrain(s.x,s.z));
  const dx=p.x-(s.x-MAP_CENTER.x),dz=p.z-(s.z-MAP_CENTER.z);
  if(Math.hypot(dx,dz)>.03)session.aim=Math.atan2(dx,dz);
 }
}

function touchMoveActive(dx,dz){return dx*dx+dz*dz>FOCUS_STICK_DEADZONE*FOCUS_STICK_DEADZONE;}
function setTouchMoving(session,moving){
 session.touchMoving=moving;
 if(!moving)return;
 if(session.attackArmed){session.attackArmed=false;dirty=true;}
}
function updateViewerTouchMovement(session){
 const stick=focusView.stick,{dx,dz}=focusWorldDirection(stick?.right||0,stick?.forward||0);
 const moving=touchMoveActive(dx,dz),changed=moving!==!!session.touchMoving;
 session.dx=moving?dx:0;session.dz=moving?dz:0;
 setTouchMoving(session,moving);
 if(!changed)return;
 if(focusView.attackDrag&&moving)focusView.attackDrag.moved=true;
 if(session.epoch&&session.generation!==null){
  const seq=sendGuestFocus(session,'touchMove',{moving});
  if(moving){
   session.touchDisarmPending=!seq;
   if(seq)session.touchDisarmSeq=seq;
  }
 }
 syncFocusAttackHUD(session);
}
function applyTouchFocusAttack(session,edge){
 if(session?.profile!=='touch')return false;
 if(edge==='press'){
  if(state.paused||session.inputSuspended||!session.touchMoving||session.attackHeld)return false;
  session.attackHeld=true;
 }else if(edge==='reset')clearHeroFocusInput(session);
 else{
  session.attackHeld=false;
  if(edge==='cancel')session.attackTap=false;
 }
 dirty=true;
 return true;
}
function requestTouchFocusAttack(session,edge){
 if(session?.profile!=='touch'||edge==='press'&&(session.viewStale||session.inputSuspended||!session.touchMoving))return false;
 if(session.epoch){
  const seq=session.generation!==null&&sendGuestFocus(session,'touchAttack',{edge});
  if(edge==='reset'){
   session.touchDisarmPending=session.generation!==null&&!seq;
   if(seq)session.touchDisarmSeq=seq;
  }
  if(!seq&&edge==='press')return false;
 }
 const applied=applyTouchFocusAttack(session,edge);
 syncFocusAttackHUD(session);
 return applied;
}

function applyPCFocusAttack(session,edge,heading,targetId=null){
 if(session?.profile!=='pc')return false;
 if(edge==='press'){
  if(state.paused||session.inputSuspended||session.attackHeld)return false;
  session.attackHeld=true;session.attackTap=true;
  const target=Number.isSafeInteger(targetId)&&state.enemies.find(e=>e.id===targetId);
  session.manualTargetId=validFocusTarget(session.squad,target)?target.id:null;
  if(heading!==null)session.aim=heading;
 }else{
  if(focusAttackTrace&&session.squad.ordinaryBusyRemaining>0)recordFocusAttackTrace(
   'commitment-continues',session.squad,session,'existing-basic-after-'+edge,focusAttackCommitment.get(session.squad));
  session.attackHeld=false;
  if(edge==='cancel')session.attackTap=false;
 }
 return true;
}
function requestPCFocusAttack(session,edge,targetId=null){
 if(session?.profile!=='pc'||session.viewStale&&edge==='press')return false;
 if(net.mode==='guest'){
  if(session.generation===null)return false;
  return !!sendGuestFocus(session,'pcAttack',{edge,heading:edge==='press'?session.aim:null,
   ...(edge==='press'&&targetId!==null?{targetId}:{})});
 }
 return applyPCFocusAttack(session,edge,session.aim,targetId);
}

function validFocusTarget(s,target){return target?.hp>0&&dist(s,target)<=s.range+.001;}
function validFocusSelection(s,target){
 return target?.hp>0&&(validFocusTarget(s,target)||
  FOCUS_SLASH_OCTANTS.some(heading=>wideSlashSweepStep(s.x,s.z,heading,target.x,target.z)!==null));
}
function lockedFocusTarget(s,session){
 return session.targetId===null?null:(state.enemies.find(e=>e.id===session.targetId&&validFocusTarget(s,e))||null);
}
function focusTargetInCone(s,target,heading){
 return Math.abs(angleDelta(heading,Math.atan2(target.x-s.x,target.z-s.z)))<=Math.PI/4+1e-9;
}
function compareFocusTargetDistance(s,a,b){return dist(s,a)-dist(s,b)||a.id-b.id;}
function preferFocusTarget(s,candidate,current,retained,touch){
 if(!current||candidate===retained)return true;
 if(current===retained)return false;
 return ((touch?candidate.hp-current.hp:0)||compareFocusTargetDistance(s,candidate,current))<0;
}
function acquireFocusTarget(s,session){
 const locked=lockedFocusTarget(s,session);
 const touch=session.profile==='touch';
 const selected=session.manualTargetId===null?null:state.enemies.find(e=>e.id===session.manualTargetId);
 const manual=validFocusTarget(s,selected)?selected:null;
 if(!manual&&(!touch||!validFocusSelection(s,selected)))session.manualTargetId=null;
 const retained=touch?locked:null;
 const heading=touch?session.attackHeading:session.aim;
 let direction=null,automatic=null;
 const seeking=touch?session.attackArmed||session.attackTap||session.attackHeld&&session.touchMoving||heading!==null||session.targetId!==null:
  session.attackHeld||session.attackTap;
 if(!manual&&seeking){
  for(const e of state.enemies){
   if(!validFocusTarget(s,e))continue;
   if(preferFocusTarget(s,e,automatic,retained,touch))automatic=e;
   if(heading!==null&&focusTargetInCone(s,e,heading)&&preferFocusTarget(s,e,direction,retained,touch))direction=e;
  }
 }
 const target=manual||direction||automatic;
 const targetId=target?.id??null;
 const source=manual?'explicit':direction?'direction':automatic?'automatic':'seeking';
 if(focusAttackTrace&&(session.targetId!==targetId||session.targetSource!==source)){
  recordFocusAttackTrace('basic-target-acquired',s,session,source,{targetId,previousTargetId:session.targetId,heading});
 }
 if(session.targetId!==targetId)dirty=true;
 session.targetId=targetId;session.targetSource=source;
 return target;
}
function applyFocusTarget(session,mode,value){
 if(session?.profile!=='touch'||state.paused)return false;
 const s=session.squad;
 if(mode==='manual'){
  const target=state.enemies.find(e=>e.id===value&&validFocusSelection(s,e));
  if(!target)return false;
  session.manualTargetId=target.id;session.attackHeading=null;
  acquireFocusTarget(s,session);
 }else if(mode==='cone'){
  session.attackHeading=value;session.targetId=null;session.manualTargetId=null;
  acquireFocusTarget(s,session);
 }else if(mode==='tap'||mode==='strike'){
  if(mode==='strike'||session.touchMoving)session.attackTap=true;
  else session.attackArmed=true;
  acquireFocusTarget(s,session);
 }else return false;
 dirty=true;
 return true;
}
function requestFocusTarget(session,mode,value=null){
 if(session?.profile!=='touch'||state.paused||session.viewStale)return false;
 if(session.touchMoving&&mode==='tap')mode='strike';
 if(net.mode==='guest'){
  const seq=session.generation!==null&&sendGuestFocus(session,'target',{mode,value});
  if(seq&&mode==='tap')session.touchArmSeq=seq;
  return !!seq;
 }
 const applied=applyFocusTarget(session,mode,value);
 syncFocusAttackHUD(session);
 return applied;
}
const FOCUS_SLASH_OCTANTS=Array.from({length:8},(_,i)=>(i-4)*Math.PI/4);
function acquireFocusSlash(s,session,manualHeading){
 const fallback=manualHeading??s.bodyHeading??s.heading;
 const footprints=new Map();
 for(const octant of FOCUS_SLASH_OCTANTS){
  for(const {x,z} of wideSlashSweepCells(s.x,s.z,octant)){
   const key=x+','+z,headings=footprints.get(key);
   if(headings)headings.push(octant);else footprints.set(key,[octant]);
  }
 }
 let automatic=null;
 for(const e of state.enemies){
  if(!(e.hp>0))continue;
  const octants=footprints.get(Math.round(e.x)+','+Math.round(e.z));
  if(!octants)continue;
  const bearing=Math.atan2(e.x-s.x,e.z-s.z);
  let heading,aimed=false;
  if(manualHeading!=null&&wideSlashSweepStep(s.x,s.z,manualHeading,e.x,e.z)!==null){
   heading=manualHeading;aimed=true;
  }else if(wideSlashSweepStep(s.x,s.z,bearing,e.x,e.z)!==null)heading=bearing;
  else{
   // Near a rounded tile edge, aiming directly at a target can miss its tile.
   for(const octant of octants){
    if(heading===undefined||Math.abs(angleDelta(bearing,octant))<Math.abs(angleDelta(bearing,heading)))heading=octant;
   }
  }
  if(e.id===session.manualTargetId)return {heading,targetId:e.id,source:'explicit'};
  if(!automatic||aimed&&!automatic.aimed||aimed===automatic.aimed&&
     compareFocusTargetDistance(s,e,automatic.target)<0)automatic={heading,target:e,aimed};
 }
 return automatic?{heading:automatic.heading,targetId:automatic.target.id,source:'automatic'}:
  {heading:fallback,targetId:null,source:'no-target'};
}
function setFocusSkillAiming(session,active){
 if(session?.profile!=='touch'||active&&session.viewStale)return false;
 if(net.mode==='guest'){
  if(session.generation===null)return false;
  if(!sendGuestFocus(session,'skillAim',{active})&&active)return false;
 }
 session.skillAiming=active;
 return true;
}
function requestFocusSkill(session,which,manualHeading){
 if(!session||state.paused||session.viewStale)return false;
 const heading=which===0?(manualHeading??(session.profile==='pc'?session.aim:null)):null;
 if(net.mode==='guest'){
  if(session.generation===null)return false;
  const sent=!!sendGuestFocus(session,'skill',{which,heading});
  session.skillAiming=false;
  return sent;
 }
 return performFocusSkill(session,which,heading);
}
function performFocusSkill(session,which,heading){
 if(!session||state.paused||!Number.isInteger(which)||which<0||which>=session.squad.cost)return false;
 session.skillAiming=false;
 skill(session.squad.id,which,which===0?(heading??session.attackHeading):undefined,session.generation);
 return true;
}

function stepFocusMovement(s,dt,input,stats=s){
 const length=Math.hypot(input.dx,input.dz);
 const profile=marchProfile(stats),current=s.moveVelocity||0;
 if(!length){s.moveVelocity=Math.max(0,current-profile.brake*dt);return;}
 s.moveVelocity=Math.min(marchMaxSpeed(stats),current+profile.accel*dt);
 const distance=s.moveVelocity*dt*Math.min(1,length);
 if(!distance)return;
 const steps=Math.ceil(distance/.24);
 const dx=input.dx/length*distance/steps,dz=input.dz/length*distance/steps;
 for(let i=0;i<steps;i++){
  const x=Math.round(s.x),z=Math.round(s.z),nx=Math.round(s.x+dx),nz=Math.round(s.z+dz);
  if(!blocked(nx,nz)&&!blocked(nx,z)&&!blocked(x,nz)){s.x+=dx;s.z+=dz;continue;}
  // Slide along a clear edge without crossing a blocked diagonal corner.
  if(nx!==x&&!blocked(nx,z)){s.x+=dx;continue;}
  if(nz!==z&&!blocked(x,nz)){s.z+=dz;continue;}
  if(nx===x&&!blocked(x,z))s.x+=dx;
  if(nz===z&&!blocked(x,z))s.z+=dz;
 }
}
function faceFocusedHero(s,dt,session,target,committing=false){
 if(s.skillCast||s.ordinaryBusyRemaining>0||s.activeSkillBusyRemaining>0)return;
 const oldHeading=s.bodyHeading??s.heading;
 const targetHeading=target?Math.atan2(target.x-s.x,target.z-s.z):null;
 const heading=(committing?targetHeading:null)??session.aim??targetHeading??(
  session.profile==='touch'&&touchMoveActive(session.dx,session.dz)?Math.atan2(session.dx,session.dz):null);
 if(!Number.isFinite(heading))return;
 s.heading=heading;s.aimHeading=heading;
 s.bodyHeading=stepAngle(oldHeading,heading,19*dt);
 s.combatFaceTime=0;
}
// One reliable, ordered action carries every Focus transition and input. Its
// version is negotiated in hello/welcome independently of legacy RTS commands.
const HERO_FOCUS_VERSION=3,FOCUS_INPUT_PERIOD=50,FOCUS_INPUT_TIMEOUT=425,FOCUS_SNAPSHOT_TIMEOUT=2000;
let focusGeneration=0,focusSnapshotSerial=0;
function focusBattleKey(){
 return JSON.stringify([state.run?.id??null,state.run?.encounterIndex??null,state.wave]);
}
function focusWelcome(peerId,msg){
 if(msg.focusVersion!==HERO_FOCUS_VERSION)return {};
 let auth=net.focusPeers.get(peerId);
 if(!auth){
  auth={epoch:++focusGeneration,lastSeq:0,tokens:8,at:performance.now()};
  net.focusPeers.set(peerId,auth);
 }
 return {focusVersion:HERO_FOCUS_VERSION,focusEpoch:auth.epoch};
}
function focusSnapshot(){
 const focusById={};
 for(const session of heroFocusSessions.values()){
  const s=session.squad;
  if(focusSessionFor(s)!==session)continue;
  focusById[s.id]={generation:session.generation,inputSeq:session.inputSeq,targetId:session.targetId,range:s.range,
   attackArmed:session.attackArmed,attackHeading:session.attackHeading,inputSuspended:session.inputSuspended,
   casting:!!s.skillCast,busy:!!s.skillCast||s.ordinaryBusyRemaining>0||s.activeSkillBusyRemaining>0};
  if(session.manualTargetId!==null)focusById[s.id].manualTargetId=session.manualTargetId;
  if(session.ordinaryRevision)focusById[s.id].ordinaryRevision=session.ordinaryRevision;
  if(session.touchIntentSeq)focusById[s.id].touchIntentSeq=session.touchIntentSeq;
 }
 return {focusSerial:++focusSnapshotSerial,focusById};
}
// Report only transitions of the existing action clock to this hero's owner.
function publishFocusOrdinaryTransition(session){
 const s=session.squad,remaining=s.ordinaryBusyRemaining||0;
 const committed=remaining>0;
 if(committed===!!session.ordinaryCommitted)return;
 session.ordinaryCommitted=committed;
 const revision=session.ordinaryRevision=(session.ordinaryRevision||0)+1;
 p2pSend('focus',{kind:'ordinaryCommitment',epoch:session.epoch,generation:session.generation,revision,
  at:state.time,remaining,x:s.x,z:s.z,velocity:s.moveVelocity||0,heading:s.bodyHeading??s.heading,
  casting:!!s.skillCast},session.peerId);
}
function receiveGuestOrdinaryCommitment(msg,peerId){
 if(net.mode!=='guest'||peerId!==net.hostPeer)return;
 const session=viewerFocusSession();
 if(!session||session.generation===null||msg.epoch!==session.epoch||msg.generation!==session.generation||
    !Number.isSafeInteger(msg.revision)||msg.revision<=(session.ordinaryRevision||0)||
    ![msg.at,msg.remaining,msg.x,msg.z,msg.velocity].every(Number.isFinite)||
    msg.remaining<0||msg.remaining>ORDINARY_ACTION_CONFIG.executionDuration||msg.velocity<0||
    !Number.isFinite(msg.heading)||typeof msg.casting!=='boolean')return;
 const s=session.squad;
 session.ordinaryRevision=msg.revision;
 session.ordinaryCommitted=msg.remaining>0;
 session.casting=msg.casting;
 session.busy=session.ordinaryCommitted||session.casting;
 // Roll prediction back once. The displayed figure and its camera can ease to the anchor.
 const moveVelocity=session.ordinaryCommitted?0:msg.velocity;
 session.predicted={x:msg.x,z:msg.z,moveVelocity};
 session.history.length=0;
 const host=guestMoveAuthority.get(s.id);
 if(host)Object.assign(host,{x:msg.x,z:msg.z,moveVelocity,bodyHeading:msg.heading});
 s.ordinaryBusyRemaining=msg.remaining;
 s.moveVelocity=moveVelocity;
 s.targetBodyHeading=msg.heading;
 // The local animation clock can age the pose but only the host releases movement.
 s.attackPulse=Math.max(0,msg.remaining-Math.max(0,state.time-msg.at));
}
function olderFocusOrdinary(session,metadata){
 return (metadata.ordinaryRevision||0)<(session.ordinaryRevision||0);
}
function sendGuestFocus(session,kind,payload={}){
 if(!net.focusEpoch||session.epoch!==net.focusEpoch||!net.hostPeer)return false;
 const seq=++net.focusSeq;
 if(!p2pSend('focus',{...payload,kind,epoch:session.epoch,seq,generation:session.generation},net.hostPeer))return false;
 if(focusAttackTrace&&kind!=='input')recordFocusAttackTrace('viewer-command',session.squad,session,kind,{seq,edge:payload.edge});
 return seq;
}
function beginGuestFocus(s,profile){
 const session={squad:s,profile,epoch:net.focusEpoch,generation:null,requestedAt:performance.now(),
  targetId:null,manualTargetId:null,dx:0,dz:0,aim:null,attackHeld:false,attackTap:false,attackArmed:false,attackHeading:null,touchMoving:false,
  skillAiming:false,lastSend:-Infinity,
  history:[],predicted:{x:s.x,z:s.z,moveVelocity:0},casting:false,busy:false};
 const beginSeq=sendGuestFocus(session,'begin',{id:s.id,profile,battle:focusBattleKey(),rtsSeq:net.nextMoveSeq});
 if(!beginSeq)return null;
 session.beginSeq=beginSeq;
 return session;
}
function focusRequestInput(session,now,immediate=false){
 if(session.generation===null||!immediate&&now-session.lastSend<FOCUS_INPUT_PERIOD)return;
 const {dx,dz}=session;
 const seq=sendGuestFocus(session,'input',{dx,dz,aim:session.aim,aiming:session.skillAiming,receiving:!session.viewStale,
  disarm:session.touchDisarmPending||undefined});
 if(!seq)return;
 if(session.touchDisarmPending){session.touchDisarmPending=false;session.touchDisarmSeq=seq;}
 // Keep movement that has a matching input on the wire. Other predicted
 // steps are held visually until the next authoritative correction.
 session.history=session.history.filter(step=>step.seq!==Infinity||step.dx===dx&&step.dz===dz);
 for(const step of session.history)if(step.seq===Infinity)step.seq=seq;
 Object.assign(session,{lastInputSeq:seq,lastDx:dx,lastDz:dz,lastSend:now});
}
function syncGuestFocusAck(msg,peerId){
 if(net.mode!=='guest'||peerId!==net.hostPeer||msg?.epoch!==net.focusEpoch)return;
 const session=focusView.session;
 if(!session||msg.beginSeq!==session.beginSeq)return;
 if(msg.kind==='begun'&&session.generation===null&&Number.isSafeInteger(msg.generation)&&Number.isSafeInteger(msg.serial)){
  session.generation=msg.generation;session.startedAfter=msg.serial;
  recordFocusAttackTrace('viewer-entry-confirmed',session.squad,session,'host-accepted');
 }
 if(msg.kind==='rejected'||(msg.kind==='ended'&&msg.generation===session.generation)){
  stopViewerFocus(false,true,msg.kind==='rejected'?'host-rejected':'host-ended');
 }
}
function focusHeadingValid(heading){return heading===null||(Number.isFinite(heading)&&Math.abs(heading)<=Math.PI);}
function receiveHostFocus(msg,peerId){
 const owner=net.peers.get(peerId),auth=net.focusPeers.get(peerId);
 if(net.mode!=='host'||!Number.isInteger(owner)||!auth||msg?.epoch!==auth.epoch||
    !Number.isSafeInteger(msg.seq)||msg.seq<=auth.lastSeq)return;
 auth.lastSeq=msg.seq;
 const current=heroFocusSessions.get(owner);
 if(msg.kind==='end'){
  if(current?.peerId===peerId&&current.beginSeq===msg.beginSeq&&
     (msg.generation===null||msg.generation===current.generation))endHeroFocus(current);
  return;
 }
 const ownsSession=current?.peerId===peerId&&msg.generation===current.generation&&focusSessionFor(current.squad)===current;
 // A neutral input edge must work even if earlier commands spent the budget.
 if(msg.kind==='pcAttack'&&(msg.edge==='release'||msg.edge==='cancel')){
  if(ownsSession)applyPCFocusAttack(current,msg.edge,null);
  return;
 }
 if(ownsSession&&current.profile==='touch'){
  if(msg.kind==='touchMove'&&typeof msg.moving==='boolean'){
   if(!current.inputSuspended&&!state.paused)setTouchMoving(current,msg.moving);
   if(!msg.moving){current.dx=0;current.dz=0;}
   current.touchIntentSeq=msg.seq;
   return;
  }
  if(msg.kind==='touchAttack'&&['release','cancel','reset'].includes(msg.edge)){
   applyTouchFocusAttack(current,msg.edge);current.touchIntentSeq=msg.seq;
   return;
  }
 }
 if(msg.kind==='skillAim'&&msg.active===false){
  if(ownsSession&&current.profile==='touch')current.skillAiming=false;
  return;
 }
 const now=performance.now();
 auth.tokens=Math.min(8,auth.tokens+Math.max(0,now-auth.at)*.03);auth.at=now;
 if(auth.tokens<1)return;
 auth.tokens--;
 if(msg.kind==='begin'){
  pruneHeroFocus();
  const s=Number.isSafeInteger(msg.id)?state.squads[msg.id]:null;
  const valid=state.players.includes(owner)&&!state.paused&&['pc','touch'].includes(msg.profile)&&
   msg.battle===focusBattleKey()&&Number.isSafeInteger(msg.rtsSeq)&&msg.rtsSeq>=0;
  if(valid&&current?.detached&&focusEligible(s,owner))endHeroFocus(current,'peer-reentered-focus');
  const session=valid?beginHeroFocus(s,owner,msg.profile):null;
  if(!session){
   if(!valid)recordFocusAttackTrace('entry-rejected',s,null,'begin-validation',{owner});
   p2pSend('focus',{kind:'rejected',epoch:auth.epoch,beginSeq:msg.seq},peerId);
   return;
  }
  Object.assign(session,{peerId,epoch:auth.epoch,beginSeq:msg.seq,lastInputAt:now});
  s.lastMoveSeq=Math.max(s.lastMoveSeq||0,msg.rtsSeq);
  p2pSend('focus',{kind:'begun',epoch:auth.epoch,beginSeq:msg.seq,generation:session.generation,serial:focusSnapshotSerial},peerId);
  return;
 }
 if(!ownsSession)return;
 if(now-current.lastInputAt>FOCUS_INPUT_TIMEOUT)suspendFocusInput(current);
 if(msg.kind==='input'){
  if(![msg.dx,msg.dz].every(Number.isFinite)||Math.hypot(msg.dx,msg.dz)>1.000001||
     !focusHeadingValid(msg.aim)||typeof msg.aiming!=='boolean')return;
  current.lastInputAt=now;current.inputSeq=msg.seq;
  if(msg.receiving===false){suspendFocusInput(current,'guest-missing-snapshots');return;}
  if(current.inputSuspended){
   current.inputSuspended=false;
   recordFocusAttackTrace('input-resumed',current.squad,current,'fresh-heartbeat');
  }
  if(state.paused){clearHeroFocusInput(current);return;}
  let {dx,dz}=msg;
  if(current.profile==='touch'){
   if(msg.disarm===true)clearHeroFocusInput(current);
   const moving=touchMoveActive(dx,dz);setTouchMoving(current,moving);
   if(!moving){dx=0;dz=0;}
   current.touchIntentSeq=msg.seq;
  }
  Object.assign(current,{dx,dz,aim:msg.aim,skillAiming:current.profile==='touch'&&msg.aiming});
 }else if(current.inputSuspended)return;
 else if(msg.kind==='pcAttack'&&msg.edge==='press'&&focusHeadingValid(msg.heading)){
  applyPCFocusAttack(current,msg.edge,msg.heading,msg.targetId);
 }else if(msg.kind==='touchAttack'&&msg.edge==='press'){
  if(applyTouchFocusAttack(current,'press'))current.touchIntentSeq=msg.seq;
 }else if(msg.kind==='target'){
  const {mode,value}=msg;
  if(mode==='tap'||mode==='strike'||mode==='cone'&&value!==null&&focusHeadingValid(value)||mode==='manual'&&Number.isSafeInteger(value)){
   if(applyFocusTarget(current,mode,value))current.touchIntentSeq=msg.seq;
  }
 }else if(msg.kind==='skillAim'&&msg.active===true&&current.profile==='touch'&&!state.paused){
  current.skillAiming=true;
 }else if(msg.kind==='skill'&&focusHeadingValid(msg.heading)){
  performFocusSkill(current,msg.which,msg.heading);
 }
}
function restoreGuestFocusPosition(session){
 const s=state.squads[session.squad.id],host=guestMoveAuthority.get(s?.id);
 if(!s||!host)return;
 s.route=host.route.map(p=>({...p}));
 for(const key of GUEST_MOVE_FIELDS)s[key]=host[key];
 if(session.generation!==null){s.route=[];s.moveVelocity=0;}
 s.targetBodyHeading=host.bodyHeading??host.heading;
 net.remoteTargets.set('s'+s.id,{entity:s,x:s.x,z:s.z});
}
function acceptGuestFocusSnapshot(s,metadata,serial,sameBattle){
 const session=focusView.session;
 if(!session?.epoch||session.squad.id!==s.id)return false;
 const previous=session.squad;
 session.squad=s;
 if(!sameBattle||!focusEligible(s,net.slot)){
  stopViewerFocus(false,false,'snapshot-invalidated');return false;
 }
 if(session.generation===null||serial<=session.startedAfter)return true;
 if(metadata?.generation!==session.generation){
  stopViewerFocus(false,false,'snapshot-invalidated');return false;
 }
 if(Number.isFinite(metadata.range))s.range=metadata.range;
 session.targetId=metadata.targetId??null;
 session.manualTargetId=metadata.manualTargetId??null;
 session.attackArmed=metadata.attackArmed===true&&!session.touchMoving&&!session.touchDisarmPending&&!session.viewStale&&!metadata.inputSuspended&&
  (metadata.touchIntentSeq||0)>=(session.touchDisarmSeq||0);
 session.attackHeading=metadata.attackHeading??null;
 session.inputSuspended=metadata.inputSuspended===true;
 // Snapshots and Focus messages can arrive in either order.
 if(olderFocusOrdinary(session,metadata)){
  for(const key of ['ordinaryBusyRemaining','attackPulse','targetBodyHeading','moveVelocity'])s[key]=previous[key];
  return true;
 }
 session.casting=metadata.casting;session.busy=metadata.busy;
 const revision=metadata.ordinaryRevision||0,oldRevision=session.ordinaryRevision||0;
 const wasCommitted=session.ordinaryCommitted;
 session.ordinaryCommitted=s.ordinaryBusyRemaining>0;
 session.ordinaryRevision=revision;
 if(revision&&revision===oldRevision&&session.ordinaryCommitted){
  s.attackPulse=Math.min(previous.attackPulse||0,s.attackPulse||0);
  return true; // The notice already gave us the exact stationary position.
 }
 const acknowledged=metadata.inputSeq||0;
 // Inputs sampled during the stop are intent for resume, never motion to replay.
 if(wasCommitted||session.ordinaryCommitted||revision>oldRevision)session.history.length=0;
 else session.history=session.history.filter(step=>step.seq>acknowledged);
 const predicted={x:s.x,z:s.z,moveVelocity:s.moveVelocity||0};
 if(!session.casting&&!s.loneCastPose)for(const step of session.history)stepFocusMovement(predicted,step.dt,step,s);
 session.predicted=predicted;
 return true;
}
function stepGuestHeroFocus(dt){
 const session=viewerFocusSession();
 if(!session?.epoch)return;
 const now=performance.now();
 if(session.generation===null&&now-session.requestedAt>1000){
  stopViewerFocus(true,true,'begin-ack-timeout');return;
 }
 const stale=session.generation!==null&&now-Math.max(net.lastReceive,session.requestedAt)>FOCUS_SNAPSHOT_TIMEOUT;
 if(stale!==!!session.viewStale){
  resetViewerFocusInput();
  session.viewStale=stale;
  if(stale&&!session.ordinaryCommitted)session.predicted={x:session.squad.x,z:session.squad.z,moveVelocity:0};
  session.history.length=0;
  session.lastSend=-Infinity;
  recordFocusAttackTrace(stale?'viewer-timeout':'viewer-resumed',session.squad,session,stale?'snapshot-timeout':'fresh-snapshot');
  dirty=true;
 }
 focusRequestInput(session,now);
 if(state.paused||stale)return;
 const s=session.squad;
 if(!session.ordinaryCommitted&&!session.casting&&!s.loneCastPose){
  const {dx,dz}=session,submitted=dx===session.lastDx&&dz===session.lastDz;
  const input={seq:submitted?session.lastInputSeq:Infinity,at:now,dt,dx,dz};
  session.history.push(input);
  while(session.history.length>32||now-session.history[0].at>350)session.history.shift();
  stepFocusMovement(session.predicted,dt,input,s);
 }
 const desired=session.predicted,dx=desired.x-s.x,dz=desired.z-s.z,distance=Math.hypot(dx,dz);
 let blend=1-Math.exp(-30*dt);
 if(session.ordinaryCommitted){
  // Corrections should never carry the planted figure faster than its normal march.
  if(distance>0)blend=Math.min(blend,marchMaxSpeed(s)*dt/distance);
 }else if(distance>1.25)blend=1;
 s.x+=dx*blend;s.z+=dz*blend;s.moveVelocity=session.ordinaryCommitted?0:desired.moveVelocity;
 if(!session.busy&&!s.loneCastPose&&!(s.attackPulse>0))faceFocusedHero(s,dt,session,lockedFocusTarget(s,session));
}

// Developer opt-in. Preview-only viewers cannot report authoritative attacks.
const FOCUS_ATTACK_TRACE_LIMIT=512;
let focusAttackTrace=null,focusAttackCommitment=new WeakMap();
function startFocusAttackTrace(){
 focusAttackTrace={events:[],next:0,total:0,role:net.mode};
 focusAttackCommitment=new WeakMap();
}
function recordFocusAttackTrace(event,s,session,reason,details){
 if(!focusAttackTrace)return;
 const trace=focusAttackTrace,slot=trace.next;
 trace.events[slot]={time:state.time,event,reason,role:net.mode,authority:net.mode!=='guest',
  squadId:s?.id??null,owner:s?.owner??null,focusValid:net.mode==='guest'?null:!!session&&focusSessionFor(s)===session,
  profile:session?.profile??'none',generation:session?.generation??null,
  movement:session?[session.dx,session.dz]:null,attackHeld:session?.attackHeld??false,
  attackTap:session?.attackTap??false,attackArmed:session?.attackArmed??false,
  targetLockId:session?.targetId??null,manualTargetId:session?.manualTargetId??null,skillAiming:session?.skillAiming??false,
  inputSuspended:session?.inputSuspended??false,...details};
 trace.next=(slot+1)%FOCUS_ATTACK_TRACE_LIMIT;trace.total++;
}
function traceBasicStart(s,session,reason,actionId,targetId,tap){
 const action={actionId,targetId,permission:reason,visualRecorded:false};
 focusAttackCommitment.set(s,action);
 recordFocusAttackTrace('attack-initiated',s,session,reason,{actionId,targetId,attackTap:!!tap});
}
function traceBasicCompletion(s){
 const action=focusAttackCommitment.get(s);
 focusAttackCommitment.delete(s);
 const finished=s.alive&&!s.retired&&armyLifecycle(s)==='active';
 recordFocusAttackTrace(finished?'commitment-finished':'commitment-interrupted',s,focusSessionFor(s),
  finished?action.permission:'hero-inactive',{actionId:action.actionId,targetId:action.targetId});
}
function traceBasicAnimation(s){
 const action=focusAttackCommitment.get(s);
 if(!action||action.visualRecorded||s.attackPulse<=0||s.skillCast)return;
 action.visualRecorded=true;
 recordFocusAttackTrace('attack-animation',s,focusSessionFor(s),'visual-only',{actionId:action.actionId,targetId:action.targetId});
}
function focusAttackTraceReport(){
 const trace=focusAttackTrace;if(!trace)return null;
 const events=trace.total>FOCUS_ATTACK_TRACE_LIMIT?
  trace.events.slice(trace.next).concat(trace.events.slice(0,trace.next)):trace.events.slice();
 return {schemaVersion:1,sourceCommit:BENCHMARK_BUILD.commit,startedRole:trace.role,
  discarded:trace.total-events.length,events};
}
// -------- 3D presentation --------
// Camera pose is presentation-only. All pathfinding, input orders and P2P
// positions remain in the original map-tile coordinate system.
const CAMERA_DEFAULT_SPAN=16.6,CAMERA_MIN_SPAN=7.3,CAMERA_MAX_SPAN=27;
const FOCUS_CAMERA_DEFAULT_SPAN=9.2;
const CAMERA_RADIUS=Math.hypot(16,20),CAMERA_HEIGHT=17;
const cameraRig={x:0,z:0,yaw:Math.atan2(16,20),span:CAMERA_DEFAULT_SPAN};
function clampCameraPose(){
 cameraRig.span=clamp(cameraRig.span,CAMERA_MIN_SPAN,CAMERA_MAX_SPAN);
 cameraRig.x=clamp(cameraRig.x,-(W-1)/2-1.2,(W-1)/2+1.2);
 cameraRig.z=clamp(cameraRig.z,-(H-1)/2-1.2,(H-1)/2+1.2);
}
function updateCameraPose(){
 clampCameraPose();
 camera.position.set(cameraRig.x+Math.sin(cameraRig.yaw)*CAMERA_RADIUS,CAMERA_HEIGHT,cameraRig.z+Math.cos(cameraRig.yaw)*CAMERA_RADIUS);
 camera.lookAt(cameraRig.x,0,cameraRig.z);
 camera.updateMatrixWorld();
}
// Viewer-local cinematic follow and one-shot tactical center: neither is
// authoritative, serialized, or allowed to issue a movement command.
// One-shot center stores a WORLD POSITION ONCE, never a live unit reference.
const cameraFollow={active:false,saved:null,restore:null,span:null};
const cameraCenter={target:null};
function cancelCameraCenter(){cameraCenter.target=null;}
function centerCameraOnSquad(id){
 const s=state?.squads?.[id];
 if(viewerFocusSession()||state?.phase!=='combat'||!s?.alive||s.retired||!owns(id))return false;
 // Explicit recenter interrupts follow without jumping back or zooming out.
 cancelCameraCenter();stopCameraFollow(false);
 cameraCenter.target={x:clamp(s.x-MAP_CENTER.x,-(W-1)/2-1.2,(W-1)/2+1.2),
  z:clamp(s.z-(H-1)/2,-(H-1)/2-1.2,(H-1)/2+1.2)};
 return true;
}
function syncCameraFollowButton(){
 const button=document.getElementById('cameraFollow');
 if(button){button.setAttribute('aria-pressed',String(cameraFollow.active));
  button.title=cameraFollow.active?'Stop following (F)':'Follow selected unit (F)';}
}
function stopCameraFollow(restoreView=false){
 if(!cameraFollow.active&&!cameraFollow.restore)return;
 if(restoreView&&cameraFollow.saved)cameraFollow.restore={...cameraFollow.saved};
 else cameraFollow.restore=null;
 cameraFollow.active=false;cameraFollow.saved=null;cameraFollow.span=null;
 syncCameraFollowButton();
}
function cameraFollowTarget(){
 const s=state?.squads?.[selected];
 return state?.phase==='combat'&&s?.alive&&!s.retired&&owns(s.id)?s:null;
}
function toggleCameraFollow(){
 if(viewerFocusSession())return;
 cancelCameraCenter();
 if(cameraFollow.active){stopCameraFollow(true);return}
 const squad=cameraFollowTarget();
 if(!squad){notify('Select one of your living units to follow.',1.5);return}
 cameraFollow.saved={...cameraRig};
 cameraFollow.restore=null;
 cameraFollow.span=clamp(cameraRig.span*.76,CAMERA_MIN_SPAN,CAMERA_MAX_SPAN);
 cameraFollow.active=true;syncCameraFollowButton();
}
let focusCameraSaved=null;
function zoomHeroFocusCamera(session,factor){
 session.zoomSpan=clamp((session.zoomSpan??FOCUS_CAMERA_DEFAULT_SPAN)*factor,CAMERA_MIN_SPAN,CAMERA_MAX_SPAN);
}
function stepHeroFocusCamera(dt){
 const session=viewerFocusSession();
 if(!session){
  if(focusCameraSaved){cameraFollow.restore=focusCameraSaved;focusCameraSaved=null;}
  return false;
 }
 if(!focusCameraSaved){
  // An in-progress RTS restore owns its destination. Active Follow uses the live view.
  focusCameraSaved={...(cameraFollow.restore||cameraRig)};
  cancelCameraCenter();stopCameraFollow(false);
 }
 const s=session.squad,mix=1-Math.exp(-10*dt);
 const dx=s.x-MAP_CENTER.x-cameraRig.x,dz=s.z-MAP_CENTER.z-cameraRig.z;
 const ds=(session.zoomSpan??FOCUS_CAMERA_DEFAULT_SPAN)-cameraRig.span;
 if(Math.abs(dx)+Math.abs(dz)+Math.abs(ds)<.001)return true;
 cameraRig.x+=dx*mix;cameraRig.z+=dz*mix;cameraRig.span+=ds*mix;
 resize();
 return true;
}
function stepCameraFollow(dt){
 if(stepHeroFocusCamera(dt))return;
 // Run in the same presentation frame as follow, *not* the simulation.
 if(cameraCenter.target){
  framePhase='camera-center';
  const to=cameraCenter.target,mix=1-Math.exp(-11*Math.max(0,Math.min(.06,dt)));
  cameraRig.x+=(to.x-cameraRig.x)*mix;
  cameraRig.z+=(to.z-cameraRig.z)*mix;
  if(Math.hypot(to.x-cameraRig.x,to.z-cameraRig.z)<.012){
   cameraRig.x=to.x;cameraRig.z=to.z;cancelCameraCenter();
  }
  updateCameraPose();
  return true;
 }
 if(!cameraFollow.active&&!cameraFollow.restore)return;
 const squad=cameraFollow.active?cameraFollowTarget():null;
 if(cameraFollow.active&&!squad){stopCameraFollow(true)}
 const destination=cameraFollow.active&&squad?
  {x:squad.x-MAP_CENTER.x,z:squad.z-(H-1)/2,span:cameraFollow.span,yaw:cameraRig.yaw}:
  cameraFollow.restore;
 if(!destination)return;
 if(!cameraFollow.active)framePhase='camera-restore';
 const mix=1-Math.exp(-7.5*Math.max(0,Math.min(.06,dt)));
 cameraRig.x+=(destination.x-cameraRig.x)*mix;
 cameraRig.z+=(destination.z-cameraRig.z)*mix;
 cameraRig.span+=(destination.span-cameraRig.span)*mix;
 if(!cameraFollow.active)cameraRig.yaw+=Math.atan2(Math.sin(destination.yaw-cameraRig.yaw),Math.cos(destination.yaw-cameraRig.yaw))*mix;
 if(!cameraFollow.active&&Math.abs(cameraRig.x-destination.x)+Math.abs(cameraRig.z-destination.z)+
  Math.abs(cameraRig.span-destination.span)+Math.abs(Math.atan2(Math.sin(destination.yaw-cameraRig.yaw),Math.cos(destination.yaw-cameraRig.yaw)))<.012){
  Object.assign(cameraRig,destination);cameraFollow.restore=null;
 }
 resize();
 return true;
}
function resetCameraView(){focusCameraSaved=null;cancelCameraCenter();stopCameraFollow(false);cameraRig.x=0;cameraRig.z=0;cameraRig.yaw=Math.atan2(16,20);cameraRig.span=CAMERA_DEFAULT_SPAN;updateCameraPose();}
function cameraScreenGround(p,y=0){
 const {w,h}=playableView;
 const o=cameraRayOrigin.set(p.x/w*2-1,1-p.y/h*2,-1).unproject(camera);
 const d=camera.getWorldDirection(cameraRayDirection);
 const t=Math.max(0,(y-o.y)/d.y);
 return {x:o.x+d.x*t,z:o.z+d.z*t};
}
const cameraRayOrigin=new THREE.Vector3(),cameraRayDirection=new THREE.Vector3();
function panCameraPixels(previous,next){
 cancelCameraCenter();stopCameraFollow(false);
 const a=cameraScreenGround(previous),b=cameraScreenGround(next);
 cameraRig.x+=a.x-b.x;cameraRig.z+=a.z-b.z;updateCameraPose();
}
function zoomCameraAt(factor,p){
 cancelCameraCenter();
 const a=cameraScreenGround(p),old=cameraRig.span;
 cameraRig.span=clamp(old*factor,CAMERA_MIN_SPAN,CAMERA_MAX_SPAN);
 if(Math.abs(cameraRig.span-old)<1e-5)return;
 resize();
 const b=cameraScreenGround(p);
 cameraRig.x+=a.x-b.x;cameraRig.z+=a.z-b.z;
 if(cameraFollow.active)cameraFollow.span=cameraRig.span;
 updateCameraPose();
}
function turnCamera(delta){cancelCameraCenter();cameraRig.yaw+=delta;updateCameraPose();}
// This function is safe on desktop and coarse-pointer devices.
function moveCameraKeys(dx,dz){cancelCameraCenter();stopCameraFollow(false);cameraRig.x+=dx;cameraRig.z+=dz;updateCameraPose();}
const playableView={w:1,h:1,left:0,top:0,fxRatio:0};
let viewportNeedsMeasure=true;
function invalidatePlayableView(){viewportNeedsMeasure=true;}
function measurePlayableView(rect=canvas.getBoundingClientRect()){
 const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
 const {left,top}=rect;
 if(w!==playableView.w||h!==playableView.h||left!==playableView.left||top!==playableView.top){
  Object.assign(playableView,{w,h,left,top});
  cancelViewportGestures();
  syncMobileOrientation();
 }
 viewportNeedsMeasure=false;
}
function resize(rect){
 if(rect||viewportNeedsMeasure||canvas.clientWidth!==playableView.w||canvas.clientHeight!==playableView.h)
  measurePlayableView(rect);
 const {w,h}=playableView;
 syncWebGLResolution(w,h);
 const dpr=autoRenderPixelRatio(),px=Math.round(w*dpr),py=Math.round(h*dpr);
 if(fxLayer.width!==px||fxLayer.height!==py||playableView.fxRatio!==dpr){
  fxLayer.width=px;fxLayer.height=py;
  fxCtx.setTransform(dpr,0,0,dpr,0,0);
  playableView.fxRatio=dpr;
 }
 const span=cameraRig.span,aspect=w/h;
 camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;
 camera.updateProjectionMatrix();updateCameraPose();
}
function world(x,y,z){return [x-MAP_CENTER.x,y,z-(H-1)/2]}
const _projectV=new THREE.Vector3();
function project(x,y,z){const [wx,wy,wz]=world(x,y,z);
 _projectV.set(wx,wy,wz).project(camera);
 return {x:(_projectV.x+1)*playableView.w/2,y:(1-_projectV.y)*playableView.h/2};
}
const SUN={dir:[-.48,-1,1.05],yaw:Math.atan2(-.48,1.05)}; // light originates from the upper-right of the isometric view
function groundAtWorld(wx,wz){return terrain(wx+MAP_CENTER.x,wz+(H-1)/2)}
function projectShadowPoint(wx,wy,wz){
 // Follow a ray downhill in exactly the same direction as every static cast shadow.
 // Never place the mark on a taller tile: clamp the contact to the reached surface.
 let gx=wx+MAP_CENTER.x,gz=wz+(H-1)/2,px=gx,pz=gz,py=wy;
 const step=.085;
 let hit=[wx,groundAtWorld(wx,wz)+.045,wz];
 for(let i=0;i<58;i++){
  px+=SUN.dir[0]*step; py+=SUN.dir[1]*step; pz+=SUN.dir[2]*step;
  const rx=Math.round(px),rz=Math.round(pz);
  if(rx<0||rz<0||rx>=W||rz>=H)break;
  const ground=terrain(px,pz)+(obstacles.has(`${rx},${rz}`)?.105:.019);
  if(py<=ground){hit=[px-MAP_CENTER.x,ground+.018,pz-(H-1)/2];break;}
  hit=[px-MAP_CENTER.x,ground+.018,pz-(H-1)/2];
 }
 return hit;
}
function stampUnitShadow(wx,wz,bodyScale=1,hero=false,weapon='body',heading=0,colorA='#536a6d',colorB='#3e5558'){
 const gy=groundAtWorld(wx,wz)+.024;
 const diskW=(hero?.27:.19)*bodyScale, diskZ=(hero?.17:.12)*bodyScale;
 draw(shadowDisk,wx,gy,wz,diskW,1,diskZ,colorA,0);
 draw(shadowDisk,wx,gy,wz,diskW*.62,1,diskZ*.62,'#2a3b3e',0);
 if(weapon==='blade') draw(shadowStrip,wx,gy,wz,.18*bodyScale,1,.11*bodyScale,'#304245',heading*.12);
 else if(weapon==='spear') draw(shadowStrip,wx,gy,wz,.22*bodyScale,1,.06*bodyScale,'#304245',heading*.08);
 else if(weapon==='bow') draw(shadowDisk,wx,gy,wz,.10*bodyScale,1,.06*bodyScale,'#304245',0);
 else if(weapon==='staff') draw(shadowStrip,wx,gy,wz,.16*bodyScale,1,.05*bodyScale,'#304245',heading*.08);
}
function stampProjectedShadow(wx,wy,wz,bodyScale=1,hero=false,weapon='body',heading=0,colorA='#44595d',colorB='#33484c'){
 const p=projectShadowPoint(wx,wy,wz),stretch=1+Math.max(0,wy)*.33;
 const diskW=(hero?.31:.21)*bodyScale, diskZ=(hero?.20:.135)*bodyScale;
 const wedgeS=(hero?.34:.24)*bodyScale*stretch;
 // outer body + darker inner core for clearer read at gameplay zoom
 draw(shadowDisk,p[0],p[1],p[2],diskW,1,diskZ,colorA,SUN.yaw);
 draw(shadowDisk,p[0]-SUN.dir[0]*.03,p[1],p[2]-SUN.dir[2]*.03,diskW*.66,1,diskZ*.66,'#26373a',SUN.yaw);
 draw(shadowWedge,p[0]-.03*stretch,p[1],p[2]-.02*stretch,wedgeS,1,wedgeS,colorB,SUN.yaw);
 draw(shadowWedge,p[0]-.04*stretch,p[1],p[2]-.03*stretch,wedgeS*.72,1,wedgeS*.72,'#223235',SUN.yaw);
 const extra=projectShadowPoint(wx+.04*Math.sin(heading),wy+(hero?.95:.78),wz+.04*Math.cos(heading));
 if(weapon==='blade'){
  draw(shadowStrip,extra[0],extra[1],extra[2],.26*bodyScale*stretch,1,.17*bodyScale,'#26373a',SUN.yaw+heading*.15);
 }else if(weapon==='spear'){
  draw(shadowStrip,extra[0],extra[1],extra[2],.40*bodyScale*stretch,1,.095*bodyScale,'#26373a',SUN.yaw+heading*.08);
 }else if(weapon==='bow'){
  draw(shadowDisk,extra[0],extra[1],extra[2],.13*bodyScale,1,.095*bodyScale,'#2b3d40',SUN.yaw);
  draw(shadowStrip,extra[0]-.01,extra[1],extra[2],.22*bodyScale*stretch,1,.07*bodyScale,'#26373a',SUN.yaw+.65);
 }else if(weapon==='staff'){
  draw(shadowStrip,extra[0],extra[1],extra[2],.27*bodyScale*stretch,1,.08*bodyScale,'#26373a',SUN.yaw+.1);
  draw(shadowDisk,extra[0]+SUN.dir[0]*.09,extra[1],extra[2]+SUN.dir[2]*.09,.08*bodyScale,1,.058*bodyScale,'#2b3d40',SUN.yaw);
 }
}

// Crisp light-space silhouettes. Each raised box casts onto every lower exposed
// receiver it can reach along the common sunlight direction. The shadow triangles
// are merged once into one mesh for a single draw call per frame.
const SUN_SHADOW_TINT='#435c60';
function sunHull(points){
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 let lo=[],hi=[];
 for(const p of points){while(lo.length>1&&cross(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
 for(let i=points.length-1;i>=0;i--){const p=points[i];while(hi.length>1&&cross(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p)}
 return lo.slice(0,-1).concat(hi.slice(0,-1));
}
function sunClip(poly,axis,threshold,keepGreater){
 const out=[];if(!poly.length)return out;
 const inside=p=>keepGreater?p[axis]>=threshold-1e-7:p[axis]<=threshold+1e-7;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],ain=inside(a),bin=inside(b);
  if(ain!==bin){const diff=b[axis]-a[axis],t=Math.abs(diff)<1e-8?0:(threshold-a[axis])/diff;out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
  if(bin)out.push(b);
 }
 return out;
}
function sunReceiverHeight(x,z){return heights[z][x]+(obstacles.has(`${x},${z}`)?.103:.020)}
function makeSunTerrainShadows(){
 const tris=[],normal=[0,1,0],allCasters=[];
 for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(obstacles.has(`${x},${z}`))allCasters.push({x,z,half:.48,base:0,top:heights[z][x]+.18});
 allCasters.push({x:CRYSTAL_TILE.x,z:CRYSTAL_TILE.z,half:.38,base:terrain(CRYSTAL_TILE.x,CRYSTAL_TILE.z)+.12,top:terrain(CRYSTAL_TILE.x,CRYSTAL_TILE.z)+1.28});
 let clippedPieces=0;
 for(const caster of allCasters){
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
   // Own top cannot shadow itself. A receiver above the caster cannot be shadowed.
   if(x===caster.x&&z===caster.z)continue;
   const receiver=sunReceiverHeight(x,z);
   if(receiver>=caster.top-.04)continue;
   const vertical=caster.top-receiver,dx=SUN.dir[0]*vertical,dz=SUN.dir[2]*vertical;
   const r=caster.half,cx=caster.x,cz=caster.z;
   // Convex silhouette of the vertical extrusion of a rectangular caster.
   // The bounding prism and its projected top corners enclose a hard shadow.
   const corners=[[cx-r,cz-r],[cx+r,cz-r],[cx+r,cz+r],[cx-r,cz+r]];
   const poly=sunHull([...corners,...corners.map(([a,b])=>[a+dx,b+dz])]);
   const minX=Math.min(...poly.map(p=>p[0])),maxX=Math.max(...poly.map(p=>p[0]));
   const minZ=Math.min(...poly.map(p=>p[1])),maxZ=Math.max(...poly.map(p=>p[1]));
   if(x+.49<minX||x-.49>maxX||z+.49<minZ||z-.49>maxZ)continue;
   let clipped=poly;
   clipped=sunClip(clipped,0,x-.495,true);clipped=sunClip(clipped,0,x+.495,false);
   clipped=sunClip(clipped,1,z-.495,true);clipped=sunClip(clipped,1,z+.495,false);
   if(clipped.length<3)continue;
   clippedPieces++;
   // A smidge above the actual tile top avoids z-fighting on both GPU and fallback.
   const yy=receiver+.022;
   const point=([px,pz])=>[px-MAP_CENTER.x,yy,pz-(H-1)/2];
   for(let j=1;j<clipped.length-1;j++)tris.push([[point(clipped[0]),normal],[point(clipped[j]),normal],[point(clipped[j+1]),normal]]);
  }
 }
 // Browser cache: only about a few hundred triangles regardless of total frames.
 const result=mesh(tris);
 result.receiverPieces=clippedPieces;
 return result;
}
// The old hand-projected terrain shadow mesh has been retired. Three.js provides shadows.

// Camera-side dynamic occlusion. Tall blocks fade only if they hide a living
// figure from this viewer. World collision/shadows and multiplayer are unchanged.
const OCCLUSION_ALPHA=.33;
const occluderOpacity=new Map();
let occluderTargets=new Set(),occlusionLastScan=-Infinity,occlusionLastFrame=performance.now();
function occluderRayEntry(origin,dir,min,max){
 let near=0.08,far=9;
 for(let axis=0;axis<3;axis++){
  if(Math.abs(dir[axis])<1e-7){if(origin[axis]<min[axis]||origin[axis]>max[axis])return null;continue}
  const a=(min[axis]-origin[axis])/dir[axis],b=(max[axis]-origin[axis])/dir[axis];
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  if(near>far)return null;
 }
 return near;
}
function occlusionSamples(){
 const samples=[];
 for(const s of state.squads){
  if(!s.alive||s.retired)continue;
  const h=terrain(s.x,s.z),layout=formationLayout(s);
  for(let i=0;i<s.soldiers;i++){
   const off=formationMemberOffset(s,layout.soldiers[i%layout.soldiers.length],i,false);
   samples.push([s.x+off.x-MAP_CENTER.x,h+.43+turnHopHeight(s,i,false),s.z+off.z-(H-1)/2]);
  }
  if(s.archetype!=='regiment'){
   const off=formationMemberOffset(s,layout.hero,5,true);
   samples.push([s.x+off.x-MAP_CENTER.x,h+.63+turnHopHeight(s,4,true),s.z+off.z-(H-1)/2]);
  }
 }
 for(const e of state.enemies)if(e.hp>0)samples.push([e.x-MAP_CENTER.x,terrain(e.x,e.z)+.62,e.z-(H-1)/2]);
 return samples;
}
function occlusionTargetsFor(samples,dir){
 const targets=new Set();
 for(const key of obstacles){
  const [x,z]=key.split(',').map(Number),top=heights[z][x]+.19;
  const min=[x-MAP_CENTER.x-.49,-1.2,z-(H-1)/2-.49],max=[x-MAP_CENTER.x+.49,top,z-(H-1)/2+.49];
  if(samples.some(sample=>occluderRayEntry(sample,dir,min,max)!==null))targets.add(key);
 }
 return targets;
}
function updateTerrainOcclusion(){
 if(isTrainingGround()){occluderTargets=new Set();occluderOpacity.clear();return;}
 const now=performance.now();
 if(now-occlusionLastScan>=95){
  occlusionLastScan=now;
  if(state.phase==='combat'){
   const direction=new THREE.Vector3();camera.getWorldDirection(direction);direction.negate().normalize();
   occluderTargets=occlusionTargetsFor(occlusionSamples(),[direction.x,direction.y,direction.z]);
  }else occluderTargets=new Set();
 }
 const dt=Math.min(.06,Math.max(0,(now-occlusionLastFrame)/1000));occlusionLastFrame=now;
 const lerp=Math.min(1,dt*9);
 for(const key of obstacles){
  const old=occluderOpacity.get(key)??1,target=occluderTargets.has(key)?OCCLUSION_ALPHA:1;
  const next=Math.abs(old-target)<.008?target:old+(target-old)*lerp;
  occluderOpacity.set(key,next);
 }
}
function terrainViewOpacity(x,z){return occluderOpacity.get(`${x},${z}`)??1}
// All object outlines and cast/received shadows now belong to Three.js.
function pointTri(p,a,b,c){let sign=(q,r,s)=>(q.x-s.x)*(r.y-s.y)-(r.x-s.x)*(q.y-s.y);let d1=sign(p,a,b),d2=sign(p,b,c),d3=sign(p,c,a);return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))}
function pickTile(p){let best=null,minY=-Infinity;for(let z=0;z<H;z++)for(let x=0;x<W;x++){let y=terrain(x,z)+.025,tl=project(x-.49,y,z-.49),tr=project(x+.49,y,z-.49),br=project(x+.49,y,z+.49),bl=project(x-.49,y,z+.49);if(pointTri(p,tl,tr,br)||pointTri(p,tl,br,bl)){if(y>minY){best={x,z};minY=y}}}return best}
// The layout adapter describes the current arena. The batch builder only consumes
// eligible tile descriptors and derives capacity from their actual material groups.
const terrainRenderLayouts=new Map();
let terrainBatches=null,terrainBatchLayout=null,terrainBatchingEnabled=true;
function buildTerrainRenderLayout({width,height,heightAt,isRaised,positionAt,training}){
 const tiles=[];
 for(let z=0;z<height;z++)for(let x=0;x<width;x++){
  const top=heightAt(x,z),high=!training&&isRaised(x,z);
  const color=high?['#6e8290','#607784','#79909d'][(x*3+z)%3]:GROUND_TILE_COLORS[(x+z)%2];
  const [px,,pz]=positionAt(x,0,z);
  tiles.push({x,z,px,pz,top,high,color,detail:!training&&(x*4+z*9)%13===4,
   batchable:!high&&top+1.2>0&&top+1.2<=TERRAIN_SHADOW_CASTER_HEIGHT});
 }
 return {tiles,ordinary:tiles.filter(tile=>tile.batchable),details:tiles.filter(tile=>!tile.batchable||tile.detail)};
}
function terrainRenderLayout(training){
 if(!terrainRenderLayouts.has(training)){
  terrainRenderLayouts.set(training,buildTerrainRenderLayout({width:W,height:H,heightAt:terrain,
   isRaised:(x,z)=>obstacles.has(`${x},${z}`),positionAt:world,training}));
 }
 return terrainRenderLayouts.get(training);
}
function createOrdinaryTerrainBatches(tiles){
 const byColor=new Map(),batches=[],matrix=new THREE.Matrix4();
 for(const tile of tiles){
  if(!byColor.has(tile.color))byColor.set(tile.color,[]);
  byColor.get(tile.color).push(tile);
 }
 function write(base,index,tile,compression){
  const top=tile.top-compression;
  matrix.makeScale(.985,top+1.2,.985).setPosition(tile.px,(top-1.2)/2,tile.pz);
  base.setMatrixAt(index,matrix);
 }
 for(const [color,group] of byColor){
  const base=new THREE.InstancedMesh(cube.geometry,paintedBlockMaterial(color),group.length);
  const receiver=new THREE.InstancedMesh(cube.geometry,shadowInk,group.length);
  base.name='Ordinary terrain batch';receiver.name='Ordinary terrain receiver batch';
  base.frustumCulled=receiver.frustumCulled=false;
  // A pair owns one attribute and is always attached and disposed together.
  base.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  receiver.instanceMatrix=base.instanceMatrix;
  receiver.receiveShadow=true;receiver.renderOrder=6;
  group.forEach((tile,index)=>write(base,index,tile,0));
  batches.push({base,receiver,group,compressed:new Map()});
  scene.add(base,receiver);
 }
 return {
  count:tiles.length,
  update(visible,receivers,compressionAt){
   let writes=0;
   for(const {base,receiver,group,compressed} of batches){
    base.visible=visible;
    receiver.visible=visible&&receivers;
    if(!visible)continue;
    const attribute=base.instanceMatrix;
    const previousWrites=writes;
    if(compressionAt){
     for(let index=0;index<group.length;index++){
      const tile=group[index],compression=compressionAt(tile.x,tile.z);
      if(compression===(compressed.get(index)??0))continue;
      write(base,index,tile,compression);
      attribute.addUpdateRange(index*16,16);writes++;
      if(compression)compressed.set(index,compression);
      else compressed.delete(index);
     }
    }else if(compressed.size){
     for(const index of compressed.keys()){
      write(base,index,group[index],0);
      attribute.addUpdateRange(index*16,16);writes++;
     }
     compressed.clear();
    }
    if(writes!==previousWrites)attribute.needsUpdate=true;
   }
   return writes;
  },
  dispose(){
   for(const {base,receiver} of batches){
    scene.remove(base,receiver);
    base.dispose();receiver.dispose();
   }
   batches.length=0;
  }
 };
}
function drawTerrain(shadowVariant,layout=terrainRenderLayout(isFlatBattlefield())){
 const batched=activeTerrainMode()==='batched';
 if(terrainBatchLayout!==layout){
  terrainBatches?.dispose();
  terrainBatches=null;terrainBatchLayout=layout;
 }
 const building=batched&&!terrainBatches;
 if(building)terrainBatches=createOrdinaryTerrainBatches(layout.ordinary);
 const receivers=shadowsEnabled&&shadowVariant!=='receiver-overlays-off';
 const updated=terrainBatches?.update(batched,receivers,state.terrainImpacts?.length?tileCompressionAt:null)??0;
 for(const {x,z,px,pz,top,high,color,detail,batchable} of batched?layout.details:layout.tiles){
  const opacity=high?terrainViewOpacity(x,z):1;
  // Only the visual top compresses. The column bottom and collision height stay fixed.
  const visualTop=top-(high?0:tileCompressionAt(x,z));
  if(!batched||!batchable)draw(cube,px,(visualTop-1.2)/2,pz,.985,visualTop+1.2,.985,color,0,false,opacity);
  if(high){
   draw(cube,px,top+.045,pz,.90,.09,.90,'#8e9a96',0,false,opacity);
   draw(cube,px+.19,top+.094,pz-.21,.30,.014,.035,'#efe1bc',0,false,opacity);
   draw(cube,px-.19,top+.094,pz-.21,.09,.018,.045,'#ddd4ad',0,false,opacity);
   if((x+z)%2)draw(cube,px,top+.14,pz,.12,.14,.67,'#c6d7ca',0,false,opacity);
  }else if(detail){
   draw(cube,px-.24,visualTop+.024,pz+.22,.15,.045,.11,'#6a8a81');
  }
 }
 ordinaryTerrainFrame.tiles=layout.ordinary.length;
 ordinaryTerrainFrame.instances=batched?terrainBatches.count:0;
 ordinaryTerrainFrame.capacity=terrainBatches?.count??0;
 ordinaryTerrainFrame.receiverInstances=receivers?ordinaryTerrainFrame.instances:0;
 ordinaryTerrainFrame.matrixWrites=(building?terrainBatches.count:0)+updated;
 if(isTrainingGround()||state.phase==='showcase'){if(crystalGlow)crystalGlow.visible=false;return;}
 if(crystalGlow)crystalGlow.visible=true;
 const [bx,,bz]=world(CRYSTAL_TILE.x,0,CRYSTAL_TILE.z);let y=terrain(CRYSTAL_TILE.x,CRYSTAL_TILE.z);
 // v3.4: switch the objective to a hovering Sims / FF-style crystal.
 // It floats, slowly spins, and stays bright so it remains the visual focal point.
 const crystalBob=Math.sin(state.time*1.45)*.08;
 const spin=state.time*.42;
 draw(cube,bx,y+.05,bz,.96,.10,.96,'#5b7f74');
 draw(cube,bx,y+.15,bz,.54,.12,.54,'#7b9c92');
 draw(cube,bx,y+.23,bz,.34,.06,.34,'#a8c8bc');
 // aura pad
 draw(cube,bx,y+.092,bz,.74,.018,.74,'#92ddd6');
 draw(cube,bx,y+.098,bz,.48,.018,.48,'#c8fff7');
 // A proper Sims-inspired, single-mesh plumbob — two points joined at a
 // hexagonal equator. It spins and bobs, and never looks like stacked cones.
 const crystalY=y+1.03+crystalBob;
 draw(plumbob,bx,crystalY,bz,.90,1.00,.90,'#86ffd1',spin,true);
 // A smaller faceted core suggests an inner refractive shine.
 draw(plumbob,bx,crystalY+.02,bz,.48,.80,.48,'#c5fff1',spin+.24,true);
 if(crystalGlow){
  crystalGlow.position.set(bx,crystalY,bz);
  crystalGlow.scale.set(2.0,2.5,1);
  crystalGlow.material.opacity=.56+Math.sin(state.time*2.1)*.08;
 }
 // Tiny sparks just above and below the hovering crystal.
 draw(ball,bx,crystalY+1.02,bz,.036,.036,.036,'#e2fff3');
 draw(ball,bx,crystalY-.87,bz,.032,.032,.032,'#b5f9df');
 if(hover && Number.isFinite(hover.x) && Number.isFinite(hover.z) && !blocked(hover.x,hover.z)){
  let [x,,z]=world(hover.x,0,hover.z);
  draw(cube,x,terrain(hover.x,hover.z)+.065,z,.9,.04,.9,'#d8d1ae');
 }
}
// Original ceramic figure concept adapted to actual 3D game meshes.
// The v0.7 ceramic mesh profiles are restored, with a subtle 6% width increase to the body only.
// Faces remain blank, hats remain open kettle hats, and class colors stay on robes/capes for readability.
// Weapons are now class-specific in the actual game build rather than placeholders.
function useRefinedSword(appearance,showcase){return !showcase||appearance?.swordModel==='refined';}
function swordAttachment(appearance,hero,showcase=false){
 const adjusted=!showcase||appearance?.swordModel==='refined'&&appearance.swordAttachment==='adjusted';
 return {x:hero?.075:.165,z:(hero?.195:.105)+(adjusted?refinedSwordForwardOffset(hero):0)};
}
function poseSwordPoint(x,y,z,pose){
 const along=y-.600,edge=along*Math.sin(pose.weaponRoll);
 return {x:x+pose.gripX-edge*Math.cos(pose.weaponYaw),
  y:.600+pose.gripY+along*Math.cos(pose.weaponRoll),
  z:z+pose.gripZ+edge*Math.sin(pose.weaponYaw)};
}
function soldier(x,y,z,color,heading,hero,type,t,motion,enemy=false,scale=1,outlineBoost=.08,banner=false,allyTint=null,turnHop=0,walkPhase=0,appearance=null,squadId=null,archetype=null,flash=false,pose=null,plant=pose?.plant||0,strikeLean=0){
 const k=(hero?1.00:.515)*scale,showcase=state.phase==='showcase';
 const bob=(motion?Math.sin(walkPhase)*.018:Math.sin(t*2+walkPhase)*.004)*(1-plant);
 const porcelain=enemy?'#df8c92':'#ddd4c7', robe=allyTint||color;
 const materials=!flash&&appearance&&!appearance.originalMaterials?activeColorPalettes[archetype]:null;
 const mantle=enemy?'#d55b70':blendHex('#eadfce',robe,.88), trim=enemy?'#a43e51':blendHex('#70828a',robe,.87);
 const angle=heading+(pose?.turn||0),co=Math.cos(angle),si=Math.sin(angle);
 const pitch=pose?.pitch||strikeLean,height=pose?.height??1;
 const ct=pitch?Math.cos(pitch):1,st=pitch?Math.sin(pitch):0;
 const part=(m,px,py,pz,sx,sy,sz,c,group=null,shade='main',region=null,yaw=0,roll=0)=>{
  const localY=py*height*ct-pz*st,localZ=py*height*st+pz*ct;
  const wx=x+(px*co+localZ*si)*k,wy=y+localY*k+bob+turnHop,wz=z+(-px*si+localZ*co)*k;
  const authored=allyTint&&!(m.appearanceEquipment&&type==='vanguard')?teamTint(c,allyTint,c===robe||m===ceramicBody||m===ceramicHeroCape):c;
  const palette=materials?(materials[group]??(group==='helmet'||group==='mitts'?materials.head:null)):null;
  const painted=group==='weapons'&&appearance&&!flash?resolveAppearanceWeapon(archetype,type,region,shade,authored):
   palette?.resolve(shade,authored)??authored;
  const matte=group==='uniform'&&appearance?.cloth==='matte'&&!appearance.originalMaterials&&!flash;
  draw(m,wx,wy,wz,sx*k,sy*height*k,sz*k,painted,angle+yaw,matte?'matte':true,1,pitch,roll);
  if(outlineBoost>0 && (m===ceramicBody||m===ceramicHeroCape||m===ceramicHead||m===ceramicHat||m===ceramicShoulder)){
   addSelectedOutlinePart(m,wx,wy,wz,sx*k,sy*height*k,sz*k,angle+yaw,pitch,roll);
  }
 };
 // The selected outline is created in a separate silhouette mask. No changes
 // to the figure's normal rendering, brightness, scale or hitboxes.
 const bodyW=1.06, bodyH=1.00;
 const shoulderW=1.04, shoulderH=1.00;
 const headW=1.02, headH=1.00;
 const hatW=1.02, hatH=1.00;
 part(ceramicBody,0,0,0,bodyW,bodyH,bodyW,robe,'uniform');
 part(ceramicSkirtBand,0,0,0,bodyW,bodyH,bodyW,trim,'uniform','dark');
 if(hero)part(ceramicHeroCape,0,0,0,1.04,1.00,1.04,blendHex('#e8dccc',color,.72),'uniform');
 part(ceramicShoulder,0,0,0,shoulderW,shoulderH,shoulderW,mantle,'uniform','light');
 // Readable uniform front even at normal RTS zoom; ceramic head/helmet remain pale.
 part(cube,0,.32,.169,.105,.28,.028,enemy?'#e9798b':blendHex('#e6dbc8',color,.82),'uniform','light');
 for(const side of [-1,1]){
  const weaponArm=side===1&&pose;
  const dx=weaponArm?pose.gripX:0,dy=weaponArm?pose.gripY:0,dz=weaponArm?pose.gripZ:0;
  const reach=weaponArm?pose.spinReach||0:0,elbow=.35+.17*reach,hand=.72+.24*reach;
  part(ball,side*.132+dx*elbow,.575+dy*elbow,.025+dz*elbow,.074+.082*reach,.112,.075,robe,'uniform');
  part(ball,side*.157+dx*hand,.512+dy*hand,.065+dz*hand,.059,.063,.063,porcelain,'mitts',side===-1?'dark':'main');
 }
 part(ceramicHead,0,0,.015,headW,headH,headW,porcelain,'head','exposed');
 part(ceramicHat,0,0,0,hatW,hatH,hatW,enemy?'#d77987':'#e2d8c9','helmet');
 const gripY=hero?.645:.515;
 part(ball,0,gripY,.118,.040,.042,.031,trim,'mitts','light');
 const weapon=(m,px,py,pz,sx,sy,sz,c,shade,region)=>part(m,px,py,pz,sx,sy,sz,c,'weapons',shade,region);
 // class-specific weapons in the actual game mesh
 if(type==='vanguard'){
  const refined=useRefinedSword(appearance,showcase);
  const {x:wx,z:wz}=swordAttachment(appearance,hero,showcase);
  const yaw=pose?.weaponYaw||0,roll=pose?.weaponRoll||0;
  const swordPart=pose?(mesh,x,y,z,sx,sy,sz,tint,group,shade,region)=>{
   const point=poseSwordPoint(x,y,z,pose);
   part(mesh,point.x,point.y,point.z,sx,sy,sz,tint,group,shade,region,yaw,roll);
  }:part;
  const sword=(mesh,x,y,z,sx,sy,sz,tint,shade,region)=>swordPart(mesh,x,y,z,sx,sy,sz,tint,'weapons',shade,region);
  if(refined)drawRefinedSword(swordPart,archetype,wx,wz,!!appearance,allyTint);
  else{
   sword(swordBlade,wx,.065,wz,hero?1.95:1.32,hero?1.25:1.00,hero?1.42:1.18,'#f4efe6','main','blade');
   sword(cube,wx,.565,wz,.33,.042,.078,'#e8dac5','light','guard');
   sword(cube,wx,.655,wz,.072,.17,.07,'#cdbba4','dark','handle');
   sword(ball,wx,.742,wz,.050,.054,.050,'#eadccc','light','guard');
  }
  swordPart(ball,wx,.600,wz,.080,.063,.073,porcelain,'mitts','dark');
 }else if(type==='lancer'){
  const wx=hero?.145:.218,wz=hero?.13:.095;
  const customShaft=appearance&&!flash?getColoredLanceShaft():null;
  const shaft=customShaft??(showcase?cube:lanceShaft(false));
  if(customShaft)part(shaft,wx,.690,wz,.038,hero?1.62:1.46,.038,'#ffffff');
  else weapon(shaft,wx,.690,wz,.038,hero?1.62:1.46,.038,enemy?'#b64b5b':'#e0d3c0');
  weapon(spearTip,wx,hero?1.575:1.455,wz,hero?1.08:1,hero?1.08:1,hero?1.08:1,enemy?'#f1979b':'#f6efe2','light','tip');
  part(ball,wx,.515,wz,.066,.070,.066,porcelain,'mitts','dark');
  weapon(ball,wx,hero?1.535:1.416,wz,.061,.044,.061,trim,'dark','tip');
 }else if(type==='archer'){
  const wx=hero?.16:.19,wz=hero?.11:.09;
  // Single sculpted C-shaped bow limb, with a straight string and a nocked arrow.
  weapon(curvedBow,wx,.02,wz,1,1,1,'#f1e5d3','main','body');
  weapon(cube,wx-.04,1.00,wz,.008,.945,.009,'#f8f0e4','light','string');
  weapon(cube,wx-.115,.99,wz,.22,.014,.014,'#dac4a8','dark');
  weapon(cone,wx-.244,.99,wz,.035,.072,.035,'#f6f0e5','light');
  if(hero){
   // simple quiver silhouette on the back for extra readability
   weapon(cube,-.10,.90,-.045,.075,.24,.075,'#d9c7b1','dark');
   for(const s of [-.022,0,.022]) weapon(cone,-.10+s,1.05,-.045,.028,.07,.028,'#efe6d8','light');
  }
 }else if(type==='knight'){
  weapon(cube,-.20,.60,.15,.25,.32,.10,'#c7e5dd','main','outer');
  weapon(cube,-.20,.60,.22,.16,.23,.06,'#628c91','dark','inner');
  weapon(cube,.15,.69,.09,.05,.90,.05,'#d4d4c4','light');
 }else if(type==='healer'){
  const wx=hero?.145:.18,wz=hero?.115:.10;
  weapon(cube,wx,.725,wz,.040,hero?1.50:1.34,.040,'#e0d3c0','main','handle');
  weapon(ball,wx,hero?1.53:1.39,wz,.075,.085,.075,'#f4ece0','main','orb');
  weapon(ball,wx,hero?1.53:1.39,wz,.032,.034,.032,trim,'dark','orb');
  for(const dx of [-.07,0,.07]) weapon(ball,wx+dx,hero?1.53:1.39,wz,.022,.026,.022,'#f4ece0','light','fitting');
  weapon(ceramicRidge,wx,hero?1.45:1.31,wz,1.10,1.00,1.10,'#e5d8c5','light','fitting');
  part(ball,wx,.545,wz,.063,.067,.063,porcelain,'mitts','dark');
 }
 if(banner){
  drawAppearanceBanner(part,banner===true?'regiment':banner,type,color,squadId,x,y+bob+turnHop,z,heading,k,appearance,allyTint,showcase);
 }
}
function drawRegimentBanner(part,color){
 // The center soldier carries the detachment's purely visual marker.
 const pennant=blendHex('#f7e4a6',color,.65);
 part(cube,-.11,1.20,-.025,.032,1.53,.032,'#ead8b2');
 part(cube,.075,1.52,-.025,.38,.39,.027,pennant);
 part(cube,.257,1.55,-.010,.042,.35,.036,blendHex('#fff4d5',color,.30));
 part(ball,-.11,1.98,-.025,.058,.060,.058,'#fff0cf');
}
function localOff(lx,lz,heading){return{x:lx*Math.cos(heading)+lz*Math.sin(heading),z:-lx*Math.sin(heading)+lz*Math.cos(heading)}}
function formationLayout(s,formation=s.formation){
 // Forward is +local Z. Shieldwall protects the rear hero; Spearhead leads with hero.
 if(s.archetype==='regiment')return {hero:null,soldiers:[[0,0],[-.41,-.34],[.41,-.34],[-.41,.34],[.41,.34]]};
 if(formation==='shield')return {hero:[0,-.35],soldiers:[[-.25,.34],[.25,.34],[-.25,.10],[.25,.10]]};
 if(formation==='spear')return {hero:[0,.37],soldiers:[[-.22,-.12],[.22,-.12],[-.22,-.33],[.22,-.33]]};
 return {hero:[0,0],soldiers:[[-.29,-.27],[.29,-.27],[-.29,.27],[.29,.27]]};
}
// Stance transitions differ from marching turns. The formation takes effect
// immediately for combat stats, while individual model stations exchange places
// over ~0.56 seconds. Hero moves later than the four soldiers, with a narrow
// passing lane so the group never looks like a single rigid rotating plate.
function stanceMemberProgress(s,i,isHero=false){
 if(!s.stanceStart||(s.stanceProgress??1)>=1)return 1;
 const delay=isHero?.20:.018+[0,.12,.07,.18][i%4];
 return easeTurn(clamp(((s.stanceProgress??0)-delay)/(1-delay),0,1));
}
// First choose each member's own staggered visual station, then resolve small
// accidental intersections. On mixed front/rear stance changes a straight
// tween can make two soldiers on the same column cross at exactly one point.
// This is presentation-only separation; gameplay/targeting still uses the squad.
function stanceRawOffset(s,member){
 const endLayout=formationLayout(s),end=member===4?endLayout.hero:endLayout.soldiers[member];
 if(s.archetype!=='hero'||!end)return end?[...end]:[0,0];
 if(!s.stanceStart||(s.stanceProgress??1)>=1)return [...end];
 const from=s.stanceStart[member]||end,t=stanceMemberProgress(s,member,member===4);
 // Hero passes wide around troop ranks; two rows of each soldier column take
 // opposite short lanes so they never move through the same visual center.
 const width=member===4?.62:.20;
 const side=member===4?(end[1]>from[1]?-1:1):((member<2?1:-1)*(member%2?-1:1));
 return [from[0]+(end[0]-from[0])*t+width*side*Math.sin(Math.PI*t),from[1]+(end[1]-from[1])*t];
}
function stanceSeparatedOffsets(s){
 const positions=Array.from({length:5},(_,i)=>stanceRawOffset(s,i));
 // Ten deterministic micro-passes distribute clearance between bodies. The
 // hero has a wider silhouette, so it needs more room than two soldiers.
 for(let pass=0;pass<10;pass++)for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
  const a=positions[i],b=positions[j],minimum=(i===4||j===4)?.315:.215;
  let dx=b[0]-a[0],dz=b[1]-a[1],distance=Math.hypot(dx,dz);
  if(distance>=minimum)continue;
  if(distance<.00001){dx=(j%2?1:-1)*.001;dz=.001;distance=Math.hypot(dx,dz)}
  const correction=(minimum-distance)*.51/distance;
  a[0]-=dx*correction;a[1]-=dz*correction;
  b[0]+=dx*correction;b[1]+=dz*correction;
 }
 return positions;
}
function stanceLocalOffset(s,i,isHero=false){
 const member=isHero?4:i%4;
 if(s.archetype!=='hero'||!s.stanceStart||(s.stanceProgress??1)>=1)return stanceRawOffset(s,member);
 return stanceSeparatedOffsets(s)[member];
}
// A hard movement turn is a separate maneuver: stations cross to preserve the
// forward/rear ranks, while body facing remains free to react to attackers.
function formationRawMemberOffset(s,member,station=null){
 const isHero=member===4;
 if(!station)station=stanceLocalOffset(s,member,isHero);
 const p=s.turnProgress??1,from=s.turnFrom??s.heading,to=s.turnTo??s.heading;
 const angle=Math.abs(angleDelta(from,to));
 if(s.archetype!=='hero'||p>=1||angle<.7)return localOff(station[0],station[1],s.heading||0);
 const stagger=Math.min(.12,member*.022),t=easeTurn(clamp((p-stagger)/(1-stagger),0,1));
 const a=localOff(station[0],station[1],from),b=localOff(station[0],station[1],to);
 // Individually curved outside passes. No rigid full-formation rotation.
 if(angle>2.25&&!isHero)return localOff(station[0],station[1],from+angleDelta(from,to)*t);
 const lane=(isHero&&angle>2.25?0:(isHero?.14:.08)*Math.sin(Math.PI*t)*(isHero?1:station[0]<0?-1:1));
 const right=localOff(1,0,to);
 return {x:a.x+(b.x-a.x)*t+right.x*lane,z:a.z+(b.z-a.z)*t+right.z*lane};
}
// Moving formation + stance swapping can overlap even when each maneuver is
// independently safe. Apply one last tiny, deterministic spacing adjustment to
// the COMBINED world-space figure stations (visual only, no gameplay collision).
function formationSeparatedOffsets(s){
 const station=(s.stanceStart&&(s.stanceProgress??1)<1)?stanceSeparatedOffsets(s):
   Array.from({length:5},(_,i)=>stanceRawOffset(s,i));
 const positions=Array.from({length:5},(_,i)=>formationRawMemberOffset(s,i,station[i]));
 for(let pass=0;pass<10;pass++)for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
  const a=positions[i],b=positions[j],minimum=(i===4||j===4)?.315:.215;
  let dx=b.x-a.x,dz=b.z-a.z,distance=Math.hypot(dx,dz);
  if(distance>=minimum)continue;
  if(distance<.00001){dx=(j%2?1:-1)*.001;dz=.001;distance=Math.hypot(dx,dz)}
  const move=(minimum-distance)*.51/distance;
  a.x-=dx*move;a.z-=dz*move;b.x+=dx*move;b.z+=dz*move;
 }
 return positions;
}
function formationMemberOffset(s,local,i,isHero=false){
 // Regiments have FIVE unique stations, not the four-soldier hero layout.
 // The old i%4 silently drew the fifth figure on top of the flag carrier.
 if(s.archetype==='regiment')return localOff(local[0],local[1],s.heading||0);
 const member=isHero?4:i%4;
 if(s.archetype!=='hero'||(s.turnProgress??1)>=1)return formationRawMemberOffset(s,member);
 return formationSeparatedOffsets(s)[member];
}
function turnHopHeight(s,i=0,isHero=false){
 let jump=0;
 if((s.turnProgress??1)<1&&Math.abs(angleDelta(s.turnFrom??0,s.turnTo??0))>=.72){
  const p=s.turnProgress;
  jump=Math.pow(Math.sin(Math.PI*p),1.6)*(Math.abs(angleDelta(s.turnFrom,s.turnTo))>2.25?.13:.08);
 }
 if((s.stanceProgress??1)<1&&s.stanceStart){
  const t=stanceMemberProgress(s,i,isHero);
  jump+=Math.sin(Math.PI*t)*(isHero?.075:.045);
 }
 return jump;
}
function lungeWave(attackPulse,delay,amp=.16,total=.34){const elapsed=total-Math.max(0,attackPulse||0);if(elapsed<delay)return 0;const span=Math.max(.06,total-delay);const prog=(elapsed-delay)/span;if(prog<=0||prog>=1)return 0;return Math.sin(prog*Math.PI)*amp}
// Viewer-local gait follows displayed travel distance, not world X/Z phase.
// Entries survive guest hydration by stable ID; no per-frame geometry/materials.
const WALK_VISUAL_CACHES=[new Map(),new Map()];
const WALK_PHASE_PER_TILE=8;
let walkVisualFrame=0;
function clearWalkingVisuals(){for(const cache of WALK_VISUAL_CACHES)cache.clear();}
function walkingVisual(entity,enemy=false){
 const cache=WALK_VISUAL_CACHES[enemy?1:0];let v=cache.get(entity.id);
 if(!v){v={x:entity.x,z:entity.z,phase:(entity.id*1.7)%(Math.PI*2),moving:false,frame:walkVisualFrame};cache.set(entity.id,v);}
 else{
  const distance=Math.hypot(entity.x-v.x,entity.z-v.z);
  v.moving=distance>1e-6&&distance<1&&(entity.moveVelocity||0)>.09;
  if(v.moving)v.phase=(v.phase+distance*WALK_PHASE_PER_TILE)%(Math.PI*2);
  v.x=entity.x;v.z=entity.z;v.frame=walkVisualFrame;
 }
 return v;
}
function loneCastFigurePose(cast,extraSpin=false){
 const {windup,duration}=PHASE2_SKILL_TIMINGS[cast.which],elapsed=cast.elapsed;
 if(cast.which===0){
  const load=easeTurn(Math.sqrt(elapsed/(windup*.72)));
  const sweep=easeTurn((elapsed-windup+.095)/.218);
  const recovery=1-easeTurn((elapsed-windup-.15)/(duration-windup-.15));
  return {
   turn:(.67*load-1.45*sweep)*recovery,pitch:(-.19*load+.26*sweep)*recovery,
   height:1-(.075*load-.038*sweep)*recovery,plant:easeTurn(elapsed/.115)*recovery,
   gripX:(.21*load-.38*sweep)*recovery,gripY:(.08*load-.06*sweep)*recovery,
   gripZ:(-.26*load+.37*sweep)*recovery,weaponYaw:(-.56*load+.66*sweep)*recovery,
   weaponRoll:(1.43*load+.16*sweep)*recovery
  };
 }
 const coil=easeTurn(Math.sqrt(elapsed/(windup*.77)));
 const launch=windup-.082;
 const first=easeTurn((elapsed-launch)/((extraSpin?.65:.75)-launch));
 const bonusImpact=windup+PHASE2_SKILL_TIMINGS[1].bonusDelay;
 const second=extraSpin?easeTurn((elapsed-bonusImpact+.086)/.28):0;
 const extend=easeTurn((elapsed-launch)/.105);
 const gather=extraSpin?Math.sin(Math.PI*clamp((elapsed-(bonusImpact-.15))/.15,0,1))*.38:0;
 const settleAt=extraSpin?.866:.735;
 const recover=1-easeTurn((elapsed-settleAt)/(duration-settleAt));
 const reach=extend*(1-gather)*recover;
 const load=coil*(1-.68*extend+.55*gather)*recover;
 return {
  turn:(first+second)*2*Math.PI-1.08*coil*(1-extend),
  pitch:.21*load+.075*reach,height:1-.28*load,plant:coil*recover,
  gripX:-.15*load+.48*reach,gripY:-.15*load+.055*reach,
  gripZ:-.22*load+.085*reach,weaponYaw:.71*load+.11*reach,
  weaponRoll:.94*coil*recover+.64*reach,spinReach:reach
 };
}
const DOWNED_MARKER_SIZE=.48,DOWNED_MARKER_HEIGHT=.04;
function drawSquad(s,t){
 if(s.retired)return;const baseY=terrain(s.x,s.z),groundY=baseY-tileCompressionAt(Math.round(s.x),Math.round(s.z),t),co=s.type==='knight'?'#91b9b3':colors[s.type],allyTint=otherAllyColor(s.owner);
 const layout=formationLayout(s),soldiers=layout.soldiers,hero=layout.hero;
 const [x,,z]=world(s.x,0,s.z),vd=s.strikeDir||{x:0,z:0};if(!s.alive){draw(cube,x,baseY+DOWNED_MARKER_HEIGHT,z,DOWNED_MARKER_SIZE,.07,DOWNED_MARKER_SIZE,'#4b5558');return}
 // Selected unit ground feedback is now a thin projected CIRCLE in the FX layer.
 const body=s.bodyHeading??s.heading,walk=walkingVisual(s),moving=walk.moving;
 const showcase=state.phase==='showcase';
 const appearance=typeof renderAppearance!=='undefined'&&!allyTint?renderAppearance:null;
 const backup=!showcase&&phase2RegimentHasBackup(s)&&s.soldiers>0;
 const backupSlot=s.regimentHalf===0?1:2; // rear-left Q, rear-right E
 const meleeSlots=backup?(s.regimentHalf===0?[0,2,3,4]:[0,1,3,4]):[0,1,2,3,4];
 const shown=backup?[...meleeSlots.slice(0,Math.max(0,s.soldiers-1)),backupSlot]:
  Array.from({length:s.archetype==='regiment'?s.soldiers:s.soldiers},(_,i)=>i);
 for(let index=0;index<shown.length;index++){
  const i=shown[index],isArcher=backup&&i===backupSlot;
  const banner=i===0&&(s.archetype==='regiment'?true:s.archetype==='hero'&&(!showcase||appearance?.warbandEnabled)?'warband':false);
  const off=formationMemberOffset(s,soldiers[i%soldiers.length],i,false),lunge=lungeWave(s.attackPulse||0,i*.04,.15,.34);
  soldier(x+off.x+vd.x*lunge,baseY-.85*tileCompressionAt(Math.round(s.x+off.x),Math.round(s.z+off.z),t),z+off.z+vd.z*lunge,s.flash>0?'#f2ebd6':isArcher?colors.archer:co,body,false,isArcher?'archer':s.archetype==='regiment'&&s.type==='knight'?'knight':s.type,t,moving,false,s.archetype==='regiment'&&i===0?1.09:1,isSquadSelected(s.id)&&owns(s.id)?.82:0,banner,allyTint,turnHopHeight(s,i,false),walk.phase+i*1.1,appearance,s.id,s.archetype,s.flash>0);
 }
 if(s.archetype!=='regiment'){
  const off=formationMemberOffset(s,hero,5,true),lunge=lungeWave(s.attackPulse||0,.12,.11,.34);
  if(focusAttackTrace&&s.archetype==='lone')traceBasicAnimation(s);
  const cast=s.archetype==='lone'&&(s.skillCast||s.loneCastPose);
  const pose=cast&&(cast.which===0||cast.which===1)?loneCastFigurePose(cast,cast.extraSpin):null;
  const heading=pose?cast.heading:body;
  const y=baseY-.85*tileCompressionAt(Math.round(s.x+off.x),Math.round(s.z+off.z),t);
  if(cast?.which===0&&pose?.plant>0){
   // Keep the lead foot on the same patch of ground while the torso loads and swings.
   const foot=localOff(-.10,.225,heading),size=pose.plant;
   draw(ball,x+off.x+foot.x,y+.055*size,z+off.z+foot.z,.077*size,.055*size,.13*size,'#6a5a50',heading,true);
  }
  const planted=!cast&&s.archetype==='lone'&&s.ordinaryBusyRemaining>0&&
   !!(net.mode==='guest'?state.focusById?.[s.id]||focusView.session?.squad===s&&focusView.session.ordinaryCommitted:focusSessionFor(s));
  const shift=planted||cast?.which===1?0:lunge,plant=planted?1:pose?.plant||0;
  soldier(x+off.x+vd.x*shift,y,z+off.z+vd.z*shift,s.flash>0?'#ffffff':co,heading,true,s.type,t,!(pose||planted)&&moving,false,s.archetype==='lone'?1.22:1,isSquadSelected(s.id)&&owns(s.id)?.82:0,false,allyTint,turnHopHeight(s,4,true)*(1-plant),walk.phase+5.5,appearance,s.id,s.archetype,s.flash>0,pose,plant,planted?lunge*1.85:0);
 }
 // Regiment detachments no longer receive an always-on glowing ground disk.
 // The selected owner gets a low-opacity circular ring in renderVectorFX().
 if(showcase)return;
 const health=clamp(s.hp/s.maxHp,0,1);draw(cube,x,baseY+1.36,z,.64,.045,.09,'#2e454e');if(health>.001)draw(cube,x-.32+.32*health,baseY+1.37,z,.64*health,.055,.10,health>.35?'#8ce5b9':'#ec9f88');
}
function drawEnemy(e,t){
 // Defeated Training records remain available to Reset Combat, not rendering.
 if(e.hp<=0)return;
 const walk=walkingVisual(e,true);
 let [x,,z]=world(e.x,0,e.z),y=terrain(e.x,e.z),sc=e.kind==='brute'?1.28:e.kind==='swift'?.90:1;
 const dir=e.strikeDir||{x:0,z:0},pulse=(e.attackPulse||0)/.23,lunge=pulse>0?Math.sin((1-pulse)*Math.PI)*.12:0;
 soldier(x+dir.x*lunge,y-.85*tileCompressionAt(Math.round(e.x),Math.round(e.z),t),z+dir.z*lunge,e.flash>0?'#f5adb0':e.trainingPatrol?'#dbb068':'#ca5668',e.heading||0,false,'lancer',t,walk.moving,true,sc,0,false,null,0,walk.phase);
 const hp=clamp(e.hp/e.maxHp,0,1);
 draw(cube,x,y+(.74*sc),z,.44,.036,.06,'#743e4a');
 if(hp>.001)draw(cube,x-(1-hp)*.22,y+.74*sc+.008,z,.44*hp,.045,.065,'#ed8794');
}
function drawGroundShadows(){
 // The terrain mesh handles the tall tower silhouettes. Here we only project
 // moving unit and rook details with the same common upper-right sun.
 const sunCasts=(gx,gz,heading,hero,type,sc=1)=>{
  const [wx,,wz]=world(gx,0,gz),baseY=terrain(gx,gz);
  const weapon=type==='vanguard'?'blade':type==='lancer'?'spear':type==='archer'?'bow':'staff';
  stampUnitShadow(wx,wz,(hero?1.0:.70)*sc,hero,weapon,heading,'#536a6d','#3e5558');
 };
 for(const s of state.squads){
  if(!s.alive)continue;
  const layout=formationLayout(s),h=layout.hero,spots=layout.soldiers;
  for(let i=0;i<(s.archetype==='regiment'?5:s.soldiers);i++){const off=formationMemberOffset(s,spots[i%spots.length],i,false);sunCasts(s.x+off.x,s.z+off.z,s.bodyHeading??s.heading,false,s.type,.9)}
  if(s.archetype!=='regiment'){const off=formationMemberOffset(s,h,5,true);sunCasts(s.x+off.x,s.z+off.z,s.bodyHeading??s.heading,true,s.type,1.05)}
 }
 for(const e of state.enemies)if(e.hp>0){
  const [wx,,wz]=world(e.x,0,e.z),sc=e.kind==='brute'?1.25:e.kind==='swift'?.9:1;
  stampUnitShadow(wx,wz,sc*.70,false,'spear',e.heading||0,'#72545c','#594048');
 }
}
function bowArcPoint(f,progress){
 const t=clamp(progress,0,1),range=Math.hypot(f.tx-f.x,f.tz-f.z);
 const rise=Math.min(1.65,.44+range*.25);
 const startY=terrain(f.x,f.z)+.73,endY=terrain(f.tx,f.tz)+.37;
 return {x:f.x+(f.tx-f.x)*t,z:f.z+(f.tz-f.z)*t,y:startY+(endY-startY)*t+4*rise*t*(1-t)};
}
function drawStrike(f){
 const a=world(f.x,0,f.z),b=world(f.tx,0,f.tz),t=1-f.life/f.max;
 const dx=b[0]-a[0],dz=b[2]-a[2],distance=Math.hypot(dx,dz)||1,y=terrain(f.tx,f.tz)+.30;
 const yaw=Math.atan2(dx,dz);
 if(f.kind==='slash'){
  draw(slashArc,b[0],y-.12,b[2],.88*(.6+.4*t),1.0,.88,'#fff3d4',yaw);
  draw(slashArc,b[0]-.11,y-.18,b[2]-.06,.65,.78,.65,'#efaf8d',yaw);
 } else if(f.kind==='stab'){
  const ex=a[0]+dx*Math.min(.82,distance*.65),ez=a[2]+dz*Math.min(.82,distance*.65),midX=(a[0]+ex)/2,midZ=(a[2]+ez)/2;
  draw(cube,midX,terrain(f.x,f.z)+.54,midZ,.060,.045,Math.max(.08,Math.hypot(ex-a[0],ez-a[2])),'#f8e8c5',yaw);
  draw(cube,midX+.07,terrain(f.x,f.z)+.45,midZ+.04,.023,.025,Math.max(.04,Math.hypot(ex-a[0],ez-a[2])*.73),'#d6e9da',yaw);
 } else if(f.kind==='bow'||f.kind==='piercing'){
  const p=bowArcPoint(f,t),px=p.x-MAP_CENTER.x,pz=p.z-(H-1)/2;
  draw(cube,px,p.y,pz,.024,.022,.32,'#fff4d2',yaw);
  draw(cube,px-dx/distance*.10,p.y-.025,pz-dz/distance*.10,.018,.019,.17,'#f2c57d',yaw);
 } else if(f.kind==='heal'){
  draw(shadowDisk,b[0],terrain(f.tx,f.tz)+.70,b[2],.18+t*.28,1,.18+t*.28,'#c0fae4');
 }
}
// Small, world-aligned 2D floor tints: one color per destination, one for the crystal's healing zone.
// Rendered only on the local canvas. Neither tile tints nor routes are sent over P2P.
function tintGroundTile(x,z,color,fillAlpha,edgeAlpha){
 const y=terrain(x,z)+.06,r=.47;
 const corners=[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]].map(([gx,gz])=>project(gx,y,gz));
 fxCtx.save();fxCtx.fillStyle=color;fxCtx.strokeStyle=color;
 fxCtx.beginPath();fxCtx.moveTo(corners[0].x,corners[0].y);
 for(const pt of corners.slice(1))fxCtx.lineTo(pt.x,pt.y);
 fxCtx.closePath();fxCtx.globalAlpha=fillAlpha;fxCtx.fill();
 if(edgeAlpha>0){fxCtx.globalAlpha=edgeAlpha;fxCtx.lineWidth=.65;fxCtx.stroke()}
 fxCtx.restore();
}
// Screen-space stroke on a world-space ground circle, projected correctly
// for camera pan/rotation/zoom. The character silhouette is not altered.
// Reused 2D projected samples: no per-frame Three.js geometry/material creation.
const DEFENSIVE_CIRCLE_SAMPLES=Array.from({length:65},(_,i)=>({x:Math.cos(i*Math.PI/32),z:Math.sin(i*Math.PI/32)}));
function defensiveAreaIndicator(){
 const s=state?.squads?.[selected],o=commandableSquad(s)?s.tacticalOrder:null;
 if(state?.phase!=='combat'||!o||squadTacticalMode(s)!=='defend'||net.pendingMoves.has(s.id))return null;
 return {anchor:{...(o.anchor||o.destination)},radius:defensiveConfig().defensivePursuitRadius,detectionRadius:Math.min(defensiveConfig().defensiveDetectionRadius,defensiveConfig().defensivePursuitRadius)};
}
const DEFENSE_DETECTION_DASH=[2,5],DEFENSE_SOLID_DASH=[];
function drawDefensiveCircle(area,preview=false,inner=false){
 if(!area)return;
 fxCtx.save();fxCtx.beginPath();
 for(let i=0;i<DEFENSIVE_CIRCLE_SAMPLES.length;i++){
  const sample=DEFENSIVE_CIRCLE_SAMPLES[i],x=area.anchor.x+sample.x*area.radius,z=area.anchor.z+sample.z*area.radius;
  const point=project(x,terrain(x,z)+.075,z);
  if(i===0)fxCtx.moveTo(point.x,point.y);else fxCtx.lineTo(point.x,point.y);
 }
 fxCtx.closePath();fxCtx.fillStyle='#80b9d1';fxCtx.strokeStyle='#80b9d1';
 if(!inner){fxCtx.globalAlpha=preview?.012:.018;fxCtx.fill();}
 fxCtx.setLineDash(inner?DEFENSE_DETECTION_DASH:DEFENSE_SOLID_DASH);
 fxCtx.globalAlpha=inner?.12:preview?.18:.24;fxCtx.lineWidth=1;fxCtx.stroke();fxCtx.restore();
}
function drawDefensiveAreas(){
 const assigned=defensiveAreaIndicator();drawDefensiveCircle(assigned);
 if(assigned&&assigned.detectionRadius<assigned.radius-.01)drawDefensiveCircle({anchor:assigned.anchor,radius:assigned.detectionRadius},false,true);
 const preview=defensivePlacementPreview();
 if(preview&&(!assigned||dist(assigned.anchor,preview.anchor)>.01))drawDefensiveCircle(preview,true);
}
function drawManualTargetOrder(){
 const s=state.squads?.[selected],o=s?.tacticalOrder;
 if(state.phase!=='combat'||!s?.alive||s.retired||!owns(s.id)||!o||net.pendingMoves.has(s.id))return;
 const target=manualOrderTarget(s),point=target||o.destination;
 if(!point)return;
 // Confirmed orders only. No armed tactical modes or guest target prediction.
 fxCtx.save();fxCtx.strokeStyle=target?'#ef9186':'#e4bf83';fxCtx.globalAlpha=.65;fxCtx.lineWidth=1.4;
 fxCtx.beginPath();
 for(let i=0;i<=24;i++){
  const angle=i*Math.PI*2/24,p=project(point.x+Math.cos(angle)*.35,terrain(point.x,point.z)+.10,point.z+Math.sin(angle)*.35);
  if(i===0)fxCtx.moveTo(p.x,p.y);else fxCtx.lineTo(p.x,p.y);
 }
 fxCtx.closePath();fxCtx.stroke();fxCtx.restore();
}
function drawSelectedUnitCircle(){
 if(state.phase!=='combat'&&state.phase!=='showcase')return;
 for(const s of selectedCommandableSquads()){
 const centerY=terrain(s.x,s.z)-tileCompressionAt(Math.round(s.x),Math.round(s.z))+.075;
 const radius=.43,segments=36,color=s.type==='knight'?'#91b9b3':(colors[s.type]||'#b8e1d8');
 fxCtx.save();fxCtx.strokeStyle=color;fxCtx.fillStyle=color;
 fxCtx.beginPath();
 for(let j=0;j<=segments;j++){
  const angle=j*Math.PI*2/segments,p=project(s.x+Math.cos(angle)*radius,centerY,s.z+Math.sin(angle)*radius);
  if(j===0)fxCtx.moveTo(p.x,p.y);else fxCtx.lineTo(p.x,p.y);
 }
 fxCtx.closePath();fxCtx.globalAlpha=.055;fxCtx.fill();
 fxCtx.globalAlpha=.64;fxCtx.lineWidth=1.6;fxCtx.stroke();fxCtx.restore();
 }
}
// Perimeter of the ACTUAL damage tiles. Filled cells stay soft; the external
// outline is distinct but restrained so it does not overwhelm the hit footprint.
// The geometry is projected in the current camera, with no gameplay mutation.
const SKILL_AREA_OUTLINE_ALPHA=.38; // previously .72: readable without overpowering the battlefield
const SKILL_AREA_OUTLINE_WIDTH=1.35; // previously 1.9 screen pixels
function drawSkillAreaBoundary(tiles,color,alpha){
 if(!tiles.length||alpha<=0)return;
 fxCtx.save();fxCtx.beginPath();
 for(const edge of skillAreaBoundaryEdges(tiles)){
  const y=terrain(edge.x,edge.z)-tileCompressionAt(edge.x,edge.z)+.085;
  const a=project(edge.ax,y,edge.az),b=project(edge.bx,y,edge.bz);
  fxCtx.moveTo(a.x,a.y);fxCtx.lineTo(b.x,b.y);
 }
 fxCtx.globalAlpha=alpha;fxCtx.strokeStyle=color;fxCtx.lineWidth=SKILL_AREA_OUTLINE_WIDTH;
 fxCtx.lineCap='round';fxCtx.lineJoin='round';fxCtx.stroke();fxCtx.restore();
}
function drawSkillAreaHighlights(){
 if(state.phase!=='combat')return;
 for(const area of state.skillAreas||[]){
  const age=state.time-area.at-SKILL_AREA_START;
  if(age<0||age>=SKILL_AREA_DURATION)continue;
  // Keep the footprint clear through the first half of the ripple; fade
  // only after the shock has traveled far enough to be read by other players.
  const fadeAge=Math.max(0,age-SKILL_AREA_HOLD_TIME);
  const fade=Math.pow(1-clamp(fadeAge/SKILL_AREA_FADE_TIME,0,1),1.35);
  const color=area.color||'#e4dab2',tiles=skillAreaTiles(area);
  for(const tile of tiles)tintGroundTile(tile.x,tile.z,color,.15*fade,0);
  drawSkillAreaBoundary(tiles,color,SKILL_AREA_OUTLINE_ALPHA*fade);
 }
}
function drawCrystalHealingZone(){
 if(state.phase!=='combat'||isTrainingGround())return;
 for(let z=CRYSTAL_TILE.z-CRYSTAL_HEAL_RADIUS;z<=CRYSTAL_TILE.z+CRYSTAL_HEAL_RADIUS;z++)
  for(let x=CRYSTAL_TILE.x-CRYSTAL_HEAL_RADIUS;x<=CRYSTAL_TILE.x+CRYSTAL_HEAL_RADIUS;x++)
   if(!blocked(x,z)&&inCrystalHealZone({x,z}))tintGroundTile(x,z,'#a1edca',.055,.10);
}
// Estimate the next approach from CURRENT public AI intent. On guests the
// compact wire packet contains only two route nodes, so reconstruct the rest
// with the same grid pathfinder. Do not imply an intent when already engaged.
function enemyPreviewRoute(e){
 if(e.hp<=0)return [];
 // Passive training dummies have no intent. Never draw a fake route to
 // the crystal, which does not exist in Training Ground.
 if(isTrainingGround())return (e.trainingPatrol||state.trainingEnemyAttacks)?(e.route||[]).slice(0,6):[];
 const nearby=state.squads.filter(s=>s.alive&&!s.retired&&dist(s,e)<2.5)
  .sort((a,b)=>dist(a,e)-dist(b,e));
 const target=nearby[0]||CRYSTAL_TILE;
 if(dist(e,target)<1.1)return [];
 const predicted=pf(e,{x:Math.round(target.x),z:Math.round(target.z)},undefined,undefined,'enemyPreview');
 const route=e.route?.length?e.route:predicted;
 // The host's next step wins if a target changed since prediction. Guests
 // can lengthen a valid prefix, without pretending a new command was issued.
 if(route.length<5&&predicted.length&&(!route.length||
    (route[0].x===predicted[0].x&&route[0].z===predicted[0].z)))return predicted.slice(0,6);
 return route.slice(0,6);
}
// Public threat-intent guides: visible against the blue terrain, but still
// noticeably softer than selection feedback. Cap overlaps on large waves.
function drawEnemyPaths(scale){
 if(state.phase!=='combat')return;
 const seen=new Set();let drawn=0;
 const approaching=state.enemies.filter(e=>e.hp>0)
  .sort((a,b)=>dist(a,CRYSTAL_TILE)-dist(b,CRYSTAL_TILE));
 for(const e of approaching){
  if(drawn>=10)break;
  const route=enemyPreviewRoute(e),first=route[0];if(!first)continue;
  const key=`${Math.round(e.x)},${Math.round(e.z)}:${first.x},${first.z}`;
  if(seen.has(key))continue;
  seen.add(key);drawn++;
  fxCtx.save();fxCtx.globalAlpha=.21;fxCtx.strokeStyle='#f0a69f';
  fxCtx.lineWidth=1.05+.8*scale;fxCtx.lineCap='round';fxCtx.lineJoin='round';
  fxCtx.setLineDash([5.5*scale,6*scale]);fxCtx.lineDashOffset=0;
  const begin=project(e.x,terrain(e.x,e.z)+.16,e.z);
  fxCtx.beginPath();fxCtx.moveTo(begin.x,begin.y);
  for(const tile of route){
   const pt=project(tile.x,terrain(tile.x,tile.z)+.16,tile.z);
   fxCtx.lineTo(pt.x,pt.y);
  }
  fxCtx.stroke();fxCtx.restore();
 }
}
// Player-only routes and their final tiles. Deliberately faint, with a slow 5px/s
// dash drift; there is no high-contrast pulse or moving beacon at the endpoint.
// Guest snapshots contain only two route waypoints; local intended endpoints fill the gap.
function drawOwnedPaths(scale){
 if(state.phase!=='combat')return;
 for(const s of state.squads){
  if(!shouldDrawOwnedPath(s))continue;
  let route=s.route||[];
  const intended=localMoveTargets.get(s.id);
  if(intended&&dist(s,intended)<.23){localMoveTargets.delete(s.id);if(!route.length)continue}
  else if(net.mode==='guest'&&intended){
   const rest=pf(s,intended,undefined,undefined,'guestIntendedPreview');
   if(rest.length)route=rest;
  }
  if(!route.length)continue;
  const color=s.type==='knight'?'#91b9b3':(colors[s.type]||'#a7d8cb');
  const destination=route[route.length-1];
  if(isSquadSelected(s.id))tintGroundTile(destination.x,destination.z,color,.10,.16);
  fxCtx.save();fxCtx.globalAlpha=.13;fxCtx.strokeStyle=color;
  fxCtx.lineWidth=.8+.8*scale;fxCtx.lineCap='round';fxCtx.lineJoin='round';
  fxCtx.setLineDash([4.5*scale,7*scale]);
  fxCtx.lineDashOffset=-performance.now()*.005*scale;
  const start=project(s.x,terrain(s.x,s.z)+.14,s.z);
  fxCtx.beginPath();fxCtx.moveTo(start.x,start.y);
  for(const tile of route){const pt=project(tile.x,terrain(tile.x,tile.z)+.14,tile.z);fxCtx.lineTo(pt.x,pt.y)}
  fxCtx.stroke();fxCtx.restore();
 }
}
// Only the LOCAL owner's formations show numbered slot badges. Other owners
// keep their full 3D soldiers and banners; just their noisy HUD labels become
// small colored dots. This also applies to simulated AI-controlled allies.
function fieldIndicator(s,viewer=net.slot){
 return s.owner===viewer?{kind:'label',text:fieldSlotLabel(s)}:
  {kind:'dot',color:ALLY_COLORS[s.owner%ALLY_COLORS.length]};
}
// Local badges show persistent control membership; other owners keep team dots.
function drawFieldSlotLabels(scale){
 if(state.phase!=='combat')return;
 for(const s of state.squads){
  if(!s.alive||s.retired)continue;
  const marker=fieldIndicator(s);if(marker.kind==='label'&&!marker.text)continue;
  const color=s.type==='knight'?'#91b9b3':(colors[s.type]||'#a7d8cb');
  const anchorY=terrain(s.x,s.z)+(s.archetype==='regiment'?1.98:1.66);
  const at=project(s.x,anchorY,s.z);
  fxCtx.save();
  if(marker.kind==='dot'){
   const radius=Math.max(4.3,5.3*scale);
   fxCtx.beginPath();fxCtx.arc(at.x,at.y,radius,0,Math.PI*2);
   fxCtx.fillStyle=marker.color;fxCtx.globalAlpha=.9;fxCtx.fill();
   fxCtx.strokeStyle='#142430';fxCtx.lineWidth=1.6;fxCtx.globalAlpha=.9;fxCtx.stroke();
   fxCtx.restore();continue;
  }
  const label=marker.text,font=Math.max(10,Math.round(11.5*scale));
  fxCtx.font=`800 ${font}px system-ui, sans-serif`;
  fxCtx.textAlign='center';fxCtx.textBaseline='middle';
  const width=Math.ceil(fxCtx.measureText(label).width)+11,height=font+6;
  fxCtx.globalAlpha=s.owner===net.slot?.95:.78;
  fxCtx.fillStyle='#152536';fxCtx.strokeStyle=color;fxCtx.lineWidth=1.3;
  fxCtx.beginPath();fxCtx.roundRect(at.x-width/2,at.y-height/2,width,height,4);fxCtx.fill();fxCtx.stroke();
  fxCtx.fillStyle='#f5ede0';fxCtx.fillText(label,at.x,at.y+.2);
  fxCtx.restore();
 }
}
// v4.18: timed, viewport-local skill art. All events are stamped with the
// authoritative skill time, so guest presentation mirrors the host without
// extra attack packets or mutation of the gameplay terrain.
function renderSkillTimelineFx(){
 const scale=Math.min(1.2,Math.max(.55,canvas.clientWidth/1150));
 for(const e of state.terrainImpacts||[]){
  const age=state.time-e.at;
  if(age<0||age>=SKILL_RIPPLE_START)continue;
  const {x:cx,z:cz}=impactOrigin(e),y=terrain(cx,cz),center=project(cx,y+.45,cz);
  fxCtx.save();fxCtx.lineCap='round';fxCtx.lineJoin='round';
  if(age<SKILL_FLASH_DURATION){
   // Brief upward impact flash, tapering rapidly before the attack stroke.
   const p=age/SKILL_FLASH_DURATION;
   fxCtx.globalAlpha=(1-p)*.85;
   for(let i=-1;i<=1;i++){
    const x0=cx+i*.15;
    const a=project(x0,y+.17+1.0*p,cz),b=project(x0,y+.76+1.35*p,cz);
    fxCtx.beginPath();fxCtx.moveTo(a.x,a.y);fxCtx.lineTo(b.x,b.y);
    fxCtx.lineWidth=(i===0?4.2:2.0)*scale;fxCtx.strokeStyle=i===0?'#fff7d7':'#bff6ec';fxCtx.stroke();
   }
  }
  const u=(age-SKILL_FLASH_DURATION)/SKILL_SLASH_DURATION;
  if(u>=0&&u<=1){
   fxCtx.globalAlpha=Math.min(1,(1-u)*2.8)*.94;
   if(e.kind==='lane'){
    // The blade SWEEPS horizontally left to right across the three tiles
    // immediately ahead, NOT outward along a forward thrust lane.
    const cells=wideSlashSweepCells(cx,cz,e.heading);
    const lo=clamp(u-.30,0,1),hi=clamp(u+.27,0,1);
    for(let pass=0;pass<2;pass++){
     fxCtx.beginPath();
     for(let j=0;j<=16;j++){
      const t=lo+(hi-lo)*j/16;
      const traverse=t*2,idx=Math.min(1,Math.floor(traverse));
      const frac=traverse-idx,from=cells[idx],to=cells[idx+1];
      const x=from.x+(to.x-from.x)*frac,z=from.z+(to.z-from.z)*frac;
      const pt=project(x,y+.78+Math.sin(t*Math.PI)*.36+pass*.035,z);
      if(j===0)fxCtx.moveTo(pt.x,pt.y);else fxCtx.lineTo(pt.x,pt.y);
     }
     fxCtx.lineWidth=(pass===0?5.2:2.1)*scale;
     fxCtx.strokeStyle=pass===0?'#fff5d9':'#ffae8f';fxCtx.stroke();
    }
   }else if(e.kind==='sweep'){
    // Stroke moves from the caster's LEFT to RIGHT, independent of camera yaw.
    const rx=Math.cos(e.heading),rz=-Math.sin(e.heading),reach=Math.min(2.15,Math.max(1,e.radius));
    const start=project(cx-rx*reach,y+.73,cz-rz*reach);
    const mid=project(cx,y+1.65,cz);
    const end=project(cx+rx*reach,y+.73,cz+rz*reach);
    const bez=t=>({x:(1-t)*(1-t)*start.x+2*(1-t)*t*mid.x+t*t*end.x,
      y:(1-t)*(1-t)*start.y+2*(1-t)*t*mid.y+t*t*end.y});
    const lo=clamp(u-.28,0,1),hi=clamp(u+.30,0,1);
    for(let pass=0;pass<2;pass++){
     fxCtx.beginPath();
     for(let j=0;j<=14;j++){
      const pt=bez(lo+(hi-lo)*j/14);
      if(j===0)fxCtx.moveTo(pt.x,pt.y+pass*3*scale);
      else fxCtx.lineTo(pt.x,pt.y+pass*3*scale);
     }
     fxCtx.lineWidth=(pass===0?5.7:2.2)*scale;
     fxCtx.strokeStyle=pass===0?'#fff5d9':'#ffae8f';fxCtx.stroke();
    }
   }else{
    // Circular and 3x3 skills retain a short, luminous action cue.
    const r=.55+u*.95,points=25;
    fxCtx.beginPath();
    for(let j=0;j<=points;j++){
     const theta=2*Math.PI*j/points;
     const pt=project(cx+Math.cos(theta)*r,y+.36+u*.26,cz+Math.sin(theta)*r);
     if(j===0)fxCtx.moveTo(pt.x,pt.y);else fxCtx.lineTo(pt.x,pt.y);
    }
    fxCtx.strokeStyle='#fff0d6';fxCtx.lineWidth=3.4*scale;fxCtx.stroke();
   }
  }
  fxCtx.restore();
 }
}
function drawBattlefieldControlCues(scale){
 if(state.phase!=='combat')return;
 for(const enemy of state.enemies){
  if(enemy.hp<=0||(!enemy.branSlowed&&!enemy.intimidated))continue;
  const p=project(enemy.x,terrain(enemy.x,enemy.z)+.11,enemy.z);
  fxCtx.save();fxCtx.globalAlpha=.55;fxCtx.strokeStyle=enemy.branSlowed?'#93e5ff':'#d8b0ff';
  fxCtx.lineWidth=1.5*scale;fxCtx.beginPath();fxCtx.arc(p.x,p.y,13*scale,0,Math.PI*2);fxCtx.stroke();fxCtx.restore();
 }
}
function focusGroundPoint(x,z){
 return project(x,terrain(x,z)+.079,z);
}
function drawFocusGroundSector(s,radius,heading,color){
 if(!Number.isFinite(radius))return;
 const cone=heading!==null,steps=cone?16:64;
 fxCtx.save();fxCtx.beginPath();
 if(cone){const origin=focusGroundPoint(s.x,s.z);fxCtx.moveTo(origin.x,origin.y);}
 for(let i=0;i<=steps;i++){
  const angle=cone?heading+(i/steps-.5)*(Math.PI/2):0;
  const dx=cone?Math.sin(angle):DEFENSIVE_CIRCLE_SAMPLES[i].x;
  const dz=cone?Math.cos(angle):DEFENSIVE_CIRCLE_SAMPLES[i].z;
  const p=focusGroundPoint(s.x+dx*radius,s.z+dz*radius);
  if(i===0&&!cone)fxCtx.moveTo(p.x,p.y);else fxCtx.lineTo(p.x,p.y);
 }
 fxCtx.closePath();fxCtx.fillStyle=color;fxCtx.strokeStyle=color;
 fxCtx.globalAlpha=.23;fxCtx.fill();fxCtx.globalAlpha=.82;fxCtx.lineWidth=1.4;fxCtx.stroke();fxCtx.restore();
}
function drawFocusSlashPreview(s,heading){
 const cells=wideSlashSweepCells(s.x,s.z,heading);
 for(const {x,z} of cells)if(!blocked(x,z))tintGroundTile(x,z,'#a4e5d7',.31,.93);
 const middle=cells[1];
 const from=focusGroundPoint(s.x,s.z),to=focusGroundPoint(middle.x,middle.z);
 const length=Math.hypot(to.x-from.x,to.y-from.y)||1;
 const dx=(to.x-from.x)/length,dz=(to.y-from.y)/length;
 const x=to.x-dx*4,z=to.y-dz*4;
 fxCtx.save();fxCtx.strokeStyle='#e6fff8';fxCtx.lineWidth=1.8;fxCtx.beginPath();
 fxCtx.moveTo(from.x+dx*7,from.y+dz*7);fxCtx.lineTo(x,z);
 fxCtx.moveTo(x-dx*9-dz*4,z-dz*9+dx*4);fxCtx.lineTo(x,z);
 fxCtx.lineTo(x-dx*9+dz*4,z-dz*9-dx*4);
 fxCtx.stroke();fxCtx.restore();
}
function drawHeroFocusAim(){
 const session=viewerFocusSession();
 if(session?.profile!=='touch'||state.paused)return;
 const s=session.squad,target=lockedFocusTarget(s,session);
 if(target){
  const tile=project(target.x,terrain(target.x,target.z)+.12,target.z);
  fxCtx.save();fxCtx.strokeStyle='#f3d098';fxCtx.lineWidth=2;
  fxCtx.beginPath();fxCtx.ellipse(tile.x,tile.y,17,10,0,0,Math.PI*2);fxCtx.stroke();fxCtx.restore();
 }
 const attack=focusView.attackDrag,skill=focusView.skillDrag;
 if(Number.isFinite(attack?.heading))drawFocusGroundSector(s,s.range,attack.heading,'#f3d098');
 if(!skill||skill.cancelled)return;
 if(skill.which===0)drawFocusSlashPreview(s,acquireFocusSlash(s,session,skill.heading??session.attackHeading).heading);
 else drawFocusGroundSector(s,LONE_RADIAL_SKILL_RADIUS[skill.which],null,'#a4e5d7');
}
// One transient 2D stroke per confirmed swing, following the posed blade tip.
function drawWhirlwindSwordTrail(scale){
 const timing=PHASE2_SKILL_TIMINGS[1],trailDuration=.145;
 for(const s of state.squads){
  const cast=s.skillCast||s.loneCastPose;
  if(!s.alive||s.retired||cast?.which!==1||!cast.firstHit)continue;
  const age=cast.elapsed-timing.windup-(cast.secondHit?timing.bonusDelay:0);
  if(age<0||age>=trailDuration)continue;
  const pose=loneCastFigurePose(cast,cast.extraSpin);
  const attachment=swordAttachment(null,true);
  const point=poseSwordPoint(attachment.x,SWORD_GRIP_ANCHOR,attachment.z,pose);
  const yaw=cast.heading+pose.turn;
  const origin=localOff(point.x,point.y*pose.height*Math.sin(pose.pitch)+point.z*Math.cos(pose.pitch),yaw);
  const intrinsicY=REFINED_SWORD_TIP*pose.height;
  const rotatedTip=localOff(-intrinsicY*Math.sin(pose.weaponRoll),intrinsicY*Math.cos(pose.weaponRoll)*Math.sin(pose.pitch),yaw+pose.weaponYaw);
  const offset=formationMemberOffset(s,formationLayout(s).hero,5,true);
  const tipX=offset.x+(origin.x+rotatedTip.x)*1.22,tipZ=offset.z+(origin.z+rotatedTip.z)*1.22;
  const radius=Math.hypot(tipX,tipZ),heading=Math.atan2(tipX,tipZ);
  const tipHeight=(point.y*pose.height+intrinsicY*Math.cos(pose.weaponRoll))*Math.cos(pose.pitch)-point.z*Math.sin(pose.pitch);
  const y=terrain(s.x,s.z)-.85*tileCompressionAt(Math.round(s.x+offset.x),Math.round(s.z+offset.z),state.time)+tipHeight*1.22+
   turnHopHeight(s,4,true)*(1-pose.plant)+Math.sin(state.time*2+walkingVisual(s).phase+5.5)*.004*(1-pose.plant);
  const arc=1.17+Math.min(.46,age*4);
  fxCtx.save();fxCtx.beginPath();
  for(let i=0;i<=7;i++){
   const angle=heading-(1-i/7)*arc;
   const p=project(s.x+Math.sin(angle)*radius,y,s.z+Math.cos(angle)*radius);
   if(i===0)fxCtx.moveTo(p.x,p.y);else fxCtx.lineTo(p.x,p.y);
  }
  fxCtx.strokeStyle=cast.secondHit?'#fff1d1':'#ffdd9d';
  fxCtx.lineWidth=Math.max(1.7,2.8*scale);fxCtx.lineCap='round';
  fxCtx.globalAlpha=.79*(1-age/trailDuration);
  fxCtx.stroke();fxCtx.restore();
 }
}
function renderVectorFX(){
 const {w,h}=playableView;fxCtx.clearRect(0,0,w,h);
 const sunX=w*.93,sunY=h*.09,sunR=Math.max(w,h)*.48;
 const glow=fxCtx.createRadialGradient(sunX,sunY,0,sunX,sunY,sunR);
 glow.addColorStop(0,'rgba(255,247,214,.14)');
 glow.addColorStop(.18,'rgba(255,246,218,.08)');
 glow.addColorStop(.45,'rgba(255,245,220,.03)');
 glow.addColorStop(1,'rgba(255,245,220,0)');
 fxCtx.fillStyle=glow;fxCtx.fillRect(0,0,w,h);
 const wash=fxCtx.createLinearGradient(w,h*0.05,w*0.55,h*0.42);
 wash.addColorStop(0,'rgba(255,247,223,.035)');
 wash.addColorStop(1,'rgba(255,247,223,0)');
 fxCtx.fillStyle=wash;fxCtx.fillRect(0,0,w,h);
 const scale=Math.min(1.2,Math.max(.55,w/1150));
 drawCrystalHealingZone();
 drawSkillAreaHighlights();
 drawBattlefieldControlCues(scale);
 drawEnemyPaths(scale);
 drawOwnedPaths(scale);
 drawDefensiveAreas();
 drawSelectedUnitCircle();
 drawManualTargetOrder();
 drawHeroFocusAim();
 renderSkillTimelineFx();
 drawWhirlwindSwordTrail(scale);
 for(const f of state.strikes||[]){
  const src=project(f.x,terrain(f.x,f.z)+.67,f.z),dst=project(f.tx,terrain(f.tx,f.tz)+.63,f.tz);
  const age=1-f.life/f.max,alpha=Math.min(1,Math.max(0,f.life/f.max*2.3));
  fxCtx.save();fxCtx.globalAlpha=alpha;fxCtx.lineCap='round';fxCtx.lineJoin='round';
  if(f.kind==='slash'){
   const x=dst.x,y=dst.y;
   fxCtx.beginPath();fxCtx.moveTo(x-33*scale,y+13*scale);fxCtx.quadraticCurveTo(x-4*scale,y-31*scale,x+30*scale,y-8*scale);
   fxCtx.lineWidth=5*scale;fxCtx.strokeStyle='#fff6df';fxCtx.stroke();
   fxCtx.beginPath();fxCtx.moveTo(x-28*scale,y+13*scale);fxCtx.quadraticCurveTo(x-3*scale,y-24*scale,x+27*scale,y-5*scale);
   fxCtx.lineWidth=2*scale;fxCtx.strokeStyle='#efac8a';fxCtx.stroke();
  }else if(f.kind==='stab'){
   let dx=dst.x-src.x,dy=dst.y-src.y,mag=Math.hypot(dx,dy)||1;let ux=dx/mag,uy=dy/mag;
   const start={x:src.x+ux*8*scale,y:src.y+uy*8*scale},end={x:src.x+ux*Math.min(mag,58*scale),y:src.y+uy*Math.min(mag,58*scale)};
   fxCtx.beginPath();fxCtx.moveTo(start.x,start.y);fxCtx.lineTo(end.x,end.y);fxCtx.strokeStyle='#fdf0d8';fxCtx.lineWidth=5*scale;fxCtx.stroke();
   fxCtx.beginPath();fxCtx.moveTo(start.x-uy*5*scale,start.y+ux*5*scale);fxCtx.lineTo(end.x,end.y);
   fxCtx.strokeStyle='#a7e4d7';fxCtx.lineWidth=2*scale;fxCtx.stroke();
  }else if(f.kind==='bow'||f.kind==='piercing'){
   // The arrow is genuinely projected along an elevated world-space parabola.
   const arrow=bowArcPoint(f,age),before=bowArcPoint(f,Math.max(0,age-.018)),after=bowArcPoint(f,Math.min(1,age+.018));
   const pos=project(arrow.x,arrow.y,arrow.z),a=project(before.x,before.y,before.z),b=project(after.x,after.y,after.z);
   let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
   fxCtx.beginPath();fxCtx.moveTo(pos.x-ux*20*scale,pos.y-uy*20*scale);fxCtx.lineTo(pos.x+ux*10*scale,pos.y+uy*10*scale);
   fxCtx.strokeStyle='#fff3ce';fxCtx.lineWidth=2.7*scale;fxCtx.stroke();
   fxCtx.beginPath();fxCtx.moveTo(pos.x+ux*11*scale,pos.y+uy*11*scale);
   fxCtx.lineTo(pos.x-ux*2*scale-uy*4*scale,pos.y-uy*2*scale+ux*4*scale);
   fxCtx.lineTo(pos.x-ux*2*scale+uy*4*scale,pos.y-uy*2*scale-ux*4*scale);
   fxCtx.closePath();fxCtx.fillStyle='#eebd78';fxCtx.fill();
  }else if(f.kind==='inspired'){
   // Compact five-tile footprint: center and four cardinal neighbors.
   for(const [ox,oz] of [[0,0],[0,-1],[1,0],[0,1],[-1,0]]){
    const tile=project(Math.round(f.tx)+ox,terrain(Math.round(f.tx)+ox,Math.round(f.tz)+oz)+.08,Math.round(f.tz)+oz);
    const size=5.5*scale*(1+.4*age);
    fxCtx.beginPath();fxCtx.arc(tile.x,tile.y,size,0,Math.PI*2);
    fxCtx.strokeStyle='#ffd6a0';fxCtx.lineWidth=2.4*scale;fxCtx.stroke();
   }
  }else if(f.kind==='coord'){
   fxCtx.setLineDash([3*scale,5*scale]);fxCtx.beginPath();fxCtx.moveTo(src.x,src.y);fxCtx.lineTo(dst.x,dst.y);
   fxCtx.strokeStyle='#a7e4d7';fxCtx.lineWidth=1.6*scale;fxCtx.stroke();fxCtx.setLineDash([]);
  }else if(f.kind==='heal'){
   const x=dst.x,y=dst.y,r=(7+age*13)*scale;
   fxCtx.strokeStyle='#e2fff0';fxCtx.lineWidth=3*scale;
   fxCtx.beginPath();fxCtx.moveTo(x-r,y);fxCtx.lineTo(x+r,y);fxCtx.moveTo(x,y-r);fxCtx.lineTo(x,y+r);fxCtx.stroke();
  }
  fxCtx.restore();
 }
 drawFieldSlotLabels(scale);
}
const ordinaryTerrainFrame={tiles:0,instances:0,capacity:0,receiverInstances:0,matrixWrites:0};
let lastShadowCasterCount=0;
function activeTerrainMode(){
 return benchmarkRun?.terrainMode??(terrainBatchingEnabled?'batched':'pooled');
}

function activeFigureSilhouetteMode(){
 return benchmarkRun?.figureSilhouetteMode??(figureSilhouetteInstancingEnabled?'instanced':'pooled');
}

// Performance Lab always owns its A/S renderer choice while a benchmark runs.
// Outside the Lab, each client uses its own reversible production policy.
function activeSphereMode(){
 if(!benchmarkRun)return selectiveShadowReceiversEnabled?'fast':'full';
 return benchmarkRun.sphereMode??(benchmarkRun.renderVariant===BENCHMARK_SELECTIVE_RECEIVERS?'fast':'full');
}
function activeShadowMeshVariant(){
 if(!shadowsEnabled)return null;
 if(!benchmarkRun)return selectiveShadowReceiversEnabled?BENCHMARK_SELECTIVE_RECEIVERS:null;
 const variant=benchmarkRun.renderVariant;
 if(variant==='receiver-overlays-off'||variant==='figure-sphere-casters-off')return variant;
 return (benchmarkRun.sphereReceivers??(activeSphereMode()==='fast'?'selective':'full'))==='selective'?
  BENCHMARK_SELECTIVE_RECEIVERS:null;
}
function applyBenchmarkShadowMeshVariant(variant){
 const suppressCasters=variant==='figure-sphere-casters-off';
 const figuresOnly=suppressCasters||variant===BENCHMARK_SELECTIVE_RECEIVERS;
 for(const [key,pool] of figuresOnly?paintedSpherePools:dynamicPools){
  const used=usedPools.get(key)||0;
  for(let i=0;i<used;i++){
   const mesh=pool[i];
   if(!mesh.visible)continue;
   if(suppressCasters)mesh.castShadow=false;
   else if(mesh.userData.shadowReceiver)mesh.userData.shadowReceiver.visible=false;
  }
 }
}
function submitBattlefieldScene(){
 if(outlineRestorePending||renderer.getRenderTarget()===selectedOutlineMaskTarget){
  framePhase='renderer-state';
  throw Error('The battlefield render target was not restored.');
 }
 framePhase='main-scene';
 renderer.render(scene,camera);
 if(net.frameRecovery)framePresentationPassed('main-scene');
}
function submitCanvasEffects(){
 framePhase='canvas-effects';
 if(state.phase==='showcase'){
  fxCtx.clearRect(0,0,playableView.w,playableView.h);
  drawSelectedUnitCircle();
 }else renderVectorFX();
 if(net.frameRecovery)framePresentationPassed('canvas-effects');
}
function render(capture=null){
 if(state.phase!=='showcase')presentGameplayAppearance();
 const sceneStarted=capture?performance.now():0;
 walkVisualFrame++;
 beginBannerFrame();
 // Count total actual passes including shadows and the selected outline.
 renderer.info.autoReset=false;renderer.info.reset();
 const resizeStarted=capture?performance.now():0;
 resize();
 if(capture)capture.add('renderResizeAndCamera',performance.now()-resizeStarted);
 const shadowMeshVariant=activeShadowMeshVariant();
 updateTerrainOcclusion();resetSelectedOutline();startDraw(activeSphereMode()==='fast',activeFigureSilhouetteMode()==='instanced');drawTerrain(shadowMeshVariant);
 const outlined=state.squads.find(s=>s.id===selected&&s.alive&&!s.retired&&owns(s.id));
 if(outlined)selectedOutlineColor=colors[outlined.type]||'#a9e7f1';
 const pieces=[...state.enemies.map(e=>({d:e.x+e.z,e,type:'enemy'})),...state.squads.map(s=>({d:s.x+s.z,e:s,type:'squad'}))];
 for(const p of pieces){p.type==='squad'?drawSquad(p.e,state.time):drawEnemy(p.e,state.time)}
 finishBannerFrame();
 if(capture){capture.stat('animatedBannerCloths',bannerUploads);capture.stat('appearanceBannerCpuMs',bannerCpuMs);}
 for(const cache of WALK_VISUAL_CACHES)for(const [id,v] of cache)if(v.frame!==walkVisualFrame)cache.delete(id);
 for(const e of state.effects){let [x,,z]=world(e.x,0,e.z),r=e.size*(1-e.life/e.max+.45);draw(cone,x,terrain(e.x,e.z)+.05,z,r,.09,r,e.c)}
 const sphereInstances=finishDraw();
 if(shadowMeshVariant){
  const variantStarted=capture?performance.now():0;
  applyBenchmarkShadowMeshVariant(shadowMeshVariant);
  if(capture)capture.add('diagnosticMeshPolicy',performance.now()-variantStarted);
 }
 const sphereInstanceCasters=shadowsEnabled?sphereInstances:0;
 lastShadowCasterCount=sphereInstanceCasters+(shadowsEnabled?figureSilhouetteFrame.instances:0);
 if(shadowsEnabled)for(const [key,pool] of dynamicPools){const used=usedPools.get(key)||0;
  for(let i=0;i<used;i++)if(pool[i].castShadow)lastShadowCasterCount++;
 }
 if(net.frameRecovery)framePresentationPassed('scene-preparation');
 if(!capture){
  submitBattlefieldScene();renderSelectedOutline();submitCanvasEffects();return;
 }
 capture.add('scenePreparation',performance.now()-sceneStarted);
 capture.countShadowMeshes(sphereInstanceCasters,ordinaryTerrainFrame.receiverInstances,figureSilhouetteBatches.values());
 capture.stat('activeFigureSilhouetteInstances',figureSilhouetteFrame.instances);
 capture.stat('activeFigureSilhouetteBatches',figureSilhouetteFrame.batches);
 capture.stat('figureSilhouetteInstanceCapacity',figureSilhouetteFrame.capacity);
 capture.stat('figureSilhouetteMatrixWrites',figureSilhouetteFrame.instances);
 capture.stat('figureSilhouetteColorWrites',figureSilhouetteFrame.instances);
 capture.stat('figureSilhouetteUploadBytes',figureSilhouetteFrame.uploadBytes);
 capture.stat('ordinaryTerrainTiles',ordinaryTerrainFrame.tiles);
 capture.stat('activeTerrainInstances',ordinaryTerrainFrame.instances);
 capture.stat('activeTerrainReceiverInstances',ordinaryTerrainFrame.receiverInstances);
 capture.stat('terrainInstanceCapacity',ordinaryTerrainFrame.capacity);
 capture.stat('terrainMatrixWrites',ordinaryTerrainFrame.matrixWrites);
 capture.stat('activeFigureSphereInstances',sphereInstances);
 capture.stat('figureSphereInstanceCapacity',figureSphereInstanceCapacity);
 capture.shadowDraws=0;capture.shadowTimings=0;
 const now=performance.now();
 capture.gpu.begin(now);
 try{
  const threeStarted=performance.now();
  submitBattlefieldScene();
  capture.add('threeSubmission',performance.now()-threeStarted);
  const sceneCalls=renderer.info.render.calls;
  if(capture.shadowPassHook){
   capture.stat('shadowMapCalls',capture.shadowDraws);
   capture.stat('mainSceneCallsIncludingReceivers',sceneCalls-capture.shadowDraws);
   capture.add('shadowMapSubmission',capture.shadowTimings);
  }
  const hasOutline=selectedOutlineParts>0,outlineStarted=performance.now();
  renderSelectedOutline(capture);
  capture.add('outlinePass',performance.now()-outlineStarted);
  if(!hasOutline){capture.stat('outlineMaskCalls',0);capture.stat('outlineCompositeCalls',0);}
 }finally{capture.gpu.end();}
 const fxStarted=performance.now();
 submitCanvasEffects();
 capture.add('canvasFx',performance.now()-fxStarted);
 const info=renderer.info;
 capture.stat('calls',info.render.calls);capture.stat('triangles',info.render.triangles);
 capture.stat('lines',info.render.lines);capture.stat('points',info.render.points);
 capture.stat('geometries',info.memory.geometries);capture.stat('textures',info.memory.textures);
}
// -------- Unified PC / touch command bar --------
// Portraits show the same simple faceless ceramic hero as the battlefield.
const ceramicPortrait='<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M8 43L12 28Q22 23 32 28L36 43Z" fill="#e8ddce"/><ellipse cx="22" cy="27" rx="10" ry="13" fill="#eee5d9"/><path d="M13 18Q13 5 22 5Q32 5 32 18Z" fill="#f7f0e6" stroke="#d9cbbc" stroke-width="1"/><ellipse cx="22" cy="19" rx="16" ry="4.6" fill="#e9ded0" stroke="#d7c7b6" stroke-width="1"/><path d="M22 7V17" stroke="#d3c6b4" stroke-width="1.5"/><path d="M36 40V24" stroke="#ede8da" stroke-width="2.5"/><path d="M31 27H40" stroke="#d5c5ab" stroke-width="2.5"/></svg>';
const portraits={vanguard:ceramicPortrait,lancer:ceramicPortrait,archer:ceramicPortrait,healer:ceramicPortrait};

const COLOR_ARCHETYPES=['regiment','hero','lone'];
const COLOR_TARGETS={
 regiment:['regiment'],hero:['hero'],lone:['lone'],
 everyone:COLOR_ARCHETYPES,'except-lone':['regiment','hero']
};
const MATERIAL_GROUPS={
 uniform:{label:'Uniform',reference:'#a3a090',presets:{
  'Light neutral':'#dfd8cc','Muted neutral':'#818278',Ivory:'#e7e0cf','Warm beige':'#bca58d',
  'Stone grey':'#a3a099','Muted olive':'#777d60',Slate:'#647382',Charcoal:'#4e5053'
 }},
 head:{label:'Head, helmet and mitts',reference:'#ddd4c7',presets:{
  Porcelain:'#ddd4c7','Warm stone':'#b69e8a','Cool stone':'#a6aab2'
 }},
 helmet:{label:'Helmet override',reference:'#e2d8c9',presets:{Porcelain:'#e2d8c9','Warm stone':'#b69e8a','Cool stone':'#a6aab2'}},
 mitts:{label:'Mitts override',reference:'#ddd4c7',presets:{Porcelain:'#ddd4c7','Warm stone':'#b69e8a','Cool stone':'#a6aab2'}}
};
const MATERIAL_SHADES={main:null,dark:'darker',light:'lighter',exposed:'exposed'};
const SHADE_DEFAULTS={darker:14,lighter:12,exposed:0};
const COLOR_CHANNELS=['hue','saturation','lightness'];
const HEX_COLOR=/^#[0-9a-f]{6}$/i;
const MIXED_COLOR=Symbol('mixed');
const colorScratch=new THREE.Color(),hslScratch={h:0,s:0,l:0};

function colorHsl(hex){
 colorScratch.set(hex).getHSL(hslScratch,THREE.SRGBColorSpace);
 const precision=value=>Number(value.toFixed(6));
 return {hue:precision(hslScratch.h*360),saturation:precision(hslScratch.s*100),lightness:precision(hslScratch.l*100)};
}

function setHslColor(color,hsl,offset=0){
 return color.setHSL(hsl.hue/360,hsl.saturation/100,
  clamp(hsl.lightness+offset,0,100)/100,THREE.SRGBColorSpace);
}

function hslHex(hsl,offset=0){
 return '#'+setHslColor(colorScratch,hsl,offset).getHexString(THREE.SRGBColorSpace);
}

function colorGroupDefault(){
 return {hsl:null,darker:null,lighter:null,exposed:null};
}

function defaultColorSuite(){
 return Object.fromEntries(COLOR_ARCHETYPES.map(archetype=>[archetype,
  Object.fromEntries(Object.keys(MATERIAL_GROUPS).map(group=>[group,colorGroupDefault()]))]));
}

let colorSuite=defaultColorSuite();


function shadeOffset(config,shade){
 const key=MATERIAL_SHADES[shade];
 if(!key)return 0;
 const points=config[key]??(config.hsl?SHADE_DEFAULTS[key]:0);
 return key==='darker'?-points:points;
}

function groupShades(group){return group==='head'?['dark','main','light','exposed']:['dark','main','light'];}

function colorSlot(key,cloth){
 return {key,
  painted:new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,toneMapped:false}),
  matte:cloth?new THREE.MeshLambertMaterial({side:THREE.DoubleSide}):null
 };
}

function paintColorSlot(slot,hsl,offset){
 setHslColor(slot.painted.color,hsl,offset);
 slot.matte?.color.copy(slot.painted.color);
}

function makeColorPalette(archetype,group){
 const id='showcase-color-'+archetype+'-'+group+'-';
 const shades=groupShades(group),masterSlots={},originalSlots={};
 for(const shade of shades){
  masterSlots[shade]=null;
  originalSlots[shade]=new Map();
 }
 let config=colorGroupDefault();
 return {
  resolve(shade,authored){
   if(config.hsl){
    if(!masterSlots[shade]){
     masterSlots[shade]=colorSlot(id+shade,group==='uniform');
     paintColorSlot(masterSlots[shade],config.hsl,shadeOffset(config,shade));
    }
    return masterSlots[shade];
   }
   const offset=shadeOffset(config,shade);
   if(!offset)return authored;
   // Authored colors come from the fixed figure and team palettes. The key
   // never contains a picker value, so live edits reuse these materials too.
   const slots=originalSlots[shade];
   let entry=slots.get(authored);
   if(!entry){
    entry={slot:colorSlot(id+shade+'-original-'+authored,group==='uniform'),hsl:colorHsl(authored)};
    paintColorSlot(entry.slot,entry.hsl,offset);
    slots.set(authored,entry);
   }
   return entry.slot;
  },
  update(next){
   config=next;
   for(const shade of shades){
    const offset=shadeOffset(config,shade);
    if(config.hsl&&masterSlots[shade])paintColorSlot(masterSlots[shade],config.hsl,offset);
    for(const {slot,hsl} of originalSlots[shade].values())paintColorSlot(slot,hsl,offset);
   }
  },
  clear(){
   for(const shade of shades){
    disposeAppearanceSlot(masterSlots[shade]);masterSlots[shade]=null;
    for(const {slot} of originalSlots[shade].values())disposeAppearanceSlot(slot);
    originalSlots[shade].clear();
   }
  }
 };
}

const colorPalettes=Object.fromEntries(COLOR_ARCHETYPES.map(archetype=>[archetype,
 Object.fromEntries(Object.keys(MATERIAL_GROUPS).map(group=>[group,makeColorPalette(archetype,group)]))]));
const activeColorPalettes=Object.fromEntries(COLOR_ARCHETYPES.map(archetype=>[archetype,{}]));

function refreshColorGroup(archetype,group){
 const config=colorSuite[archetype][group],palette=colorPalettes[archetype][group];
 palette.update(config);
 activeColorPalettes[archetype][group]=config.hsl||groupShades(group).some(shade=>shadeOffset(config,shade))?palette:null;
}

function disposeAppearanceSlot(slot){
 slot?.painted.dispose();
 slot?.matte?.dispose();
}
function setRenderColorSuite(suite){
 colorSuite=suite;
 for(const archetype of COLOR_ARCHETYPES){
  for(const group of Object.keys(MATERIAL_GROUPS))refreshColorGroup(archetype,group);
 }
}

function exportColorSuite(suite=colorSuite){
 return Object.fromEntries(COLOR_ARCHETYPES.map(archetype=>[archetype,
  Object.fromEntries(Object.entries(suite[archetype]).map(([group,config])=>[
   group,exportTritone(config)
  ]))]));
}

function exportTritone(config){
 return {master:config.hsl?hslHex(config.hsl):null,...config,hsl:config.hsl?{...config.hsl}:null};
}

function parseColorSuite(data){
 const suite=defaultColorSuite();
 for(const archetype of COLOR_ARCHETYPES){
  for(const group of Object.keys(MATERIAL_GROUPS)){
   const entry=data?.[archetype]?.[group];
   if(entry===undefined&&(group==='helmet'||group==='mitts'))continue;
   suite[archetype][group]=parseTritone(entry,group==='head');
  }
 }
 return suite;
}

function parseTritone(entry,exposed=false){
 if(!entry||typeof entry!=='object')throw Error('The material settings are incomplete.');
 const config=colorGroupDefault();
 if(entry.master!==null){
  if(typeof entry.master!=='string'||!HEX_COLOR.test(entry.master))throw Error('Use six-digit HEX master colors.');
  const hsl=entry.hsl;
  if(!hsl||!COLOR_CHANNELS.every((key,index)=>Number.isFinite(hsl[key])&&hsl[key]>=0&&hsl[key]<=(index===0?360:100))){
   throw Error('A master color has invalid HSL values.');
  }
  config.hsl=Object.fromEntries(COLOR_CHANNELS.map(key=>[key,hsl[key]]));
  if(hslHex(config.hsl)!==entry.master.toLowerCase())throw Error('A master color does not match its HSL values.');
 }else if(entry.hsl!==null)throw Error('Original materials must have a null master and HSL value.');
 for(const key of exposed?['darker','lighter','exposed']:['darker','lighter']){
  const value=entry[key];
  if(value!==null&&(!Number.isInteger(value)||value<(key==='exposed'?-50:0)||value>50)){
   throw Error('A material shade offset is out of range.');
  }
  config[key]=value;
 }
 return config;
}


const WEAPON_FAMILIES={
 lance:{label:'Lance',regions:{handle:['Handle','#e0d3c0'],preTip:['Pre-tip','#e0d3c0'],tip:['Tip and spearhead','#f6efe2']}},
 sword:{label:'Sword',regions:{handle:['Handle and grip','#cdbba4'],guard:['Crossguard and pommel','#e8dac5'],blade:['Blade','#f4efe6']}},
 bow:{label:'Bow',regions:{body:['Bow body','#f1e5d3'],string:['String','#f8f0e4']}},
 staff:{label:'Staff',regions:{handle:['Handle and shaft','#e0d3c0'],fitting:['Orb fitting and ornaments','#e5d8c5'],orb:['Orb','#f4ece0']}},
 shield:{label:'Shield',regions:{outer:['Outer shield','#c7e5dd'],inner:['Inner shield','#628c91']}}
};
const WEAPON_BY_CLASS={lancer:'lance',vanguard:'sword',archer:'bow',healer:'staff',knight:'shield'};
const WEAPON_MODES=['original','global','legacy'];

function mapWeaponRegions(mapRegion){
 return Object.fromEntries(Object.entries(WEAPON_FAMILIES).map(([family,{regions}])=>[
  family,Object.fromEntries(Object.entries(regions).map(([key,definition])=>[key,mapRegion(family,key,definition)]))
 ]));
}

function defaultWeaponPalette(){return {mode:'global',colors:mapWeaponRegions(()=>null),legacy:null};}

let weaponPalette=defaultWeaponPalette();

function exportWeaponPalette(palette=weaponPalette){
 const {mode,colors,legacy}=palette;
 return {mode,colors:mapWeaponRegions((family,key)=>{
  const hsl=colors[family][key];
  return hsl?{hex:hslHex(hsl),hsl:{...hsl}}:null;
 }),legacy:legacy?Object.fromEntries(COLOR_ARCHETYPES.map(key=>[key,exportTritone(legacy[key])])):null};
}

function parseWeaponPalette(data){
 if(!data||!WEAPON_MODES.includes(data.mode))throw Error('The weapon palette mode is invalid.');
 const legacy=data.legacy===null?null:Object.fromEntries(COLOR_ARCHETYPES.map(key=>[key,parseTritone(data.legacy?.[key])]));
 if(data.mode==='legacy'&&!legacy)throw Error('The VIS-03 weapon palette is missing.');
 const colors=mapWeaponRegions((family,key)=>{
  const value=data.colors?.[family]?.[key];
  if(value===null)return null;
  const hsl=value?.hsl;
  if(typeof value?.hex!=='string'||!HEX_COLOR.test(value.hex)||
     !hsl||!COLOR_CHANNELS.every((channel,index)=>Number.isFinite(hsl[channel])&&hsl[channel]>=0&&hsl[channel]<=(index===0?360:100))){
   throw Error('A weapon region has an invalid color.');
  }
  const channels=Object.fromEntries(COLOR_CHANNELS.map(channel=>[channel,hsl[channel]]));
  if(hslHex(channels)!==value.hex.toLowerCase())throw Error('A weapon HEX color does not match its HSL values.');
  return channels;
 });
 return {mode:data.mode,colors,legacy};
}

function migrateVis03Weapons(materials){
 return {...defaultWeaponPalette(),mode:'legacy',legacy:Object.fromEntries(
  COLOR_ARCHETYPES.map(key=>[key,parseTritone(materials?.[key]?.weapons)]))};
}

const weaponSlots=mapWeaponRegions(()=>null);
const legacyWeaponSlots={};
const lanceShaftViews=[];
let coloredLanceShaft=null,productionLanceShaft=null;
const LANCE_REGIONS=['handle','preTip','tip'];
const LANCE_BOUNDARIES=[-.5,.15,.40,.5];

function weaponRegionView(geometry,regions){
 const attribute=geometry.getAttribute('color').setUsage(THREE.DynamicDrawUsage);
 return {attribute,shading:Float32Array.from(regions,(_,i)=>attribute.array[i*3]),regions};
}

function paintWeaponRegions(view,colors){
 const {attribute,shading,regions}=view;
 const values=attribute.array;
 for(let vertex=0;vertex<regions.length;vertex++){
  const color=colors[regions[vertex]],f=shading[vertex],i=vertex*3;
  values[i]=color.r*f;values[i+1]=color.g*f;values[i+2]=color.b*f;
 }
 attribute.needsUpdate=true;
}

function paintLanceGeometry(view){
 const authored=paintedVertexMaterial('#e0d3c0').color;
 const colors=LANCE_REGIONS.map(key=>weaponPalette.colors.lance[key]?weaponSlots.lance[key].painted.color:authored);
 paintWeaponRegions(view,colors);
}

function makeProductionLanceShaft(){
 // The original top and bottom faces are retained. Each side is split at
 // 65% and 90% of the local height. There are no internal end caps.
 const triangles=[],regionForVertex=[];
 for(let region=0;region<LANCE_REGIONS.length;region++){
  const sides=cube.tris.slice(4).map(triangle=>triangle.map(([[x,y,z],normal])=>[
   [x,LANCE_BOUNDARIES[region+(y>0?1:0)],z],normal
  ]));
  if(region===0)sides.push(...cube.tris.slice(2,4));
  if(region===2)sides.push(...cube.tris.slice(0,2));
  triangles.push(...sides);
  regionForVertex.push(...Array(sides.length*3).fill(region));
 }
 const shape=mesh(triangles);
 shape.appearanceEquipment=true;
 return {shape,regions:Uint8Array.from(regionForVertex)};
}
let lanceShaftRegions=null;
function lanceShaft(custom){
 if(!productionLanceShaft){
  const {shape,regions}=makeProductionLanceShaft();
  productionLanceShaft=shape;lanceShaftRegions=regions;
 }
 if(!custom)return productionLanceShaft;
 if(coloredLanceShaft)return coloredLanceShaft;
 const shape={...productionLanceShaft,id:productionLanceShaft.id+':palette'};
 shape.onPaintedGeometry=geometry=>{
  const view=weaponRegionView(geometry,lanceShaftRegions);
  lanceShaftViews.push(view);
  paintLanceGeometry(view);
 };
 return coloredLanceShaft=shape;
}

function resolveAppearanceWeapon(archetype,type,region,shade,authored){
 if(activeWeaponMode==='legacy')return legacyWeaponSlots[archetype]?.resolve(shade,authored)??authored;
 const family=WEAPON_BY_CLASS[type];
 return activeWeaponMode==='global'&&region&&weaponPalette.colors[family]?.[region]?weaponSlots[family][region]:authored;
}

let activeWeaponMode='original';
function setRenderWeaponPalette(next,original){
 weaponPalette=next;
 activeWeaponMode=original?'original':next.mode;
 for(const [family,{regions}] of Object.entries(WEAPON_FAMILIES)){
  for(const key of Object.keys(regions)){
   const hsl=next.colors[family][key];
   if(!hsl)continue;
   const slot=weaponSlots[family][key]??=colorSlot('showcase-weapon-'+family+'-'+key,false);
   paintColorSlot(slot,hsl,0);
  }
 }
 for(const key of COLOR_ARCHETYPES){
  if(next.legacy&&!legacyWeaponSlots[key])legacyWeaponSlots[key]=makeColorPalette(key,'legacy-weapons');
  legacyWeaponSlots[key]?.update(next.legacy?.[key]??colorGroupDefault());
 }
 for(const view of lanceShaftViews)paintLanceGeometry(view);
 refinedSwordMode=activeWeaponMode;
 updateSwordFacings();
}
function getColoredLanceShaft(){
 if(activeWeaponMode!=='global'||!LANCE_REGIONS.some(region=>weaponPalette.colors.lance[region]))return null;
 return lanceShaft(true);
}

// Figure-local units. Positive Y goes toward the pommel when the sword
// points down. The grip interval encloses the mitt in either attachment.
const SWORD_GRIP_ANCHOR=.625,REFINED_SWORD_TIP=-.584;
const SWORD_JOINS={guardBottom:-.109,guardTop:-.066,pommel:.099};
const SWORD_REGIONS=['blade','guard','handle'];
const SWORD_REGION_SHADES=['main','light','dark'];
const swordShapes=new Map();
const swordFacingViews=[];
let refinedSwordMode='original';

function swordTriangle(a,b,c){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
 const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
 const length=Math.hypot(nx,ny,nz);
 const normal=[nx/length,ny/length,nz/length];
 return [[a,normal],[b,normal],[c,normal]];
}

function swordRing(y,halfX,halfZ,chamferX,chamferZ){
 return [
  [-halfX+chamferX,y,-halfZ],[-halfX,y,-halfZ+chamferZ],
  [-halfX,y,halfZ-chamferZ],[-halfX+chamferX,y,halfZ],
  [halfX-chamferX,y,halfZ],[halfX,y,halfZ-chamferZ],
  [halfX,y,-halfZ+chamferZ],[halfX-chamferX,y,-halfZ]
 ];
}

function diamondBladeRing(y,halfWidth){
 const ridge=halfWidth*.34;
 return [[-halfWidth,y,0],[0,y,ridge],[halfWidth,y,0],[0,y,-ridge]];
}

function swordSides(lower,upper){
 const triangles=[];
 for(let i=0;i<lower.length;i++){
  const next=(i+1)%lower.length;
  triangles.push(swordTriangle(lower[i],lower[next],upper[next]));
  triangles.push(swordTriangle(lower[i],upper[next],upper[i]));
 }
 return triangles;
}

function swordCap(ring,top){
 const triangles=[];
 for(let i=1;i<ring.length-1;i++){
  triangles.push(top?swordTriangle(ring[0],ring[i],ring[i+1]):swordTriangle(ring[0],ring[i+1],ring[i]));
 }
 return triangles;
}

function buildSwordParts(){
 const {guardBottom,guardTop,pommel}=SWORD_JOINS;
 const root=diamondBladeRing(guardBottom,.066),shoulder=diamondBladeRing(-.159,.081),taper=diamondBladeRing(-.468,.056);
 const point=[0,REFINED_SWORD_TIP,0];
 const blade=[...swordSides(shoulder,root),...swordSides(taper,shoulder)];
 for(let i=0;i<taper.length;i++)blade.push(swordTriangle(point,taper[(i+1)%taper.length],taper[i]));

 const guardLow=swordRing(guardBottom,.181,.052,.039,.017);
 const guardHigh=swordRing(guardTop,.168,.047,.034,.015);
 const gripLow=swordRing(guardTop,.044,.042,.014,.014);
 const gripHigh=swordRing(pommel,.037,.035,.012,.011);
 const pommelLow=swordRing(pommel,.054,.046,.018,.014);
 const pommelHigh=swordRing(.154,.039,.032,.014,.011);
 return [
  {name:'blade',region:0,triangles:blade},
  {name:'crossguard',region:1,triangles:[...swordSides(guardLow,guardHigh),...swordCap(guardLow,false),...swordCap(guardHigh,true)]},
  {name:'grip',region:2,triangles:swordSides(gripLow,gripHigh)},
  {name:'pommel',region:1,triangles:[...swordSides(pommelLow,pommelHigh),...swordCap(pommelLow,false),...swordCap(pommelHigh,true)]}
 ];
}

let refinedSwordParts=null,refinedSwordMesh=null,refinedSwordRegions=null;

function swordRegionColors(archetype,teamColor){
 return SWORD_REGIONS.map((region,index)=>{
  const authored=WEAPON_FAMILIES.sword.regions[region][1];
  const color=archetype===null?teamTint(authored,teamColor):
   resolveAppearanceWeapon(archetype,'vanguard',region,SWORD_REGION_SHADES[index],authored);
  return typeof color==='string'?paintedVertexMaterial(color).color:color.painted.color;
 });
}

function updateSwordFacings(){
 for(const view of swordFacingViews)if(view.archetype!==null)paintWeaponRegions(view,swordRegionColors(view.archetype,view.teamColor));
}

function getRefinedSword(archetype,custom,teamColor){
 const key=!custom?(teamColor??'authored'):refinedSwordMode==='legacy'?archetype:'shared';
 let shape=swordShapes.get(key);
 if(shape)return shape;
 if(!refinedSwordMesh){
  refinedSwordParts=buildSwordParts();
  refinedSwordMesh=mesh(refinedSwordParts.flatMap(part=>part.triangles));
  refinedSwordRegions=Uint8Array.from(refinedSwordParts.flatMap(({region,triangles})=>Array(triangles.length*3).fill(region)));
 }
 shape={...refinedSwordMesh,id:refinedSwordMesh.id+':sword:'+key,appearanceEquipment:true};
 shape.onPaintedGeometry=geometry=>{
  const view={...weaponRegionView(geometry,refinedSwordRegions),archetype:custom?archetype:null,teamColor};
  swordFacingViews.push(view);
  paintWeaponRegions(view,swordRegionColors(view.archetype,view.teamColor));
 };
 swordShapes.set(key,shape);
 return shape;
}

function drawRefinedSword(part,archetype,x,z,custom,teamColor){
 part(getRefinedSword(archetype,custom&&refinedSwordMode!=='original',teamColor),x,SWORD_GRIP_ANCHOR,z,1,1,1,'#ffffff');
}

// The soldier's more lateral grip starts further back. Move both grips along
// +local Z before figure scaling, so the sword and mitt share the same offset.
function refinedSwordForwardOffset(hero){
 return hero?.050:.090;
}


// The class artwork is procedural and cached. All subdivisions run along
// the direction of the wave, leaving the attachment edge rigid.
const BANNER_TECHNIQUE='segmented-textured-plane';
const BANNER_SEGMENTS=8;
// Seat the top hem between the pole's front face and the crossbar's front edge.
const BANNER_POLE_DEPTH=.035;
const WARBAND_CROSSBAR_DEPTH=.046;
const WARBAND_HEM_OFFSET=.021;
const CLASS_STANDARDS={
 vanguard:{colors:['#ad4139','#ffe5ba'],pattern:'chevron',horizontal:'swallowtail',vertical:'fork'},
 lancer:{colors:['#246a73','#d2f5eb'],pattern:'stripe',horizontal:'pennant',vertical:'point'},
 archer:{colors:['#e5a536','#34242e'],pattern:'bars',horizontal:'step',vertical:'step'},
 knight:{colors:['#324664','#e2e8ea'],pattern:'cross',horizontal:'rectangle',vertical:'rectangle'},
 healer:{colors:['#733970','#fae5ee'],pattern:'diamond',horizontal:'rectangle',vertical:'fork'}
};
const BANNER_GLOBAL_COLORS={ink:['#334d60','#fff0d0'],rust:['#aa533e','#ffe0a1'],linen:['#e6dac0','#2a7b75']};
const BANNER_GLOBAL_SCALES={original:1,small:.72,large:1.34};
const BANNER_EDGES={
 rectangle:[[0,0],[1,0],[1,1],[0,1]],
 swallowtail:[[0,0],[1,0],[.79,.5],[1,1],[0,1]],
 pennant:[[0,0],[.70,.12],[1,.5],[.70,.88],[0,1]],
 step:[[0,0],[.78,0],[.78,.17],[1,.17],[1,.83],[.78,.83],[.78,1],[0,1]],
 fork:[[0,0],[1,0],[1,1],[.5,.80],[0,1]],
 point:[[0,0],[1,0],[1,.76],[.5,1],[0,.76]],
 hangingStep:[[0,0],[1,0],[1,.81],[.80,.81],[.80,1],[.20,1],[.20,.81],[0,.81]]
};
const bannerMaterials=new Map();
const bannerCloths=new Map();
let bannerFrame=0,bannerTime=0,bannerUploads=0,bannerDesigns=null,bannerCpuMs=0;

function bannerPolygon(context,points){
 context.beginPath();
 for(const [i,[x,y]] of points.entries()){
  if(i===0)context.moveTo(x,y);
  else context.lineTo(x,y);
 }
 context.closePath();
}

function drawBannerMotif(context,pattern){
 switch(pattern){
  case 'plain': break;
  case 'original':context.fillRect(.90,0,.09,1);break;
  case 'stripe':context.fillRect(.14,.34,.70,.32);break;
  case 'cross':
   context.fillRect(.33,.12,.20,.75);
   context.fillRect(.13,.40,.60,.20);
   break;
  case 'chevron':
   bannerPolygon(context,[[.18,.15],[.43,.15],[.67,.50],[.43,.85],[.18,.85],[.42,.50]]);
   context.fill();
   break;
  case 'bars':
   context.fillRect(.18,.20,.20,.60);
   context.fillRect(.49,.20,.20,.60);
   break;
  case 'diamond':
   bannerPolygon(context,[[.50,.13],[.86,.44],[.50,.75],[.14,.44]]);
   context.fill();
   break;
 }
}

function getBannerMaterial(design){
 const key=[design.shape,design.pattern,...design.colors].join('|');
 let material=bannerMaterials.get(key);
 if(material)return material;
 const artwork=document.createElement('canvas');
 artwork.width=artwork.height=128;
 const context=artwork.getContext('2d');
 context.scale(artwork.width,artwork.height);
 bannerPolygon(context,BANNER_EDGES[design.shape]);
 context.clip();
 context.fillStyle=design.colors[0];
 context.fillRect(0,0,1,1);
 context.fillStyle=design.colors[1];
 drawBannerMotif(context,design.pattern);
 const map=new THREE.CanvasTexture(artwork);
 map.colorSpace=THREE.SRGBColorSpace;
 material=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,alphaTest:.48,toneMapped:false});
 bannerMaterials.set(key,material);
 return material;
}

function makeBannerCloth(vertical,material){
 const numVertices=2*(BANNER_SEGMENTS+1),positions=new Float32Array(numVertices*3);
 const uv=new Float32Array(numVertices*2),indices=[];
 for(let i=0;i<=BANNER_SEGMENTS;i++){
  const distance=i/BANNER_SEGMENTS;
  for(let side=0;side<2;side++){
   const vertex=i*2+side;
   const u=vertical?side:distance,v=vertical?distance:side;
   positions[vertex*3]=u;
   positions[vertex*3+1]=-v;
   uv[vertex*2]=u;uv[vertex*2+1]=1-v;
  }
  if(i<BANNER_SEGMENTS){
   const a=i*2;
   indices.push(a,a+1,a+2,a+1,a+3,a+2);
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 geometry.setIndex(indices);
 const cloth=new THREE.Mesh(geometry,material);
 cloth.name=vertical?'Warband banner cloth':'Regiment banner cloth';
 cloth.frustumCulled=false;
 scene.add(cloth);
 return {cloth,vertical,positions,wasDeformed:false,frame:-1};
}

// Standard proportions and animation from the accepted VIS-04C reference.
const PRODUCTION_BANNERS=Object.freeze({
 bannerMode:'class',regimentWidth:1.12,regimentHeight:.40,regimentPole:2.36,
 warbandWidth:.49,warbandHeight:1.13,warbandPole:2.93,bannerAnimated:true,bannerAmplitude:.15,bannerSpeed:1
});
const productionBannerDesigns=new Map();
function buildBannerDesigns(settings,teamColor=null){
 const designs={regiment:{},warband:{}};
 for(const family of Object.keys(designs)){
  const vertical=family==='warband';
  for(const [type,identity] of Object.entries(CLASS_STANDARDS)){
   const global=settings.bannerMode==='global';
   const scale=global&&!vertical?BANNER_GLOBAL_SCALES[settings.bannerSize]:1;
   const typeColor=type==='knight'?'#91b9b3':colors[type];
   const colorsForStyle=global?BANNER_GLOBAL_COLORS[settings.bannerColor]??
    [blendHex('#f7e4a6',typeColor,.65),blendHex('#fff4d5',typeColor,.30)]:identity.colors;
   const globalShape={original:'rectangle',swallowtail:vertical?'fork':'swallowtail',pennant:vertical?'point':'pennant'};
   const shape=global?globalShape[settings.bannerShape]:vertical&&identity.vertical==='step'?'hangingStep':identity[vertical?'vertical':'horizontal'];
   const design={
    family,type,shape,pattern:global?settings.bannerPattern:identity.pattern,
    colors:teamColor?[teamTint(colorsForStyle[0],teamColor,true),colorsForStyle[1]]:colorsForStyle,
    width:settings[family+'Width']*scale,height:settings[family+'Height']*scale,pole:settings[family+'Pole']
   };
   designs[family][type]=design;
  }
 }
 return designs;
}

function beginBannerFrame(){
 bannerFrame++;
 bannerUploads=0;bannerCpuMs=0;
 bannerTime=performance.now()/1000;
}

function finishBannerFrame(){
 for(const [id,entry] of bannerCloths){
  if(entry.frame===bannerFrame)continue;
  scene.remove(entry.cloth);entry.cloth.geometry.dispose();bannerCloths.delete(id);
 }
 const used=new Set([...bannerCloths.values()].map(({cloth})=>cloth.material));
 for(const [key,material] of bannerMaterials){
  if(used.has(material))continue;
  material.map.dispose();material.dispose();bannerMaterials.delete(key);
 }
}

function clearBannerCloths(){
 for(const {cloth} of bannerCloths.values()){
  scene.remove(cloth);
  cloth.geometry.dispose();
 }
 bannerCloths.clear();
 for(const material of bannerMaterials.values()){
  material.map.dispose();
  material.dispose();
 }
 bannerMaterials.clear();
}

function deformBanner(entry,id,amplitude,speed){
 if(!amplitude&&!entry.wasDeformed)return;
 // Shared clock with a stable golden-angle offset. Zero displacement on
 // the pole edge (horizontal) or the crossbar edge (vertical).
 const phase=bannerTime*speed*5.1+id*2.399963;
 const {positions,cloth}=entry;
 for(let i=0;i<=BANNER_SEGMENTS;i++){
  const distance=i/BANNER_SEGMENTS,angle=distance*8.3-phase;
  const wave=.79*Math.sin(angle)+.21*Math.sin(angle*1.63);
  // Hanging cloth flutters away from the pole. Regiment waves stay symmetric.
  const displacement=amplitude*distance*(entry.vertical?(1+wave)*.5:wave);
  positions[i*6+2]=positions[i*6+5]=displacement;
 }
 cloth.geometry.attributes.position.needsUpdate=true;
 entry.wasDeformed=!!amplitude;
 if(amplitude)bannerUploads++;
}

function drawAppearanceBanner(part,family,type,classColor,id,x,y,z,heading,scale,appearance,teamColor,showcase){
 if(family==='regiment'&&showcase&&appearance?.bannerMode==='legacy'){
  drawRegimentBanner(part,classColor);
  return;
 }
 const settings=appearance??PRODUCTION_BANNERS;
 if(!appearance&&!productionBannerDesigns.has(teamColor))
  productionBannerDesigns.set(teamColor,buildBannerDesigns(PRODUCTION_BANNERS,teamColor));
 const designs=appearance?bannerDesigns:productionBannerDesigns.get(teamColor);
 const vertical=family==='warband',design=designs[family][type];
 const {width,height,pole}=design,base=.435,top=pole-(vertical?.11:.10);
 const poleX=vertical?-.16:-.11,depth=-.025;
 const left=vertical?poleX-width/2:poleX;
 part(cube,poleX,(base+pole)/2,depth,.035,pole-base,BANNER_POLE_DEPTH,'#ead8b2');
 if(vertical)part(cube,poleX,top+.01,depth,width+.12,.035,WARBAND_CROSSBAR_DEPTH,'#ead8b2');
 part(ball,poleX,pole+.014,depth,.058,.060,.058,'#fff0cf');

 let entry=bannerCloths.get(id);
 if(entry&&entry.vertical!==vertical){
  scene.remove(entry.cloth);entry.cloth.geometry.dispose();entry=null;
 }
 if(!entry){
  entry=makeBannerCloth(vertical,getBannerMaterial(design));
  bannerCloths.set(id,entry);
 }else if(entry.design!==design)entry.cloth.material=getBannerMaterial(design);
 entry.design=design;
 entry.frame=bannerFrame;
 const {cloth}=entry,co=Math.cos(heading),si=Math.sin(heading);
 const clothDepth=vertical?depth+WARBAND_HEM_OFFSET:depth;
 cloth.position.set(x+(left*co+clothDepth*si)*scale,y+top*scale,z+(-left*si+clothDepth*co)*scale);
 cloth.rotation.y=heading;
 cloth.scale.set(width*scale,height*scale,scale);
 const started=benchmarkCapture?performance.now():0;
 deformBanner(entry,id,showcase?(settings.bannerAnimated?settings.bannerAmplitude:0):(settings.bannerAmplitude||PRODUCTION_BANNERS.bannerAmplitude),settings.bannerSpeed);
 if(benchmarkCapture)bannerCpuMs+=performance.now()-started;
}
const APPEARANCE_SCHEMA='veilwards-appearance',APPEARANCE_VERSION=1;
const PRESET_SCHEMA='veilwards-appearance-preset',LIBRARY_SCHEMA='veilwards-appearance-library';
const LIBRARY_STORAGE_KEY='veilwards.visual-showcase.04';
const GAMEPLAY_APPEARANCE_KEY='veilwards.gameplayAppearance';
const SHOWCASE_APPEARANCE_FORMAT='visual-showcase-04a';
const APPEARANCE_FORMATS=['visual-showcase-03','visual-showcase-04',SHOWCASE_APPEARANCE_FORMAT,
 'visual-showcase-04b','visual-showcase-04c','veilwards-v4.47'];
const SHOWCASE_CHOICES={
 terrainLayout:['open','battlefield'],environment:['original','dark','bright'],terrainTint:['none','slate','moss','sand'],
 cloth:['original','matte'],bannerMode:['class','global','legacy'],bannerPattern:['original','plain','stripe','cross'],
 bannerShape:['original','swallowtail','pennant'],bannerSize:['original','small','large'],
 bannerColor:['original','ink','rust','linen'],swordModel:['original','refined'],swordAttachment:['vis04a','adjusted']
};
const SHOWCASE_RANGES={
 regimentWidth:[.25,2.8],regimentHeight:[.18,1.20],regimentPole:[1.55,3.65],
 warbandWidth:[.22,1.2],warbandHeight:[.45,2],warbandPole:[1.75,4.2],
 bannerSpeed:[.20,2.60],bannerAmplitude:[0,.40]
};
const SHOWCASE_SELECT_IDS=Object.keys(SHOWCASE_CHOICES),SHOWCASE_RANGE_IDS=Object.keys(SHOWCASE_RANGES);
const SHOWCASE_TOGGLE_IDS=['warbandEnabled','bannerAnimated'];
const SHOWCASE_ENVIRONMENTS={
 original:{background:'#273847',scale:1},
 dark:{background:'#192124',scale:.51,tint:'#3a4440'},
 bright:{background:'#9baeb5',scale:1,tint:'#b8c3b9'}
};
const SHOWCASE_TINTS={slate:'#718392',moss:'#74896c',sand:'#ac9171'};
const SHOWCASE_TERRAIN_COLORS=[
 ...GROUND_TILE_COLORS,'#6e8290','#607784','#79909d','#8e9a96','#efe1bc','#ddd4ad','#c6d7ca','#6a8a81'
];

function parseShowcaseAppearance(value){
 const version=value?.version,vis03=version==='visual-showcase-03',vis04=version==='visual-showcase-04';
 if(!APPEARANCE_FORMATS.includes(version)||(!vis03&&(value.schema!==APPEARANCE_SCHEMA||value.schemaVersion!==APPEARANCE_VERSION))){
  throw Error('Choose a supported VIS-03 through VIS-04C or Veilwards v4.47 appearance file.');
 }
 const input={...value};
 if((vis03||vis04)&&input.swordModel===undefined)input.swordModel='original';
 // VIS-04A through VIS-04C wrote the same version and omitted the attachment.
 // An explicit legacy comparison or a VIS-04B/C version is accepted too.
 if(input.swordAttachment===undefined)input.swordAttachment='adjusted';
 for(const [id,options] of Object.entries(SHOWCASE_CHOICES)){
  if(!options.includes(input[id]))throw Error('Invalid setting for '+id+'.');
 }
 if(!['0','1','2','3','4','5'].includes(input.regimentPair))throw Error('Invalid Regiment pair.');
 for(const [id,[min,max]] of Object.entries(SHOWCASE_RANGES)){
  const n=input[id],steps=(n-min)*100;
  if(!Number.isFinite(n)||n<min||n>max||Math.abs(steps-Math.round(steps))>1e-6)throw Error('Invalid value for '+id+'.');
 }
 for(const id of [...SHOWCASE_TOGGLE_IDS,'originalMaterials']){
  if(typeof input[id]!=='boolean')throw Error('Invalid setting for '+id+'.');
 }
 if(![50,100,200].includes(input.population))throw Error('Choose a population of 50, 100, or 200.');
 const fields=[...SHOWCASE_SELECT_IDS,...SHOWCASE_RANGE_IDS,...SHOWCASE_TOGGLE_IDS,'regimentPair','population','originalMaterials'];
 const known=new Set([...fields,'schema','schemaVersion','version','materials','weapons',
  // VIS-03 included computed presentation fields alongside the source settings.
  'regimentProportions','warbandProportions','animationEnabled','animationTechnique']);
 for(const key of Object.keys(input))if(!known.has(key))throw Error('Unsupported appearance setting '+key+'.');
 const suite=parseColorSuite(input.materials);
 const weapons=vis03?migrateVis03Weapons(input.materials):parseWeaponPalette(input.weapons);
 const settings=Object.fromEntries(fields.map(key=>[key,input[key]]));
 return {appearance:{schema:APPEARANCE_SCHEMA,schemaVersion:APPEARANCE_VERSION,version:'veilwards-v4.47',
  ...settings,materials:exportColorSuite(suite),weapons:exportWeaponPalette(weapons)},suite,weapons};
}

function loadGameplayAppearance(){
 try{
  const saved=JSON.parse(localStorage.getItem(GAMEPLAY_APPEARANCE_KEY)??'null');
  if(saved&&typeof saved.name==='string')return {name:saved.name,...parseShowcaseAppearance(saved.appearance)};
 }catch(error){console.warn('Gameplay appearance could not be restored:',error.message);}
 return null;
}
let gameplayAppearance=loadGameplayAppearance();
let renderAppearance=null;
let renderEnvironment=null;
const appearanceEnvironmentColor=new THREE.Color(),appearanceTintColor=new THREE.Color();

function applyAppearanceEnvironment(settings){
 const environment=settings?.environment??'original',terrainTint=settings?.terrainTint??'none';
 const key=environment+'|'+terrainTint;
 if(renderEnvironment===key||(!renderEnvironment&&key==='original|none'))return;
 renderEnvironment=key;
 const palette=SHOWCASE_ENVIRONMENTS[environment],accent=SHOWCASE_TINTS[terrainTint];
 scene.background.set(palette.background);
 for(const original of SHOWCASE_TERRAIN_COLORS){
  const color=appearanceEnvironmentColor.set(palette.tint?blendHex(original,palette.tint,environment==='dark'?.54:.56):original);
  if(accent)color.lerp(appearanceTintColor.set(accent),.38);
  color.multiplyScalar(palette.scale);
  const material=paintedBlockMaterial(original);
  if(Array.isArray(material))material.forEach((face,i)=>face.color.copy(color).multiplyScalar(facePalette[i]));
  else material.color.copy(color);
 }
 for(const pool of dynamicPools.values()){
  for(const obj of pool){
   const {baseMaterial,fadeMaterials}=obj.userData;
   if(!fadeMaterials)continue;
   if(Array.isArray(baseMaterial))baseMaterial.forEach((mat,i)=>fadeMaterials[i].color.copy(mat.color));
   else fadeMaterials.color.copy(baseMaterial.color);
  }
 }
}

function presentAppearance(definition,allowEnvironment){
 const previous=renderAppearance;
 renderAppearance=definition?.appearance??null;
 if(definition){
  setRenderColorSuite(definition.suite);
  setRenderWeaponPalette(definition.weapons,renderAppearance.originalMaterials);
  if(!previous||['bannerMode','bannerSize','bannerShape','bannerPattern','bannerColor',
   'regimentWidth','regimentHeight','regimentPole','warbandWidth','warbandHeight','warbandPole']
   .some(key=>previous[key]!==renderAppearance[key]))bannerDesigns=buildBannerDesigns(renderAppearance);
 }else if(previous)clearBannerCloths();
 applyAppearanceEnvironment(allowEnvironment?renderAppearance:null);
}

function presentGameplayAppearance(){
 // Only the local owner's models consume the preset. Other allies and enemies
 // keep their existing viewer-relative tints and the online arena stays fixed.
 const active=state.phase!=='menu'&&!state.training?gameplayAppearance:null;
 const appearance=active?.appearance??null;
 const environment=net.mode==='solo';
 if(renderAppearance!==appearance||renderEnvironment&&!environment&&renderEnvironment!=='original|none')
  presentAppearance(active,environment);
}

function releaseShowcaseRenderResources(){
 clearBannerCloths();
 terrainBatches?.dispose();
 terrainBatches=terrainBatchLayout=null;
 for(const pool of dynamicPools.values()){
  for(const obj of pool){
   const {fadeMaterials}=obj.userData;
   if(fadeMaterials){
    for(const material of (Array.isArray(fadeMaterials)?fadeMaterials:[fadeMaterials]))material.dispose();
   }
   scene.remove(obj);
  }
 }
 dynamicPools.clear();paintedSpherePools.clear();usedPools.clear();shadowReceivers.length=0;
 for(const batches of [figureSphereBatches,figureSilhouetteBatches,appearanceEquipmentBatches]){
  for(const batch of batches.values()){scene.remove(batch);batch.dispose();}
  batches.clear();
 }
 figureSphereInstanceCapacity=0;
 for(const mask of selectedOutlineMaskMeshes)selectedOutlineMaskScene.remove(mask);
 selectedOutlineMaskMeshes.length=0;
 resetSelectedOutline();
 const customGeometryIds=[coloredLanceShaft?.id,productionLanceShaft?.id,...[...swordShapes.values()].map(shape=>shape.id)].filter(Boolean);
 for(const [key,geometry] of paintedUnitGeometryCache){
  if(customGeometryIds.some(id=>key.startsWith(id+':'))){geometry.dispose();paintedUnitGeometryCache.delete(key);}
 }
 lanceShaftViews.length=0;swordFacingViews.length=0;
 for(const groups of Object.values(colorPalettes)){
  for(const palette of Object.values(groups))palette.clear();
 }
 for(const palette of Object.values(legacyWeaponSlots))palette.clear();
 for(const [family,regions] of Object.entries(weaponSlots)){
  for(const key of Object.keys(regions)){disposeAppearanceSlot(regions[key]);weaponSlots[family][key]=null;}
 }
 presentAppearance(null,false);
}
const formShort={shield:'▣',balanced:'◇',spear:'➤'};
const fkeys={z:'shield',x:'balanced',c:'spear'};
const loneSkills=[
 {name:'Wide Slash',label:'Slash',tags:['3 Wide','Melee'],icon:'⚔',key:'Q'},
 {name:'Whirlwind',label:'Whirlwind',tags:['360°','Melee'],icon:'⟲',key:'E'},
 {name:'Champion Whirl',label:'Champion',tags:['AoE','Melee'],icon:'⟲',key:'R'},
 {name:'Legendfall',label:'Legendfall',tags:['AoE','Ultimate'],icon:'✷',key:'Shift+F'}
];
// Double-activate the SAME owned deployment icon/card or keyboard slot.
// Mouse and touch both produce click events, including Android taps. Track
// each source independently so a card tap + number press cannot fake a double.
const DOUBLE_SELECT_MS=340;
let lastUnitActivation={source:'',id:-1,at:-Infinity};
function activateUnitSelection(id,source,now=performance.now(),toggle=false){
 disarmTacticalCommand();
 const unit=state?.squads?.[id];
 if(!unit?.alive||unit.retired||!owns(id))return false;
 const twice=lastUnitActivation.source===source&&lastUnitActivation.id===id&&
  now-lastUnitActivation.at>=0&&now-lastUnitActivation.at<=DOUBLE_SELECT_MS;
 lastUnitActivation=twice?{source:'',id:-1,at:-Infinity}:{source,id,at:now};
 setSelected(id,toggle);
 if(twice&&!toggle)centerCameraOnSquad(id);
 return twice;
}
function selectionCheckbox(s){
 return `<label class="selectionCheckLabel" title="Add/remove ${s.name} from selection"><input type="checkbox" class="selectionCheck" data-select-id="${s.id}" aria-label="Select ${s.name}${s.archetype==='regiment'?(s.regimentHalf===0?' Alpha':' Bravo'):''}"><span class="selectionCheckText">Select</span></label>`;
}
function makeCards(){
 if(hold)finishHold(null,false);
 reconcileViewerControls();
 const root=$('bar');root.replaceChildren();const slots=slotAssignments();
 for(const [i,s] of slots.entries()){
  const card=document.createElement('div');
  if(!s){
   card.className='card emptyCard';card.innerHTML=`<span aria-hidden="true">${i+1} · Empty</span>`;
   root.append(card);continue;
  }
  card.id='card-'+s.id;card.dataset.archetype=s.archetype;
  card.className='card '+(s.archetype==='lone'?'loneCard':s.archetype==='regiment'?'regimentCard':'warbandCard');
  card.style.setProperty('--slots',s.cost);
  const hp=`<span class="health"><span class="hpbar"><span class="hpfill"></span></span><b class="healthValue">${Math.ceil(s.hp)}/${s.maxHp}</b></span>`;
  const cap=deploymentCapacityRange(s),span=cap.start===cap.end?String(cap.start):`${cap.start}–${cap.end}`;
  const label=`Select ${s.name} · capacity ${span} · double-activate to center`;
  const heading=`<div class="cardHeader"><button type="button" class="cardSelect" title="${label}" aria-label="${label}"><span class="slot"><b>${fieldSlotLabel(s)}</b></span><span class="name">${s.name}</span>${s.archetype==='regiment'?'':hp}</button>${s.archetype==='regiment'?'':selectionCheckbox(s)}</div>`;
  const warbandStatus=s.archetype==='hero'?'<span class="cooldown" hidden></span>'+
   (s.type==='lancer'?'<span class="coordReady" hidden title="Coordinated Attack ready">✦</span>':''):'';
  const portrait=`<button type="button" class="desktopPortrait" aria-label="Select ${s.name}">${ceramicPortrait}${warbandStatus}</button>`;
  if(s.archetype==='lone'){
   const abilities=loneSkills.slice(0,s.cost).map((a,j)=>`<button type="button" class="loneSkill" data-skill="${j}" title="${a.name} (${a.key})" aria-label="${a.name}, ${a.key}"><span class="abilityTop"><b>${a.key}</b><span class="abilityIcon">${a.icon}</span></span><strong class="compactSkillName">${a.label}</strong><strong class="desktopSkillName">${a.name}</strong><span class="desktopSkillName abilityTags">${a.tags.map(tag=>`<em>${tag}</em>`).join('')}</span><span class="loneSkillCD" hidden></span></button>`).join('');
   card.innerHTML=heading+portrait+`<span class="desktopCardRole">Solo fighter · ${s.cost} skills</span><div class="loneAbilityGrid">${abilities}</div>`;
   card.querySelectorAll('.loneSkill').forEach(b=>b.onclick=()=>{focusSquad(s.id);action(s.id,{type:'skill',which:Number(b.dataset.skill)})});
  }else if(s.archetype==='regiment'){
   card.innerHTML=heading+`<div class="regimentHalves">
    ${[s,partnerOf(s)].filter(Boolean).map((half,j)=>`<div class="regHalfRow">${selectionCheckbox(half)}<button type="button" class="regHalf" data-half-id="${half.id}" aria-label="Select ${j===0?'Alpha':'Bravo'} detachment"><span class="regHalfHeader"><strong>${j===0?'Alpha':'Bravo'}</strong></span><span class="regHalfHP"><span></span></span><small class="regHalfStat">${Math.ceil(half.hp)}/${half.maxHp}</small></button></div>`).join('')}
    </div>`;
   card.querySelectorAll('.regHalf').forEach(btn=>btn.onclick=e=>{e.stopPropagation();const id=Number(btn.dataset.halfId);activateUnitSelection(id,'card:'+id,performance.now(),!!e.shiftKey)});
  }else{
   const buttons=Object.entries(fkeys).map(([key,val])=>`<button type="button" class="fbtn" data-key="${val}" title="${form[val].name}" aria-label="${form[val].name}" aria-keyshortcuts="Shift+${key.toUpperCase()}">${formShort[val]} ⇧${key.toUpperCase()}</button>`).join('');
   card.innerHTML=heading+portrait+`<span class="desktopCardRole">${s.role}</span><div class="desktopFormation formButtons">${buttons}</div><div class="warbandActions"><button type="button" class="face" aria-label="${s.ability} (Q)" title="${s.ability} (Q)">${ceramicPortrait}${warbandStatus}</button><button type="button" class="currentForm" aria-label="Change formation" aria-controls="formationPopup" aria-expanded="false" aria-keyshortcuts="Enter Space ArrowDown"><span class="formationGlyph"></span><span class="formationName"></span></button><span class="soldierCount" title="Soldiers"><span aria-hidden="true">♟</span><b class="soldierVal">${s.soldiers||'—'}</b></span></div>`;
   const ability=card.querySelector('.face');
   ability.onclick=()=>{focusSquad(s.id);action(s.id,{type:'skill',which:0});};
   for(const button of card.querySelectorAll('.desktopFormation button'))button.onclick=()=>commitFormation(s.id,button.dataset.key);
   setupHold(card.querySelector('.currentForm'),s.id);
  }
  for(const button of card.querySelectorAll('.cardSelect,.desktopPortrait')){
   button.onclick=e=>{e.stopPropagation();selectCard(s,!!e.shiftKey);};
  }
  card.style.setProperty('--portrait-bg',`linear-gradient(160deg, ${blendHex('#435867',colors[s.type]||'#80a8ad',.50)}, #203249)`);
  card.querySelectorAll('.selectionCheck').forEach(input=>{
   input.onclick=e=>e.stopPropagation();
   input.onchange=()=>{const id=Number(input.dataset.selectId);if(input.checked!==isSquadSelected(id))setSelected(id,true);};
  });
  card.addEventListener('click',e=>{if(e.target.closest('button,input,label'))return;
   selectCard(s,!!e.shiftKey);
  });
  root.appendChild(card);
 }
 cardsStamp=rosterCardsStamp();updateCards();
}
function selectCard(s,toggle){
 if(s.archetype!=='regiment')return activateUnitSelection(s.id,'card:'+s.id,performance.now(),toggle);
 const focus=[s,partnerOf(s)].find(commandableSquad);
 if(!focus)return;
 const source='regiment:'+s.id,now=performance.now();
 if(!toggle&&lastUnitActivation.source===source&&now-lastUnitActivation.at<=DOUBLE_SELECT_MS){
  centerCameraOnSquad(focus.id);
  lastUnitActivation={source:'',id:-1,at:-Infinity};
 }else lastUnitActivation={source,id:focus.id,at:now};
 selectRegiment(s,toggle);
}
function rosterCardsStamp(){return JSON.stringify([rosterOrder,ownSquads().map(s=>[s.id,s.name,s.archetype,s.type,s.cost,s.retired,s.groupId])]);}
function ensureCards(){const mark=rosterCardsStamp();if(mark!==cardsStamp)makeCards()}
function refreshSelectionUI(){dirty=true;updateCards();updateTacticalDock();if(state?.training&&typeof trainingDamageFocusSelected==='function')trainingDamageFocusSelected();}
function setSelected(id,toggle=false){
 if(!commandableSquad(state?.squads?.[id])){disarmTacticalCommand();return false;}
 if(toggle){
  const ids=new Set(selectedSquadIds);if(ids.has(id))ids.delete(id);else ids.add(id);
  replaceViewerSelection(ids,ids.has(id)?id:null);
 }else replaceViewerSelection([id],id);
 refreshSelectionUI();return true;
}
function focusSquad(id){
 if(!commandableSquad(state?.squads?.[id]))return false;
 if(isSquadSelected(id)){selected=id;dirty=true;refreshSelectionUI();return true;}
 return setSelected(id);
}
function selectRegiment(s,toggle=false){
 const ids=[s,partnerOf(s)].filter(commandableSquad).map(u=>u.id);
 disarmTacticalCommand();
 if(!toggle)replaceViewerSelection(ids,ids.includes(s.id)?s.id:ids[0]);
 else{
  const next=new Set(selectedSquadIds),remove=ids.every(id=>next.has(id));
  for(const id of ids)if(remove)next.delete(id);else next.add(id);
  replaceViewerSelection(next,remove?null:s.id);
 }
 refreshSelectionUI();
}
function selectAllSquads(){
 reconcileViewerControls();replaceViewerSelection(ownSquads().filter(commandableSquad).map(s=>s.id));refreshSelectionUI();
}
function activateControlGroup(number,now=performance.now()){
 reconcileViewerControls();const ids=controlGroupMembers(number),focus=ids.includes(selected)?selected:ids[0]??-1;
 const source='group:'+number,twice=lastUnitActivation.source===source&&lastUnitActivation.id===focus&&
  now-lastUnitActivation.at>=0&&now-lastUnitActivation.at<=DOUBLE_SELECT_MS;
 lastUnitActivation=twice?{source:'',id:-1,at:-Infinity}:{source,id:focus,at:now};
 replaceViewerSelection(ids,focus);refreshSelectionUI();
 if(twice&&focus>=0)centerCameraOnSquad(focus);
 return ids.length;
}
function useControlGroupButton(number){
 const mode=$('controlGroupAction').value;
 if(!Number.isInteger(number)||number<1||number>MAX_CONTROL_GROUPS)return;
 if(mode==='replace'||mode==='add'){
  assignControlGroup(number,mode==='add');$('controlGroupAction').value='select';refreshSelectionUI();
  notify(`Group ${number}: ${controlGroupMembers(number).length} squads`,1.4);
 }else activateControlGroup(number);
}
function updateSelectionTools(){
 const tools=$('selectionTools');if(!tools)return;tools.hidden=state.phase!=='combat';
 const squads=selectedCommandableSquads(),focus=state.squads[selected];
 const text=`${squads.length} selected${focus?' · '+focus.name:''}`;
 $('selectionSummary').textContent=text;
 $('selectionSummary').title=text+'. Skills and formations use the focused squad only.';
 const editing=['replace','add'].includes($('controlGroupAction').value);
 $('controlGroupNumber').hidden=!editing;$('controlGroupApply').hidden=!editing;
 for(let number=1;number<=MAX_CONTROL_GROUPS;number++){
  const button=$('controlGroup-'+number),ids=controlGroupMembers(number),assigned=controlGroups[number-1].size;
  if(!button)continue;
  button.hidden=assigned===0;
  button.classList.toggle('unavailable',assigned>0&&ids.length===0);
  button.querySelector('small').textContent=ids.length===assigned?String(ids.length):`${ids.length}/${assigned}`;
  button.setAttribute('aria-label',`Group ${number}, ${ids.length} commandable of ${assigned} assigned`);
  button.classList.toggle('active',ids.length>0&&ids.length===squads.length&&ids.every(id=>isSquadSelected(id)));
  button.title=`Group ${number}: ${ids.length}/${assigned} commandable. Select, Set (replace), or Add. Ctrl+Shift+${number} is the Set alternative when browser tab shortcuts intercept Ctrl+${number}.`;
 }
}
$('selectAllSquads').onclick=selectAllSquads;
// Create once, in numeric order. Hidden numbers remain reachable in the picker.
$('controlGroupButtons').innerHTML=Array.from({length:MAX_CONTROL_GROUPS},(_,i)=>`<button type="button" class="groupButton" id="controlGroup-${i+1}" hidden aria-label="Control group ${i+1}">${i+1}<small>0</small></button>`).join('');
$('controlGroupNumber').innerHTML=Array.from({length:MAX_CONTROL_GROUPS},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('');
for(let number=1;number<=MAX_CONTROL_GROUPS;number++)$('controlGroup-'+number).onclick=()=>useControlGroupButton(number);
$('controlGroupAction').onchange=updateSelectionTools;
$('controlGroupApply').onclick=()=>{if(['replace','add'].includes($('controlGroupAction').value))useControlGroupButton(Number($('controlGroupNumber').value));};
function syncHUD(){
 const capture=typeof benchmarkCapture==='undefined'?null:benchmarkCapture;
 if(!capture)return syncBattlefieldHUD();
 const started=performance.now();
 try{return syncBattlefieldHUD();}finally{capture.add('hud',performance.now()-started);}
}
function syncBattlefieldHUD(){if(!state||state.phase==='showcase')return;syncExpeditionRecoveryHUD();if(state.training){
 $('stageTitle').textContent='TRAINING GROUND';$('beaconText').textContent='FREE PLAY';$('beaconFill').style.width='100%';$('waveText').textContent='∞';$('enemyText').textContent=`${state.enemies.length} dummies`;$('scaleText').textContent=`${ownDeployments().length} squads`;$('pauseBtn').textContent=state.paused?'▶ Resume':'Ⅱ Pause';$('speedBtn').textContent=`${state.speed}× Speed`;$('endOverlay').hidden=true;ensureCards();updateCards();renderFlow();return;}$('beaconText').textContent=`${Math.ceil(state.beacon)} / ${state.maxBeacon}`;$('stageTitle').textContent=currentEncounter()?.name?.toUpperCase()||'OUTPOST 07';$('beaconFill').style.width=`${clamp(state.beacon/state.maxBeacon*100,0,100)}%`;
 $('waveText').textContent=state.run?`${state.run.encounterIndex+1}:${state.wave}/${encounterWaveLimit()}`:`${state.wave}/${MAX_WAVES}`;$('enemyText').textContent=`${state.enemies.length+state.queue.length} left`;
 const challenge=state.wavePlan||waveDifficulty(Math.max(1,state.wave),players().length);
 $('scaleText').textContent=`${challenge.players}P · ${Math.round(challenge.multiplier*(challenge.encounterMultiplier||1)*100)}%`;
 $('pauseBtn').textContent=state.paused?'▶ Resume':'Ⅱ Pause';$('speedBtn').textContent=`${state.speed}× Speed`;
 $('endOverlay').hidden=state.phase!=='ended';ensureCards();updateCards();renderFlow();}
function updateCards(){if(!state)return;renderArmyRecoveryControls();
 reconcileViewerControls();updateSelectionTools();syncHeroFocusHUD();
 for(const s of ownDeployments()){
  const card=$('card-'+s.id);if(card?.dataset.archetype!==s.archetype)continue;
  const family=s.archetype==='regiment'?[s,partnerOf(s)].filter(Boolean):[s];
  card.classList.toggle('active',family.some(t=>isSquadSelected(t.id)));
  card.classList.toggle('focused',family.some(t=>t.id===selected));
  const badge=card.querySelector('.slot b');if(badge)badge.textContent=[...new Set(family.map(t=>fieldSlotLabel(t)))].join('/');
  card.querySelectorAll('.selectionCheck').forEach(input=>{const id=Number(input.dataset.selectId);input.checked=isSquadSelected(id);input.disabled=!commandableSquad(state.squads[id])||state.phase!=='combat';});
  card.classList.toggle('dead',family.every(t=>!t.alive));
  for(const button of card.querySelectorAll('.cardSelect,.desktopPortrait'))
   button.disabled=state.phase!=='combat'||!family.some(commandableSquad);
  card.style.borderTopColor=colors[s.type]||'#90b1bc';
  if(s.archetype==='regiment'){
   for(const t of family){const btn=card.querySelector(`[data-half-id="${t.id}"]`);if(!btn)continue;
    btn.classList.toggle('selected',isSquadSelected(t.id));btn.classList.toggle('focused',selected===t.id);btn.classList.toggle('routed',!t.alive);
    btn.disabled=!t.alive||state.phase!=='combat';
    const hp=`${Math.ceil(t.hp)}/${t.maxHp}`;
    btn.querySelector('.regHalfStat').textContent=hp;
    const troops=`${t.soldiers}/${t.soldiersMax} troops`;
    btn.title=`${hp} HP · ${troops}`;
    btn.setAttribute('aria-label',`Select ${t.regimentHalf===0?'Alpha':'Bravo'}, ${btn.title}`);
    btn.querySelector('.regHalfHP>span').style.width=`${100*clamp(t.hp/t.maxHp,0,1)}%`;
   }continue;
  }
  const soldier=card.querySelector('.soldierVal');if(soldier)soldier.textContent=s.soldiers||'—';
  const hv=card.querySelector('.healthValue');if(hv)hv.textContent=`${Math.ceil(s.hp)}/${s.maxHp}`;
  const hpfill=card.querySelector('.hpfill');if(hpfill)hpfill.style.width=`${100*clamp(s.hp/s.maxHp,0,1)}%`;
  if(s.archetype==='lone'){
   card.querySelectorAll('.loneSkill').forEach(b=>{const i=Number(b.dataset.skill),key=i===0?'cooldown':`cooldown${i+1}`,cd=s[key]||0;
    const layer=b.querySelector('.loneSkillCD');layer.hidden=cd<.05;layer.textContent=Math.ceil(cd)+'s';
    b.disabled=!canUseRosterSkill(s,cd);
   });
   continue;
  }
  const cd=s.cooldown||0;
  for(const overlay of card.querySelectorAll('.cooldown')){overlay.hidden=cd<.05;overlay.textContent=Math.ceil(cd);}
  if(s.type==='lancer'){
   const due=(state.coordinationDueById||{})[s.id]??s.coordinationDue;
   const ready=s.alive&&upgradeLevel(s.owner,'kael-coordinated-attack')>0&&due!==undefined&&state.time>=due;
   for(const indicator of card.querySelectorAll('.coordReady'))indicator.hidden=!ready;
  }
  const face=card.querySelector('.face');face.disabled=!canUseRosterSkill(s,cd);
  face.title=cd>.05?`${s.ability} · ${Math.ceil(cd)}s`:`${s.ability} (Q)`;
  const f=card.querySelector('.currentForm');
  f.querySelector('.formationGlyph').textContent=formShort[s.formation];
  f.querySelector('.formationName').textContent=form[s.formation].name;
  f.setAttribute('aria-label',`Formation: ${form[s.formation].name}. Press to cycle or hold to choose.`);
  f.title='Cycle formation · hold or press Down to choose · Shift+Z/X/C';
  f.disabled=!formationEligible(s);
  for(const button of card.querySelectorAll('.desktopFormation button')){
   const active=button.dataset.key===s.formation;
   button.disabled=f.disabled;button.classList.toggle('on',active);
   button.setAttribute('aria-pressed',String(active));
  }
 }
 syncDesktopSkill();
 if(hold&&!formationPressValid(hold))finishHold(null,false);
}
function syncDesktopSkill(){
 const dock=$('skillDock'),s=state.squads[selected];
 dock.hidden=state.phase!=='combat'||s?.archetype!=='hero'||!commandableSquad(s)||!!viewerFocusSession();
 if(dock.hidden)return;
 const button=$('desktopWarbandSkill'),cd=s.cooldown||0;
 button.textContent=cd>.05?`Q · ${s.ability} · ${Math.ceil(cd)}s`:`Q · ${s.ability}`;
 button.disabled=!canUseRosterSkill(s,cd);
}
$('desktopWarbandSkill').onclick=()=>{
 const s=state.squads[selected];
 if(s?.archetype==='hero'&&canUseRosterSkill(s,s.cooldown||0))action(s.id,{type:'skill',which:0});
};
function canUseRosterSkill(s,cd){
 return commandableSquad(s)&&state.phase==='combat'&&!state.ended&&!battlefieldRecoveryPaused()&&
  !viewerFocusSession()&&!net.frameFatal&&cd<=.05;
}
let hold=null;
const formationDismiss=$('formationDismiss');
const FORMATION_HOLD_MS=350,FORMATION_SLOP=16;
const nextFormation={shield:'balanced',balanced:'spear',spear:'shield'};
function formationEligible(s){
 return commandableSquad(s)&&s.archetype==='hero'&&state.phase==='combat'&&!state.ended&&
  !battlefieldRecoveryPaused()&&!viewerFocusSession()&&!net.frameFatal;
}
function formationPressValid(press){
 return press.trigger.isConnected&&state.squads[press.id]===press.unit&&formationEligible(press.unit);
}
function commitFormation(id,key){
 if(formationEligible(state.squads[id])){focusSquad(id);action(id,{type:'formation',key});}
}
function setupHold(trigger,id){
 const ownsPointer=e=>hold?.trigger===trigger&&hold.pointer===e.pointerId;
 const start=(pointer=null,startX=0,startY=0)=>({id,unit:state.squads[id],trigger,pointer,startX,startY,open:false});
 trigger.addEventListener('pointerdown',e=>{
  if(e.button!==0||!formationEligible(state.squads[id])||hold)return;
  e.stopPropagation();e.preventDefault();trigger.focus({preventScroll:true});
  const pending=hold=start(e.pointerId,e.clientX,e.clientY);
  pending.timer=setTimeout(()=>{if(hold===pending)openPopup();},FORMATION_HOLD_MS);
  try{
   trigger.setPointerCapture(e.pointerId);
   pending.captured=trigger.hasPointerCapture(e.pointerId);
  }catch{}
 });
 trigger.addEventListener('pointermove',e=>{
  if(!ownsPointer(e))return;
  if(hold.open)highlightPopup(e.clientX,e.clientY);
  else if(Math.hypot(e.clientX-hold.startX,e.clientY-hold.startY)>FORMATION_SLOP)finishHold(null,false);
 });
 trigger.addEventListener('pointerup',e=>{
  if(!ownsPointer(e))return;
  e.stopPropagation();
  if(!formationPressValid(hold)||(hold.captured&&!trigger.hasPointerCapture(e.pointerId))){
   finishHold(null,false);return;
  }
  if(hold.open){
   const choice=highlightPopup(e.clientX,e.clientY);
   if(choice){finishHold(choice);return;}
   if(!pointInButton(trigger,e.clientX,e.clientY)){finishHold(null);return;}
   // Releasing capture after a hold leaves the picker open for an explicit choice.
   hold.pointer=null;
   popup.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
   return;
  }
  const inRange=Math.hypot(e.clientX-hold.startX,e.clientY-hold.startY)<=FORMATION_SLOP;
  if(!inRange||!trigger.contains(document.elementFromPoint(e.clientX,e.clientY))){finishHold(null,false);return;}
  finishHold(nextFormation[state.squads[id].formation],false);
 });
 for(const type of ['pointercancel','lostpointercapture'])
  trigger.addEventListener(type,e=>{if(ownsPointer(e))finishHold(null,false);});
 trigger.addEventListener('click',e=>{
  e.stopPropagation();
  // Pointer sequences have already committed or terminated. Native keyboard and AT clicks have no pointer.
  if(!e.detail&&!e.pointerType&&!hold)commitFormation(id,nextFormation[state.squads[id]?.formation]);
 });
 trigger.addEventListener('keydown',e=>{
  if(e.key!=='ArrowDown')return;
  e.preventDefault();e.stopPropagation();
  if(!hold&&formationEligible(state.squads[id])){hold=start();openPopup();}
 });
 trigger.addEventListener('contextmenu',e=>{
  e.preventDefault();e.stopPropagation();
  if(e.pointerType==='mouse'&&e.button===2&&!hold&&formationEligible(state.squads[id])){
   hold=start();openPopup();
  }
 });
}
function pointInButton(button,x,y){
 const r=button.getBoundingClientRect();
 return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom;
}
function openPopup(){
 if(!hold)return;
 if(!formationPressValid(hold)){finishHold(null,false);return;}
 const opened=hold;opened.open=true;clearTimeout(opened.timer);opened.timer=null;
 popup.innerHTML=Object.entries(form).map(([key,value])=>`<button class="popupBtn" data-val="${key}" type="button" aria-pressed="${opened.unit.formation===key}"><span>${formShort[key]}</span>${value.name}</button>`).join('');
 popup.hidden=false;formationDismiss.hidden=false;opened.trigger.setAttribute('aria-expanded','true');
 const rect=opened.trigger.getBoundingClientRect(),bounds=stage.getBoundingClientRect();
 const {width,height}=popup.getBoundingClientRect();
 popup.style.top=Math.max(8,rect.top-bounds.top-height-6)+'px';
 popup.style.left=clamp(rect.left-bounds.left+(rect.width-width)/2,8,Math.max(8,bounds.width-width-8))+'px';
 popup.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(hold===opened)finishHold(b.dataset.val);});
 if(opened.pointer===null)popup.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}
function highlightPopup(x,y){
 let choice=null;
 for(const button of popup.querySelectorAll('.popupBtn')){
  const hit=pointInButton(button,x,y);
  button.classList.toggle('highlight',hit);
  if(hit)choice=button.dataset.val;
 }
 return choice;
}
function finishHold(option,restoreFocus=true){
 if(!hold)return;
 const press=hold;hold=null;
 clearTimeout(press.timer);dismissalPointer=null;popup.hidden=true;formationDismiss.hidden=true;popup.replaceChildren();
 press.trigger.setAttribute('aria-expanded','false');
 if(press.pointer!==null){try{press.trigger.releasePointerCapture(press.pointer);}catch{}}
 if(restoreFocus&&press.open&&press.trigger.isConnected)press.trigger.focus({preventScroll:true});
 if(option&&formationPressValid(press))commitFormation(press.id,option);
}
document.addEventListener('pointerdown',e=>{
 if(!hold||hold.pointer===null||hold.pointer===e.pointerId)return;
 e.preventDefault();e.stopPropagation();finishHold(null,false);
},true);
document.addEventListener('keydown',e=>{
 if(!hold?.open)return;
 if(e.key==='Escape'){
  e.preventDefault();e.stopPropagation();finishHold(null);return;
 }
 if(e.key!=='Tab'){e.stopPropagation();return;}
 if(e.key==='Tab'){
  const buttons=[...popup.querySelectorAll('button')],index=buttons.indexOf(document.activeElement);
  e.preventDefault();buttons[(index+(e.shiftKey?buttons.length-1:1))%buttons.length]?.focus();
 }
},true);
let dismissalPointer=null;
formationDismiss.onpointerdown=e=>{dismissalPointer=e.pointerId;};
formationDismiss.onpointercancel=()=>{dismissalPointer=null;};
formationDismiss.onclick=e=>{
 // A captured hold can generate a click after the scrim appeared.
 if(dismissalPointer!==null&&(e.pointerId===undefined||e.pointerId===dismissalPointer))finishHold(null);
 dismissalPointer=null;
};
formationDismiss.oncontextmenu=e=>{e.preventDefault();finishHold(null);};
formationDismiss.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
function canvasPos(e){
 const rect=canvas.getBoundingClientRect();
 if(viewportNeedsMeasure||Math.round(rect.width)!==playableView.w||Math.round(rect.height)!==playableView.h||
    rect.left!==playableView.left||rect.top!==playableView.top)resize(rect);
 return {x:e.clientX-playableView.left,y:e.clientY-playableView.top};
}
// Select the *body*, not a tall weapon, overhead banner, or a whole vertical
// capsule extending up from the feet. A compact, screen-projected torso ellipse
// follows each animated formation station. This lets players select soldiers
// behind a lancer without the lance shaft/tip hijacking the click. It still
// expands a little for touch input. Slot numbers remain readable labels but
// no longer act as overhead selection hitboxes. No raycasting is required.
function bodyPickEllipse(x,y,z,scale,isHero,touch=false){
 const center=project(x,y+scale*.63,z);
 const sideX=project(x+scale*.24,y+scale*.63,z);
 const sideZ=project(x,y+scale*.63,z+scale*.24);
 const crown=project(x,y+scale*1.07,z);
 const horizontal=Math.max(Math.hypot(sideX.x-center.x,sideX.y-center.y),Math.hypot(sideZ.x-center.x,sideZ.y-center.y));
 return {center,rx:clamp(horizontal*1.25,isHero?10:7,isHero?19:13)+(touch?3:0),
  ry:clamp(Math.hypot(crown.x-center.x,crown.y-center.y)*1.06,isHero?16:9,isHero?24:15)+(touch?4:0)};
}
function squadHitScore(p,s,touch=false){
 const layout=formationLayout(s),ground=terrain(s.x,s.z);
 let best=Infinity;
 const test=(off,isHero,hop=0)=>{
  const x=s.x+off.x,z=s.z+off.z,scale=isHero?(s.archetype==='lone'?1.22:1):.515;
  const area=bodyPickEllipse(x,ground+hop,z,scale,isHero,touch);
  const d=Math.hypot((p.x-area.center.x)/area.rx,(p.y-area.center.y)/area.ry);
  if(d<=1)best=Math.min(best,d);
 };
 for(let i=0;i<s.soldiers;i++){
  const off=formationMemberOffset(s,layout.soldiers[i%layout.soldiers.length],i,false);
  test(off,false,turnHopHeight(s,i,false));
 }
 if(s.archetype!=='regiment')test(formationMemberOffset(s,layout.hero,5,true),true,turnHopHeight(s,4,true));
 return best;
}
// Central ground selection and occupied-tile fallback: tapping the area at
// a squad's feet should select it, not send it back to its own tile.
function squadGroundPickScore(p,s,touch=false){
 const y=terrain(s.x,s.z)+.10,center=project(s.x,y,s.z);
 const right=project(s.x+.38,y,s.z),front=project(s.x,y,s.z+.38);
 const tileRadius=Math.max(Math.hypot(right.x-center.x,right.y-center.y),Math.hypot(front.x-center.x,front.y-center.y));
 const radius=clamp(tileRadius*.85,touch?11:8,touch?22:17);
 const hit=Math.hypot(p.x-center.x,p.y-center.y)/radius;
 return hit<=1?hit:Infinity;
}
function squadOnOccupiedTile(tile,p){
 if(!tile)return null;
 let winner=null,score=Infinity;
 for(const s of state.squads){
  if(!s.alive||s.retired||Math.round(s.x)!==tile.x||Math.round(s.z)!==tile.z)continue;
  const at=project(s.x,terrain(s.x,s.z),s.z);
  const rank=Math.hypot(p.x-at.x,p.y-at.y)+(s.owner===net.slot?0:2)+(s.id===selected?1:0);
  if(rank<score){winner=s;score=rank;}
 }
 return winner;
}
function findSquad(p,bodyOnly=false){
 if(state.phase!=='combat')return null;
 const touch=window.matchMedia('(pointer:coarse)').matches;
 let winner=null,score=Infinity;
 for(const s of state.squads){
  if(!s.alive||s.retired)continue;
  const hit=squadHitScore(p,s,touch);
  // On near-identical overlapping silhouettes, prefer one's own model to an
  // ally's and allow changing selection instead of sticking to the old squad.
  const rank=hit+(s.owner===net.slot?0:.035)+(s.id===selected?.012:0);
  if(hit<Infinity&&rank<score){score=rank;winner=s;}
 }
 if(winner||bodyOnly)return winner;
 // Only when no precise body hit exists, test a small tile-center circle.
 // This avoids the "tap feet -> move" mistake without making weapons or
 // entire formations into oversized selection hitboxes.
 for(const s of state.squads){
  if(!s.alive||s.retired)continue;
  const hit=squadGroundPickScore(p,s,touch);
  const rank=hit+(s.owner===net.slot?0:.035)+(s.id===selected?.012:0);
  if(hit<Infinity&&rank<score){score=rank;winner=s;}
 }
 return winner;
}
function tacticalBattlefieldAction(tile,enemy=null,forced=false){
 const mode=armedTacticalMode;
 if(enemy&&!forced)return {type:'attack',targetId:enemy.id,...tile,...(net.mode!=='guest'||net.tacticalSupported?{mode}:{})};
 return mode==='neutral'?{type:'move',...tile}:{type:'tactical',mode,...tile};
}
function tacticalModeCounts(){
 const counts={neutral:0,attackMove:0,defend:0};
 for(const s of selectedCommandableSquads())counts[squadTacticalMode(s)]++;
 return counts;
}
function updateTacticalDock(){
 const dock=$('tacticalDock');if(!dock)return;
 dock.hidden=state?.phase!=='combat';
 const counts=tacticalModeCounts();
 for(const mode of TACTICAL_MODES){
  const button=$('tactical-'+mode);if(!button)continue;
  button.classList.toggle('armed',armedTacticalMode===mode);
  button.classList.toggle('assigned',counts[mode]>0);
  button.setAttribute('aria-pressed',String(armedTacticalMode===mode));
  button.disabled=mode!=='neutral'&&net.mode==='guest'&&!net.tacticalSupported;
  $('tactical-count-'+mode).textContent=String(counts[mode]);
 }
}
function armTacticalMode(mode){
 if(!validTacticalMode(mode))return;
 if(mode!=='neutral'&&net.mode==='guest'&&!net.tacticalSupported)return notify('These modes require a v4.43 host.',1.8);
 armedTacticalMode=mode;hover=null;dirty=true;updateTacticalDock();
}
for(const mode of TACTICAL_MODES)$('tactical-'+mode).onclick=()=>armTacticalMode(mode);
function defensivePlacementPreview(){
 if(state?.phase!=='combat'||armedTacticalMode!=='defend'||!selectedCommandableSquads().length||
    (state.training&&trainingPlacementArmed)||cameraGesture?.dragged||cameraGesture?.multi)return null;
 const anchor=cameraGesture?.pressedEnemy?.destination||hover;
 return anchor&&!blocked(anchor.x,anchor.z)?{anchor:{x:anchor.x,z:anchor.z},radius:defensiveConfig().defensivePursuitRadius}:null;
}
function enemyBodyPickScore(p,e,touch){
 const scale=e.kind==='brute'?1.28:e.kind==='swift'?.90:1;
 const area=bodyPickEllipse(e.x,terrain(e.x,e.z),e.z,scale,false,touch);
 return Math.hypot((p.x-area.center.x)/area.rx,(p.y-area.center.y)/area.ry);
}
function findEnemy(p,bodyOnly=false){
 if(state.phase!=='combat')return null;
 const touch=window.matchMedia('(pointer:coarse)').matches;
 let winner=null,score=Infinity;
 for(const e of state.enemies){
  if(e.hp<=0)continue;
  const body=enemyBodyPickScore(p,e,touch);
  const hit=bodyOnly?body:Math.min(body,squadGroundPickScore(p,e,touch));
  if(hit<=1&&hit<score){winner=e;score=hit;}
 }
 return winner;
}
function findDownedSquad(p,touch){
 if(state.phase!=='combat'||!selectedCommandableSquads().length)return null;
 const padding=touch?4:1;
 let winner=null,score=Infinity;
 for(const s of state.squads){
  if(s.retired||armyLifecycle(s)!=='dbno')continue;
  const y=terrain(s.x,s.z)+DOWNED_MARKER_HEIGHT,center=project(s.x,y,s.z);
  const r=DOWNED_MARKER_SIZE/2;
  let rx=0,ry=0;
  for(const dx of [-r,r])for(const dz of [-r,r]){
   const corner=project(s.x+dx,y,s.z+dz);
   rx=Math.max(rx,Math.abs(corner.x-center.x));ry=Math.max(ry,Math.abs(corner.y-center.y));
  }
  const hit=Math.max(Math.abs(p.x-center.x)/(rx+padding),Math.abs(p.y-center.y)/(ry+padding));
  if(hit<=1&&(hit<score||hit===score&&s.id<winner.id)){
   winner=s;score=hit;
  }
 }
 return winner?{unit:winner,score}:null;
}
function battlefieldPick(p,tile){
 const touch=window.matchMedia('(pointer:coarse)').matches,downed=findDownedSquad(p,touch);
 if(downed){
  // Compare only visible hits where the marker overlaps another unit. An
  // occupied-tile fallback should not claim the center of a visible marker.
  const unit=findSquad(p,true),enemy=unit?null:findEnemy(p,true);
  const score=unit?squadHitScore(p,unit,touch):enemy?enemyBodyPickScore(p,enemy,touch):Infinity;
  if(downed.score<score)return {unit:null,enemy:null,downed:downed.unit};
  return {unit,enemy,downed:null};
 }
 const unit=findSquad(p)||squadOnOccupiedTile(tile,p);
 return {unit,enemy:unit?null:findEnemy(p),downed:null};
}
// One bounded, nearest-first tile search per click. No per-frame allocation or
// pursuit solver is introduced; all paths still use the existing eight-way pf.
function spacedSquadDestinations(squads,destination){
 const order=[...squads].sort((a,b)=>(a.id===selected?-1:b.id===selected?1:a.id-b.id));
 const selectedIds=new Set(order.map(s=>s.id)),reserved=[];
 for(const s of state.squads)if(s.alive&&!s.retired&&!selectedIds.has(s.id)){
  const end=s.tacticalOrder?.anchor||s.tacticalOrder?.destination||s.route?.at(-1)||s;
  reserved.push({x:end.x,z:end.z});
 }
 const tiles=[];
 for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(!blocked(x,z))tiles.push({x,z});
 tiles.sort((a,b)=>dist(a,destination)-dist(b,destination)||a.z-b.z||a.x-b.x);
 const result=new Map();
 for(const s of order){
  const tile=tiles.find(p=>reserved.every(q=>dist(p,q)>=GROUP_DESTINATION_GAP)&&
   (dist(s,p)<=.65||pf(s,p).length>0));
  if(tile){result.set(s.id,{...tile});reserved.push(tile);}
 }
 return result;
}
function issueArmedBattlefieldOrder(a){
 return runLocalMutation('local-group-order',applyArmedBattlefieldOrder,a);
}
function applyArmedBattlefieldOrder(a){
 if(viewerFocusSession())return false;
 if(!['move','hold','attack','tactical'].includes(a?.type)||(a.type!=='hold'&&(!Number.isInteger(a.x)||!Number.isInteger(a.z)||blocked(a.x,a.z)))){
  disarmTacticalCommand();updateTacticalDock();return false;
 }
 reconcileViewerControls();const squads=selectedCommandableSquads(),mode=armedTacticalMode;
 const spaced=squads.length>1&&(a.type==='move'||a.type==='tactical'||(a.type==='attack'&&a.mode!==undefined&&mode!=='neutral'))?
  spacedSquadDestinations(squads,a):null;
 let issued=0;
 for(const s of squads){
  if(spaced&&!spaced.has(s.id))continue;
  const command={...a,...(spaced?spaced.get(s.id):{})};
  if(command.type==='attack'&&mode==='neutral'){
   delete command.mode;
   // Legacy hosts already accept these coordinates. Current hosts preserve
   // their own canonical base order when mode is omitted, even after a delay.
   const base=s.tacticalOrder?.anchor||s.tacticalOrder?.destination;
   if(base&&squadTacticalMode(s)!=='neutral'){command.x=base.x;command.z=base.z;}
  }
  if(action(s.id,command))issued++;
 }
 // Input is one-shot even on partial/zero acceptance. Assignments are untouched
 // by a cancellation; per-squad guest prediction/ack cleanup stays unchanged.
 disarmTacticalCommand();updateTacticalDock();
 if(issued<squads.length)notify(`Orders issued: ${issued}/${squads.length}. Some squads or destinations were unavailable.`,1.8);
 return issued>0;
}
function commandAt(p,forced=false,pressedId=null,pressedEnemy=null,toggle=false,pressedDowned=null){
 if(net.frameFatal)return false;
 if(state.phase==='showcase')return showcaseCommandAt(p,forced,pressedId);
 if(viewerFocusSession())return false;
 if(state.phase!=='combat'){disarmTacticalCommand();return false;}
 if(state.training&&trainingPlacementArmed&&!forced){disarmTacticalCommand();const tile=pickTile(p);if(tile)trainingSpawnAt(tile.x,tile.z);else notify('Tap a tile within the training field.',1.5);return;}
 // Tapping a moving figure should select the unit beneath the original press,
 // even if it has marched away before pointerup. Right-click forces a ground
 // order (bypassing selection/targeting) using the one-shot armed mode.
 const pressed=pressedId===null?null:state.squads[pressedId];
 const tile=pickTile(p);
 const picked=!forced&&pressedDowned===null&&!(pressed?.alive&&!pressed.retired)?battlefieldPick(p,tile):null;
 const downedId=pressedDowned??(pressedEnemy===null?picked?.downed?.id:null);
 if(!forced&&downedId!=null){
  const target=state.squads[downedId];
  if(armyLifecycle(target)==='dbno'&&!target.retired){
   const helpers=selectedCommandableSquads().filter(h=>canRequestArmyAssist(h,target));
   for(const h of helpers)action(h.id,{type:'assist',targetId:target.id});
   if(!helpers.length){
    if(rescueTrace)rescueTraceEvent('battlefield-assist',{targetId:target.id,result:'no-in-range-selection',selected:[...selectedSquadIds]});
    notify('No selected army is in range to assist.',1.5);
   }
  }
  return;
 }
 const clicked=!forced&&pressed?.alive&&!pressed.retired?pressed:picked?.unit;
 if(clicked){setSelected(clicked.id,toggle);return}
 // Press-lock enemies too. A dead/removed pressed enemy consumes the tap.
 if(!forced){
  const enemy=pressedEnemy!==null?state.enemies.find(e=>e.id===pressedEnemy.id&&e.hp>0):picked?.enemy;
  if(pressedEnemy!==null||enemy){
   if(enemy){const destination=pressedEnemy?.destination||{x:Math.round(enemy.x),z:Math.round(enemy.z)};
    issueArmedBattlefieldOrder(tacticalBattlefieldAction(destination,enemy));}
   if(!enemy){disarmTacticalCommand();updateTacticalDock();}
   return;
  }
 }
 if(tile&&!blocked(tile.x,tile.z))return issueArmedBattlefieldOrder(tacticalBattlefieldAction({x:tile.x,z:tile.z},null,forced));
 disarmTacticalCommand();updateTacticalDock();notify('That tile is blocked or outside the battlefield.',1.2);return false;
}
// Camera gestures are intentionally decoupled from click orders. Any drag,
// pinch or two-finger twist cancels the tap, including when over a soldier.
const activeCanvasPointers=new Map();
let cameraGesture=null;
function cancelViewportGestures(){
 clearFocusExitPress();
 resetViewerFocusInput();
 hover=null;
 const pointers=[...activeCanvasPointers.keys()];
 activeCanvasPointers.clear();cameraGesture=null;pointerDown=null;
 if(hold)finishHold(null,false);
 for(const id of pointers){try{canvas.releasePointerCapture(id);}catch{}}
}
function cancelSessionInput(){
 cancelViewportGestures();
 trainingPlacementArmed=false;disarmTacticalCommand();
}
function gesturePair(){
 if(activeCanvasPointers.size<2)return null;
 const [a,b]=[...activeCanvasPointers.values()].slice(0,2);
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)};
}
function wrapGestureAngle(a){return Math.atan2(Math.sin(a),Math.cos(a))}
function syncFocusAttackHUD(session){
 $('focusTargetState').textContent=session.attackHeld?'Manual':session.attackArmed?(session.targetId===null?'Seeking':'Auto'):'Ready';
 $('focusTarget').setAttribute('aria-pressed',String(session.attackArmed));
}
function syncHeroFocusHUD(){
 const session=viewerFocusSession(),touch=session?.profile==='touch';
 $('stage').classList.toggle('hero-focus-active',!!session);
 $('stage').classList.toggle('hero-focus-touch',touch);
 $('focusTouch').hidden=!touch;
 $('focusExit').hidden=!session;
 $('focusSignal').hidden=!(session?.viewStale||session?.inputSuspended);
 $('focusEnter').hidden=!!session||!canEnterViewerFocus()||!focusEligible(state.squads[selected],net.slot);
 if(!touch)return;
 syncFocusAttackHUD(session);
 for(let i=0;i<4;i++){
  const button=$('focusSkill'+i),cd=session.squad[i===0?'cooldown':`cooldown${i+1}`]||0;
  button.hidden=i>=session.squad.cost;
  button.disabled=cd>.05;
  $('focusCD'+i).textContent=cd>.05?Math.ceil(cd)+'s':'';
 }
 if(!focusView.stick)$('focusThumb').style.transform='';
 if(!focusView.skillDrag)$('focusCancel').hidden=true;
}
function activateHeroFocus(profile='pc'){
 if(viewerFocusSession())return false;
 cancelSessionInput();
 if(!enterViewerFocus(profile))return false;hover=null;syncHeroFocusHUD();
 return true;
}
function focusPinchDistance(){
 if(focusView.canvasTouches.size<2)return null;
 const [a,b]=focusView.canvasTouches.values();
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
function resetFocusCanvasTouches(){
 const ids=[...focusView.canvasTouches.keys()];
 focusView.canvasTouches.clear();focusView.canvasTap=null;focusView.pinchDistance=null;
 for(const id of ids){try{canvas.releasePointerCapture(id);}catch{}}
}
function beginFocusCanvasTouch(e){
 const point=canvasPos(e),id=e.pointerId;
 focusView.canvasTouches.set(id,point);
 if(focusView.canvasTouches.size===1)focusView.canvasTap={id,point,target:findEnemy(point)};
 else focusView.canvasTap=null;
 focusView.pinchDistance=focusPinchDistance();
 try{canvas.setPointerCapture(id)}catch{}
}
function moveFocusCanvasTouch(session,e,point){
 if(!focusView.canvasTouches.has(e.pointerId))return;
 focusView.canvasTouches.set(e.pointerId,point);
 const tap=focusView.canvasTap;
 if(tap&&Math.hypot(tap.point.x-point.x,tap.point.y-point.y)>13)focusView.canvasTap=null;
 const distance=focusPinchDistance();
 if(distance!==null&&focusView.pinchDistance!==null)zoomHeroFocusCamera(session,focusView.pinchDistance/distance);
 focusView.pinchDistance=distance;
}
function finishFocusCanvasTouch(e,cancelled){
 if(!focusView.canvasTouches.delete(e.pointerId))return false;
 const session=viewerFocusSession(),tap=focusView.canvasTap;
 focusView.canvasTap=null;focusView.pinchDistance=focusPinchDistance();
 if(session&&!cancelled&&tap?.id===e.pointerId&&tap.target){
  const point=canvasPos(e);
  if(Math.hypot(tap.point.x-point.x,tap.point.y-point.y)<=13)requestFocusTarget(session,'manual',tap.target.id);
 }
 return true;
}
canvas.addEventListener('pointerdown',e=>{
 if(net.frameFatal)return;
 const focus=viewerFocusSession();
 if(focus){
  if(state.paused)return;
  if(focus.profile==='touch'){
   if(e.button===0&&e.pointerType==='touch'){
    if(e.cancelable)e.preventDefault();
    beginFocusCanvasTouch(e);
   }else if(e.button===0){
    const target=findEnemy(canvasPos(e));
    if(target)requestFocusTarget(focus,'manual',target.id);
   }
   return;
  }
  if(e.button===0&&e.pointerType==='mouse'&&(e.buttons&1)&&focusView.attackPointer===null){
   if(e.cancelable)e.preventDefault();
   focusView.pointer=canvasPos(e);
   updateViewerFocusInput();
   const target=findEnemy(focusView.pointer,true);
   if(requestPCFocusAttack(focus,'press',target?.id)){
    focusView.attackPointer=e.pointerId;
    try{canvas.setPointerCapture(e.pointerId)}catch{}
   }
  }
  return;
 }
 if(e.button===2)return; // contextmenu confirms the armed ground order
 if(e.cancelable)e.preventDefault();
 const p=canvasPos(e);
 hover=pickTile(p); // Preview only; pointerup confirms the destination.
 activeCanvasPointers.set(e.pointerId,p);
 if(activeCanvasPointers.size===1){
  const {unit,enemy,downed}=battlefieldPick(p,hover);
  cameraGesture={pid:e.pointerId,start:p,last:p,pressedId:unit?.id??null,
   pressedDowned:downed?.id??null,
   pressedEnemy:enemy?{id:enemy.id,destination:{x:Math.round(enemy.x),z:Math.round(enemy.z)}}:null,dragged:false,
   orbit:!!e.altKey||e.button===1,multi:false,pair:null,toggle:!!e.shiftKey};
 }else if(cameraGesture){
  cameraGesture.multi=true;cameraGesture.dragged=true;cameraGesture.pair=gesturePair();
 }
 try{canvas.setPointerCapture(e.pointerId)}catch{}
});
canvas.addEventListener('pointermove',e=>{
 if(net.frameFatal)return;
 const p=canvasPos(e);
 if(e.pointerType!=='touch')focusView.lastMouse=p;
 const focus=viewerFocusSession();
 if(focus){
  if(e.pointerType==='touch')moveFocusCanvasTouch(focus,e,p);
  else focusView.pointer=p;
  if(focusView.attackPointer===e.pointerId&&Number.isInteger(e.buttons)&&!(e.buttons&1))releaseFocusMouse('release');
  return;
 }
 if(!activeCanvasPointers.has(e.pointerId)){
  if(e.pointerType!=='touch')hover=pickTile(p);
  return;
 }
 activeCanvasPointers.set(e.pointerId,p);
 if(!cameraGesture)return;
 if(activeCanvasPointers.size>=2){
  const before=cameraGesture.pair,now=gesturePair();
  cameraGesture.multi=true;cameraGesture.dragged=true;
  if(before&&now){
   panCameraPixels({x:before.x,y:before.y},{x:now.x,y:now.y});
   zoomCameraAt(before.dist/now.dist,{x:now.x,y:now.y});
   const radians=wrapGestureAngle(now.angle-before.angle);
   if(Math.abs(radians)>.012)turnCamera(-radians);
  }
  cameraGesture.pair=now;hover=null;return;
 }
 if(cameraGesture.pid!==e.pointerId||cameraGesture.multi)return;
 const start=cameraGesture.start;
 if(Math.hypot(p.x-start.x,p.y-start.y)>(e.pointerType==='touch'?13:8))cameraGesture.dragged=true;
 if(cameraGesture.dragged){
  if(cameraGesture.orbit){turnCamera((p.x-cameraGesture.last.x)*.008)}
  else panCameraPixels(cameraGesture.last,p);
  hover=null;
 }else hover=pickTile(p);
 cameraGesture.last=p;
});
function releaseFocusMouse(edge){
 if(focusView.attackPointer===null)return;
 focusView.attackPointer=null;
 requestPCFocusAttack(viewerFocusSession(),edge);
}
function finishCanvasPointer(e,cancelled=false){
 if(net.frameFatal)return;
 if(finishFocusCanvasTouch(e,cancelled))return;
 if(focusView.attackPointer===e.pointerId){
  releaseFocusMouse(cancelled?'cancel':'release');
  return;
 }
 const p=canvasPos(e),known=activeCanvasPointers.has(e.pointerId);
 if(!known)return;
 const g=cameraGesture;
 activeCanvasPointers.delete(e.pointerId);
 if(!cancelled&&g&&!g.dragged&&!g.multi&&g.pid===e.pointerId&&
    Math.hypot(p.x-g.start.x,p.y-g.start.y)<(e.pointerType==='touch'?20:10)){
  commandAt(p,false,g.pressedId,g.pressedEnemy,g.toggle,g.pressedDowned);
 }
 if(cancelled||g?.dragged||g?.multi){disarmTacticalCommand();updateTacticalDock();}
 if(!activeCanvasPointers.size)cameraGesture=null;
 else if(cameraGesture){cameraGesture.multi=true;cameraGesture.dragged=true;cameraGesture.pair=gesturePair();}
 hover=null;
}
canvas.addEventListener('pointerup',localMutationHandler('local-battlefield-pointer',finishCanvasPointer));
canvas.addEventListener('pointercancel',e=>finishCanvasPointer(e,true));
canvas.addEventListener('lostpointercapture',e=>finishCanvasPointer(e,true));
// MouseEvent is delivered for each button release. PointerEvent is only
// delivered when the final button in a mouse chord is released.
window.addEventListener('mouseup',e=>{if(e.button===0)releaseFocusMouse('release');},true);
window.addEventListener('pointercancel',e=>{if(e.pointerId===focusView.attackPointer)releaseFocusMouse('cancel');},true);
canvas.addEventListener('pointerleave',()=>{hover=null});
canvas.addEventListener('wheel',e=>{
 if(e.cancelable)e.preventDefault();
 const focus=viewerFocusSession();
 if(focus?.profile==='touch')return;
 const unit=focus?(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1):1;
 const factor=Math.exp(clamp(e.deltaY*unit,-260,260)*.0014);
 if(focus){zoomHeroFocusCamera(focus,factor);return;}
 zoomCameraAt(factor,canvasPos(e));
},{passive:false});
canvas.addEventListener('contextmenu',localMutationHandler('local-battlefield-pointer',e=>{e.preventDefault();commandAt(canvasPos(e),true);}));
// A compact camera dock is easier to reach on Android than keyboard modifiers.
$('cameraIn').onclick=()=>zoomCameraAt(.83,{x:canvas.clientWidth/2,y:canvas.clientHeight/2});
$('cameraOut').onclick=()=>zoomCameraAt(1.2,{x:canvas.clientWidth/2,y:canvas.clientHeight/2});
$('cameraRotate').onclick=()=>turnCamera(Math.PI/4);
$('cameraHome').onclick=()=>{if(state.phase==='showcase')showcaseHome();else{resetCameraView();resize()}};
$('cameraFollow').onclick=()=>toggleCameraFollow();
$('focusEnter').onclick=e=>activateHeroFocus(e.pointerType==='touch'||(!e.pointerType&&window.matchMedia('(pointer: coarse)').matches)?'touch':'pc');
const focusExit=$('focusExit');
let focusExitPress=null,focusExitTouchClick=false;
function clearFocusExitPress(){
 const press=focusExitPress;focusExitPress=null;
 if(press&&focusExit.hasPointerCapture(press.id))focusExit.releasePointerCapture(press.id);
}
function exitViewerFocus(){
 if(!viewerFocusSession())return;
 stopViewerFocus();syncHeroFocusHUD();canvas.focus({preventScroll:true});
}
focusExit.onpointerdown=e=>{
 if(e.button!==0||focusExitPress)return;
 focusExitTouchClick=e.pointerType==='touch';
 if(!focusExitTouchClick)return;
 // Settle any pending viewport change before claiming the first new tap.
 measurePlayableView();
 const session=viewerFocusSession();
 if(!session||rotateDevice.open)return;
 e.preventDefault();
 focusExitPress={id:e.pointerId,x:e.clientX,y:e.clientY,session};
 focusExit.setPointerCapture(e.pointerId);
};
focusExit.onpointermove=e=>{
 const press=focusExitPress;
 if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)clearFocusExitPress();
};
focusExit.onpointercancel=focusExit.onlostpointercapture=e=>{
 if(focusExitPress?.id===e.pointerId)clearFocusExitPress();
};
focusExit.onpointerup=e=>{
 const press=focusExitPress;
 if(press?.id!==e.pointerId)return;
 clearFocusExitPress();
 if(press.session===viewerFocusSession()&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<=12&&
    focusExit.contains(document.elementFromPoint(e.clientX,e.clientY)))exitViewerFocus();
};
focusExit.onclick=e=>{
 if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||e.detail&&focusExitTouchClick)return;
 exitViewerFocus();
};
const focusStick=$('focusStick');
function moveFocusStick(e){
 const stick=focusView.stick,session=viewerFocusSession();
 if(stick?.id!==e.pointerId||!session||session.viewStale||state.paused)return;
 const rect=focusStick.getBoundingClientRect();
 const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
 const scale=Math.max(rect.width*.36,Math.hypot(x,y));
 stick.right=x/scale;stick.forward=-y/scale;
 updateViewerTouchMovement(session);
 $('focusThumb').style.transform=`translate(${stick.right*rect.width*.29}px,${-stick.forward*rect.width*.29}px)`;
}
focusStick.onpointerdown=e=>{
 const session=viewerFocusSession();
 if(focusView.stick||session?.profile!=='touch'||session.viewStale||state.paused)return;
 e.preventDefault();focusView.stick={id:e.pointerId,right:0,forward:0};
 focusStick.setPointerCapture(e.pointerId);moveFocusStick(e);
};
focusStick.onpointermove=moveFocusStick;
focusStick.onpointerup=focusStick.onpointercancel=focusStick.onlostpointercapture=e=>{
 if(focusView.stick?.id!==e.pointerId)return;
 focusView.stick=null;$('focusThumb').style.transform='';
 const session=viewerFocusSession();
 if(session?.profile==='touch')updateViewerTouchMovement(session);
};
function focusDragHeading(gesture,e){
 const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
 if(Math.hypot(x,y)<12)return gesture.heading;
 const {dx,dz}=focusWorldDirection(x,-y);
 return Math.atan2(dx,dz);
}
const focusAttackButton=$('focusTarget');
const FOCUS_ATTACK_HOLD_MS=200;
function updateTouchAttackGesture(session){
 const drag=focusView.attackDrag;
 if(!drag||drag.heading!==null||drag.held||!session.touchMoving)return;
 drag.moved=true;
 // After classification, these pointer streams never switch between hold and cone.
 if(performance.now()-drag.startedAt>=FOCUS_ATTACK_HOLD_MS)drag.held=requestTouchFocusAttack(session,'press');
}
focusAttackButton.onclick=e=>{if(e.detail===0)requestFocusTarget(viewerFocusSession(),'tap');};
focusAttackButton.onpointerdown=e=>{
 const session=viewerFocusSession();
 if(e.button!==0||session?.profile!=='touch'||session.viewStale||state.paused||focusView.attackDrag)return;
 e.preventDefault();
 focusView.attackDrag={id:e.pointerId,x:e.clientX,y:e.clientY,heading:null,
  startedAt:performance.now(),held:false,moved:!!session.touchMoving};
 focusAttackButton.setPointerCapture(e.pointerId);
};
focusAttackButton.onpointermove=e=>{
 const drag=focusView.attackDrag;
 if(drag?.id===e.pointerId&&!drag.held)drag.heading=focusDragHeading(drag,e);
};
focusAttackButton.onpointerup=e=>{
 const drag=focusView.attackDrag;
 if(drag?.id!==e.pointerId)return;
 focusView.attackDrag=null;
 const session=viewerFocusSession();
 if(drag.held){requestTouchFocusAttack(session,'release');return;}
 const heading=focusDragHeading(drag,e);
 requestFocusTarget(session,heading!==null?'cone':drag.moved?'strike':'tap',heading);
};
focusAttackButton.onpointercancel=focusAttackButton.onlostpointercapture=e=>{
 const drag=focusView.attackDrag;
 if(drag?.id!==e.pointerId)return;
 focusView.attackDrag=null;
 if(drag.held)requestTouchFocusAttack(viewerFocusSession(),'cancel');
};

const focusCancelZone=$('focusCancel');
function overFocusCancel(e){
 const box=focusCancelZone.getBoundingClientRect();
 return e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;
}
for(let i=0;i<4;i++){
 const button=$('focusSkill'+i);
 button.onclick=e=>{if(e.detail===0)requestFocusSkill(viewerFocusSession(),i);};
 button.onpointerdown=e=>{
  const session=viewerFocusSession();
  if(e.button!==0||focusView.skillDrag||session?.profile!=='touch'||state.paused||!setFocusSkillAiming(session,true))return;
  e.preventDefault();
  focusView.skillDrag={id:e.pointerId,which:i,x:e.clientX,y:e.clientY,heading:null,cancelled:false};
  button.setPointerCapture(e.pointerId);
  focusCancelZone.hidden=false;
 };
 button.onpointermove=e=>{
  const drag=focusView.skillDrag;
  if(drag?.id!==e.pointerId)return;
  drag.cancelled=overFocusCancel(e);
  if(i===0&&!drag.cancelled)drag.heading=focusDragHeading(drag,e);
 };
 button.onpointerup=e=>{
  const drag=focusView.skillDrag;
  if(drag?.id!==e.pointerId)return;
  const cancelled=overFocusCancel(e),session=viewerFocusSession();
  focusView.skillDrag=null;focusCancelZone.hidden=true;
  if(cancelled||!requestFocusSkill(session,i,i===0?focusDragHeading(drag,e):null))setFocusSkillAiming(session,false);
 };
 button.onpointercancel=button.onlostpointercapture=e=>{
  if(focusView.skillDrag?.id!==e.pointerId)return;
  focusView.skillDrag=null;focusCancelZone.hidden=true;
  setFocusSkillAiming(viewerFocusSession(),false);
 };
}

// User-controlled A/B test: return instantly to the exact Clean Slate appearance.
function updateShadowToggle(){
 renderer.shadowMap.enabled=shadowsEnabled;
 sun.castShadow=shadowsEnabled;
 for(const receiver of shadowReceivers)receiver.visible=shadowsEnabled;
 const button=$('shadowBtn');
 button.textContent=shadowsEnabled?'◩ Shadows ON':'◨ Shadows OFF';
 button.setAttribute('aria-pressed',String(shadowsEnabled));
 button.title=shadowsEnabled?'Disable cast shadows to compare with Clean Slate':'Enable directional cast shadows';
}
$('shadowBtn').onclick=()=>{shadowsEnabled=!shadowsEnabled;updateShadowToggle();dirty=true;notify(shadowsEnabled?'Hard sunlight shadows enabled':'Clean Slate lighting (shadows disabled)',1.35)};
updateShadowToggle();
// Viewer-local policy: selective retains casters and terrain receivers, while
// full restores the original figure-sphere shading on the very next draw.
function updateReceiverPolicyToggle(){
 const button=$('receiverPolicyBtn');
 button.textContent=selectiveShadowReceiversEnabled?'◧ Sphere fast':'◩ Sphere full';
 button.setAttribute('aria-pressed',String(selectiveShadowReceiversEnabled));
 button.title=selectiveShadowReceiversEnabled?'Fast: character sphere receiver overlays off; terrain shadows and casters retained. Tap for full receiver shading. Performance Lab overrides this choice.':'Full: original character sphere shadow receivers. Tap for fast shading. Performance Lab overrides this choice.';
}
function setSelectiveReceiverPolicy(enabled){
 selectiveShadowReceiversEnabled=!!enabled;
 updateReceiverPolicyToggle();
 dirty=true;
}
$('receiverPolicyBtn').onclick=()=>{
 if(benchmarkRun){notify('Performance Lab owns rendering during a capture.',1.8);return;}
 setSelectiveReceiverPolicy(!selectiveShadowReceiversEnabled);
 notify(selectiveShadowReceiversEnabled?'Fast sphere rendering active':'Original sphere receiver shading restored',1.8);
};
updateReceiverPolicyToggle();
$('pauseBtn').onclick=localMutationHandler('local-pause',()=>{if(net.mode==='guest'||battlefieldRecoveryPaused()||state.phase!=='combat')return;state.paused=!state.paused;
 if(state.paused){
  resetViewerFocusInput();
  for(const session of heroFocusSessions.values())clearHeroFocusInput(session);
 }
 dirty=true;syncHUD();});
$('speedBtn').onclick=localMutationHandler('local-speed',()=>{if(net.mode==='guest'||battlefieldRecoveryPaused()||state.phase!=='combat')return;state.speed=state.speed===1?2:1;syncHUD();});
$('resetBtn').onclick=$('playAgain').onclick=()=>{
 if(net.frameFatal)return exitFrameFailure();
 return runLocalMutation('local-return-to-menu',net.mode==='guest'||net.mode==='host'?leaveLocal:reset);
};
window.addEventListener('keyup',e=>focusView.keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{focusView.lastMouse=null;cancelViewportGestures();});
window.addEventListener('keydown',e=>{
 if(net.frameFatal)return;
 if(state.phase==='showcase'){showcaseKeyCommand(e);return;}
 if(e.key.toLowerCase()==='escape'&&state?.phase==='shop'&&pendingShopPurchase){e.preventDefault();cancelShopPurchase();return}
 const active=document.activeElement,choiceInput=active?.tagName==='INPUT'&&['checkbox','radio','button'].includes(active.type);
 if((['INPUT','TEXTAREA','SELECT'].includes(active?.tagName)&&!choiceInput)||active?.isContentEditable||e.isComposing||!$('upgradeLedger').hidden||!$('lobby').hidden||state.phase!=='combat'||state.ended)return;
 if(e.key===' '&&(choiceInput||['BUTTON','SUMMARY'].includes(active?.tagName)))return;
 // Physical digits survive Shift punctuation. Ctrl+Shift+digit is a Set
 // alternative; native Ctrl+digit may be reserved by the browser tab strip.
 const digit=/^Digit[0-9]$/.test(e.code||'')?Number(e.code.slice(-1)):Number(e.key);
 const groupDigit=Number.isInteger(digit)&&digit>=1&&digit<=MAX_CONTROL_GROUPS;
 const k=groupDigit?String(digit):e.key.toLowerCase();
 const focus=viewerFocusSession();
 if(focus){
  if(k===' '||k==='escape'){
   if(!e.repeat&&!(e.key===' '&&active?.id==='focusExit')){e.preventDefault();$('pauseBtn').click();}
   return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(['w','a','s','d','q','e','r','f'].includes(k))e.preventDefault();
  if(focus.profile==='pc'&&FOCUS_MOVE_KEYS.has(k)&&!state.paused)focusView.keys.add(k);
  if(!e.repeat&&['q','e','r','f'].includes(k)&&(k!=='f'||e.shiftKey)){
   updateViewerFocusInput();
   requestFocusSkill(focus,['q','e','r','f'].indexOf(k));
  }
  return;
 }
 if(k==='a'&&e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(!e.repeat)selectAllSquads();return;}
 if((e.ctrlKey||e.metaKey||e.altKey)&&!groupDigit)return;
 if(TACTICAL_KEYBINDS[k]){
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  if(e[FORMATION_KEY_MODIFIER]){if(state.squads[selected]?.archetype==='hero')action(selected,{type:'formation',key:fkeys[k]});}
  else armTacticalMode(TACTICAL_KEYBINDS[k]);
  return;
 }
 if(k==='escape'&&e.repeat)return;
 if(k==='escape'&&armedTacticalMode!=='neutral'){e.preventDefault();disarmTacticalCommand();updateTacticalDock();return;}

 if(['home','arrowup','arrowdown','arrowleft','arrowright','[',']','+','-','='].includes(k)){
  e.preventDefault();
  if(k==='home'){resetCameraView();resize()}
  else if(k==='[')turnCamera(-Math.PI/8);
  else if(k===']')turnCamera(Math.PI/8);
  else if(k==='+'||k==='=')zoomCameraAt(.86,{x:canvas.clientWidth/2,y:canvas.clientHeight/2});
  else if(k==='-')zoomCameraAt(1.16,{x:canvas.clientWidth/2,y:canvas.clientHeight/2});
  else {
   const step=e.shiftKey?1.4:.65;
   const right={x:Math.cos(cameraRig.yaw),z:-Math.sin(cameraRig.yaw)};
   const forward={x:-Math.sin(cameraRig.yaw),z:-Math.cos(cameraRig.yaw)};
   const dx=(k==='arrowright'?1:k==='arrowleft'?-1:0)*step;
   const dy=(k==='arrowup'?1:k==='arrowdown'?-1:0)*step;
   moveCameraKeys(right.x*dx+forward.x*dy,right.z*dx+forward.z*dy);
  }
  return;
 }
 if(groupDigit||[' ','q','e','r','f','z','x','c','h','escape'].includes(k))e.preventDefault();
 if(groupDigit){
  if(e.repeat||e.altKey||e.metaKey)return;
  const number=Number(k);
  if(e.ctrlKey||e.shiftKey){assignControlGroup(number,!e.ctrlKey&&e.shiftKey);refreshSelectionUI();}
  else activateControlGroup(number);
 }
 else if(['q','e'].includes(k)&&state.squads[selected]?.archetype==='regiment'){
  const target=regimentHalfForKey(state.squads[selected],k);
  if(target?.alive&&!target.retired)setSelected(target.id);
 }
 else if(k==='f'){
  if(e.repeat)return;
  if(e.shiftKey){const unit=state.squads[selected];if(unit?.archetype==='lone'&&unit.cost>=4)action(selected,{type:'skill',which:3});}
  else if(!activateHeroFocus())toggleCameraFollow();
 }
 else if(['q','e','r'].includes(k))action(selected,{type:'skill',which:['q','e','r'].indexOf(k)});
 else if(k==='h')issueArmedBattlefieldOrder({type:'hold'});
 else if(k===' '||k==='escape')$('pauseBtn').click()
});
// The card's numeric values describe the owner's CURRENT roster, not a
// permanent promise: living soldier counts and formations can change in combat.
const REWARD_INFO={
 'hero-extra-whirlwind-spin':{name:'Additional Whirlwind Spin',unit:'Lone Hero · Whirlwind',description:'Adds one Secondary spin with 100% of normal Whirlwind damage. Checks enemies in range again when it lands.',details:'360° · 2.3-tile radius · same 12s E cooldown.'},
 'kael-coordinated-attack':{name:"Kael's Coordinated Attack",unit:'Kael · Lancer Warband',description:'After 5s, the next regular spear hit calls eligible allied squads within 9 tiles to make one 20%-power Secondary attack on that same target.',details:'2-tile spear · no additional Kael attack · no normal cooldown reset.'},
 'regiment-archer-backup':{name:'Archer Backup',unit:'Melee Regiments · both detachments',description:'Replaces a rear melee soldier with an independently firing backup archer, dealing 50% of that detachment’s current combined ATK.',details:'3.4-tile bow range · 1.08s attack interval · fire while marching.'},
 'lone-damage-training':{name:'Damage Training',unit:'Lone Heroes · all damage',description:'Increases all damage from Lone Hero attacks, skills and damaging passives by 10% per rank, up to 50%.',details:'Rank 1–5 · additive bonus · applies only once per hit.'},
 'wren-piercing-strike':{name:'Piercing Strike',unit:'Wren · Archer Warband',description:'Every fifth Main Attack is replaced by a five-tile piercing shot. Each target in its path takes 70% of current combined Warband attack power.',details:'Full damage per target · casualties already included in power · counts as one Main Attack.'},
 'regiment-inspired-strike':{name:'Inspired Strike',unit:'Regiments · Alpha & Bravo',description:'Every third Main Attack causes a Secondary splash centered on the struck enemy. Damage rises 10% per rank to 40%.',details:'Center impact plus 4 adjacent cardinal tiles · independent Q/E counters · killing blows still trigger.'},
 'lone-movement-training':{name:'Movement Training',unit:'Lone Heroes · marching',description:'Increases normal walking and marching speed by 10%. Does not speed up attack animations, casts or special movement.',details:'Single rank · current move-speed calculation.'},
 'bran-blocking-presence':{name:'Blocking Presence',unit:'Bran · Vanguard Warband',description:'Slows the first 3 enemies in Bran’s 3×3 area to 35% move speed. Fixed locks, released on exit or death.',details:'1 tile in each direction including diagonals · no full immobilization · attacks unaffected.'},
 'regiment-intimidating-banner':{name:'Intimidating Banner',unit:'Melee Regiments · both detachments',description:'Every enemy in a 3×3 area around either melee detachment moves at 50% speed, with no target cap.',details:'Both Q/E detachments · no stacking · Bran’s stronger 35% slow wins.'},
 'lone-out-of-combat-regeneration':{name:'Regeneration',unit:'Lone Heroes · between fights',description:'Shared army regeneration: after 5 seconds without dealing or receiving actual hostile damage, restore 1% maximum HP every second.',details:'Legacy rank retained · shared baseline does not stack · self-sustain ceiling applies.'},
 'mira-additional-healing':{name:'Additional Healing',unit:'Mira · Healer Warband',description:'Mira heals 1 additional wounded ally per rank, up to 3 targets total. Each extra heal uses ATK with its existing coefficient (12/17 ATK ordinary / 50/17 ATK Mend before current casualty and healing modifiers).',details:'2 ranks · lowest health percentage first · skipped if no other wounded ally · Secondary heals.'},
 'regiment-veterancy-training':{name:'Veterancy Training',unit:'Regiments · Alpha & Bravo',description:'Each normal Main Attack strikes up to one additional enemy per rank, up to 4 targets total.',details:'3 ranks · 100% current surviving-detachment power per extra target · Secondary attacks cannot trigger passives.'}
};
let selectedRewardId=null;
let pendingShopPurchase=null,shopManagementOpen=false;
function cancelShopPurchase(){if(!pendingShopPurchase)return false;pendingShopPurchase=null;uiStamp='';renderFlow();return true;}
function beginShopPurchase(purchase,label,price){
 if(state.phase!=='shop')return;
 pendingShopPurchase={...purchase,label,price};uiStamp='';renderFlow();
}

// v4.41 presentation data only: never parse formatted text or mutate gameplay.
function rewardNumericData(owner,id,options={}){
 const currentRank=upgradeLevel(owner,id),context=options.context==='offer'?'offer':'owned';
 const def=upgradeRegistry.get(id);
 const rank=context==='offer'?(options.rank??currentRank+1):currentRank;
 const model={context,currentRank,rank,effectMetrics:[],entries:[],note:''};
 const metric=(label,value,unit)=>({label,value:Number.isFinite(value)?value:null,unit});
 if(id.startsWith('fallback-coin')){model.effectMetrics=[metric('Supply',1,'supply')];return model;}
 if(!def||!Number.isInteger(rank)||rank<0||rank>def.maxLevel){
  model.note='Numeric preview unavailable for this upgrade or rank.';return model;
 }
 const own=state.squads.filter(s=>s.owner===owner&&s.alive&&!s.retired);
 const label=s=>s.name+(s.archetype==='regiment'?(s.regimentHalf===0?' (Q)':' (E)'):'');
 const add=(s,metrics,note='Snapshot potential; targets and actual HP change are not guaranteed.',name=label(s))=>
  model.entries.push({unitId:s.id,label:name,metrics,note});
 // Pure shared arithmetic; only formatRewardMetric rounds for display.
 const finalDamage=(s,amount,trainingRank=upgradeLevel(s.owner,'lone-damage-training'))=>
  amount*offensiveDamageMultiplier(s,trainingRank);
 const lone=own.filter(s=>s.archetype==='lone');
 const regiments=own.filter(s=>s.archetype==='regiment');
 if(id==='mira-additional-healing'){
  model.effectMetrics=[metric('Up to',1+rank,'targets'),metric('Extra normal heal',(17*2/1.9)*(12/17),'HP/target'),metric('Extra Mend',(17*2/1.9)*(50/17),'HP/target')];
  for(const s of own.filter(s=>s.archetype==='hero'&&s.type==='healer'))add(s,
   [metric('Primary normal heal',currentCombinedATK(s)*recoveryStat(s,'healingDealt',1),'HP'),metric('Primary Mend',currentCombinedATK(s)*(72/17)*recoveryStat(s,'healingDealt',1),'HP'),metric('Additional',rank,'targets'),metric('Secondary power',70,'% nominal healing')],
   'Distinct wounded allies in range, including other owners; capped by missing HP. No extra target means no extra heal.');
 }else if(id==='lone-damage-training'){
  model.effectMetrics=[metric('Damage multiplier',1+.1*rank,'×'),metric('Additive bonus',10*rank,'%')];
  for(const s of lone){const power=phase2SurvivingPower(s);add(s,
   [metric('Basic',finalDamage(s,power,rank),'damage/target'),
    metric('Wide Slash',finalDamage(s,power*1.5,rank),'damage/target'),
    metric('Whirlwind per spin',finalDamage(s,power,rank),'damage/target')],
   'Snapshot potential with current stance/aura and displayed rank; fractional values match resolution before display rounding. Examples only: other damaging skills also receive the multiplier.');}
 }else if(id==='hero-extra-whirlwind-spin'){
  model.effectMetrics=[metric('Additional',rank,'spin'),metric('Spin power',100,'% Whirlwind power')];
  for(const s of lone.filter(s=>s.cost>=2))add(s,[metric('Bonus spin',rank?finalDamage(s,phase2SurvivingPower(s)):0,'damage/target')],
   'Snapshot potential including currently owned Damage Training; the bonus spin checks targets again.');
 }else if(id==='wren-piercing-strike'){
  model.effectMetrics=[metric('Power',70,'% surviving power'),metric('Every',5,'Main attacks')];
  for(const s of own.filter(s=>s.archetype==='hero'&&s.type==='archer'))add(s,
   [metric('Piercing hit',phase2SurvivingPower(s)*.7,'damage/target')],
   'Snapshot potential per enemy in the line; replaces the fifth Main Attack. No target-count or total-damage prediction.');
 }else if(id==='regiment-inspired-strike'){
  model.effectMetrics=[metric('Splash power',rank*10,'% surviving power'),metric('Every',3,'Main attacks')];
  for(const s of regiments)add(s,[metric('Secondary splash',phase2SurvivingPower(s)*rank*.10,'damage/target')],
   'Snapshot potential on four cardinal neighbor tiles, not diagonals; the center receives its original Main hit only.');
 }else if(id==='regiment-veterancy-training'){
  model.effectMetrics=[metric('Up to',rank+1,'total targets'),metric('Additional',rank,'targets')];
  for(const s of regiments)add(s,[metric('Each Secondary hit',phase2SurvivingPower(s),'damage/target')],
   'Snapshot potential per distinct in-range extra enemy; unused extra attacks are skipped.');
 }else if(id==='regiment-archer-backup'){
  model.effectMetrics=[metric('Power',50,'% current combined ATK'),metric('Interval',1.08,'s'),metric('Range',3.4,'tiles')];
  for(const s of regiments.filter(phase2IsMeleeRegiment))add(s,
   [metric('Backup arrow',rank&&s.soldiers>=1?phase2SurvivingPower(s)*.5:0,'damage/arrow')],
   'Snapshot potential includes casualties, current formation and support aura. Backup must survive and find a target.');
 }else if(id==='kael-coordinated-attack'){
  model.effectMetrics=[metric('Readiness',5,'s'),metric('Participation radius',9,'tiles'),metric('Power',20,'% surviving power')];
  for(const kael of own.filter(s=>s.archetype==='hero'&&s.type==='lancer')){
   for(const s of own.filter(s=>s!==kael&&hasOffensiveAttackCapability(s)&&dist(s,kael)<=9+1e-6&&(!phase2RegimentHasBackup(s)||s.soldiers>1))){
    const amount=phase2SurvivingPower(s)*.2;
    if(amount>0)add(s,[metric('Follow-up',finalDamage(s,amount),'damage/target')],
     'Conditional snapshot potential: participant must reach Kael’s surviving spear target; ranged follow-up may lose its target. No combined total.',`${kael.name} → ${label(s)}`);
   }
  }
  model.note='Participants depend on the actual spear target and reach; no meaningful combined damage total is available.';
 }else if(id==='lone-movement-training'){
  model.effectMetrics=[metric('March multiplier',rank?1.10:1,'×')];
  for(const s of lone)add(s,[metric('Marching',marchMaxSpeed(s)/(currentRank?1.10:1)*(rank?1.10:1),'tiles/s')],
   'Current stance snapshot; walking only, not attack/cast speed.');
 }else if(id==='lone-out-of-combat-regeneration'){
  model.effectMetrics=[metric('Recovery',1,'% max HP/tick'),metric('Tick interval',1,'s'),metric('First tick after combat',6,'s')];
  for(const s of lone)add(s,[metric('Nominal tick',s.maxHp*armyRegenerationStats(s).rate*recoveryStat(s,'healingReceived',1),'HP/tick'),metric('Current HP',Math.ceil(s.hp),'HP'),metric('Maximum HP',s.maxHp,'HP')],
   'Shared baseline, independent of legacy rank. Actual hostile HP loss resets the delay; self-sustain ceiling applies.');
 }else if(id==='bran-blocking-presence'){
  model.effectMetrics=[metric('Up to',rank?3:0,'targets'),metric('Enemy move multiplier',rank?.35:1,'×')];
  for(const s of own.filter(s=>s.archetype==='hero'&&s.type==='vanguard'))add(s,[metric('Currently locked',(s.branHeldIds||[]).length,'targets')],
   '3×3 area; first entrants retain locks until exit/death. Attacks unchanged; strongest slow wins.');
 }else if(id==='regiment-intimidating-banner'){
  model.effectMetrics=[metric('Enemy move multiplier',rank?.50:1,'×')];
  for(const s of regiments.filter(phase2IsMeleeRegiment))add(s,[],
   'Unlimited enemies in each detachment’s 3×3 area; no stacking, strongest slow wins.');
 }else model.note='Numeric preview unavailable for this upgrade.';
 return model;
}
function formatRewardMetric(m){
 if(m.value===null)return `${m.label}: unavailable`;
 const value=Number(m.value.toFixed(2));
 return m.unit==='×'?`${m.label}: ×${m.value.toFixed(2)}`:`${m.label}: ${value} ${m.unit}`;
}
function rewardNumericRows(owner,id,options={}){
 return rewardNumericData(owner,id,options).entries.map(row=>
  `${row.label}: ${row.metrics.map(formatRewardMetric).join(' · ')}${row.metrics.length?' · ':''}${row.note}`);
}
function rewardSummary(owner,id,options={}){
 const numeric=rewardNumericData(owner,id,options);
 const rows=numeric.entries.map(row=>`${row.label}: ${row.metrics.map(formatRewardMetric).join(' · ')}${row.metrics.length?' · ':''}${row.note}`);
 if(id.startsWith('fallback-coin'))return {name:'+1 supply',description:'Adds one supply immediately.',details:'One-time reward for this run.',rows:[],summary:'Supply: 1 supply',numeric};
 const data=REWARD_INFO[id]||{name:id,description:'General upgrade',details:'',unit:'Matching owned units'};
 const rank=upgradeRegistry.has(id)&&Number.isInteger(numeric.rank)?`${numeric.context==='offer'?'Offered':'Owned'} rank ${numeric.rank}`:'';
 const effects=numeric.effectMetrics.map(formatRewardMetric).join(' · ');
 const scope=numeric.entries.length?`${numeric.entries.length} current roster ${numeric.entries.length===1?'entry':'entries'}; snapshot values`:'No current eligible contributors; no numerical roster estimate';
 const summary=[rank,effects,numeric.note,scope].filter(Boolean).join(' · ');
 return {...data,rows,summary,numeric};
}
function renderRewardScreen(me){
 const offers=state.upgradeOffers?.[me]||[];
 const waiting=offers.length===0;
 const cards=$('rewardCards');cards.replaceChildren();
 $('rewardStageLabel').textContent=`Wave ${state.wave}/${encounterWaveLimit()} — Select bonus`;
 $('rewardWallet').textContent=`Supplies: ${state.wallet[me]||0}`;
 $('rewardProgress').textContent=`${players().filter(p=>!state.upgradeOffers?.[p]?.length).length}/${players().length} commanders finished · ${players().map(p=>`P${p+1}: ${state.upgradeOffers?.[p]?.length?'Choosing':'Done'}`).join(' · ')}`;
 if(waiting){selectedRewardId=null;$('rewardConfirm').hidden=true;
  const note=document.createElement('div');note.className='rewardCard';note.innerHTML='<strong>✓ Choice confirmed</strong><small>Waiting for other commanders. Their selections remain private. The shop opens when everyone finishes.</small>';cards.appendChild(note);return;}
 $('rewardConfirm').hidden=false;
 if(!offers.some(o=>o.id===selectedRewardId))selectedRewardId=null;
 for(const offer of offers){
  const r=rewardSummary(me,offer.id,{context:'offer',rank:offer.level}),card=document.createElement('div');
  card.className='rewardCard'+(selectedRewardId===offer.id?' selected':'');
  const select=document.createElement('button');select.type='button';select.className='rewardSelect';
  select.setAttribute('aria-pressed',String(selectedRewardId===offer.id));
  const title=document.createElement('strong');title.textContent=r.name;select.appendChild(title);
  const unit=document.createElement('small');unit.textContent=r.unit||'Fallback reward';select.appendChild(unit);
  const desc=document.createElement('small');desc.textContent=r.description;select.appendChild(desc);
  const stats=document.createElement('div');stats.className='rewardStat';stats.textContent=r.details;select.appendChild(stats);
  if(r.summary){const total=document.createElement('small');total.textContent=r.summary;select.appendChild(total);}
  const current=document.createElement('small');current.textContent=offer.kind==='upgrade'?`Level ${upgradeLevel(me,offer.id)}/${upgradeRegistry.get(offer.id)?.maxLevel||1} → ${offer.level}/${upgradeRegistry.get(offer.id)?.maxLevel||1}`:'Collect +1 supply';select.appendChild(current);
  card.appendChild(select);
  if(r.rows.length){
   const details=document.createElement('details');details.className='rewardExpanded';
   const summary=document.createElement('summary');summary.textContent=`${r.rows.length} roster ${r.rows.length===1?'entry':'entries'} · Show snapshot calculations`;details.appendChild(summary);
   const content=document.createElement('div');content.textContent=r.rows.join(' · ');details.appendChild(content);card.appendChild(details);
  }
  select.onclick=()=>{selectedRewardId=offer.id;cards.querySelectorAll('.rewardCard').forEach(el=>{el.classList.remove('selected');el.querySelector('.rewardSelect')?.setAttribute('aria-pressed','false')});card.classList.add('selected');select.setAttribute('aria-pressed','true');$('rewardConfirm').disabled=false;};
  cards.appendChild(card);
 }
 $('rewardConfirm').disabled=!selectedRewardId;
}
function renderAcquiredUpgrades(me){
 const levels=Object.entries(state.upgradeLevels?.[me]||{}).filter(([,level])=>level>0);
 const target=$('upgradeLedgerRows');target.replaceChildren();
 if(!levels.length){target.textContent='No acquired upgrades yet.';return;}
 for(const [id,level] of levels){
  const row=document.createElement('div');row.className='ledgerEntry';
  const info=rewardSummary(me,id,{context:'owned'});const header=document.createElement('b');header.textContent=`${info.name} · Lv ${level}`;row.appendChild(header);
  const desc=document.createElement('small');desc.textContent=info.description;row.appendChild(desc);
  const stats=document.createElement('small');stats.textContent=info.summary||info.details;row.appendChild(stats);
  target.appendChild(row);
 }
}
$('rewardConfirm').onclick=()=>{if(selectedRewardId&&state.phase==='reward'&&state.upgradeOffers?.[net.slot]?.some(o=>o.id===selectedRewardId))playerAction({type:'reward',id:selectedRewardId});};
for(const id of ['upgradeBagToggle','shopUpgradeBag']){
 $(id).onclick=()=>{
  hudDialogOpener=$(id);$('upgradeLedger').hidden=false;renderAcquiredUpgrades(net.slot);
 };
}
$('upgradeBagClose').onclick=()=>{$('upgradeLedger').hidden=true;};
function renderFlow(){if(!state)return;syncPerformanceLabAccess();if(state.phase==='showcase')return;updateTacticalDock();
 if(typeof renderCombatRecorderControls==='function')renderCombatRecorderControls();
 const me=net.slot;
 const mark=JSON.stringify([state.training,state.phase,state.run?.encounterIndex,state.run?.status,state.run?.completed.length,net.mode,net.slot,state.shopVersion,players().map(p=>[p,state.ready[p]]),state.ready[me],state.wallet[me],state.drafts[me],state.offers[me],state.shopUsed?.[me],state.shopRolls?.[me],state.shopConsolationClaimed?.[me],pendingShopPurchase,shopManagementOpen,state.upgradeOffers?.[me],state.rewardDone,state.rewardStage,state.upgradeLevels?.[me],ownSquads().map(s=>[s.id,s.name,s.cost,s.level,s.hp,s.retired]),net.members.map(m=>m.slot)]);
 if(mark===uiStamp)return;
 uiStamp=mark;
 const phase=state.phase;if(phase!=='combat'&&hold)finishHold(null,false);const start=$('mainMenu'),draft=$('draftScreen'),shop=$('shopScreen'),intermission=$('intermissionScreen');
 if(phase!=='shop')pendingShopPurchase=null;
 $('rewardScreen').hidden=phase!=='reward';if(phase==='reward')renderRewardScreen(me);else selectedRewardId=null;
 const bag=$('upgradeBagToggle');bag.hidden=state.training||!['combat','shop'].includes(phase);
 if(bag.hidden)$('upgradeLedger').hidden=true;else if(!$('upgradeLedger').hidden)renderAcquiredUpgrades(me);
 start.hidden=phase!=='menu'||!$('lobby').hidden;draft.hidden=phase!=='draft';shop.hidden=phase!=='shop';intermission.hidden=phase!=='intermission';
 $('trainingPanel').hidden=!state.training;stage.classList.toggle('training-active',!!state.training);
 $('lobbyBtn').hidden=!!state.training||BUILD_MODE==='solo';
 $('notice').hidden=!!state.training;
 if(state.training)updateTrainingControls();
 if(phase==='intermission'){
  const next=nextEncounter();$('intermissionTitle').textContent=next?.name||'Next encounter';
  $('intermissionSummary').textContent=`${state.run?.completed.length||0} encounter(s) secured · ${state.run?.completed.reduce((n,c)=>n+c.defeated,0)||0} enemies defeated · All surviving squad upgrades, health and supplies retained.`;
  $('intermissionProgress').textContent=`${players().filter(p=>state.ready[p]).length} / ${players().length} commanders ready`;
  $('intermissionReady').disabled=!!state.ready[me];$('intermissionReady').textContent=state.ready[me]?'✓ Ready — waiting':'Continue run';
 }
 if(phase==='draft'){
 const d=state.drafts[me],choices=$('draftChoices'),waiting=!!state.ready[me];choices.replaceChildren();
 const options=d?[{kind:'lone',icon:'⚔',name:'Lone Swordsman',blurb:'Takes 2 slots. One powerful fighter, no soldiers. Starts with Wide Slash (Q) and Whirlwind (E).',cost:'2 of 4 slots'},
 {kind:'hero',icon:'♞',name:(specs.find(s=>s.type===d.hero)||specs[0]).name+' + Squad',blurb:'Random offensive hero. Four soldiers and one active skill. Flexible upgrades later.',cost:'1 of 4 slots'},
 {kind:'regiment',icon:'▥',name:KIND_NAMES[d.regiment]+' Regiment',blurb:'Two independently controlled five-soldier detachments, each with a visual banner carrier. No formations.',cost:'1 of 4 slots'}]:[];
 options.forEach(o=>{const b=document.createElement('button');b.type='button';b.className='draftChoice';b.disabled=waiting;b.innerHTML=`<span class="glyph">${o.icon}</span><span class="kind">${o.kind==='lone'?'Lone hero':o.kind==='hero'?'Hero + army':'Soldiers only'}</span><strong>${o.name}</strong><span class="desc">${o.blurb}</span><span class="cost">${o.cost} · Choose</span>`;b.onclick=()=>playerAction({type:'draft',choice:o.kind});choices.appendChild(b)});
 const opening=waveDifficulty(1,players().length);
 $('draftHint').textContent=waiting?'Your choice is locked. Waiting for the other players.':`Pick ONE offensive starting unit. Wave 1: ${opening.count} enemies (${opening.players}P · ${Math.round(opening.multiplier*100)}%). The other slots remain free.`;
 $('draftProgress').textContent=`${players().filter(p=>state.ready[p]).length} / ${players().length} players drafted`;
 }
 if(phase==='shop'){
 const cash=state.wallet[me]||0,ready=!!state.ready[me],roll=state.shopRolls?.[me]||0;
 $('shopWallet').innerHTML=`${cash} <small>supplies</small>`;
 $('shopHint').textContent=`Wave ${state.wave}/${encounterWaveLimit()} — Select bonus`;
 const items=state.offers[me]||[],used=state.shopUsed[me]||[],offers=$('shopOffers');offers.replaceChildren();
 if(pendingShopPurchase&&(pendingShopPurchase.roll!==undefined&&pendingShopPurchase.roll!==roll||
  pendingShopPurchase.kind==='buy'&&(used[pendingShopPurchase.index]||!shopOfferEligible(me,items[pendingShopPurchase.index]))))pendingShopPurchase=null;
 for(let i=0;i<SHOP_OFFER_COUNT;i++){
  const o=items[i],cell=document.createElement('div');cell.className='offerCell';
  if(!o){cell.classList.add('empty');cell.innerHTML='<small>No offer</small>';offers.appendChild(cell);continue;}
  const purchased=!!used[i],valid=shopOfferEligible(me,o),price=shopOfferPrice(o);
  const label=o.kind==='hero'?(specs.find(s=>s.type===o.type)||specs[0]).name+' + Squad':
   o.kind==='regiment'?KIND_NAMES[o.type]+' Regiment':
   o.kind==='promote'?(state.squads[o.unitId]?.name||'Lone Hero')+' · Hero Slot':'+1 Supply';
  const desc=o.kind==='hero'?'Hero + four soldiers · 1 slot':o.kind==='regiment'?'Two five-soldier groups · 1 slot':
   o.kind==='promote'?'Promote Lone Hero · +1 slot and skill':'Claim once per wave shop';
  const b=document.createElement('button');b.type='button';b.className='offerBtn';b.disabled=purchased||!valid||cash<price;
  if(pendingShopPurchase?.kind==='buy'&&pendingShopPurchase.index===i&&pendingShopPurchase.roll===roll)b.classList.add('selected');
  const badge=purchased?'Purchased':!valid?'Unavailable':cash<price?'Not enough supplies':price?`${price} supplies · Select`:'Free · Claim';
  const title=document.createElement('b');title.textContent=label;
  const description=document.createElement('small');description.textContent=desc;
  const priceLabel=document.createElement('span');priceLabel.textContent=badge;
  b.append(title,description,priceLabel);
  b.onclick=()=>beginShopPurchase({kind:'buy',index:i,roll},label,price);
  cell.appendChild(b);offers.appendChild(cell);
 }
 $('shopManagement').hidden=!shopManagementOpen;
 const roster=$('shopRoster');roster.replaceChildren();
 for(const u of deploymentRoster()){
  const box=document.createElement('div');box.className='rosterItem';
  const header=document.createElement('b');header.textContent=u.name;
  const subtitle=document.createElement('small');subtitle.textContent=`${u.cost} slot${u.cost!==1?'s':''} · ${u.archetype==='regiment'?'Alpha + Bravo':u.alive?'Active':'Routed'}`;
  box.append(header,subtitle);
  const retire=document.createElement('button');retire.type='button';retire.textContent=`Retire · ${SHOP_RETIRE_COST} supplies`;
  retire.disabled=cash<SHOP_RETIRE_COST||ownDeployments(me).length<=1;
  retire.onclick=()=>beginShopPurchase({kind:'retire',unitId:u.id},`Retire ${u.name}`,SHOP_RETIRE_COST);
  box.appendChild(retire);roster.appendChild(box);
 }
 const tx=$('shopTransaction');tx.hidden=!pendingShopPurchase;
 if(pendingShopPurchase){
  $('shopTransactionText').textContent=`${pendingShopPurchase.label} — ${pendingShopPurchase.price?pendingShopPurchase.price+' supplies':'Free'}. Confirm or cancel.`;
  $('shopConfirmPurchase').disabled=cash<pendingShopPurchase.price;
 }
 const rerollPrice=shopRerollPrice(me),discount=invalidShopOffers(me);
 const canReroll=shopCatalog(me).length>0||!state.shopConsolationClaimed?.[me];
 $('shopReroll').textContent=`Reroll · ${rerollPrice} supplies${discount?' (50% off)':''}`;
 $('shopReroll').disabled=cash<rerollPrice||!!pendingShopPurchase||!canReroll;
 $('shopStatus').textContent=ready?'Ready · Purchases and rerolls clear Ready.':`${freeSlots(me)} free slots · Each offer can be claimed once per roll.`;
 $('shopReady').disabled=!!pendingShopPurchase;$('shopReady').textContent=ready?'Cancel Ready':'Ready';
 const hostStart=$('shopStart');hostStart.hidden=net.mode==='guest';
 hostStart.disabled=!players().every(p=>state.ready[p])||players().some(p=>state.upgradeOffers?.[p]?.length);
 hostStart.textContent=state.wave>=encounterWaveLimit()?'Host: Start next stage':'Host: Start next wave';
 }
 syncHUDDialog();
}
$('shopReroll').onclick=()=>{if(state.phase==='shop'&&!pendingShopPurchase)playerAction({type:'purchase',purchase:{kind:'reroll',roll:state.shopRolls?.[net.slot]}})};
$('shopManageToggle').onclick=()=>{shopManagementOpen=!shopManagementOpen;uiStamp='';renderFlow()};
$('shopManageClose').onclick=()=>{shopManagementOpen=false;uiStamp='';renderFlow()};
$('shopCancelPurchase').onclick=()=>cancelShopPurchase();
$('shopConfirmPurchase').onclick=localMutationHandler('local-shop-confirm',()=>{
 if(!pendingShopPurchase||state.phase!=='shop')return;
 const purchase=pendingShopPurchase;pendingShopPurchase=null;uiStamp='';
 playerAction({type:'purchase',purchase});renderFlow();
});
$('shopScreen').addEventListener('contextmenu',e=>{if(pendingShopPurchase){e.preventDefault();cancelShopPurchase()}});
$('shopReady').onclick=()=>playerAction({type:'purchase',purchase:{kind:state.ready[net.slot]?'unready':'ready'}});
$('shopStart').onclick=()=>playerAction({type:'purchase',purchase:{kind:'start'}});
$('intermissionReady').onclick=()=>playerAction({type:'continue'});
$('startSolo').onclick=localMutationHandler('local-solo-start',()=>{if(net.mode!=='solo')leaveLocal();startSoloWithAI();});
$('startMultiplayer').onclick=()=>{if(BUILD_MODE==='solo')return; hudDialogOpener=$('startMultiplayer');$('mainMenu').hidden=true;$('lobby').hidden=false;uiStamp='';lobbyButtons()};

function renderArmyRecoveryControls(){
 const panel=$('armyRecovery'),rows=$('recoveryRows');
 const down=state.squads.filter(u=>!u.retired&&(['dbno','respawning'].includes(armyLifecycle(u))||
  (u.respawnProtectionRemaining||0)>0));
 panel.hidden=!down.length||state.phase!=='combat';
 if(panel.hidden)panel.open=false;
 const summary=down.length===1?'1 recovering':down.length+' recovering';
 if($('recoverySummary').textContent!==summary)$('recoverySummary').textContent=summary;
 const label=u=>{
  const status=(u.respawnProtectionRemaining||0)>0?`Protected ${Math.ceil(u.respawnProtectionRemaining)}s`:
   armyLifecycle(u)==='dbno'?`Down ${Math.ceil(u.dbnoRemaining)}s · Rescue ${Math.floor((u.resurrectionProgress||0)*100)}% (${u.rescueHelperCount||0})`:
   `Respawn ${Math.ceil(u.respawnRemaining)}s`;
  return `${u.name} #${u.id} · P${u.owner+1} · ${status}`;
 };
 const stamp=JSON.stringify([net.slot,down.map(u=>[u.id,armyLifecycle(u),u.owner])]);
 if(rows.dataset.stamp!==stamp){
  rows.dataset.stamp=stamp;rows.replaceChildren();
  for(const u of down){
   const row=document.createElement('div'),text=document.createElement('div');
   row.className='recoveryRow';text.dataset.recoveryId=String(u.id);row.append(text);
   if(armyLifecycle(u)==='dbno'){
    const assist=document.createElement('button');assist.type='button';assist.textContent='Assist with selected';
    assist.onclick=localMutationHandler('local-group-assist',()=>{
     for(const h of selectedCommandableSquads())action(h.id,{type:'assist',targetId:u.id});
    });
    row.append(assist);
    if(u.owner===net.slot){
     const skip=document.createElement('button');skip.type='button';skip.textContent='Skip DBNO → respawn';
     skip.title='Irreversible: cancels rescue and starts ordinary respawn';
     skip.onclick=()=>action(u.id,{type:'skip-dbno'});row.append(skip);
    }
   }
   rows.append(row);
  }
 }
 for(const el of rows.querySelectorAll('[data-recovery-id]')){
  const text=label(state.squads[Number(el.dataset.recoveryId)]);
  if(el.textContent!==text)el.textContent=text;
 }
}

const hudSettings=$('hudSettings');
document.addEventListener('pointerdown',event=>{
 if(hudSettings.open&&!hudSettings.contains(event.target)&&!event.target.closest('dialog'))hudSettings.open=false;
},true);
hudSettings.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||!hudSettings.open)return;
 event.stopPropagation();hudSettings.open=false;hudSettings.querySelector('summary').focus();
});

const roomPanel=$('lobby'),upgradePanel=$('upgradeLedger'),hudBackdrop=$('hudBackdrop');
const screenPanels=[...stage.querySelectorAll('.flowScreen,#endOverlay')];
let hudDialog=null,hudDialogOpener=null;
function syncHUDDialog(){
 const next=[upgradePanel,roomPanel].find(panel=>!panel.hidden)||null;
 const flowOpen=screenPanels.some(panel=>!panel.hidden);
 const hudInert=!!next||flowOpen;
 for(const id of ['focusTouch','focusExit'])$(id).inert=hudInert;
 $('hudLayout').inert=hudInert;
 canvas.inert=hudInert;
 for(const panel of screenPanels)panel.inert=!!next;
 hudBackdrop.hidden=!next;
 if(next===hudDialog)return;
 if(next){
  if(!hudDialog&&!hudDialogOpener)hudDialogOpener=document.activeElement;
  cancelViewportGestures();hudSettings.open=false;
  next.querySelector('.close,#upgradeBagClose').focus();
 }else{
  if(!hudDialogOpener?.closest('[hidden],[inert]'))hudDialogOpener?.focus();
  hudDialogOpener=null;
 }
 hudDialog=next;
}
if(typeof MutationObserver!=='undefined'){
 const observer=new MutationObserver(syncHUDDialog);
 for(const panel of [roomPanel,upgradePanel,...screenPanels])
  observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
}
stage.addEventListener('keydown',event=>{
 if(!hudDialog)return;
 if(event.key==='Escape'){
  event.preventDefault();event.stopPropagation();
  hudDialog.querySelector('.close,#upgradeBagClose').click();
 }else if(event.key==='Tab'){
  const controls=[...hudDialog.querySelectorAll('button,input,select,[tabindex]')]
   .filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
  if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
 }
});

const graphicsDialog=$('graphicsDialog'),renderResolutionSelect=$('renderResolution');
addRenderResolutionOptions(renderResolutionSelect);
for(const id of ['graphicsSettings0','graphicsSettings1','graphicsSettings2']){
 $(id).onclick=()=>{
  renderResolutionSelect.value=renderResolutionPreference;
  renderResolutionSelect.disabled=!!benchmarkRun;
  $('resolutionLabNote').hidden=!benchmarkRun;
  graphicsDialog.showModal();
 };
}
renderResolutionSelect.onchange=()=>{
 if(net.frameFatal||benchmarkRun||!validRenderResolution(renderResolutionSelect.value))return;
 renderResolutionPreference=renderResolutionSelect.value;
 try{window.localStorage.setItem(RENDER_RESOLUTION_KEY,renderResolutionPreference);}catch{}
 syncWebGLResolution();
};
for(const type of ['keydown','keyup'])graphicsDialog.addEventListener(type,event=>event.stopPropagation());

// Fullscreen belongs to the common root so dialogs and mode panels stay available.
const gameRoot=$('gameRoot');
const rotateDevice=$('rotateDevice');
const coarseHandheld=window.matchMedia('(pointer: coarse) and (hover: none)');
const portraitViewport=window.matchMedia('(orientation: portrait)');
const deviceOrientation=screen.orientation;
const usesTouchOrientation=()=>navigator.maxTouchPoints>0&&coarseHandheld.matches;
let lastDeviceOrientation;
function syncMobileOrientation(){
 const mobile=usesTouchOrientation();
 const angle=deviceOrientation?.angle??window.orientation;
 const orientation=mobile?`${deviceOrientation?.type||''}:${angle}`:null;
 const turned=orientation!==null&&lastDeviceOrientation!=null&&orientation!==lastDeviceOrientation;
 lastDeviceOrientation=orientation;
 // An embedded player may keep a landscape viewport when the device turns.
 const embeddedPortrait=window.parent!==window&&deviceOrientation?.type?.startsWith('portrait');
 const blocked=mobile&&(portraitViewport.matches||!!embeddedPortrait);
 if(turned||blocked!==rotateDevice.open){
  cancelViewportGestures();
  const session=viewerFocusSession();
  if(session?.epoch)focusRequestInput(session,performance.now(),true);
 }
 if(blocked&&!rotateDevice.open)rotateDevice.showModal();
 else if(!blocked&&rotateDevice.open)rotateDevice.close();
}
rotateDevice.addEventListener('cancel',event=>event.preventDefault());
window.addEventListener('keydown',event=>{
 if(!rotateDevice.open)return;
 event.preventDefault();event.stopImmediatePropagation();
},true);
for(const query of [coarseHandheld,portraitViewport])query.addEventListener?.('change',syncMobileOrientation);
deviceOrientation?.addEventListener?.('change',syncMobileOrientation);
window.addEventListener('orientationchange',syncMobileOrientation);
window.addEventListener('resize',syncMobileOrientation);

let landscapeLock=false;
async function lockMobileLandscape(){
 if(!usesTouchOrientation()||typeof deviceOrientation?.lock!=='function')return;
 try{
  await deviceOrientation.lock('landscape');
  landscapeLock=true;
  if(document.fullscreenElement!==gameRoot)releaseLandscapeLock();
 }catch{/* The viewport fallback also covers fullscreen browsers that reject orientation locking. */}
}
function releaseLandscapeLock(){
 if(!landscapeLock)return;
 landscapeLock=false;
 try{deviceOrientation.unlock?.();}catch{/* The browser may already have released its lock. */}
}
let fullscreenNoticeTimer;
function syncFullscreenControls(){
 const active=document.fullscreenElement===gameRoot;
 for(const button of gameRoot.querySelectorAll('[data-fullscreen]')){
  button.hidden=!document.fullscreenEnabled||typeof gameRoot.requestFullscreen!=='function';
  button.textContent=active?'Exit fullscreen':'Fullscreen';
  button.setAttribute('aria-pressed',String(active));
 }
}
gameRoot.addEventListener('click',async event=>{
 if(!event.target.closest('[data-fullscreen]'))return;
 try{
  if(document.fullscreenElement===gameRoot)await document.exitFullscreen();
  else{
   await gameRoot.requestFullscreen();
   void lockMobileLandscape();
  }
 }catch{
  const notice=$('fullscreenNotice');
  notice.textContent='Fullscreen is unavailable in this window.';notice.hidden=false;
  clearTimeout(fullscreenNoticeTimer);
  fullscreenNoticeTimer=setTimeout(()=>{notice.hidden=true;},3000);
 }finally{syncFullscreenControls();}
});
document.addEventListener('fullscreenchange',()=>{
 if(document.fullscreenElement!==gameRoot)releaseLandscapeLock();
 cancelViewportGestures();
 invalidatePlayableView();
 syncMobileOrientation();
 syncFullscreenControls();
});
// -------- v4.3: serverless peer-to-peer room transport. --------
// External library is dynamically imported so Single Player works even if signaling is blocked.
const APP_ID='io.itch.veilwards.p2p.v438';
const PROTOCOL=438;
let p2pLibrary=null;
// Only the current net.session owns live room callbacks. Retiring channels
// remain keyed by their room code until their close succeeds.
const closingRooms=new Map(),retiredChannels=new WeakSet();
async function loadP2P(){if(BUILD_MODE==='solo')throw new Error('Networking disabled in standalone solo build');if(!p2pLibrary)p2pLibrary=import('./p2p_transport.mjs').catch(e=>{p2pLibrary=null;throw e});return p2pLibrary}
function netLabel(str){$('netStatus').textContent=str}
function inviteFeedback(message=''){
 const feedback=$('netInvite');
 feedback.textContent=message;
 feedback.hidden=!message;
}
function generateCode(){const bytes=new Uint8Array(3);crypto.getRandomValues(bytes);return [...bytes].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()}
function p2pSend(key,data,target){
 if(net.frameFatal&&key!=='bye')return false;
 const actions=net.actions,session=net.session,act=actions?.[key];if(!act)return false;
 try{
  const result=target?act.send(data,{target}):act.send(data);
  if(result?.catch)result.catch(e=>{
   if(!net.frameFatal&&net.session===session&&net.actions===actions)console.warn('P2P send failed',key,e);
  });
  return true;
 }
 catch(e){console.warn('P2P send failed',key,e);return false;}
}
function lobbyButtons(){
 const joined=net.mode==='host'||net.mode==='guest',connecting=net.mode==='connecting';
 $('hostRoom').hidden=joined||connecting;$('joinRoom').hidden=joined||connecting;
 $('retryRoom').hidden=!(connecting&&net.intent==='guest');
 $('leaveRoom').hidden=!joined&&!connecting;
 $('beginOnline').hidden=net.mode!=='host';
 $('beginOnline').disabled=net.mode!=='host'||net.members.length<1||!['lobby','menu'].includes(state.phase);
 $('roomCode').readOnly=joined||connecting;
 const peers=net.members.map(m=>`P${m.slot+1}: ${m.name}${m.slot===0?' (HOST)':''}`).join(' · ');
 $('netPlayers').textContent=joined?'Room '+net.room+' · '+peers:connecting?'Searching for host · '+net.room:'';
 $('shareRoom').hidden=!joined;
 $('resetBtn').disabled=net.mode==='guest'||connecting;
 $('pauseBtn').disabled=net.mode==='guest'||connecting;
 $('speedBtn').disabled=net.mode==='guest'||connecting;
}
// v4.3.2: Compact snapshots omit host-only simulation internals and long path arrays.
// This is still a complete state for guest UI + rendering, NOT a client-side combat simulation.
// Batch 2A restoration progress is fully represented by hp/maxHp/soldiers.
// Preserve all three independently; guests must never derive soldiers from HP.
const SQUAD_WIRE_KEYS='id owner archetype cost type name role x z hp maxHp damage rate speed ability formation soldiers soldiersMax alive retired level mutation cooldown cooldown2 cooldown3 cooldown4 heading bodyHeading turnFrom turnTo turnProgress turnDuration stanceFrom stanceStart stanceProgress stanceDuration moveVelocity motion flash attackPulse strikeDir groupId regimentHalf lastMoveSeq'.split(' ');
const ENEMY_WIRE_KEYS='id kind x z hp maxHp speed heading turnProgress moveVelocity motion flash attackPulse strikeDir branSlowed intimidated'.split(' ');
function pickWireFields(src,keys){const dest={};for(const key of keys)if(src[key]!==undefined)dest[key]=src[key];return dest}
// Compact column-oriented records: repeated field names are expensive for large armies.
const compactNumber=(v,key)=>typeof v==='number'&&Number.isFinite(v)&&
 ['x','z','heading','bodyHeading','turnFrom','turnTo','turnProgress','turnDuration','stanceProgress','stanceDuration','moveVelocity','motion','flash','attackPulse','cooldown','cooldown2','cooldown3','cooldown4','hp','beacon'].includes(key)?Math.round(v*100)/100:v;
function packRecord(s,keys){return [...keys.map(key=>key==='hp'&&keys===SQUAD_WIRE_KEYS?(s[key]??null):compactNumber(s[key]??null,key)),(s.route||[]).slice(0,2).map(p=>[Math.round(p.x*100)/100,Math.round(p.z*100)/100])];}
function unpackRecord(raw,keys){
 if(!Array.isArray(raw))return raw;
 const obj={};for(let i=0;i<keys.length;i++)if(raw[i]!==null&&raw[i]!==undefined)obj[keys[i]]=raw[i];
 obj.route=(raw[keys.length]||[]).map(p=>({x:p[0],z:p[1]}));return obj;
}
function packSquad(s){return packRecord(s,SQUAD_WIRE_KEYS)}
function packEnemy(e){return packRecord(e,ENEMY_WIRE_KEYS)}
function loneCastSnapshot(){
 const loneCasts={};
 if(loneCastSerial)for(const s of state.squads)if(s.alive&&!s.retired&&s.skillCast?.serial)
  loneCasts[s.id]=wireLoneCast(s.skillCast);
 return {loneCastSerial,loneCasts};
}
function admitFocusSnapshot(packet,peer){
 const focusEpoch=net.focusPeers?.get(peer)?.epoch;
 return focusEpoch?{...packet,focusEpoch}:packet;
}
function packState(){
 return {...(net.mode==='host'?{...focusSnapshot(),...loneCastSnapshot()}:{}),cadenceVersion:1,ordinaryById:Object.fromEntries(state.squads.map(u=>[u.id,ordinaryActionStats(u)])),expeditionRecoveryVersion:1,expeditionRecovery:{...expeditionRecovery()},lifecycleVersion:1,recoveryById:Object.fromEntries(state.squads.map(u=>[u.id,{lifecycle:armyLifecycle(u),dbnoRemaining:u.dbnoRemaining,resurrectionProgress:u.resurrectionProgress,respawnRemaining:u.respawnRemaining,rescueHelperCount:u.rescueHelperCount,assistTargetId:u.assistTargetId,pendingAssistTargetId:u.pendingAssistTargetId,respawnProtectionRemaining:u.respawnProtectionRemaining}])),wireVersion:10,navigationVersion:2,manualTargetVersion:1,tacticalVersion:1,defensiveConfig:{...TACTICAL_CONFIG},
  tacticalModesById:Object.fromEntries(state.squads.filter(s=>s.alive&&!s.retired).map(s=>[s.id,squadTacticalMode(s)])),
  tacticalOrdersById:Object.fromEntries(state.squads.filter(s=>s.alive&&!s.retired&&s.tacticalOrder).map(s=>[s.id,{kind:s.tacticalOrder.kind,targetId:s.tacticalOrder.targetId,destination:{...s.tacticalOrder.destination},anchor:s.tacticalOrder.anchor?{...s.tacticalOrder.anchor}:undefined,engagementTargetId:s.tacticalOrder.engagementTargetId,stage:s.tacticalOrder.stage}])),
  run:publicRunState(state.run),phase:state.phase,time:state.time,wave:state.wave,beacon:state.beacon,maxBeacon:state.maxBeacon,
  paused:state.paused,speed:state.speed,ended:state.ended,win:state.win,
  squads:state.squads.map(packSquad),enemies:state.enemies.map(packEnemy),
  // Guests only use the queued-enemy count (not spawn AI or timers).
  queue:Array(state.queue.length).fill(0),defeated:state.defeated,
  effects:state.effects.slice(-35),strikes:(state.strikes||[]).slice(-45),
  terrainImpacts:(state.terrainImpacts||[]).slice(-16),
  skillAreas:(state.skillAreas||[]).slice(-16),
  players:state.players,drafts:state.drafts,ready:state.ready,wallet:state.wallet,
  offers:state.offers,shopUsed:state.shopUsed,shopRolls:state.shopRolls,shopConsolationClaimed:state.shopConsolationClaimed,upgradeLevels:state.upgradeLevels,upgradeOffers:state.upgradeOffers,rewardDone:state.rewardDone,rewardStage:state.rewardStage,
  coordinationDueById:Object.fromEntries(state.squads.filter(s=>s.archetype==='hero'&&s.type==='lancer'&&Number.isFinite(s.coordinationDue)).map(s=>[s.id,s.coordinationDue])),
  shopVersion:state.shopVersion,wavePlan:state.wavePlan};
}
// Very short (105ms) flashes could finish before a guest's first 260ms
// snapshot containing the cast. Start each NEW cosmetic effect on receipt,
// then preserve that local presentation timestamp across later snapshots.
// This is viewer-local: it never changes the host's authoritative event time.
const guestImpactClock=new Map(),guestAreaClock=new Map();
function visualGuestImpacts(incoming,now,clock=guestImpactClock){
 const used=new Set();
 const shown=(incoming||[]).map(e=>{
  if(!e||![e.at,e.x,e.z].every(Number.isFinite))return e;
  const {x:ox,z:oz}=impactOrigin(e);const key=[e.at,ox,oz,e.kind,e.heading].join(':');used.add(key);
  if(!clock.has(key))clock.set(key,now);
  return {...e,at:clock.get(key)};
 });
 for(const key of clock.keys())if(!used.has(key))clock.delete(key);
 return shown;
}
// v4.40 viewer-local rollback data. Never packed or used by host simulation.
const GUEST_MOVE_FIELDS='x z heading bodyHeading turnFrom turnTo turnProgress turnDuration moveVelocity'.split(' ');
const guestMoveAuthority=new Map();
function rememberGuestMoveAuthority(s){
 const saved={};for(const key of GUEST_MOVE_FIELDS)saved[key]=s[key];
 saved.route=(s.route||[]).map(p=>({...p}));guestMoveAuthority.set(s.id,saved);
}
function discardGuestMove(sid,seq,restore=true){
 const pending=net.pendingMoves.get(sid);
 if(!pending||pending.seq!==seq)return false; // An old result never erases a newer order.
 net.pendingMoves.delete(sid);
 if(localMoveTargets.get(sid)?.seq===seq)localMoveTargets.delete(sid);
 const squad=state.squads[sid],host=guestMoveAuthority.get(sid);
 if(restore&&squad?.alive&&!squad.retired&&state.phase==='combat'){
  squad.route=(host?.route||[]).map(p=>({...p}));
  if(host){
   // Preserve displayed position and use the existing host correction smoothing.
   const previous={x:squad.x,z:squad.z};
   for(const key of GUEST_MOVE_FIELDS)squad[key]=host[key];
   squad.targetBodyHeading=host.bodyHeading??host.heading;
   net.remoteTargets.set('s'+sid,correctVisual(squad,host,previous));
  }else{ squad.moveVelocity=0;net.remoteTargets.delete('s'+sid); }
 }else{
  if(squad)squad.route=[];
  net.remoteTargets.delete('s'+sid);
 }
 dirty=true;return true;
}
function correctVisual(entity,target,oldVisual){
 // Keep the last displayed position when the authoritative snapshot arrives;
 // smoothly correct toward the new position rather than jumping four times a second.
 if(!oldVisual||!Number.isFinite(oldVisual.x)||!Number.isFinite(oldVisual.z)){
  return {entity,x:target.x,z:target.z};
 }
 const dx=target.x-oldVisual.x,dz=target.z-oldVisual.z;
 if(Math.hypot(dx,dz)>2.5)return {entity,x:target.x,z:target.z}; // teleports/spawns
 entity.x=oldVisual.x;entity.z=oldVisual.z;
 return {entity,x:target.x,z:target.z};
}
function presentGuestAuthority(){
 const active=net.mode==='guest'&&!net.frameFatal;
 const message=!active?'':net.guestAuthorityStale?'Host updates are delayed. If the connection drops, try joining again.'
  :!net.recvCount?'Waiting for the first Host update.':'';
 const lobby=$('netAuthorityLobby'),battle=$('netAuthorityBattle');
 lobby.hidden=!message;battle.hidden=!message||state.phase==='lobby';
 lobby.textContent=message;
 battle.textContent=message&&net.guestAuthorityStale?'Host updates are delayed.':message;
}
function validLoneCastPose(s,cast){
 return s?.alive&&!s.retired&&s.archetype==='lone'&&(cast?.which===0||cast?.which===1)&&
  Number.isSafeInteger(cast.serial)&&cast.serial>0&&Number.isFinite(cast.heading)&&
  Number.isFinite(cast.elapsed)&&cast.elapsed>=0&&cast.elapsed<PHASE2_SKILL_TIMINGS[cast.which].duration;
}
function mergeGuestLoneCast(s,cast,previous){
 // An earlier snapshot can arrive after a phase event. Keep the newer pose.
 if(previous?.serial===cast.serial&&previous.elapsed>=cast.elapsed){
  s.loneCastPose={...previous,firstHit:previous.firstHit||cast.firstHit,secondHit:previous.secondHit||cast.secondHit};
 }else s.loneCastPose={...cast};
 s.loneCastSeen=cast.serial;
}
function receiveGuestLoneCast(msg,peerId){
 if(net.mode!=='guest'||peerId!==net.hostPeer||!net.focusEpoch||msg.epoch!==net.focusEpoch||
    state.phase!=='combat'||msg.battle!==focusBattleKey())return;
 const s=state.squads[msg.id],cast=msg.cast,old=s?.loneCastPose;
 if(!validLoneCastPose(s,cast)||
    (cast.serial!==old?.serial&&cast.serial<=Math.max(net.lastLoneCastSerial,s.loneCastSeen||0)))return;
 mergeGuestLoneCast(s,cast,old);
 const session=viewerFocusSession();
 if(session?.squad===s&&!session.ordinaryCommitted&&cast.serial!==old?.serial){
  session.predicted={x:s.x,z:s.z,moveVelocity:0};
  session.history.length=0;
 }
}
function useGuestState(packet){
 if(net.frameFatal||net.mode!=='guest'||!packet||typeof packet!=='object'||!Array.isArray(packet.squads)||!Array.isArray(packet.players))return;
 const capture=typeof benchmarkCapture==='undefined'?null:benchmarkCapture;
 const receiveStarted=capture?performance.now():0,previousTime=capture?state.time:0;
 const wireBytes=JSON.stringify(packet).length;
 if(packet.wireVersion!==10)return;
 if(net.focusEpoch){
  if(packet.focusEpoch!==net.focusEpoch||!Number.isSafeInteger(packet.focusSerial)||packet.focusSerial<=net.lastFocusSerial)return;
  net.lastFocusSerial=packet.focusSerial;
 }
 if(capture&&capture.includes(receiveStarted))capture.add('guestJsonSizeEstimation',performance.now()-receiveStarted);
 net.navigationVersion=packet.navigationVersion===2?2:1;
 net.manualTargetSupported=packet.manualTargetVersion===1;
 net.tacticalSupported=packet.tacticalVersion===1;
 const config=packet.defensiveConfig;
 net.hostTacticalConfig=net.tacticalSupported&&Number.isFinite(config?.defensiveDetectionRadius)&&config.defensiveDetectionRadius>0&&
  Number.isFinite(config?.defensivePursuitRadius)&&config.defensivePursuitRadius>0?{defensiveDetectionRadius:config.defensiveDetectionRadius,defensivePursuitRadius:config.defensivePursuitRadius}:null;
 packet.squads=packet.squads.map(v=>{const u=unpackRecord(v,SQUAD_WIRE_KEYS);Object.assign(u,packet.recoveryById?.[u.id]||{});const cadence=packet.ordinaryById?.[u.id];if(cadence){u[ordinaryCountdownKey(u)]=cadence.remaining;u.attackSpeedBonus=cadence.attackSpeedBonus;u.ordinaryScheduledInterval=cadence.scheduledInterval;u.ordinaryBusyRemaining=cadence.ordinaryBusyRemaining;u.activeSkillBusyRemaining=cadence.activeSkillBusyRemaining;}return u;});
 packet.enemies=packet.enemies.map(v=>unpackRecord(v,ENEMY_WIRE_KEYS));
 const wasWaiting=state.phase==='lobby', sameBattle=state.phase==='combat'&&packet.phase==='combat'&&state.wave===packet.wave&&
  state.run?.id===packet.run?.id&&state.run?.encounterIndex===packet.run?.encounterIndex;
 if(typeof benchmarkWaveStart!=='undefined'&&!sameBattle&&packet.phase==='combat')
  benchmarkWaveStart={run:packet.run?.id??null,encounter:packet.run?.encounterIndex??null,wave:packet.wave,time:packet.time,source:'first guest snapshot'};
 if(!sameBattle){stopViewerFocus(true,true,'battlefield-transition');disarmTacticalCommand();net.pendingMoves.clear();net.pendingTargets.clear();localMoveTargets.clear();guestMoveAuthority.clear();}
 const castSerial=Number.isSafeInteger(packet.loneCastSerial)?packet.loneCastSerial:0;
 net.lastLoneCastSerial=Math.max(net.lastLoneCastSerial,castSerial);
 const previousSquads=sameBattle?new Map(state.squads.map(s=>[s.id,s])):new Map();
 const previousEnemies=sameBattle?new Map(state.enemies.map(e=>[e.id,e])):new Map();
 const targets=new Map();
 const now=performance.now();
 // A momentary delayed packet should not visibly rewind the local animation clock.
 if(sameBattle&&!packet.expeditionRecovery?.pauseRemaining&&Number.isFinite(state.time))packet.time=Math.max(packet.time,Math.min(state.time,packet.time+.30));
 state=packet;state.strikes=state.strikes||[];state.effects=state.effects||[];
 state.terrainImpacts=visualGuestImpacts(state.phase==='combat'?state.terrainImpacts:[],state.time);
 state.skillAreas=visualGuestImpacts(state.phase==='combat'?state.skillAreas:[],state.time,guestAreaClock);
 const activeIds=new Set(state.squads.filter(s=>state.phase==='combat'&&s.alive&&!s.retired&&s.owner===net.slot).map(s=>s.id));
 for(const id of net.pendingMoves.keys())if(!activeIds.has(id))net.pendingMoves.delete(id);
 for(const [id,pending] of net.pendingTargets)if(!activeIds.has(id)||state.squads[id].lastMoveSeq>=pending.seq)net.pendingTargets.delete(id);
 for(const id of localMoveTargets.keys())if(!activeIds.has(id))localMoveTargets.delete(id);
 for(const id of guestMoveAuthority.keys())if(!activeIds.has(id))guestMoveAuthority.delete(id);
 for(const s of state.squads){
  // The room owns one allocator. The Host tracks acceptance per squad and
  // can retain it when the same peer reclaims its seat. Never rewind across
  // snapshots or a stage change while this Guest admission remains active.
  if(s.owner===net.slot&&Number.isSafeInteger(s.lastMoveSeq)&&s.lastMoveSeq>net.nextMoveSeq)
   net.nextMoveSeq=s.lastMoveSeq;
  const order=packet.tacticalOrdersById?.[s.id];
  const focusMetadata=packet.focusById?.[s.id];
  s.tacticalMode=net.tacticalSupported&&validTacticalMode(packet.tacticalModesById?.[s.id])?packet.tacticalModesById[s.id]:'neutral';
  if((state.phase==='combat'||(['shop','reward'].includes(state.phase)&&order?.kind!=='manualAttack'))&&s.alive&&!s.retired&&['manualAttack','attackMove','defend'].includes(order?.kind)&&
     Number.isInteger(order.destination?.x)&&Number.isInteger(order.destination?.z)&&!blocked(order.destination.x,order.destination.z)){
   s.tacticalOrder={kind:order.kind,targetId:order.targetId,destination:{...order.destination},stage:order.stage,engagementTargetId:order.engagementTargetId};
   if(squadTacticalMode(s)==='defend')s.tacticalOrder.anchor={...order.destination};
  }else delete s.tacticalOrder;
  if(activeIds.has(s.id)){
   const focus=focusView.session;
   if(focus?.squad.id!==s.id||!focusMetadata||focus.generation!==focusMetadata.generation||!olderFocusOrdinary(focus,focusMetadata))
    rememberGuestMoveAuthority(s); // BEFORE interpolation/prediction mutates the packet.
   if(net.focusEpoch&&Number.isSafeInteger(s.lastMoveSeq))net.nextMoveSeq=Math.max(net.nextMoveSeq,s.lastMoveSeq);
  }
  const previous=previousSquads.get(s.id);
  s.targetBodyHeading=s.bodyHeading??s.heading;
  if(previous){
   // Preserve sub-packet turn progress and interpolate individual-facing smoothly.
   if(Math.abs(angleDelta(previous.turnTo??0,s.turnTo??0))<.03 && (previous.turnProgress??1)<1)
    s.turnProgress=Math.max(s.turnProgress??1,previous.turnProgress);
   // Preserve animation continuity between snapshots of the SAME stance;
   // when a new stance command arrives the packet's new origins take over.
   if(s.stanceStart&&previous.formation===s.formation&&previous.stanceStart)
    s.stanceProgress=Math.max(s.stanceProgress??0,previous.stanceProgress??0);
   s.bodyHeading=previous.bodyHeading??s.bodyHeading;
  }
  const previousCast=previous?.loneCastPose,cast=packet.loneCasts?.[s.id];
  if(state.phase==='combat'&&s.alive&&!s.retired){
   s.loneCastSeen=previous?.loneCastSeen||0;
   if(previousCast?.serial>castSerial)s.loneCastPose=previousCast;
   else if(validLoneCastPose(s,cast)&&
      (cast.serial===previousCast?.serial||cast.serial>s.loneCastSeen))mergeGuestLoneCast(s,cast,previousCast);
  }
  if(acceptGuestFocusSnapshot(s,focusMetadata,packet.focusSerial,sameBattle)){
   if(previous){s.x=previous.x;s.z=previous.z;}
   s.route=[];
   continue;
  }
  const pending=net.pendingMoves.get(s.id);
  if(pending){
   // Host echoed the order's sequence in its authoritative snapshot: hand
   // control back to the normal visual interpolation, not a hard teleport.
   const acknowledged=s.lastMoveSeq===pending.seq;
   const expired=now-pending.issuedAt>2000;
   if(!acknowledged&&!expired&&s.alive&&!s.retired&&sameBattle){
    s.x=pending.x;s.z=pending.z;s.route=pending.route;
    for(const key of ['heading','bodyHeading','turnFrom','turnTo','turnProgress','turnDuration','moveVelocity'])s[key]=pending[key];
    targets.set('s'+s.id,{entity:s,x:pending.x,z:pending.z});
    continue;
   }
   net.pendingMoves.delete(s.id);
   if(!acknowledged&&expired){
    if(localMoveTargets.get(s.id)?.seq===pending.seq)localMoveTargets.delete(s.id); // only this expired command
    notify('Movement confirmation delayed; using host position.',1.5);
   }
  }
  targets.set('s'+s.id,correctVisual(s,{x:s.x,z:s.z},previousSquads.get(s.id)));
 }
 if(focusView.session&&!state.squads[focusView.session.squad.id])stopViewerFocus(false,false,'squad-removed');
 for(const e of state.enemies){
  const previous=previousEnemies.get(e.id);
  e.targetHeading=e.heading;
  if(previous)e.heading=previous.heading??e.heading;
  targets.set('e'+e.id,correctVisual(e,{x:e.x,z:e.z},previous));
 }
 const firstSnapshot=!net.recvCount,wasStale=net.guestAuthorityStale;
 net.remoteTargets=targets;net.lastReceive=now;net.recvCount++;
 if(wasStale){net.guestAuthorityStale=false;netLabel('Host updates resumed.');}
 if(net.guestConnectedAt!=null&&(firstSnapshot||wasStale))presentGuestAuthority();
 net.rxBytes=wireBytes;
 if(wasWaiting&&state.phase!=='lobby')$('lobby').hidden=true;
 reconcileViewerControls();
 dirty=true; // HUD is throttled in the normal animation frame.
 if(capture&&capture.includes(receiveStarted)){
  capture.snapshot('receive',wireBytes,receiveStarted);
  capture.add('guestSnapshotApplication',performance.now()-receiveStarted);
  if(sameBattle)capture.progress.snapshotCorrectionSec+=state.time-previousTime;
  else if(state.time<previousTime)capture.progress.clockResets++;
 }
}
function advanceRouteVisual(position,entity,dt){
 if(entity.loneCastPose||!entity.route?.length)return;
 if((entity.turnProgress??1)<1)return;
 let remaining=Math.min(.09,dt)*(entity.archetype?marchMaxSpeed(entity):Math.max(0,entity.moveVelocity||0));
 while(remaining>.0001&&entity.route.length){
  const waypoint=entity.route[0],distance=Math.hypot(waypoint.x-position.x,waypoint.z-position.z);
  if(!Number.isFinite(distance)||!Number.isFinite(waypoint.x)||!Number.isFinite(waypoint.z))break;
  if(distance<=remaining){position.x=waypoint.x;position.z=waypoint.z;remaining-=distance;entity.route.shift();}
  else{position.x+=(waypoint.x-position.x)*remaining/distance;position.z+=(waypoint.z-position.z)*remaining/distance;remaining=0;}
 }
}
function updateGuestPresentation(dt){
 if(net.mode!=='guest')return;
 for(const [id,pending] of net.pendingTargets){
  const s=state.squads[id];
  if(state.phase!=='combat'||!s?.alive||s.retired)net.pendingTargets.delete(id);
  else if(performance.now()-pending.issuedAt>2000){net.pendingTargets.delete(id);notify('Target confirmation delayed; using host orders.',1.5);}
 }
 // Wall-clock expiry also works when snapshots stop arriving or combat is paused.
 for(const [id,pending] of net.pendingMoves){
  const squad=state.squads[id];
  if(state.phase!=='combat'||!squad?.alive||squad.retired)discardGuestMove(id,pending.seq,false);
  else if(performance.now()-pending.issuedAt>2000){
   discardGuestMove(id,pending.seq);notify('Movement confirmation delayed; using host position.',1.5);
  }
 }
 for(const id of localMoveTargets.keys()){
  const squad=state.squads[id];
  if(state.phase!=='combat'||!squad?.alive||squad.retired)localMoveTargets.delete(id);
 }
 if(state.phase!=='combat'||battlefieldRecoveryPaused())return;
 if(state.paused){stepGuestHeroFocus(0);return;}
 const step=Math.min(dt,.06)*state.speed;
 state.time+=step;
 for(const s of state.squads){
  s.motion=(s.motion||0)+step*((s.moveVelocity||0)>.09?6.2:2.5);
  if(!net.pendingMoves.has(s.id)&&(s.turnProgress??1)<1){
   s.turnProgress=Math.min(1,s.turnProgress+step/Math.max(.06,s.turnDuration||.35));
   s.heading=turnAngle(s.turnFrom,s.turnTo,easeTurn(s.turnProgress));
  }
  s.bodyHeading=stepAngle(s.bodyHeading??s.heading,s.targetBodyHeading??s.heading,19*step);
  stepStanceTransition(s,step);
  if(s.loneCastPose){
   const cast=s.loneCastPose,timing=PHASE2_SKILL_TIMINGS[cast.which];
   // Let the windup advance locally. The authority releases impact poses.
   const next=cast.elapsed+step;
   const gate=!cast.firstHit?timing.windup:cast.extraSpin&&!cast.secondHit?timing.windup+timing.bonusDelay:timing.duration;
   if(next>=timing.duration&&gate===timing.duration)delete s.loneCastPose;
   else cast.elapsed=Math.min(next,gate-.000001);
  }
  for(const key of ['cooldown','cooldown2','cooldown3','cooldown4'])s[key]=Math.max(0,(s[key]||0)-step);
  s.flash=Math.max(0,(s.flash||0)-step);s.attackPulse=Math.max(0,(s.attackPulse||0)-step);
 }
 for(const e of state.enemies){
  e.motion=(e.motion||0)+step*((e.moveVelocity||0)>.09?5.9:2.0);
  e.heading=stepAngle(e.heading||0,e.targetHeading??e.heading,19*step);
  e.flash=Math.max(0,(e.flash||0)-step);e.attackPulse=Math.max(0,(e.attackPulse||0)-step);
 }
 state.effects=state.effects.filter(e=>(e.life-=step)>0);
 state.strikes=state.strikes.filter(f=>(f.life-=step)>0);
 for(const [id,pending] of net.pendingMoves){
  const s=state.squads[id];
  if(!s?.alive||s.retired){net.pendingMoves.delete(id);continue}
  // Local prediction uses the SAME march acceleration and turn pauses as host.
  const visual={...s,x:pending.x,z:pending.z,route:pending.route,
   heading:pending.heading,bodyHeading:pending.bodyHeading,turnFrom:pending.turnFrom,
   turnTo:pending.turnTo,turnProgress:pending.turnProgress,turnDuration:pending.turnDuration,
   moveVelocity:pending.moveVelocity};
  stepSquadMovement(visual,step);
  faceSquadDuringCombat(visual,step,null);
  for(const key of ['x','z','heading','bodyHeading','turnFrom','turnTo','turnProgress','turnDuration','moveVelocity','route']){
   pending[key]=visual[key];s[key]=visual[key];
  }
 }
 stepGuestHeroFocus(step);
 for(const target of net.remoteTargets.values()){
  const entity=target.entity;
  if(entity&&net.pendingMoves.has(entity.id)&&entity.archetype)continue;
  advanceRouteVisual(target,entity,step);
  // Exponential smoothing, refresh-rate independent. Does not modify combat authority.
  const k=1-Math.exp(-Math.min(.08,dt)*19);
  entity.x+=(target.x-entity.x)*k;
  entity.z+=(target.z-entity.z)*k;
 }
}
function updateRosterAfterDeparture(slot){
 const focus=heroFocusSessions.get(slot);
 if(focus?.profile==='touch')detachTouchFocus(focus);
 else if(focus)endHeroFocus(focus,'peer-departure');
 net.members=net.members.filter(m=>m.slot!==slot);
 if(net.mode==='host'&&state.phase!=='menu'&&state.phase!=='lobby'){
  state.players=state.players.filter(p=>net.members.some(m=>m.slot===p));
  if(state.phase==='draft'&&state.players.length&&state.players.every(p=>state.ready[p]))beginWave();
  // A missing player must not block a reward vote; preserve their existing
  // host-owned offer for a future reconnect-capable session.
  if(state.phase==='reward')finishEncounterRewards();
  // Only the host can actually start another wave/encounter. No auto-advance.

 }
 uiStamp='';lobbyButtons();renderFlow();dirty=true;
}
function registerHostPeer(peerId,msg){
 if(net.frameFatal||net.mode!=='host'||!msg||msg.protocol!==PROTOCOL)return;
 if(net.peers.has(peerId)){
  p2pSend('welcome',{slot:net.peers.get(peerId),members:net.members,protocol:PROTOCOL,manualTargetVersion:1,tacticalVersion:1,navigationVersion:2,...focusWelcome(peerId,msg)},peerId);
  return;
 }
 // Re-admit only a previously authenticated transport peer for this same run.
 // Identity comes from the channel callback, never a player-supplied slot/name.
 const saved=net.disconnectedRunPeers.get(peerId);
 if(saved&&state.run?.id===saved.runId&&state.run.owners.includes(saved.slot)&&
    !net.members.some(m=>m.slot===saved.slot)&&net.members.length<4){
  net.disconnectedRunPeers.delete(peerId);net.peers.set(peerId,saved.slot);
  net.members.push({...saved.member,peerId});net.members.sort((a,b)=>a.slot-b.slot);
  if(!state.players.includes(saved.slot)){state.players.push(saved.slot);state.players.sort((a,b)=>a-b);}
  p2pSend('welcome',{protocol:PROTOCOL,slot:saved.slot,members:net.members,hostId:net.localPeer,manualTargetVersion:1,tacticalVersion:1,navigationVersion:2,...focusWelcome(peerId,msg)},peerId);
  sendTargetedSnapshot(peerId);p2pSend('roster',{members:net.members});
  lobbyButtons();dirty=true;return;
 }
 // Fresh mid-run players can join only during a between-wave SHOP.
 // This provides a safe point to recruit; there is no live combat hot-join.
 const joinDuringShop=state.phase==='shop';
 if(!['lobby','shop'].includes(state.phase)||net.members.length>=4){
  p2pSend('reject',{reason:net.members.length>=4?'This room is full (4 players).':'New players may join only between waves while the shop is open.'},peerId);
  return;
 }
 // Reserve original run owners' slots. A new player may NOT impersonate a
 // disconnected commander or claim their saved offer using a recycled slot.
 const used=new Set(net.members.map(m=>m.slot));
 if(joinDuringShop)for(const oldSlot of state.run?.owners||[])used.add(oldSlot);
 const slot=[1,2,3].find(s=>!used.has(s));
 if(slot===undefined){p2pSend('reject',{reason:'No free new-player slot in this run. Disconnected player slots are reserved.'},peerId);return;}
 const name=String(msg.name||'Commander').trim().slice(0,16)||'Commander';
 net.peers.set(peerId,slot);
 net.members.push({slot,name,peerId});net.members.sort((a,b)=>a.slot-b.slot);
 if(joinDuringShop){
  state.players.push(slot);state.players.sort((a,b)=>a-b);
  state.run?.owners.push(slot);
  state.wallet[slot]=3; // One recruit costs 3 supplies. No historical catch-up.
  state.upgradeLevels[slot]={};state.ready[slot]=false;
  state.shopConsolationClaimed[slot]=false;rollShopOffers(slot);
  state.rewardDone[slot]=true;uiStamp='';dirty=true;
 }
 p2pSend('welcome',{protocol:PROTOCOL,slot,members:net.members,hostId:net.localPeer,manualTargetVersion:1,tacticalVersion:1,navigationVersion:2,...focusWelcome(peerId,msg)},peerId);
 p2pSend('roster',{members:net.members});
 lobbyButtons();notify(name+' joined the room.',2);
}
function sendTargetedSnapshot(peerId){
 return publishSnapshot(peerId);
}
function configureActions(room){
 const keys=['hello','welcome','roster','cmd','state','reject','bye','orderAck','ping','pong','focus'];
 const acts={};for(const key of keys)acts[key]=room.makeAction(key);
 net.actions=acts;
 const session=net.session;
 const listen=(phase,handler,classification='room-event-failure',hostClassification=classification)=>(...args)=>{
  if(net.frameFatal||net.session!==session||net.actions!==acts)return;
  try{handler(...args);}
  catch(error){stopFailedFrame(net.mode==='host'?hostClassification:classification,1,error,phase);}
 };
 acts.focus.onMessage=listen('hero-focus',(msg,{peerId})=>{
  if(!msg||typeof msg!=='object')return;
  if(net.mode==='host')receiveHostFocus(msg,peerId);
  else if(msg.kind==='loneCast')receiveGuestLoneCast(msg,peerId);
  else if(msg.kind==='ordinaryCommitment')receiveGuestOrdinaryCommitment(msg,peerId);
  else syncGuestFocusAck(msg,peerId);
 },'guest-state-failure','authoritative-failure');
 acts.hello.onMessage=listen('host-hello',(msg,{peerId})=>registerHostPeer(peerId,msg),'authoritative-failure');
 acts.welcome.onMessage=listen('room-welcome',(msg,{peerId})=>{
  if(net.mode!=='connecting'||msg?.protocol!==PROTOCOL||!Number.isInteger(msg.slot)||msg.slot<1||msg.slot>3)return;
  // Only accept a host that is identified as the original room creator (slot 0).
  if(!Array.isArray(msg.members)||!msg.members.some(m=>m.slot===0&&m.peerId===peerId))return;
  net.mode='guest';net.hostPeer=peerId;net.slot=msg.slot;net.members=msg.members;
  net.guestConnectedAt=performance.now();
  net.focusEpoch=msg.focusVersion===HERO_FOCUS_VERSION&&Number.isSafeInteger(msg.focusEpoch)&&msg.focusEpoch>0?msg.focusEpoch:null;
  net.lastFocusSerial=0;net.lastLoneCastSerial=0;net.focusSeq=0;
  net.navigationVersion=msg.navigationVersion===2?2:1;
  net.manualTargetSupported=msg.manualTargetVersion===1;net.tacticalSupported=msg.tacticalVersion===1;
  net.waitingNotified=false;net.lastNetError=null;net.candidates.clear();
  netLabel(`Connected! You're player ${msg.slot+1}. Waiting for host to start.`);
  presentGuestAuthority();
  lobbyButtons();uiStamp='';renderFlow();
 });
 acts.roster.onMessage=listen('guest-roster',(msg,{peerId})=>{
  if(net.mode!=='guest'||peerId!==net.hostPeer||!Array.isArray(msg?.members))return;
  net.members=msg.members;lobbyButtons();uiStamp='';renderFlow();
 },'guest-state-failure');
 acts.reject.onMessage=listen('room-reject',(msg,{peerId})=>{
  if(net.mode==='connecting'){
   const reason=String(msg?.reason||'Host declined the connection.').slice(0,140);
   leaveLocal();$('lobby').hidden=false;$('mainMenu').hidden=true;
   netLabel(reason);lobbyButtons();
  }
 });
 acts.cmd.onMessage=listen('host-command',(msg,{peerId})=>{
  if(net.mode!=='host'||!msg||typeof msg!=='object')return;
  const owner=net.peers.get(peerId),a=msg.action;
  if(!Number.isInteger(owner)||!a||typeof a!=='object')return;
  if(a.type==='draft'&&['lone','hero','regiment'].includes(a.choice))applyPlayerAction(owner,a);
  else if(a.type==='purchase'&&a.purchase&&typeof a.purchase==='object'){
   const p=a.purchase;
   if(['buy','retire','reroll','ready','unready','start'].includes(p.kind))applyPlayerAction(owner,{type:'purchase',purchase:{kind:p.kind,index:p.index,unitId:p.unitId,roll:p.roll}});
  }else if(a.type==='reward'&&typeof a.id==='string'){
   applyPlayerAction(owner,{type:'reward',id:a.id});
  }else if(a.type==='continue'&&state.phase==='intermission'){
   // Only an authenticated member's command may advance their own vote.
   applyPlayerAction(owner,{type:'continue'});
  }else if(['assist','skip-dbno'].includes(a.type)&&Number.isInteger(msg.squadId)&&state.squads[msg.squadId]?.owner===owner){
   if(a.type==='assist')commandArmyAssist(msg.squadId,a.targetId,owner);else skipArmyDBNO(msg.squadId,owner);
  }else if(a.type==='assist'&&rescueTrace){
   rescueTraceEvent('manual-assist',{owner,helperId:Number.isSafeInteger(msg.squadId)?msg.squadId:null,
    targetId:Number.isSafeInteger(a.targetId)?a.targetId:null,result:'ownership'});
  }else if(['move','hold','attack','tactical','formation','skill'].includes(a.type)&&Number.isInteger(msg.squadId)&&state.squads[msg.squadId]?.owner===owner){
   const s=state.squads[msg.squadId];
   const focus=focusSessionFor(s);
   const moveOrder=['move','hold','attack','tactical'].includes(a.type);
   const seq=Number.isSafeInteger(msg.seq)&&msg.seq>0?msg.seq:null;
   const accepted=state.phase==='combat'&&!state.ended&&!battlefieldRecoveryPaused()&&!!s?.alive&&!s.retired&&(!focus||focus.detached)&&
    (!moveOrder||seq===null||seq>(s.lastMoveSeq||0))&&
    (a.type!=='attack'||(seq!==null&&validManualTarget(s,a,owner)))&&
    (a.type!=='tactical'||(seq!==null&&validTacticalDestination(s,a,owner)))&&
    (a.type!=='formation'||['shield','balanced','spear'].includes(a.key))&&
    (a.type!=='move'||(Number.isInteger(a.x)&&Number.isInteger(a.z)&&a.x>=0&&a.x<W&&a.z>=0&&a.z<H&&!blocked(a.x,a.z)&&
       (pf(s,{x:a.x,z:a.z}).length>0||dist(s,{x:a.x,z:a.z})<=.65)));
   if(accepted){
    if(focus?.detached)endHeroFocus(focus,'peer-resumed-rts');
    applyAction(msg.squadId,a,owner);
    if(moveOrder&&seq!==null)s.lastMoveSeq=seq;
   }
   if(moveOrder&&seq!==null)p2pSend('orderAck',{seq,squadId:msg.squadId,accepted},peerId);
  }
 },'authoritative-failure');
 acts.orderAck.onMessage=listen('guest-ack',(msg,{peerId})=>{
  if(net.mode!=='guest'||peerId!==net.hostPeer||!Number.isInteger(msg?.squadId))return;
  const targeting=net.pendingTargets.get(msg.squadId);
  if(targeting&&msg.seq===targeting.seq){
   net.pendingTargets.delete(msg.squadId);
   if(msg.accepted===false)notify('Host rejected the tactical order.',1.6);
   return;
  }
  const pending=net.pendingMoves.get(msg.squadId);
  if(!pending||msg.seq!==pending.seq)return;
  net.moveAckMs=Math.round(performance.now()-pending.issuedAt);
  net.lastMoveAck=performance.now();
  if(typeof benchmarkCapture!=='undefined'&&benchmarkCapture?.includes(net.lastMoveAck))benchmarkCapture.add('networkMoveAck',net.moveAckMs);
  if(msg.accepted===false){
   discardGuestMove(msg.squadId,msg.seq);
   notify('Host rejected the movement order.',1.6);
  }
 },'guest-state-failure');
 acts.ping.onMessage=listen('room-ping',(msg,{peerId})=>{
  if(net.mode==='host'&&net.peers.has(peerId)&&Number.isInteger(msg?.seq))
   p2pSend('pong',{seq:msg.seq},peerId);
 });
 acts.pong.onMessage=listen('room-pong',(msg,{peerId})=>{
  if(net.mode==='guest'&&peerId===net.hostPeer&&msg?.seq===net.pingSequence&&net.pingSent){
   const measured=performance.now()-net.pingSent;
   net.rttMs=net.rttMs===null?Math.round(measured):Math.round(net.rttMs*.65+measured*.35);
   if(typeof benchmarkCapture!=='undefined'&&benchmarkCapture?.includes(net.pingSent+measured))benchmarkCapture.add('networkRtt',measured);
   net.pingSent=0;
  }
 });
 acts.state.onMessage=listen('guest-snapshot',(packet,{peerId})=>{
  if(net.mode!=='guest'||peerId!==net.hostPeer)return;
  useGuestState(packet);
 },'guest-state-failure');
 acts.bye.onMessage=listen('room-bye',(msg,{peerId})=>{
  if(net.mode==='guest'&&peerId===net.hostPeer)leaveGuestRoom('The host ended the room. Create or join another match.');
 });
 room.onPeerJoin=listen('room-discovery',peerId=>{
  if(net.mode==='connecting'&&net.intent==='guest'){
   net.candidates.add(peerId);net.lastHello=performance.now();
   netLabel('Peer discovered. Negotiating WebRTC and joining the host…');
   p2pSend('hello',{protocol:PROTOCOL,name:net.myName,focusVersion:HERO_FOCUS_VERSION},peerId);
  }
  // The host does not assume new connections are players until they introduce themselves.
 });
 room.onPeerLeave=listen('room-peer-departure',peerId=>{
  net.candidates.delete(peerId);
  if(net.mode==='guest'&&peerId===net.hostPeer)leaveGuestRoom('Connection lost. Try joining from this tab if the host is still running.');
  else if(net.mode==='host'&&net.peers.has(peerId)){
   const slot=net.peers.get(peerId);
   if(state.run?.owners.includes(slot))net.disconnectedRunPeers.set(peerId,{slot,runId:state.run.id,member:net.members.find(m=>m.slot===slot)||{slot,name:'Commander'}});
   net.peers.delete(peerId);
   cancelSnapshotTransfer(peerId);
   net.focusPeers.delete(peerId);
   updateRosterAfterDeparture(slot);p2pSend('roster',{members:net.members});
   notify('Player '+(slot+1)+' disconnected.',2);
  }
 });
}
async function room(mode){
 if(net.frameFatal||net.mode!=='solo')return;
 const name=$('playerName').value.trim().slice(0,16)||'Commander';
 const code=mode==='host'?generateCode():$('roomCode').value.trim().toUpperCase();
 if(!/^[A-F0-9]{6}$/.test(code))return netLabel('Enter a six-character hexadecimal room code.');
 const retired=closingRooms.get(code);
 if(retired){
  if(retired.pending)return netLabel('This room is still closing. Try again shortly, join another room, or reload.');
  const session=net.session;
  const closed=await closeLocalRoom(retired);
  if(net.mode==='solo'&&net.session===session&&!net.frameFatal)
   netLabel(closed?'The previous connection closed. Try entering the room again.'
    :'The previous connection could not close. Try again, join another room, or reload.');
  return; // A retry only closes the old channel. The next entry uses current form values.
 }
 const session=++net.session;
 const prepared=runLocalMutation('local-room-entry',()=>{
  net.frameRecovery=null;net.mode='connecting';net.intent=mode;net.room=code;net.myName=name;
  net.candidates.clear();net.lastNetError=null;net.lastHello=0;
  $('roomCode').value=code;$('retryRoom').disabled=false;clearViewerControls();state=makeState();state.phase='lobby';selected=-1;uiStamp='';cardsStamp='';
  net.waitingSince=performance.now();net.waitingNotified=false;$('mainMenu').hidden=true;$('lobby').hidden=false;
  netLabel(mode==='host'?'Preparing a peer-hosted room…':'Searching for the host through WebRTC…');
  lobbyButtons();makeCards();renderFlow();
  return true;
 });
 if(!prepared)return;
 try{
  const {joinRoom,selfId}=await loadP2P();if(net.frameFatal||net.session!==session)return;
  net.localPeer=selfId;
  const chan=joinRoom({appId:APP_ID},code,{
   onJoinError:({peerId,error})=>{
    if(net.frameFatal||net.session!==session)return;
    const reason=String(error?.message||'peer connection failed').slice(0,145);
    net.lastNetError={reason,peerId:String(peerId||'').slice(0,8)};
    console.warn('[Veilwards P2P] Peer negotiation failed:',peerId,error);
    if(net.mode==='connecting'&&net.intent==='guest'){
     net.waitingNotified=true;
     netLabel('Peer connection failed: '+reason+'. Tap Retry Join. If this repeats across attempts, try another network; some connections require TURN.');
    }else if(net.mode==='host'){
     netLabel('A guest connection failed ('+reason+'). Your room remains open. Ask that player to retry or change networks.');
    }
   }
  });
  if(retiredChannels.has(chan))throw Error('The transport returned a retired room. Try another room or reload');
  net.channel=chan;configureActions(chan);
  if(mode==='host'){
   net.mode='host';net.slot=0;net.members=[{slot:0,name,peerId:selfId}];
   netLabel('Hosting '+code+' · Share the invite, then start the draft. Keep this tab open.');
   lobbyButtons();
  }else{
   // A host may not yet have joined the signaling network; wait without making up a session.
   netLabel('Looking for room '+code+'… A host must keep their game open.');lobbyButtons();
  }
 }catch(e){if(net.frameFatal||net.session!==session)return;leaveLocal();$('lobby').hidden=false;$('mainMenu').hidden=true;
  netLabel('Could not start WebRTC: '+e.message+'. Check Internet access to esm.sh and public signaling relays.');}
}
// Detach first so deferred callbacks from this channel cannot reach any new
// game. A failed-session exit waits for closure before resetting gameplay.
function detachLocalRoom(){
 stopViewerFocus(false,false,'room-closed');
 for(const focus of heroFocusSessions.values())endHeroFocus(focus,'room-closed',false);
 net.focusPeers.clear();net.focusEpoch=null;net.focusSeq=0;net.lastFocusSerial=0;net.lastLoneCastSerial=0;
 guestImpactClock.clear();guestAreaClock.clear();guestMoveAuthority.clear();
 const channel=net.channel,code=net.room;
 const retired=channel?{channel,code,pending:null}:null;
 if(retired){retiredChannels.add(channel);if(code)closingRooms.set(code,retired);}
 net.session++;cancelSnapshotTransfers();
 if(net.mode==='host'){try{p2pSend('bye',{reason:'Host ended room'});}catch{}}
 net.channel=null;net.actions=null;net.mode='solo';net.room='';net.slot=0;net.members=[];
 net.hostPeer=null;net.peers=new Map();net.disconnectedRunPeers.clear();net.lastSend=0;net.waitingNotified=false;
 net.remoteTargets.clear();net.pendingMoves.clear();net.pendingTargets.clear();net.navigationVersion=1;net.manualTargetSupported=false;net.tacticalSupported=false;net.hostTacticalConfig=null;net.lastReceive=0;net.recvCount=0;net.rxBytes=0;net.txBytes=0;
 net.moveAckMs=null;net.lastMoveAck=0;net.rttMs=null;net.lastPing=0;net.pingSent=0;net.pingSequence=0;net.nextMoveSeq=0;
 net.guestConnectedAt=null;net.guestAuthorityStale=false;
 presentGuestAuthority();
 inviteFeedback();
 net.intent=null;net.candidates.clear();net.lastNetError=null;
 return retired;
}
function closeRoom(retired){
 if(retired.pending)return retired.pending;
 const release=()=>{if(closingRooms.get(retired.code)===retired)closingRooms.delete(retired.code);};
 const result=retired.channel.leave();
 if(!result?.then){release();return;}
 retired.pending=Promise.resolve(result).then(release).finally(()=>{retired.pending=null;});
 return retired.pending;
}
async function closeLocalRoom(retired){
 try{if(retired)await closeRoom(retired);return true;}
 catch(error){console.warn('P2P close:',error);return false;}
}
function leaveLocal(){
 if(net.frameFatal)return Promise.resolve();
 const closing=closeLocalRoom(detachLocalRoom());
 $('lobby').hidden=true;reset();lobbyButtons();
 return closing;
}
function leaveGuestRoom(message){
 leaveLocal();$('lobby').hidden=false;$('mainMenu').hidden=true;netLabel(message);
}
$('lobbyBtn').onclick=()=>{$('lobby').hidden=!$('lobby').hidden;uiStamp='';if(!$('lobby').hidden){hudDialogOpener=$('lobbyBtn');$('mainMenu').hidden=true;}else renderFlow()};
$('lobbyClose').onclick=()=>{$('lobby').hidden=true;uiStamp='';renderFlow()};
$('backFromLobby').onclick=localMutationHandler('local-return-to-menu',()=>{if(net.mode!=='solo')leaveLocal();else{$('lobby').hidden=true;reset();}});
$('hostRoom').onclick=()=>room('host');$('joinRoom').onclick=()=>room('guest');
$('retryRoom').onclick=async()=>{
 if(net.frameFatal||net.mode!=='connecting'||net.intent!=='guest')return;
 const code=net.room,name=net.myName;
 $('retryRoom').disabled=true;netLabel('Restarting the peer connection…');
 const closing=runLocalMutation('local-retry-leave',leaveLocal),session=net.session;
 if(net.frameFatal)return;
 const closed=await closing;
 if(net.frameFatal||net.session!==session||net.mode!=='solo')return;
 $('playerName').value=name;$('roomCode').value=code;
 $('mainMenu').hidden=true;$('lobby').hidden=false;
 $('retryRoom').disabled=false;
 if(closed===false)return netLabel('The previous connection could not close. Try Join again, choose another room, or reload.');
 await room('guest');
};
$('shareRoom').onclick=async()=>{
 if(net.frameFatal||!net.room)return;
 const session=net.session;
 // Inside itch.io this URL can point to the embedded HTML file on itch.zone.
 // It is playable as a direct standalone browser link, but a new upload may change it.
 const url=new URL(location.href);url.searchParams.set('room',net.room);url.hash='';
 const invite=url.toString();
 if(navigator.share){try{await navigator.share({title:'Veilwards P2P co-op',text:'Join my Veilwards match · room '+net.room,url:invite});return}
  catch(e){if(e?.name==='AbortError')return}}
 if(net.frameFatal||net.session!==session)return;
 try{await navigator.clipboard.writeText(invite);if(!net.frameFatal&&net.session===session)inviteFeedback('Invite link copied · room '+net.room+' (keep this tab open).')}
 catch{if(!net.frameFatal&&net.session===session)inviteFeedback('Room '+net.room+' · Copy this address: '+invite)}
};
const startOnlineDraft=localMutationHandler('local-online-start',()=>{
 startDraft(net.members.map(m=>m.slot));lobbyButtons();return true;
});
$('beginOnline').onclick=()=>{
 if(net.frameFatal||net.mode!=='host'||state.phase!=='lobby')return;
 if(startOnlineDraft())sendSnapshot();
};
$('leaveRoom').onclick=localMutationHandler('local-return-to-menu',leaveLocal);
function sendSnapshot(){
 publishSnapshot();
}
function publishSnapshot(target=null){
 if(net.frameFatal||net.localMutation)return false;
 const capture=typeof benchmarkCapture==='undefined'?null:benchmarkCapture;
 const start=capture?performance.now():0,probe=capture?.includes(start)?capture:null;
 if(probe){probe.count('sendAttempts');if(target!==null)probe.count('targetedAttempts');}
 const peers=target===null?[...net.peers.keys()]:net.peers.has(target)?[target]:[];
 if(net.mode!=='host'||!peers.length||!net.channel||!net.actions?.state){
  if(probe)probe.count(net.mode!=='host'?'skippedRole':!peers.length?'skippedNoPeers':'skippedNoChannel');
  return false;
 }
 const available=peers.filter(peer=>!net.snapshotTransfers.has(peer));
 if(!available.length){if(probe)probe.count('skippedInFlight');return false;}
 try{
  const packet=packState();
  const serializeAt=probe?performance.now():0;
  if(target===null)net.txBytes=JSON.stringify(packet).length;
  const sendAt=probe?performance.now():0;
  let invoked=false;
  for(const peer of available)if(sendPeerSnapshot(peer,packet,probe))invoked=true;
  if(probe){
   probe.add('hostSnapshotPreparation',serializeAt-start);
   if(target===null)probe.add('hostSnapshotSerialization',sendAt-serializeAt);
   probe.add('hostSnapshotSendInvocation',performance.now()-sendAt);
   if(invoked)probe.snapshot('send',target===null?net.txBytes:null,sendAt);
  }
  return invoked;
 }catch(error){
  if(target!==null)throw error; // Targeted preparation runs inside host-hello containment.
  if(probe)probe.count('sendFailures');console.warn('P2P snapshot error',error);return false;
 }
}
function sendPeerSnapshot(peer,packet,probe){
 const session=net.session,actions=net.actions,transfer=new AbortController();
 net.snapshotTransfers.set(peer,transfer);
 const finish=(failed,error)=>{
  if(net.frameFatal||net.session!==session||net.actions!==actions||net.snapshotTransfers.get(peer)!==transfer)return;
  net.snapshotTransfers.delete(peer);
  if(failed){
   if(probe&&benchmarkCapture===probe&&probe.includes(performance.now()))probe.count('sendFailures');
   console.warn('P2P snapshot error',peer,error);
  }
 };
 try{
  const sent=actions.state.send(admitFocusSnapshot(packet,peer),{target:peer,signal:transfer.signal});
  Promise.resolve(sent).then(()=>finish(false),error=>finish(true,error));
  return true;
 }catch(error){finish(true,error);return false;}
}
function cancelSnapshotTransfer(peer){
 const transfer=net.snapshotTransfers.get(peer);
 net.snapshotTransfers.delete(peer);
 transfer?.abort();
}
function cancelSnapshotTransfers(){
 for(const peer of net.snapshotTransfers.keys())cancelSnapshotTransfer(peer);
}
// Veilwards v4.14 — Run Controller v1.
// This is a deliberate seam between persistent roguelite progression and the
// per-encounter combat simulation. The registry is DATA, not a duplicated scene.
// Future route votes may replace run.itinerary without changing the combat loop.
const RUN_SCHEMA_VERSION=2;
const ENCOUNTER_REGISTRY=Object.freeze({
 'outpost-07':Object.freeze({id:'outpost-07',name:'Outpost 07',mapId:'outpost-07',objective:'defend-beacon',waves:MAX_WAVES,threat:1,beaconHp:220}),
 'outpost-07-return':Object.freeze({id:'outpost-07-return',name:'Outpost 07 · Second Stand',mapId:'outpost-07',objective:'defend-beacon',waves:MAX_WAVES,threat:1.15,beaconHp:220})
});
// Encounter objective rules live behind this dispatch point. Future escort/siege
// handlers implement the same failed()/waveClear() interface; rendering and
// input are not part of the objective decision.
const ENCOUNTER_OBJECTIVES=Object.freeze({
 'defend-beacon':Object.freeze({
  failureCritical:true,failed:s=>s.beacon<=0,
  waveClear:s=>!s.queue.length&&!s.enemies.length&&s.time>2
 })
});
function activeObjective(s=state){
 const id=currentEncounter(s.run)?.objective||'defend-beacon';
 const rules=ENCOUNTER_OBJECTIVES[id];
 if(!rules)throw Error('Unknown encounter objective: '+id);
 return rules;
}
function encounterFailed(s=state){return activeObjective(s).failed(s);}
function encounterWaveCleared(s=state){return activeObjective(s).waveClear(s);}
// The only fixed part of this prototype is its DEFAULT itinerary. A future
// node-map/vote system chooses IDs from the registry and writes an itinerary.
const DEFAULT_RUN_ITINERARY=['outpost-07','outpost-07-return'];
// Batch 2A persists stateful living models and fractional partial restoration
// through the existing hp/maxHp/soldiers fields; no checkpoint migration.
const PERSISTENT_SQUAD_FIELDS='id owner archetype cost type name role hp maxHp damage range rate speed cd ability formation soldiers soldiersMax alive retired level mutation groupId regimentHalf hitCount mainActionCount regenerationRate regenerationDelay regenerationRateModifier regenerationDelayModifier healingDealt healingReceived lifesteal regenTicksPaid regenActive lifecycle dbnoRemaining respawnRemaining resurrectionProgress rescueHelperCount rescueHelperIds assistTargetId pendingAssistTargetId rescueCanceledHelperIds damageCompensation damagePreciseHP damageTrackedHP cooldown cooldown2 cooldown3 cooldown4 respawnProtectionRemaining temporaryEffects cadenceStatVersion attackSpeedBonus ordinaryScheduledInterval attack heal x z'.split(' ');
function persistentSquad(s,clock=state.time){const o={};for(const k of PERSISTENT_SQUAD_FIELDS)if(s[k]!==undefined)o[k]=s[k];if(Number.isFinite(s.lastCombatAt))o.regenerationElapsed=Math.max(0,clock-s.lastCombatAt);return o;}
function createRun(owners,itinerary=DEFAULT_RUN_ITINERARY){
 if(!Array.isArray(owners)||!owners.length||!Array.isArray(itinerary)||!itinerary.length||itinerary.some(id=>!ENCOUNTER_REGISTRY[id]))throw Error('Invalid run definition');
 return {schema:RUN_SCHEMA_VERSION,id:`R${Date.now().toString(36)}-${Math.floor(Math.random()*65536).toString(36)}`,seed:Math.floor(Math.random()*0xffffffff),
  itinerary:[...itinerary],encounterIndex:0,status:'active',completed:[],checkpoint:null,owners:[...owners],flags:{}};
}
function currentEncounter(run=state.run){return run?ENCOUNTER_REGISTRY[run.itinerary[run.encounterIndex]]||null:null;}
function nextEncounter(run=state.run){return run?ENCOUNTER_REGISTRY[run.itinerary[run.encounterIndex+1]]||null:null;}
function encounterWaveLimit(run=state.run){return currentEncounter(run)?.waves||MAX_WAVES;}
function captureRunCheckpoint(s=state){
 // The encounter's live squads remain authoritative until this explicit
 // boundary. Store only stable progression; don't persist path/attack FX.
 return {expeditionRecovery:{...expeditionRecovery(s)},liveBattlefield:s.phase==='combat'?captureLiveBattlefield(s):null,schema:RUN_SCHEMA_VERSION,squads:s.squads.map(u=>persistentSquad(u,s.time)),wallet:{...s.wallet},upgradeLevels:JSON.parse(JSON.stringify(s.upgradeLevels||{})),upgradeOffers:JSON.parse(JSON.stringify(s.upgradeOffers||{})),rewardDone:{...(s.rewardDone||{})},nextId:s.nextId,respawnLocation:s.respawnLocation?{...s.respawnLocation}:null};
}
function checkpointRun(s=state){if(s.run)s.run.checkpoint=captureRunCheckpoint(s);return s.run?.checkpoint||null;}
function respawnTile(owner,ordinal,used){
 // Find unblocked distinct tiles around the owner's deployment corner. Avoid
 // the original short spawn-offset list's overlap on large persistent rosters.
 const anchors=[{x:CRYSTAL_TILE.x-2,z:CRYSTAL_TILE.z},{x:CRYSTAL_TILE.x+1,z:CRYSTAL_TILE.z-1},{x:CRYSTAL_TILE.x-2,z:CRYSTAL_TILE.z+1},{x:CRYSTAL_TILE.x-1,z:CRYSTAL_TILE.z}];
 const p=anchors[owner]||anchors[0],options=[];
 for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(!blocked(x,z)&&!used.has(`${x},${z}`))options.push({x,z,score:Math.hypot(x-p.x,z-p.z)+Math.abs(x-p.x)*.001});
 options.sort((a,b)=>a.score-b.score||a.z-b.z||a.x-b.x);
 const tile=options[0];if(!tile)throw Error('Encounter map has no deployment space');
 used.add(`${tile.x},${tile.z}`);return {x:tile.x,z:tile.z};
}
function restoreRescueCancellations(squads){
 const helperIds=new Set(squads.filter(u=>!u.retired).map(u=>u.id));
 for(const target of squads){
  delete target.rescueOverride; // Legacy blanket override has no DBNO target.
  const saved=target.rescueCanceledHelperIds;
  const valid=!target.retired&&armyLifecycle(target)==='dbno'&&Array.isArray(saved)
   ? [...new Set(saved.filter(id=>id!==target.id&&helperIds.has(id)))]:[];
  if(valid.length)target.rescueCanceledHelperIds=valid;
  else delete target.rescueCanceledHelperIds;
 }
 return squads;
}
function restoreRosterForEncounter(checkpoint,activeOwners){
 if(!checkpoint||![1,RUN_SCHEMA_VERSION].includes(checkpoint.schema))throw Error('Unsupported run checkpoint');
 const occupied=new Set(),ordinal={};
 return restoreRescueCancellations(checkpoint.squads.map(saved=>{
  const raw=restoreCadenceStats(saved);
  const owner=raw.owner;ordinal[owner]=(ordinal[owner]||0)+1;
  const tile=respawnTile(owner,ordinal[owner],occupied);
  // Keep IDs and regiment groupId stable. Retired/routed units retain records
  // and progression but do not magically revive at the next encounter.
  return {...raw,lastCombatAt:-(Number.isFinite(raw.regenerationElapsed)?Math.max(0,raw.regenerationElapsed):0),...(raw.lifecycle==='dbno'||raw.assistTargetId!==undefined?{x:raw.x??tile.x,z:raw.z??tile.z}:tile),route:[],stanceFrom:null,stanceStart:null,stanceProgress:1,stanceDuration:.56,
   cooldown:raw.cooldown||0,cooldown2:raw.cooldown2||0,cooldown3:raw.cooldown3||0,cooldown4:raw.cooldown4||0,attack:Number.isFinite(raw.attack)?Math.max(0,raw.attack):.15,heal:Number.isFinite(raw.heal)?Math.max(0,raw.heal):1,ordinaryOvershoot:0,ordinaryBusyRemaining:raw.ordinaryBusyRemaining||0,activeSkillBusyRemaining:raw.activeSkillBusyRemaining||0,
   heading:0,bodyHeading:0,turnFrom:0,turnTo:0,turnProgress:1,turnDuration:.3,
   moveVelocity:0,combatFaceTime:0,aimHeading:0,motion:0,flash:0,attackPulse:0,
   strikeDir:{x:0,z:1},lastMoveSeq:0};
 }));
}

// Phase 2B — a stage is an encounter, NOT one of its three waves.
// Three choices are rolled once after the last wave of odd-numbered encounters.
function openEncounterUpgradeRewards(s=state){
 if(!s.run||s.wave<encounterWaveLimit(s.run)||(s.run.encounterIndex+1)%2!==1)return false;
 s.rewardStage=s.run.encounterIndex+1;s.rewardDone={};
 for(const owner of players()){
  if(!s.upgradeOffers?.[owner]?.length)prepareGeneralUpgradeOffer(owner,UPGRADE_DEFAULT_OFFER_COUNT,Math.random,s);
 }
 s.phase='reward';
 // Companion AI chooses from the host-authored offer, never from a separate pool.
 if(net.mode==='solo')for(const owner of s.aiOwners||[]){
  const offer=s.upgradeOffers[owner]?.[0];
  if(offer)claimEncounterReward(owner,offer.id,s);
 }
 if(s.phase==='reward'&&!players().some(p=>s.upgradeOffers?.[p]?.length))finishEncounterRewards(s);
 uiStamp='';dirty=true;return true;
}
function finishEncounterRewards(s=state){
 if(s.phase!=='reward'||players().some(owner=>s.upgradeOffers?.[owner]?.length))return false;
 s.phase='shop';s.rewardStage=0;
 uiStamp='';dirty=true;
 if(s===state)aiShop();
 return true;
}
function claimEncounterReward(owner,id,s=state){
 if(s.phase!=='reward'||!players().includes(owner)||!s.upgradeOffers?.[owner]?.some(o=>o.id===id))return false;
 if(!chooseGeneralUpgradeOffer(owner,id,s))return false;
 s.rewardDone[owner]=true;
 finishEncounterRewards(s);
 uiStamp='';dirty=true;return true;
}
function finishRunEncounter(){
 if(!state.run||state.phase!=='shop'||state.wave<encounterWaveLimit())return false;
 const run=state.run,enc=currentEncounter(run);
 if(!enc)return false;
 run.completed.push({encounterId:enc.id,outcome:'victory',defeated:state.defeated,beaconHp:state.beacon,duration:Math.round(state.time*100)/100});
 checkpointRun(state);
 state.queue=[];state.enemies=[];state.effects=[];state.strikes=[];state.terrainImpacts=[];state.skillAreas=[];state.wavePlan=null;state.paused=false;
 localMoveTargets.clear();
 if(!nextEncounter(run)){
  run.status='won';end(true);return true;
 }
 run.status='between';state.phase='intermission';state.ready={};
 for(const owner of players())state.ready[owner]=false;
 uiStamp='';cardsStamp='';dirty=true;
 notify('Encounter secured. Your army and supplies carry forward.',2.5);
 renderFlow();return true;
}
function beginNextRunEncounter(){
 if(!state.run||state.phase!=='intermission'||!state.run.checkpoint||!nextEncounter())return false;
 const run=state.run,checkpoint=run.checkpoint;
 run.encounterIndex++;run.status='active';run.checkpoint=null;
 // Only clocks which actually advance during intermission come from live state.
 const liveClocks=new Map(state.squads.map(u=>[u.id,u]));
 const rosterCheckpoint={...checkpoint,squads:checkpoint.squads.map(raw=>{
  const live=liveClocks.get(raw.id);if(!live)return raw;
  const merged={...raw};for(const key of ['attack','heal','ordinaryBusyRemaining','activeSkillBusyRemaining'])if(live[key]!==undefined)merged[key]=live[key];return merged;
 })};
 state.squads=restoreRosterForEncounter(rosterCheckpoint,players());
 state.expeditionRecovery={...newExpeditionRecovery(),...checkpoint.expeditionRecovery};state.expeditionRecovery.phase='idle';state.expeditionRecovery.graceRemaining=0;state.expeditionRecovery.pauseRemaining=0;
 state.respawnLocation=checkpoint.respawnLocation;state.wallet={...checkpoint.wallet};state.upgradeLevels=JSON.parse(JSON.stringify(checkpoint.upgradeLevels||{}));state.upgradeOffers=JSON.parse(JSON.stringify(checkpoint.upgradeOffers||{}));state.rewardDone={...(checkpoint.rewardDone||{})};state.rewardStage=0;state.combatLedger=null;state.nextId=checkpoint.nextId;
 state.enemies=[];state.queue=[];state.effects=[];state.strikes=[];state.terrainImpacts=[];state.skillAreas=[];state.defeated=0;
 state.time=0;state.wave=0;state.wavePlan=null;state.roundDoneAt=0;state.aiNextThink=0;
 state.shopVersion++;state.offers={};state.paused=false;state.speed=1;state.ended=false;state.win=false;
 const spec=currentEncounter(run);state.maxBeacon=spec.beaconHp;state.beacon=spec.beaconHp;
 for(const owner of players())state.ready[owner]=false;
 localMoveTargets.clear();net.pendingMoves.clear();net.remoteTargets.clear();
 reconcileViewerControls();disarmTacticalCommand();
 uiStamp='';cardsStamp='';dirty=true;$('endOverlay').hidden=true;
 beginWave();makeCards();syncHUD();renderFlow();
 return true;
}
function readyNextRunEncounter(owner){
 if(state.phase!=='intermission'||!state.run||!players().includes(owner)||state.ready[owner])return false;
 state.ready[owner]=true;
 if(players().every(p=>state.ready[p]))beginNextRunEncounter();
 uiStamp='';dirty=true;renderFlow();return true;
}
function publicRunState(run){
 if(!run)return null;
 // Guests can display current run and route; the full checkpoint is host-only.
 const {checkpoint,...visible}=run;
 return {...visible,checkpoint:null};
}

// Recovery checkpoints supplement schema 2 without changing older stage saves.
// Capture the frozen/live battlefield only during an in-progress wipe sequence.
// This keeps normal stage checkpoints free of transient cast/FX/ledger state.
function captureLiveBattlefield(s){
 if(!['grace','last-stand'].includes(expeditionRecovery(s).phase))return null;
 const {combatLedger,run,...battlefield}=s;
 return JSON.parse(JSON.stringify({...battlefield,run:run?{...run,checkpoint:null}:null,
  combatLedger:combatLedger?{...combatLedger,activeTriggers:[...combatLedger.activeTriggers]}:undefined}));
}
function restoreRunCheckpoint(checkpoint){
 if(net.mode==='guest'||checkpoint?.schema!==RUN_SCHEMA_VERSION||!checkpoint.liveBattlefield)return false;
 const saved=JSON.parse(JSON.stringify(checkpoint.liveBattlefield));
 if(!['grace','last-stand'].includes(saved.expeditionRecovery?.phase))return false;
 saved.squads=restoreRescueCancellations(saved.squads.map(restoreCadenceStats));
 if(saved.combatLedger)saved.combatLedger.activeTriggers=new Set(saved.combatLedger.activeTriggers||[]);
 state={...makeState(),...saved};
 localMoveTargets.clear();net.pendingMoves.clear();net.pendingTargets.clear();net.remoteTargets.clear();
 clearViewerControls();dirty=true;uiStamp='';cardsStamp='';return true;
}
// v4.19 TRAINING GROUND — an explicitly local, unbounded-time experimentation mode.
// No draft, purchases, waves, run state, or WebRTC commands. Normal campaign
// rules are left intact and immediately restored when starting a regular run.
// This layer uses the SAME combat/update/render pipelines for honest mechanics
// comparisons. Only the terrain collision/top geometry and sandbox controls vary.
let trainingPlacementArmed=false;
// Viewer-local lab focus is pinned to the object as well as its ID: Clear All
// may reuse IDs, but cannot redirect a pending click to a different unit.
let trainingDamageTarget=null,trainingDamageLastHit=null,trainingDamagePickerStamp='',trainingDamageReason='';
function trainingDamageAllowed(){return !!state?.training&&net.mode==='solo'&&net.slot===0&&state.phase==='combat'&&!state.ended;}
function trainingDamageSupported(unit){return !!unit&&['hero','regiment','lone'].includes(unit.archetype);}
function trainingDamageEntity(){
 if(!trainingDamageAllowed()||!trainingDamageTarget)return null;
 const {kind,unit}=trainingDamageTarget;
 return kind==='ally'&&state.squads.includes(unit)&&!unit.retired&&unit.owner===net.slot&&trainingDamageSupported(unit)?unit:null;
}
function trainingDamageCanHit(unit=trainingDamageEntity()){
 return !!unit&&Number.isFinite(unit.hp)&&unit.hp>0&&Number.isFinite(unit.maxHp)&&unit.maxHp>0&&
  unit.alive&&selected===unit.id&&isSquadSelected(unit.id);
}
function trainingDamageIdentity(kind,unit){return `${unit.name||unit.kind||'Unit'} #${unit.id}${kind==='ally'&&unit.archetype==='regiment'?' · '+(unit.regimentHalf===0?'Alpha':'Bravo'):''}`;}
function selectTrainingDamageTarget(kind,id){
 const unit=kind==='ally'?state.squads.find(u=>u.id===id&&!u.retired&&u.owner===net.slot&&trainingDamageSupported(u)):null;
 if(!trainingDamageAllowed()||!unit){
  trainingDamageTarget=null;trainingDamageLastHit=null;
  trainingDamageReason=kind==='enemy'?'Enemy dummies are not friendly incoming-damage targets.':'Unavailable or unsupported friendly target.';
  renderTrainingDamageControls();return false;
 }
 if(trainingDamageTarget?.unit!==unit||trainingDamageTarget.kind!==kind)trainingDamageLastHit=null;
 trainingDamageTarget={kind,unit,label:trainingDamageIdentity(kind,unit)};trainingDamageReason='';
 if(unit.alive&&selected!==id)focusSquad(id);
 renderTrainingDamageControls();return true;
}
function trainingDamageFocusSelected(){
 if(!trainingDamageAllowed())return;
 const unit=state.squads[selected];
 if(unit&&isSquadSelected(unit.id))selectTrainingDamageTarget('ally',unit.id);
 else{trainingDamageTarget=null;trainingDamageLastHit=null;renderTrainingDamageControls();}
}
function trainingDamageNumber(value){return Number.isFinite(value)?String(Number(value.toPrecision(12))):'unavailable';}
function trainingDamageText(id,text){const node=$(id);if(node.textContent!==text)node.textContent=text;}
function trainingDamageModels(unit,kind){
 if(unit.hp<=0||(kind==='ally'&&!unit.alive))return 0;
 return kind==='enemy'||unit.archetype==='lone'?1:(unit.soldiers||0)+(unit.archetype==='hero'?1:0);
}
function applyTrainingDamage(command){
 const target=trainingDamageEntity();
 if(!trainingDamageCanHit(target)){
  trainingDamageReason=target?(target.hp<=0||!target.alive?'Target defeated · use Reset Combat (all).':'Choose one valid, explicitly focused friendly target.'):
   trainingDamageReason||'Target missing, removed or unavailable in solo Training Ground.';
  renderTrainingDamageControls();return false;
 }
 const percentages={'25':.25,'50':.5,'75':.75,'99':.99};
 if(command==='custom'){const percent=Number($('trainingHPPercent').value);if(!Number.isFinite(percent)||percent<=0||percent>10000)return false;percentages.custom=percent/100;}
 if(command!=='lethal'&&!Object.hasOwn(percentages,command))return false;
 const kind=trainingDamageTarget.kind,defense=damageDefenseAtImpact(target,'ally');
 // Invert the authoritative multiplier with a small binary64 rounding margin.
 const required=target.hp/(defense.damageMultiplier||1);
 const raw=command==='lethal'?Math.min(Number.MAX_VALUE,required*(1+8*Number.EPSILON)):target.maxHp*percentages[command];
 if(!Number.isFinite(defense.damageMultiplier)||!Number.isFinite(raw)||raw<0||
    (command==='lethal'&&(!Number.isFinite(required)||raw===0))){
  trainingDamageReason='Cannot represent a finite incoming hit for these defenses.';renderTrainingDamageControls();return false;
 }
 const before=target.hp,maxHp=target.maxHp,modelsBefore=trainingDamageModels(target,kind),soldiersBefore=target.soldiers||0;
 // Incoming enemy classification with an explicit snapshot and no actor:
 // no attack event, attacker capture, Main counter or offensive generation.
 const ledger=combatLedger(),id=++ledger.nextId;
 const action={id,rootId:id,parentId:null,depth:0,actorId:null,owner:null,kind:'enemy',source:'training-damage',hits:0,
  offense:Object.freeze({combinedATK:raw,damageMultiplier:1,formationMultiplier:1,defenseIgnore:0})};
 const actual=resolveIncomingAllyDamage(action,target,raw,null,defense);
 const afterDefenses=action.incoming.resolved,protectedHit=defense.invulnerable;
 if(afterDefenses===null){
  trainingDamageReason='Cannot represent a finite incoming hit for these defenses.';renderTrainingDamageControls();return false;
 }
 const inspection={target:trainingDamageTarget.label,command:command==='lethal'?'LETHAL HIT':command==='custom'?trainingDamageNumber(percentages.custom*100)+'% DMG':command+'% DMG',
  maxHp,hpBefore:before,raw,effectiveReduction:raw>0?1-afterDefenses/raw:0,
  prevented:Math.max(0,raw-afterDefenses),amplified:Math.max(0,afterDefenses-raw),
  afterDefenses,finalDamage:actual,overkill:Math.max(0,afterDefenses-actual),hpAfter:target.hp,
  defeated:!target.alive,protected:protectedHit,modelsBefore,models:trainingDamageModels(target,kind),
  soldiersBefore,soldiersAfter:target.soldiers||0,result:!target.alive?'Defeated':protectedHit?'Fully prevented':'Survived'};
 // Enrich the resolver's own event; never fabricate another damage event.
 const event=ledger.events.findLast(e=>e.actionId===id&&e.event==='damage');
 if(event)event.training=inspection;
 trainingDamageLastHit=inspection;trainingDamageReason='';dirty=true;cardsStamp='';syncHUD();
 renderTrainingDamageControls();renderTrainingEventLog(true);return inspection;
}
function renderTrainingDamageControls(){
 const target=trainingDamageEntity(),picker=$('trainingDamageTarget');
 const entries=trainingDamageAllowed()?state.squads.filter(s=>!s.retired&&s.owner===net.slot&&trainingDamageSupported(s)).map(s=>['ally',s]):[];
 const signature=JSON.stringify(entries.map(([kind,u])=>[kind,u.id,u.hp>0,u.name||u.kind,u.regimentHalf]));
 if(picker&&typeof picker.replaceChildren==='function'&&typeof Option==='function'&&signature!==trainingDamagePickerStamp){
  picker.replaceChildren(new Option('Choose one target',''));
  for(const [kind,u] of entries)picker.add(new Option(trainingDamageIdentity(kind,u)+(u.hp<=0?' · defeated':''),kind+':'+u.id));
  trainingDamagePickerStamp=signature;
 }
 if(picker){const value=target?trainingDamageTarget.kind+':'+target.id:'';if(picker.value!==value)picker.value=value;}
 trainingDamageText('trainingDamageFocus',trainingDamageReason|| (target?'Selected: '+trainingDamageTarget.label+(target.hp<=0?' · defeated':''):
  trainingDamageTarget?'Target removed · choose a target':'Selected: none · choose one friendly target'));
 for(const id of ['25','50','75','99','Lethal'])$('trainingDamage'+id).disabled=!trainingDamageCanHit(target);
 $('trainingDamageReset').disabled=!trainingDamageAllowed();
 for(const id of ['trainingDamageCustom','trainingRecoverDirect','trainingRecoverSelf','trainingChangeMaxHP'])$(id).disabled=!trainingDamageCanHit(target);
 const hit=trainingDamageLastHit;
 trainingDamageText('trainingDamageSummary',hit?`${hit.target} · ${hit.command}\nRaw ${trainingDamageNumber(hit.raw)} · Prevented ${trainingDamageNumber(hit.prevented)}\nResolved ${trainingDamageNumber(hit.afterDefenses)} · HP removed ${trainingDamageNumber(hit.finalDamage)}\nHP ${trainingDamageNumber(hit.hpBefore)} → ${trainingDamageNumber(hit.hpAfter)} / ${trainingDamageNumber(hit.maxHp)}\nModels ${hit.modelsBefore} → ${hit.models} · Soldiers ${hit.soldiersBefore} → ${hit.soldiersAfter}\n${hit.result}`:
  'Last hit: none. Damage uses max HP and current defenses.');
}
const TRAINING_MAX_DEPLOYMENTS=32,TRAINING_MAX_DUMMIES=36;
function startTrainingGround(){
 if(net.frameFatal)return false;
 if(net.mode!=='solo'){notify('Training Ground is local only. Leave the room first.',2);return false;}
 reset();trainingLogPrevious='';trainingLogCleared=false;state.training=true;state.trainingEnemyAttacks=false;state.trainingDummyInvincible=true;state.trainingFastActives=false;state.phase='combat';state.players=[0];
 renderTrainingUpgradeRows();
 state.queue=[];state.wave=0;state.run=null;state.enemies=[];
 selected=-1;trainingPlacementArmed=false;trainingDamageTarget=null;trainingDamageLastHit=null;trainingDamagePickerStamp='';trainingDamageReason='';
 // Restore any cached terrain outlines/occlusion and start at the center.
 resetCameraView();uiStamp='';cardsStamp='';dirty=true;
 makeCards();syncHUD();renderFlow();notify('Training Ground · Choose a unit and place it on a tile.',3);
 return true;
}
// Pick the longest straight, unobstructed segment up to six tiles from the
// placed tile. Deterministic direction priority: east, west, south, north.
// This remains a local Training Ground fixture; normal enemies are unchanged.
function trainingPatrolSegment(x,z){
 let best=null;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  let length=0;
  for(let i=1;i<=6;i++){
   if(blocked(x+dx*i,z+dz*i))break;
   length=i;
  }
  if(length>0&&(!best||length>best.length))best={start:{x,z},end:{x:x+dx*length,z:z+dz*length},length};
 }
 return best;
}
// The patrol must never path around terrain or reacquire a combat target.
// Reuse the existing enemy turning/march controller for authentic movement.
function trainingPatrolWaypoints(from,to){
 const dx=Math.sign(to.x-from.x),dz=Math.sign(to.z-from.z);
 const count=Math.round(Math.abs(to.x-from.x)+Math.abs(to.z-from.z));
 const x=Math.round(from.x),z=Math.round(from.z);
 return Array.from({length:count},(_,i)=>({x:x+dx*(i+1),z:z+dz*(i+1)}));
}
function trainingStepPatrolEnemy(enemy,dt){
 if(!state.training||!enemy.trainingPatrol||enemy.hp<=0)return false;
 // Bran now applies a 35% slow, rather than stopping the patrol route.
 const patrol=enemy.trainingPatrol;
 if(!enemy.route.length){
  const goal=patrol.toEnd?patrol.end:patrol.start;
  if(dist(enemy,goal)<.06)patrol.toEnd=!patrol.toEnd;
  enemy.route=trainingPatrolWaypoints(enemy,patrol.toEnd?patrol.end:patrol.start);
 }
 stepMarchRoute(enemy,dt,enemyMarchProfile(enemy),enemyMarchMaxSpeed(enemy));
 return true;
}
function trainingSpawnAt(x,z){
 if(net.frameFatal)return false;
 const diagnosticBefore=combatRecorderActive()?combatRecorderSnapshot():null;
 if(!state.training||state.phase!=='combat'||net.mode!=='solo'||!trainingPlacementArmed)return false;
 if(!Number.isInteger(x)||!Number.isInteger(z)||blocked(x,z))return false;
 const position={x,z};
 const faction=$('trainingFaction').value;
 if(faction==='enemy'){
  if(state.enemies.length>=TRAINING_MAX_DUMMIES){notify('Too many dummies for a responsive training session.',2);return false;}
  const kind=$('trainingEnemyType').value;
  if(!['wisp','brute','swift','patrol'].includes(kind))return false;
  const segment=kind==='patrol'?trainingPatrolSegment(x,z):null;
  if(kind==='patrol'&&!segment){notify('Patrol Scout needs one clear adjacent tile.',2);return false;}
  spawn({position,kind,side:0,invulnerable:state.trainingDummyInvincible,trainingDummy:true});
  if(segment)state.enemies.at(-1).trainingPatrol={...segment,toEnd:true};
  notify(segment?`Patrol Scout: ${segment.length} tiles, back and forth until reset.`:`${state.trainingDummyInvincible?'Invincible ':''}${kind} dummy placed.`,1.3);
 }else{
  if(ownDeployments(0).length>=TRAINING_MAX_DEPLOYMENTS){notify('Squad display limit reached; clear units to place more.',2);return false;}
  const [requested,type]=$('trainingUnit').value.split(':');
  const tier=['champion','legend'].includes(requested)?requested:null;
  const archetype=tier?'lone':requested;
  if(!['hero','regiment','lone'].includes(archetype))return false;
  if(archetype==='hero'&&!specs.some(t=>t.type===type))return false;
  if(archetype==='regiment'&&!REGIMENTS.includes(type))return false;
  if(archetype==='lone'&&type!=='vanguard')return false;
  if(!recruit(0,archetype,type,{position,select:true}))return false;
  const unit=state.squads[selected];
  if(tier){
   const count=tier==='champion'?3:4;
   unit.cost=count;unit.maxHp=Math.round(unit.maxHp*(count===3?1.2:1.44));
   unit.hp=unit.maxHp;unit.damage*=count===3?1.16:1.35;
   unit.name=tier==='champion'?'Champion Swordsman':'Legendary Swordsman';
   unit.role=count===3?'Champion • 3 skills':'Legend • 4 skills';
  }
  selectTrainingDamageTarget('ally',unit.id);
  cardsStamp='';makeCards();notify(`${unit.name} deployed.`,1.3);
 }
 combatRecorderMarker('unit-spawn',diagnosticBefore);
 renderTrainingDamageControls();dirty=true;return true;
}
function updateTrainingControls(){
 renderTrainingDamageControls();
 const mode=$('trainingFaction').value,enemy=mode==='enemy';
 $('trainingUnit').hidden=enemy;$('trainingEnemyType').hidden=!enemy;
 $('trainingPlace').setAttribute('aria-pressed',String(trainingPlacementArmed));
 $('trainingPlace').textContent=trainingPlacementArmed?'✓ Placing — tap tiles (tap to stop)':'Place unit on tile';
 $('trainingEnemyAttacks').checked=!!state.trainingEnemyAttacks;
 $('trainingInvincible').checked=!!state.trainingDummyInvincible;
 $('trainingFastActives').checked=!!state.trainingFastActives;
 renderTrainingUpgradeRows();
 renderTrainingEventLog();
 $('trainingHint').textContent=trainingPlacementArmed?
  'Tap tiles to place repeatedly. Drag/pinch to move camera. Tap Place again to return to commanding.':
  'Deploy units and test upgrades. Patrol Scout moves continuously without attacking, even when other dummies are passive.';
}
$('startTraining').onclick=()=>startTrainingGround();
$('trainingFaction').onchange=()=>{if(state?.training)updateTrainingControls()};
$('trainingUnit').onchange=()=>{if(state?.training)updateTrainingControls()};
$('trainingPlace').onclick=()=>{if(!state.training)return;trainingPlacementArmed=!trainingPlacementArmed;updateTrainingControls()};
$('trainingCollapse').onclick=()=>{
 const c=$('trainingControls');c.hidden=!c.hidden;
 const button=$('trainingCollapse');
 button.textContent=c.hidden?'+':'−';
 button.title=c.hidden?'Expand Training tools':'Minimize Training tools';
 button.setAttribute('aria-expanded',String(!c.hidden));
 if(c.hidden)$('trainingPanel').scrollTop=0;
 invalidatePlayableView();
};
$('trainingEnemyAttacks').onchange=()=>{if(!state.training)return;
 state.trainingEnemyAttacks=$('trainingEnemyAttacks').checked;
 for(const e of state.enemies)if(e.trainingDummy&&!e.trainingPatrol){e.route=[];e.lastGoal=0;}
 notify(state.trainingEnemyAttacks?'Dummies will pursue and attack.':'Dummies are passive.',1.7);
};
$('trainingHeal').onclick=()=>{if(!state.training)return;for(const s of state.squads){if(s.retired)continue;
 cancelRespawnProtection(s,'training-fixture');s.lifecycle='active';s.dbnoRemaining=0;s.respawnRemaining=0;s.resurrectionProgress=0;s.rescueHelperIds=[];s.rescueHelperCount=0;delete s.pendingAssistTargetId;delete s.assistTargetId;delete s.rescueCanceledHelperIds;s.damageCompensation=0;s.hp=s.maxHp;s.alive=true;s.soldiers=s.soldiersMax;s.flash=0;}
 reconcileViewerControls();cardsStamp='';dirty=true;syncHUD();notify('All units healed and revived.',1.5);};
$('trainingClearEnemies').onclick=()=>{if(!state.training)return;state.enemies=[];dirty=true;syncHUD();notify('Dummies cleared.',1.2)};
$('trainingClearAll').onclick=()=>{if(!state.training)return;state.pendingSecondaryArrows=[];state.squads=[];state.enemies=[];state.effects=[];state.strikes=[];state.terrainImpacts=[];state.skillAreas=[];state.nextId=0;clearViewerControls();clearWalkingVisuals();disarmTacticalCommand();localMoveTargets.clear();clearTrainingEventLog();cardsStamp='';dirty=true;makeCards();syncHUD();notify('Training field and log cleared.',1.4)};

// Phase 2: training-only upgrade allocation. Campaign claims are never bypassed.
const PHASE2_TRAINING_LABELS={
 'hero-extra-whirlwind-spin':'Additional Whirlwind Spin',
 'kael-coordinated-attack':'Kael · Coordinated Attack',
 'regiment-archer-backup':'Regiment · Archer Backup',
 'lone-damage-training':'Lone Hero · Damage Training',
 'wren-piercing-strike':'Wren · Piercing Strike',
 'regiment-inspired-strike':'Regiment · Inspired Strike',
 'lone-movement-training':'Lone Hero · Movement Training',
 'bran-blocking-presence':'Bran · Blocking Presence',
 'regiment-intimidating-banner':'Melee Regiment · Intimidating Banner',
 'lone-out-of-combat-regeneration':'Lone Hero · Regeneration',
 'mira-additional-healing':'Mira · Additional Healing',
 'regiment-veterancy-training':'Regiment · Veterancy Training'
};
let trainingLogPrevious='';
let trainingLogCleared=false;
function renderTrainingUpgradeRows(){
 const root=$('trainingUpgradeRows');if(!root||typeof root.replaceChildren!=='function'||!state.training)return;
 const signature=Object.keys(PHASE2_TRAINING_LABELS).map(id=>upgradeLevel(0,id)).join('|');
 if(root.dataset.signature===signature)return;
 root.dataset.signature=signature;root.replaceChildren();
 for(const [id,label] of Object.entries(PHASE2_TRAINING_LABELS)){
  const rank=upgradeLevel(0,id),row=document.createElement('div');row.className='trainingUpgradeRow';
  const name=document.createElement('span');name.textContent=label;
  const down=document.createElement('button');down.textContent='−';down.type='button';down.disabled=rank===0;
  const current=document.createElement('output');current.textContent=String(rank);
  const up=document.createElement('button');up.textContent='+';up.type='button';up.disabled=rank>=upgradeRegistry.get(id).maxLevel;
  down.onclick=localMutationHandler('local-training-upgrade',()=>changeTrainingUpgrade(id,-1));up.onclick=localMutationHandler('local-training-upgrade',()=>changeTrainingUpgrade(id,1));
  row.append(name,down,current,up);root.appendChild(row);
 }
}
function changeTrainingUpgrade(id,direction){
 if(!state.training||net.mode!=='solo'||!upgradeRegistry.has(id))return false;
 const ranks=ownerUpgrades(0),def=upgradeRegistry.get(id),newRank=clamp((ranks[id]||0)+direction,0,def.maxLevel);
 if(newRank===(ranks[id]||0))return false;
 ranks[id]=newRank;delete state.upgradeOffers[0];

 if(id==='kael-coordinated-attack')for(const s of state.squads)if(s.owner===0&&s.type==='lancer'&&s.archetype==='hero')s.coordinationDue=state.time+5;
 if(id==='regiment-archer-backup')for(const s of state.squads)if(s.owner===0&&s.archetype==='regiment')s.backupAttack=0;
 combatRecorderMarker('upgrade-change');
 renderTrainingUpgradeRows();cardsStamp='';dirty=true;makeCards();syncHUD();return true;
}
function resetTrainingCombatTest(){
 if(!state.training||net.mode!=='solo')return false;
 stopViewerFocus();
 const diagnosticBefore=combatRecorderActive()?combatRecorderSnapshot():null;
 disarmTacticalCommand();
 // Preserve identities, current coordinates, each army's selected upgrades.
 state.time=0;state.controlNextThink=0;state.pendingSecondaryArrows=[];state.effects=[];state.strikes=[];
 state.terrainImpacts=[];state.skillAreas=[];state.defeated=0;
 state.combatLedger={nextId:0,events:[],triggerBudgets:{},activeTriggers:new Set()};
 for(const s of state.squads){if(s.retired)continue;
  cancelRespawnProtection(s,'training-fixture');s.lifecycle='active';s.dbnoRemaining=0;s.respawnRemaining=0;s.resurrectionProgress=0;s.rescueHelperIds=[];s.rescueHelperCount=0;delete s.pendingAssistTargetId;delete s.assistTargetId;delete s.rescueCanceledHelperIds;s.damageCompensation=0;s.hp=s.maxHp;s.alive=true;s.soldiers=s.soldiersMax;s.attack=0;s.heal=0;
  s.cooldown=s.cooldown2=s.cooldown3=s.cooldown4=0;s.attackPulse=0;s.flash=0;
  s.ordinaryBusyRemaining=0;s.activeSkillBusyRemaining=0;s.ordinaryOvershoot=0;delete s.ordinaryDeferredReason;
  clearTacticalOrder(s);s.route=[];s.moveVelocity=0;s.hitCount=0;s.mainActionCount=0;
  s.backupAttack=0;s.coordinationDue=5;s.branHeldIds=[];s.lastCombatAt=state.time;s.regenTicksPaid=0;s.regenActive=false;delete s.skillCast;delete s.skillRequested;
 }
 for(const e of state.enemies){e.hp=e.maxHp;e.invulnerable=!!state.trainingDummyInvincible;
  e.attack=1;e.route=[];e.moveVelocity=0;e.flash=0;e.branSlowed=false;e.intimidated=false;
  if(e.trainingPatrol){e.x=e.trainingPatrol.start.x;e.z=e.trainingPatrol.start.z;e.trainingPatrol.toEnd=true;e.turnProgress=1;}
 }
 trainingLogPrevious='';trainingLogCleared=false;trainingDamageLastHit=null;trainingDamageReason='';cardsStamp='';makeCards();syncHUD();renderTrainingEventLog(true);dirty=true;
 combatRecorderMarker('combat-reset',diagnosticBefore);
 notify('Combat test reset; positions and upgrades preserved.',1.7);return true;
}
// Only discard presentation history. Clearing the log must NOT rewind action IDs,
// per-root effect budgets, ability cooldowns, or squad Main Attack counters.
function clearTrainingEventLog(){
 if(!state?.training||net.mode!=='solo')return false;
 if(state.combatLedger)state.combatLedger.events.length=0;
 trainingLogCleared=true;
 trainingLogPrevious='';
 // A selected actor might no longer exist in the now-empty event history.
 const actorFilter=$('trainingFilterUnit');
 actorFilter.value=''; // Dropdown options rebuild from the empty ledger on next render.
 renderTrainingEventLog(true); // Force repaint even if the panel was scrolled.
 return true;
}
function renderTrainingEventLog(force=false){
 if(state?.training){renderTrainingDamageControls();renderTrainingCadenceControls();renderCombatRecorderControls();}
 if(!state?.training||!$('trainingLog')?.open)return;
 // Do not rebuild events while the user is scrolling through a long list.
 // Explicit buttons, filter changes and test reset must ALWAYS bypass this.
 if(!force&&($('trainingPanel')?.scrollTop||0)>12)return;
 const log=(state.combatLedger?.events||[]);
 const unit=$('trainingFilterUnit');
 const actors=Array.from(new Set(log.map(e=>e.actorId).filter(v=>v!==undefined&&v!==null)));
 const current=unit.value;
 const present=new Set(Array.from(unit.options).slice(1).map(o=>o.value));
 if(actors.length!==present.size||actors.some(a=>!present.has(String(a)))){
  unit.replaceChildren(new Option('All units',''));
  for(const id of actors){
   const unitName=state.squads.find(s=>s.id===id)?.name||state.enemies.find(e=>e.id===id)?.kind||`Unit ${id}`;
   unit.add(new Option(`${unitName} #${id}`,String(id)));
  }
  unit.value=actors.some(a=>String(a)===current)?current:'';
 }
 // Read filters AFTER repopulating the actor dropdown, otherwise a removed
 // actor ID can leave an invisible, stale filter that hides all new events.
 const filters={kind:$('trainingFilterKind').value,actor:unit.value,
  event:$('trainingFilterEvent').value,source:$('trainingFilterUpgrade').value};
 const filtered=log.filter(e=>(!filters.kind||e.kind===filters.kind)&&(!filters.event||e.event===filters.event)&&
  (!filters.source||e.source===filters.source)&&(!filters.actor||String(e.actorId)===filters.actor));
 const matches=filtered.slice(-32).reverse();
 // Include source, target, participants and current event count: two distinct
 // events may otherwise produce identical signatures and leave stale details.
 const signature=JSON.stringify([matches.map(e=>[e.time,e.actionId,e.rootId,e.event,e.kind,e.amount,e.actorId,e.targetId,e.hitIndex,e.source,e.participants,e.training]),filters,log.length,trainingLogCleared]);
 if(!force&&signature===trainingLogPrevious)return;
 trainingLogPrevious=signature;
 const status=$('trainingLogStatus');
 if(status)status.textContent=`${log.length} recorded · ${filtered.length} matching · showing ${matches.length} newest (max ${COMBAT_EVENT_LOG_LIMIT})`;
 const root=$('trainingEvents');
 // Retain expanded metadata even while new attacks arrive. The same immutable
 // event object remains in the bounded ledger until it scrolls out.
 const expanded=new Set(Array.from(root.querySelectorAll?.('details[open]')||[]).map(d=>d._trainingEvent));
 root.replaceChildren();
 if(!matches.length){
  root.textContent=!log.length?(trainingLogCleared?'Log cleared. New combat events will appear here.':'No combat events yet.'):'No matching combat events.';
  return;
 }
 for(const e of matches){
  const detail=document.createElement('details'),summary=document.createElement('summary');
  detail._trainingEvent=e;detail.open=expanded.has(e);
  summary.textContent=e.training?`${e.time.toFixed(1)}s · TRAINING_DAMAGE · ${e.training.command} · ${trainingDamageNumber(e.amount)} HP dmg`:`${e.time.toFixed(1)}s · ${e.kind} · ${e.event} · #${e.actorId}${e.amount!==undefined?' · '+Number(e.amount).toFixed(1)+' dmg':''}`;
  const metadata=document.createElement('p');metadata.textContent=`source=${e.source||'none'} · target=${e.targetId??'—'} · action=${e.actionId??'—'} · ${e.participants?'allies='+e.participants.join(','):''}`;
  if(e.training){const t=e.training;metadata.textContent+=`\n${t.target} · ${t.command}\nMax HP ${trainingDamageNumber(t.maxHp)} · HP ${trainingDamageNumber(t.hpBefore)} → ${trainingDamageNumber(t.hpAfter)}\nRaw ${trainingDamageNumber(t.raw)} · effective reduction ${trainingDamageNumber(t.effectiveReduction*100)}% · prevented ${trainingDamageNumber(t.prevented)} · amplified ${trainingDamageNumber(t.amplified)}\nResolved ${trainingDamageNumber(t.afterDefenses)} · actual HP removed ${trainingDamageNumber(t.finalDamage)} · overkill ${trainingDamageNumber(t.overkill)}\nLiving models ${t.modelsBefore} → ${t.models} · soldiers ${t.soldiersBefore} → ${t.soldiersAfter}\nResult ${t.result} · defeated ${t.defeated}`;}
  detail.append(summary,metadata);root.appendChild(detail);
 }
}
$('trainingFastActives').onchange=()=>{
 if(!state.training||net.mode!=='solo')return;
 state.trainingFastActives=$('trainingFastActives').checked;
 // Toggling ON affects already-running active cooldowns immediately.
 if(state.trainingFastActives)for(const s of state.squads){
  for(const key of ['cooldown','cooldown2','cooldown3','cooldown4'])
   if(s[key]>1)s[key]=1;
 }
 dirty=true;notify(state.trainingFastActives?'Training active cooldowns set to 1 second.':'Normal active cooldowns restored for future casts.',1.7);
};
$('trainingInvincible').onchange=()=>{if(!state.training)return;state.trainingDummyInvincible=$('trainingInvincible').checked;
 for(const e of state.enemies)if(e.trainingDummy)e.invulnerable=!!state.trainingDummyInvincible;
 notify(state.trainingDummyInvincible?'Dummies invincible.':'Dummies can now be defeated.',1.5);};
$('trainingResetCombat').onclick=()=>resetTrainingCombatTest();
$('trainingResetUpgrades').onclick=()=>{if(!state.training)return;resetGeneralUpgrades(0);
 for(const s of state.squads){s.backupAttack=0;s.coordinationDue=state.time+5;}
 renderTrainingUpgradeRows();dirty=true;notify('All general upgrades removed.',1.2);};
$('trainingRefreshLog').onclick=()=>renderTrainingEventLog(true);
$('trainingClearLog').onclick=()=>clearTrainingEventLog();
for(const name of ['trainingFilterKind','trainingFilterUnit','trainingFilterEvent','trainingFilterUpgrade'])
 $(name).onchange=()=>{trainingLogPrevious='';renderTrainingEventLog(true)};
$('trainingLog').ontoggle=()=>{trainingLogPrevious='';renderTrainingEventLog(true)};
$('trainingPanel').addEventListener?.('scroll',()=>{if($('trainingPanel').scrollTop<=12)renderTrainingEventLog(true)},{passive:true});
$('trainingDamageTarget').onchange=()=>{
 const value=$('trainingDamageTarget').value;
 if(!value){trainingDamageTarget=null;trainingDamageLastHit=null;trainingDamageReason='';renderTrainingDamageControls();return;}
 const [kind,id]=value.split(':');
 selectTrainingDamageTarget(kind,Number(id));
};
for(const command of ['25','50','75','99']){
 const id='trainingDamage'+command;
 $(id).onclick=localMutationHandler('local-training-'+id,()=>applyTrainingDamage(command));
}
$('trainingDamageLethal').onclick=()=>applyTrainingDamage('lethal');
// Existing reset coordinates a shared clock, casts, delayed arrows and ledger.
// Reuse it explicitly rather than introducing a fragile partial resurrection.
$('trainingDamageReset').onclick=()=>trainingDamageAllowed()?resetTrainingCombatTest():false;
$('trainingDamageCustom').onclick=()=>applyTrainingDamage('custom');
function applyTrainingRecovery(classification){
 const target=trainingDamageEntity(),percent=Number($('trainingHPPercent').value);
 if(!trainingDamageCanHit(target)||!Number.isFinite(percent)||percent<=0||percent>10000)return false;
 const before=target.hp,models=trainingDamageModels(target,'ally');
 const actual=recoverAllyHP(target,target.maxHp*percent/100,classification,{source:'training-'+classification});
 trainingDamageText('trainingRecoverySummary',`${classification}: HP ${trainingDamageNumber(before)} → ${trainingDamageNumber(target.hp)} / ${trainingDamageNumber(target.maxHp)} · Models ${models} → ${trainingDamageModels(target,'ally')} · Recovered ${trainingDamageNumber(actual)}`);
 dirty=true;cardsStamp='';syncHUD();renderTrainingDamageControls();return actual;
}
$('trainingRecoverDirect').onclick=()=>applyTrainingRecovery(ALLY_RECOVERY.DIRECT);
$('trainingRecoverSelf').onclick=()=>applyTrainingRecovery(ALLY_RECOVERY.SELF_SUSTAIN);
$('trainingChangeMaxHP').onclick=()=>{
 const target=trainingDamageEntity();if(!trainingDamageCanHit(target))return false;
 const old=target.maxHp,result=changeAllyMaxHP(target,Number($('trainingMaxHP').value));
 if(result){trainingDamageText('trainingRecoverySummary',`Maximum HP ${trainingDamageNumber(old)} → ${trainingDamageNumber(target.maxHp)} · HP ${trainingDamageNumber(target.hp)} · Models ${trainingDamageModels(target,'ally')}`);dirty=true;cardsStamp='';syncHUD();}
 return result;
};

// Recorder controls are local diagnostics and never dispatch game/network commands.
function renderCombatRecorderControls(){
 $('combatRecorderHud').hidden=!combatRecorderAllowed();
 if(combatRecording?.status==='recording'&&!combatRecorderAllowed()){stopCombatRecording('left-solo-training',true);return;}
 const r=combatRecording,allowed=combatRecorderAllowed(),active=r?.status==='recording';
 const status=!r?'Idle':active?'● Recording':r.status==='limit'?'Recording Limit Reached':'Stopped / Ready to Export';
 const label=$('combatRecorderStatus');if(label)label.textContent=`${status} · ${r?.events.length||0} events`;
 $('combatRecorderStart').disabled=!allowed||!!r&&!r.exported;
 $('combatRecorderStop').disabled=!active;
 $('combatRecorderExport').disabled=!allowed||!r||active;
 $('combatRecorderClear').disabled=!r;
}
function exportCombatRecording(){
 if(!combatRecorderAllowed())return false;
 const report=combatRecorderReport();if(!report)return false;
 const blob=new Blob([JSON.stringify(report)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
 const date=new Date().toISOString().replace(/[-:]/g,'').replace('T','_').slice(0,15);
 link.href=url;link.download=`Veilwards_Combat_Report_${date}.json`;document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);combatRecording.exported=true;renderCombatRecorderControls();return true;
}
$('combatRecorderStart').onclick=()=>startCombatRecording();
$('combatRecorderStop').onclick=()=>stopCombatRecording();
$('combatRecorderExport').onclick=()=>exportCombatRecording();
$('combatRecorderClear').onclick=()=>clearCombatRecording();
// Keep native button focus/activation, while isolating the HUD from game input.
function containRecorderHudInput(event){event.stopPropagation();}
for(const type of ['pointerdown','pointerup','pointermove','pointercancel','click','dblclick','contextmenu','wheel','touchstart','touchmove','touchend','keydown','keyup'])
 $('combatRecorderHud').addEventListener?.(type,containRecorderHudInput,{passive:true});
// Existing sandbox utilities stay separate. Observations occur only on actual
// explicit mutations; no continuous state polling or per-frame snapshots.
for(const [id,reason] of [['trainingHeal','training-heal-all'],['trainingClearEnemies','clear-enemies'],['trainingClearAll','clear-all'],['trainingResetUpgrades','upgrade-reset']]){
 const original=$(id).onclick;
 $(id).onclick=()=>{const before=combatRecorderActive()?combatRecorderSnapshot():null;const result=original();if(before)combatRecorderMarker(reason,before);return result;};
}
for(const id of ['trainingInvincible','trainingEnemyAttacks','trainingFastActives']){
 const original=$(id).onchange;
 $(id).onchange=()=>{const before=combatRecorderActive()?combatRecorderSnapshot():null;const result=original();if(before)combatRecorderMarker(id,before);return result;};
}


function renderTrainingCadenceControls(){
 const u=trainingDamageEntity(),readout=$('trainingCadenceReadout');if(!readout)return;
 $('trainingCadenceApply').disabled=!u||!trainingDamageAllowed()||battlefieldRecoveryPaused();
 if(!u){readout.textContent='Focus one friendly army to inspect ordinary cadence.';return;}
 const c=ordinaryActionStats(u),fmt=n=>Number(n.toPrecision(7));
 readout.textContent=`Base ${c.baseInterval}s · Effective ${fmt(c.effectiveInterval)}s · Scheduled ${fmt(c.scheduledInterval)}s · ${c.ready?'READY':fmt(c.remaining)+'s left'} · ATK ${fmt(c.baseATK)} → ${fmt(c.effectiveATK)} · Speed ${fmt(c.attackSpeedBonus*100)}% (effective ${fmt(c.effectiveAttackSpeedBonus*100)}%)`;
}
$('trainingCadenceApply').onclick=()=>{
 const u=trainingDamageEntity(),n=Number($('trainingAttackSpeed').value);
 if(!u||!Number.isFinite(n)||!setTrainingAttackSpeed(u,n/100))return false;
 renderTrainingCadenceControls();return true;
};
// Wrap after the recorder decorators so diagnostics following a mutation share
// its failure boundary. Selection, placement arming and log controls are local UI.
for(const id of ['startTraining','trainingHeal','trainingClearEnemies','trainingClearAll',
 'trainingResetCombat','trainingResetUpgrades',
 'trainingDamageLethal','trainingDamageReset','trainingDamageCustom','trainingRecoverDirect',
 'trainingRecoverSelf','trainingChangeMaxHP','trainingCadenceApply']){
 const control=$(id);
 control.onclick=localMutationHandler('local-training-'+id,control.onclick);
}
for(const id of ['trainingInvincible','trainingEnemyAttacks','trainingFastActives']){
 const control=$(id);
 control.onchange=localMutationHandler('local-training-'+id,control.onchange);
}
// OPT-01B. All collectors, observers and renderer hooks are capture-local.
const BENCHMARK_VERSION='opt-02b.1';
const BENCHMARK_REFERENCE='7e30c093fdfc5e49d12c33d0534062fe22881070';
const BENCHMARK_INTERVAL_CAP=131072;
let benchmarkCapture=null;
let benchmarkWaveStart=null;

function benchmarkNumber(value){
 return Number.isFinite(value)?Math.round(value*1000)/1000:null;
}

class BenchmarkStats{
 constructor(){this.count=0;this.sum=0;this.min=Infinity;this.max=-Infinity;}
 add(value){
  if(!Number.isFinite(value))return;
  this.count++;this.sum+=value;this.min=Math.min(this.min,value);this.max=Math.max(this.max,value);
 }
 report(){
  return {samples:this.count,total:this.count?benchmarkNumber(this.sum):null,mean:benchmarkNumber(this.sum/this.count),
   min:benchmarkNumber(this.min),max:benchmarkNumber(this.max)};
 }
}

function benchmarkPercentiles(values){
 if(!values.length)return {median:null,p95:null,p99:null};
 values.sort();
 const at=p=>benchmarkNumber(values[Math.ceil(values.length*p)-1]);
 const mid=Math.floor(values.length/2);
 return {median:benchmarkNumber(values.length%2?values[mid]:(values[mid-1]+values[mid])/2),p95:at(.95),p99:at(.99)};
}

class BenchmarkEvents{
 constructor(start,limit=BENCHMARK_INTERVAL_CAP,windowMs=null){
  this.start=start;this.last=null;this.count=0;this.values=new Float32Array(limit);this.stored=0;
  this.windowMs=windowMs;this.windows=windowMs?[]:null;
 }
 record(time){
  if(time<this.start||(this.last!==null&&time<this.last))return;
  this.count++;
  let window=null;
  if(this.windows){
   const index=Math.floor((time-this.start)/this.windowMs);
   window=this.windows[index]??={count:0,from:this.stored,to:this.stored,intervals:0};
   window.count++;
  }
  if(this.last!==null){
   if(this.stored<this.values.length){
    this.values[this.stored++]=time-this.last;
    if(window)window.to=this.stored;
   }
   if(window)window.intervals++;
  }
  this.last=time;
 }
 report(end){
  const summarize=(count,intervals,values,ms)=>({events:count,hz:ms>0?benchmarkNumber(count*1000/ms):null,
   intervalSamples:intervals,storedIntervals:values.length,intervalMs:benchmarkPercentiles(values)});
  const duration=benchmarkNumber(end-this.start);
  const report=summarize(this.count,Math.max(0,this.count-1),this.values.slice(0,this.stored),duration);
  if(this.windows){
   report.windows=Array.from({length:Math.ceil(duration/this.windowMs)},(_,index)=>{
    const startMs=index*this.windowMs,endMs=Math.min(duration,startMs+this.windowMs);
    const window=this.windows[index];
    return {startMs:benchmarkNumber(startMs),endMs:benchmarkNumber(endMs),
     ...summarize(window?.count??0,window?.intervals??0,this.values.slice(window?.from,window?.to??0),endMs-startMs)};
   });
  }
  return report;
 }
}

class BenchmarkGpuTimer{
 constructor(gl){
  this.gl=gl;this.ext=null;this.pending=[];this.active=null;this.next=0;
  this.stats=new BenchmarkStats();this.discarded=0;this.reason='EXT_disjoint_timer_query_webgl2 unavailable';
  try{
   this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
   if(this.ext)this.reason=null;
  }catch{this.reason='WebGL timer initialization failed';}
 }
 poll(){
  const {gl,ext}=this;
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
   this.discarded+=this.pending.length;
   for(const query of this.pending)gl.deleteQuery(query);
   this.pending.length=0;
   return false;
  }
  while(this.pending.length&&gl.getQueryParameter(this.pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const query=this.pending.shift();
   this.stats.add(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);
   gl.deleteQuery(query);
  }
  return true;
 }
 begin(now){
  if(!this.ext||this.reason||now<this.next)return;
  this.next=now+500;
  const {gl,ext}=this;
  try{
   if(!this.poll()||this.pending.length>=8||gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return;
   const query=gl.createQuery();
   if(!query)return;
   try{gl.beginQuery(ext.TIME_ELAPSED_EXT,query);this.active=query;}
   catch(error){gl.deleteQuery(query);throw error;}
  }catch{this.reason='WebGL timer query failed';}
 }
 end(){
  if(!this.active)return;
  const query=this.active;this.active=null;
  try{this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(query);}
  catch{this.gl.deleteQuery(query);this.discarded++;this.reason='WebGL timer query failed';}
 }
 close(){
  this.end();
  if(this.ext&&this.pending.length){
   try{this.poll();}catch{this.reason='WebGL timer query failed';}
   this.discarded+=this.pending.length;
   for(const query of this.pending)this.gl.deleteQuery(query);
   this.pending.length=0;
  }
  return {scope:'WebGL main, shadows and selection outline',samplePeriodMs:500,
   executionMs:this.stats.count?this.stats.report():null,discardedQueries:this.discarded,
   unavailableReason:this.stats.count?null:this.reason||'No valid completed queries'};
 }
}

function benchmarkShadowClasses(){
 return new Map([[cube,'terrainBlock'],[ceramicBody,'figureBody'],[ceramicHeroCape,'figureCape'],
  [ceramicHead,'figureHead'],[ceramicHat,'figureHat'],[rookBody,'rookBody'],
  [rookLip,'rookLip'],[rookTop,'rookTop'],[cone,'cone'],[ball,'sphere']]
  .map(([shape,label])=>[String(shape.id),label]));
}

async function benchmarkTransportStats(room){
 const channels=new Map(),at=performance.now();
 let timeout;
 try{
  const peers=Object.entries(room.getPeers()).slice(0,3);
  const collect=Promise.allSettled(peers.map(async ([peerId,connection])=>{
   const stats=await connection.getStats();
   for(const entry of stats.values()){
    if(channels.size>=64)break;
    if(entry.type!=='data-channel'||!Number.isFinite(entry.bytesSent)||!Number.isFinite(entry.bytesReceived))continue;
    channels.set(peerId+'|'+entry.id,{peerId,sent:entry.bytesSent,received:entry.bytesReceived});
   }
  }));
  await Promise.race([collect,new Promise(resolve=>{timeout=setTimeout(resolve,1500);})]);
 }catch{}finally{clearTimeout(timeout);}
 return {at,channels:new Map(channels)};
}

function benchmarkTransportDelta(before,after){
 let sent=0,received=0,matchedChannels=0;
 const peers=new Set();
 for(const [id,end] of after.channels){
  const start=before.channels.get(id);
  if(!start||end.sent<start.sent||end.received<start.received)continue;
  matchedChannels++;peers.add(end.peerId);
  sent+=end.sent-start.sent;received+=end.received-start.received;
 }
 if(!matchedChannels)return null;
 return {source:'RTCDataChannelStats, all application traffic',sent,received,matchedChannels,matchedPeers:peers.size,
  channelsAtStart:before.channels.size,channelsAtEnd:after.channels.size,windowMs:benchmarkNumber(after.at-before.at)};
}

function benchmarkCleanupStep(errors,label,fn){
 try{return fn();}
 catch(error){errors.push(new Error(label+': '+(error?.message??String(error)),{cause:error}));}
}

class BenchmarkCapture{
 constructor(start,durationMs,windowMs=null){
  this.start=start;this.until=start+durationMs;this.timings=Object.create(null);
  this.callbacks=new BenchmarkEvents(start,BENCHMARK_INTERVAL_CAP,windowMs);
  this.renders=new BenchmarkEvents(start,BENCHMARK_INTERVAL_CAP,windowMs);
  this.sent=new BenchmarkEvents(start,4096);this.received=new BenchmarkEvents(start,4096);
  this.pathScope=null;this.pathDepth=0;
  this.counts=Object.create(null);this.rendererStats=Object.create(null);
  this.sentLength=new BenchmarkStats();this.receivedLength=new BenchmarkStats();
  this.transportRoom=typeof net.channel?.getPeers==='function'?net.channel:null;
  this.transportBefore=this.transportRoom?benchmarkTransportStats(this.transportRoom):null;
  this.progress={expectedWallSec:0,clampedBudgetSec:0,frameAdvanceSec:0,snapshotCorrectionSec:0,clockResets:0};
  this.battleWindows=[];this.battleWindow=null;
  this.trajectory=[];this.lastPopulation=-Infinity;this.changed=new Set();
  this.shapes=benchmarkShadowClasses();this.shapeCounts=Object.create(null);this.shapeStats=Object.create(null);
  for(const label of [...this.shapes.values(),'other']){
   this.shapeCounts[label]=[0,0];this.shapeStats[label]=[new BenchmarkStats(),new BenchmarkStats()];
  }
  this.gpu=new BenchmarkGpuTimer(renderer.getContext());
  this.shadowDraws=0;this.shadowTimings=0;this.shadowPassHook=false;this.shadowPass=renderer.shadowMap;
  const original=this.shadowPass?.render;
  if(typeof original==='function'){
   const capture=this;
   this.shadowRender=function(...args){
    const before=renderer.info.render.calls,started=performance.now();
    try{return original.apply(this,args);}
    finally{
     capture.shadowDraws+=renderer.info.render.calls-before;
     capture.shadowTimings+=performance.now()-started;
    }
   };
   this.originalShadowRender=original;
   try{this.shadowPass.render=this.shadowRender;this.shadowPassHook=this.shadowPass.render===this.shadowRender;}catch{}
  }
  this.longObservers=[];
  if(typeof PerformanceObserver==='function'){
   for(const type of ['longtask','long-animation-frame']){
    if(!PerformanceObserver.supportedEntryTypes?.includes(type))continue;
    const stat=new BenchmarkStats();
    const accept=entries=>{
     for(const entry of entries)if(entry.startTime>=this.start&&entry.startTime+entry.duration<=this.until)stat.add(entry.duration);
    };
    try{
     const observer=new PerformanceObserver(list=>accept(list.getEntries()));
     observer.observe({type});
     this.longObservers.push({type,stat,observer,accept});
    }catch{}
   }
  }
 }
 includes(time){return time>=this.start&&time<this.until;}
 add(name,value){
  (this.timings[name]??=new BenchmarkStats()).add(value);
 }
 count(name){this.counts[name]=(this.counts[name]||0)+1;}
 stat(name,value){
  (this.rendererStats[name]??=new BenchmarkStats()).add(value);
 }
 snapshot(direction,length,now){
  if(!this.includes(now))return;
  if(direction==='send'){this.sent.record(now);this.sentLength.add(length);}
  else{this.received.record(now);this.receivedLength.add(length);}
 }
 progression(raw,dt,eligible,speed,before,after){
  if(eligible){this.progress.expectedWallSec+=raw*speed;this.progress.clampedBudgetSec+=dt*speed;}
  this.progress.frameAdvanceSec+=Math.max(0,after-before);
  if(after<before)this.progress.clockResets++;
 }
 countShadowMeshes(sphereInstanceCasters=0,terrainReceiverInstances=0,silhouetteBatches=[]){
  for(const label in this.shapeCounts){
   const counts=this.shapeCounts[label];counts[0]=counts[1]=0;
  }
  let casters=sphereInstanceCasters,receivers=terrainReceiverInstances,figureSphereCasters=sphereInstanceCasters,figureSphereReceivers=0;
  this.shapeCounts.sphere[0]=sphereInstanceCasters;
  this.shapeCounts.terrainBlock[1]=terrainReceiverInstances;
  for(const batch of silhouetteBatches){
   if(!batch.castShadow)continue;
   const label=this.shapes.get(batch.userData.silhouetteShape.id)||'other';
   this.shapeCounts[label][0]+=batch.count;casters+=batch.count;
  }
  for(const [key,used] of usedPools){
   const label=this.shapes.get(key.slice(0,key.indexOf('|')))||'other';
   const counts=this.shapeCounts[label],pool=dynamicPools.get(key);
   const figureSphere=label==='sphere'&&key.endsWith('|painted');
   for(let i=0;i<used;i++){
    const mesh=pool[i];
    if(!mesh.visible)continue;
    if(mesh.castShadow){counts[0]++;casters++;if(figureSphere)figureSphereCasters++;}
    if(mesh.userData.shadowReceiver?.visible){counts[1]++;receivers++;if(figureSphere)figureSphereReceivers++;}
   }
  }
  for(const label in this.shapeCounts){
   const [casts,receives]=this.shapeCounts[label];
   this.shapeStats[label][0].add(casts);this.shapeStats[label][1].add(receives);
  }
  this.stat('activeShadowCasters',casters);this.stat('activeShadowReceiverOverlays',receivers);
  this.stat('activeFigureSphereCasters',figureSphereCasters);this.stat('activeFigureSphereReceiverOverlays',figureSphereReceivers);
 }
 observe(now,force=false){
  const offsetMs=Math.min(this.until,now)-this.start;
  if((!force&&offsetMs-this.lastPopulation<1000)||this.trajectory.length>=302)return;
  this.lastPopulation=offsetMs;
  this.trajectory.push(benchmarkPopulation(offsetMs));
 }
 markBattle(now,ending=false){
  const runId=state.run?.id,encounter=state.run?.encounterIndex??null,wave=state.wave;
  const active=!ending&&state.phase==='combat'&&!state.ended&&runId!==undefined;
  const current=this.battleWindow;
  if(current&&current.runId===runId&&current.encounter===encounter&&current.wave===wave){
   current.lastTime=state.time;
   if(active)return;
  }
  if(current){
   const endMs=now-this.start;
   this.battleWindows.push({encounter:current.encounter,wave:current.wave,startMs:benchmarkNumber(current.startMs),endMs:benchmarkNumber(endMs),
    startSimulationSec:benchmarkNumber(current.firstTime),endSimulationSec:benchmarkNumber(current.lastTime),
    startWaveSec:current.origin?benchmarkNumber(current.firstTime-current.origin.time):null,
    endWaveSec:current.origin?benchmarkNumber(current.lastTime-current.origin.time):null,waveOrigin:current.origin?.source??null,
    animationCallbacks:this.callbacks.count-current.callbacks,gameRenderSubmissions:this.renders.count-current.renders});
   this.battleWindow=null;
  }
  if(active&&this.battleWindows.length<64){
   const origin=benchmarkWaveStart;
   this.battleWindow={runId,encounter,wave,startMs:now-this.start,firstTime:state.time,lastTime:state.time,
    origin:origin?.run===runId&&origin.encounter===encounter&&origin.wave===wave?origin:null,
    callbacks:this.callbacks.count,renders:this.renders.count};
  }
 }
 close(end,onTransportReady){
  this.until=end;
  const errors=[];
  benchmarkCleanupStep(errors,'Close battle window',()=>this.markBattle(end,true));
  benchmarkCleanupStep(errors,'Restore shadow timing hook',()=>{
   if(this.shadowPassHook&&this.shadowPass.render===this.shadowRender)this.shadowPass.render=this.originalShadowRender;
  });
  const gpu=benchmarkCleanupStep(errors,'Close GPU timing',()=>this.gpu.close());
  const longFrames={'longtask':null,'long-animation-frame':null};
  for(const {type,stat,observer,accept} of this.longObservers){
   benchmarkCleanupStep(errors,'Read '+type+' observer',()=>accept(observer.takeRecords()));
   benchmarkCleanupStep(errors,'Disconnect '+type+' observer',()=>observer.disconnect());
   longFrames[type]=benchmarkCleanupStep(errors,'Summarize '+type+' observer',()=>stat.report());
  }
  if(errors.length)throw new AggregateError(errors,errors.map(error=>error.message).join(' · '));
  const transportAfter=this.transportRoom?benchmarkTransportStats(this.transportRoom):null;
  const toReport=map=>Object.fromEntries(Object.entries(map).map(([key,value])=>[key,value.report()]));
  const network={sendAttempts:this.counts.sendAttempts||0,targetedAttempts:this.counts.targetedAttempts||0,
   sendInvocations:this.sent.count,receivePackets:this.received.count,sendFailures:this.counts.sendFailures||0,
   skipped:{inFlight:this.counts.skippedInFlight||0,noPeers:this.counts.skippedNoPeers||0,
    noChannel:this.counts.skippedNoChannel||0,role:this.counts.skippedRole||0},
   sendCadence:this.sent.report(end),receiveCadence:this.received.report(end),
   sentJsonCodeUnits:this.sentLength.report(),receivedJsonCodeUnits:this.receivedLength.report(),transportBytes:null,
   transportStatus:transportAfter?'pending':'unavailable'};
  if(transportAfter)Promise.all([this.transportBefore,transportAfter]).then(([before,after])=>{
   network.transportBytes=benchmarkTransportDelta(before,after);
   network.transportStatus=network.transportBytes?'available':'unavailable';
   onTransportReady?.();
  });
  return {durationMs:benchmarkNumber(end-this.start),animationCallbacks:this.callbacks.report(end),gameRenderSubmissions:this.renders.report(end),
   cpuWallMs:toReport(this.timings),renderer:toReport(this.rendererStats),shadowPassAttribution:this.shadowPassHook?'Three.js shadowMap.render counter delta':null,
   shadowsByShape:Object.fromEntries(Object.entries(this.shapeStats).map(([label,[casters,receivers]])=>
    [label,{casters:casters.report(),receivers:receivers.report()}])),
   network,
   simulationProgress:Object.fromEntries(Object.entries(this.progress).map(([key,value])=>[key,benchmarkNumber(value)])),
   populationTrajectory:this.trajectory,battleWindows:this.battleWindows,changedConditions:[...this.changed],longFrames,gpu,physicalPresentation:null,
   detailedCpuTrace:null,memoryTrace:null,gcTrace:null};
 }
}

function benchmarkPopulation(offsetMs){
 let armies=0,detachments=0,liveArmies=0,liveDetachments=0,alliedFigures=0,liveEnemies=0,retired=0;
 for(const unit of state.squads){
  if(unit.retired){retired++;continue;}
  if(unit.cost>0)armies++;
  if(unit.archetype==='regiment')detachments++;
  if(!unit.alive)continue;
  if(unit.cost>0)liveArmies++;
  if(unit.archetype==='regiment')liveDetachments++;
  alliedFigures+=(unit.soldiers||0)+(unit.archetype==='regiment'?0:1);
 }
 for(const enemy of state.enemies)if(enemy.hp>0)liveEnemies++;
 const ai=state.aiOwners?.length||0;
 const origin=benchmarkWaveStart;
 const waveOrigin=origin?.run===state.run?.id&&origin?.encounter===(state.run?.encounterIndex??null)&&origin?.wave===state.wave?origin:null;
 return {offsetMs:benchmarkNumber(offsetMs),phase:state.phase,encounter:state.run?.encounterIndex??null,wave:state.wave,
  waveElapsedSec:waveOrigin?benchmarkNumber(state.time-waveOrigin.time):null,waveOrigin:waveOrigin?.source??null,
  simulationTimeSec:benchmarkNumber(state.time),speed:state.speed,paused:!!state.paused,recoveryPaused:battlefieldRecoveryPaused(),
  armies,liveArmies,detachments,liveDetachments,retiredSquadRecords:retired,enemyRecords:state.enemies.length,
  liveEnemies,queuedEnemies:state.queue.length,alliedFigures,characterFigures:alliedFigures+liveEnemies,
  humans:state.players.length-ai,ai,connectedPlayers:net.mode==='solo'?null:net.members.length,
  rttMs:net.rttMs,moveAckMs:net.moveAckMs};
}
const BENCHMARK_PRESETS={
 quick:{warmupMs:10000,durationMs:30000,repetitions:1,windowMs:null},
 formal:{warmupMs:15000,durationMs:60000,repetitions:3,windowMs:null},
 thermal:{warmupMs:15000,durationMs:300000,repetitions:1,windowMs:30000}
};
const BENCHMARK_SCENARIOS={
 'visual-showcase':{label:'Visual Showcase · current lineup',showcase:true},
 'training-50-idle':{label:'Training · 50 idle',armies:4,active:false},
 'training-100-active':{label:'Training · 100 active',armies:9,active:true},
 'training-200-idle':{label:'Training · 200 idle',armies:19,active:false},
 'training-200-active':{label:'Training · 200 active',armies:19,active:true},
 'training-200-matched':{label:'Training · 200 active, shadow comparison',armies:19,active:true,matched:true},
 'companion-ai':{label:'Companions · fixed opening roster',companion:true},
 'encounter-active':{label:'Normal map · active encounter',minEnemies:6},
 'route-preview':{label:'Normal map · route previews',minEnemies:4},
 'regiment-maximum':{label:'Normal map · maximum regiment roster',fullRegiments:true},
 'four-player-host':{label:'Multiplayer · four-player host',role:'host',online:true,four:true},
 'four-player-guest':{label:'Multiplayer · four-player guest',role:'guest',online:true,four:true},
 'pc-host-android-guest':{label:'Multiplayer · PC host / Android guest',online:true},
 'android-host-pc-guest':{label:'Multiplayer · Android host / PC guest',online:true}
};
const BENCHMARK_SELECTIVE_RECEIVERS='figure-sphere-receivers-off';
const BENCHMARK_RENDER_VARIANTS={
 reference:'Reference rendering',
 [BENCHMARK_SELECTIVE_RECEIVERS]:'Selective figure-sphere receiver suppression',
 'receiver-overlays-off':'Receiver overlays off',
 'figure-sphere-casters-off':'Figure sphere casters off',
 'shadow-map-half':'Half shadow-map dimensions',
 'framebuffer-75':'75% of selected WebGL ratio'
};
const BENCHMARK_SHADOW_BASELINE='2074db0669329cc3b978aff9c8833b903fb89f7f';
let benchmarkRun=null,benchmarkReport=null,benchmarkPanel=null,benchmarkTrainingSetup=false;

function benchmarkPlan(preset,shadowMode,current){
 const sides=shadowMode==='compare'?[true,false]:[shadowMode==='current'?current:shadowMode==='on'];
 const plan=[];
 for(let rep=1;rep<=preset.repetitions;rep++){
  const order=rep%2===0?[...sides].reverse():sides;
  for(const shadows of order)plan.push({rep,shadows});
 }
 return plan;
}

function benchmarkTrainingLayout(armies,active){
 const xs=active?[3,6,9,12,15]:[2,5,8,11,14];
 const tiles=rows=>rows.flatMap(z=>xs.map(x=>[x,z]));
 return {allies:tiles(active?[4,6,9,11]:[3,5,7,9]).slice(0,armies),
  enemies:tiles(active?[5,10]:[12,14])};
}

function benchmarkPrepareTraining(scenario){
 if(!startTrainingGround())throw Error('Training requires a local session.');
 const layout=benchmarkTrainingLayout(scenario.armies,scenario.active);
 const faction=$('trainingFaction');
 $('trainingLog').open=false;
 $('trainingEnemyAttacks').checked=false;$('trainingEnemyAttacks').onchange();
 $('trainingInvincible').checked=true;$('trainingInvincible').onchange();
 $('trainingUnit').value='regiment:vanguard';
 $('trainingEnemyType').value='wisp';
 $('trainingPlace').click();
 try{
  for(const [side,tiles] of [['ally',layout.allies],['enemy',layout.enemies]]){
   faction.value=side;faction.onchange();
   for(const [x,z] of tiles)if(!trainingSpawnAt(x,z))throw Error('A Training placement failed.');
  }
 }finally{
  $('trainingPlace').click();
  faction.value='ally';faction.onchange();
 }
 resetTrainingCombatTest();
 setSelected(0);
 resetCameraView();
 if(!$('trainingControls').hidden)$('trainingCollapse').click();
 return layout;
}

function benchmarkDraftRandom(){
 // Fixed draws for the existing legal draft options, in slot order.
 const draws=[.1,.1,.1,.3,.45,.6,.8,.9];
 let index=0;
 return ()=>draws[index++];
}

function benchmarkWaveIdentity(){
 return {run:state.run?.id??null,encounter:state.run?.encounterIndex??null,wave:state.wave};
}

function benchmarkSameWave(a,b){
 return a.run===b.run&&a.encounter===b.encounter&&a.wave===b.wave;
}

function benchmarkRig(){
 const shadowCamera=sun.shadow.camera,shadowVariant=activeShadowMeshVariant();
 return {camera:{x:cameraRig.x,z:cameraRig.z,yaw:cameraRig.yaw,span:cameraRig.span,follow:cameraFollow.active},
  selection:{focus:selected,ids:[...selectedSquadIds].sort((a,b)=>a-b)},
  viewport:{width:innerWidth,height:innerHeight,canvasCssWidth:canvas.clientWidth,canvasCssHeight:canvas.clientHeight},
  framebuffer:{width:canvas.width,height:canvas.height},devicePixelRatio:devicePixelRatio,renderPixelRatio:renderer.getPixelRatio(),
  renderResolution:activeRenderResolution(),
  sphereMode:activeSphereMode(),terrainMode:activeTerrainMode(),figureSilhouetteMode:activeFigureSilhouetteMode(),
  receiverPolicy:!shadowsEnabled||shadowVariant==='receiver-overlays-off'?'off':
   shadowVariant===BENCHMARK_SELECTIVE_RECEIVERS?'selective':'full',
  shadows:{enabled:shadowsEnabled,mapWidth:sun.shadow.mapSize.x,mapHeight:sun.shadow.mapSize.y,
   camera:{left:shadowCamera.left,right:shadowCamera.right,top:shadowCamera.top,bottom:shadowCamera.bottom,near:shadowCamera.near,far:shadowCamera.far}}};
}

function benchmarkEnvironment(manual){
 const gl=renderer.getContext();
 const debug=gl.getExtension('WEBGL_debug_renderer_info');
 const backend=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
 return {buildMode:BUILD_MODE,role:net.mode,slot:net.slot,browser:navigator.userAgent,
  platform:navigator.userAgentData?.platform||navigator.platform||null,
  renderer:{threeRevision:THREE.REVISION,backend,unmasked:!!debug,webglVersion:gl.getParameter(gl.VERSION),
   software:/swiftshader|llvmpipe|software/i.test(backend)?true:null},manual};
}

function benchmarkRoster(){
 return state.squads.filter(unit=>!unit.retired&&unit.cost>0)
  .map(unit=>({owner:unit.owner,id:unit.id,archetype:unit.archetype,type:unit.type,cost:unit.cost,level:unit.level}));
}

function benchmarkReady(run){
 const {scenario}=run;
 if(scenario.showcase)return state.phase==='showcase';
 if(state.phase!=='combat'||state.ended)return false;
 if(run.nextWave&&benchmarkSameWave(run.armedWave,benchmarkWaveIdentity()))return false;
 if(scenario.armies)return state.training;
 if(state.training)return false;
 if(scenario.online&&(!['host','guest'].includes(net.mode)||net.members.length<(scenario.four?4:2)))return false;
 if(scenario.role&&net.mode!==scenario.role)return false;
 if(scenario.minEnemies&&state.enemies.filter(e=>e.hp>0).length<scenario.minEnemies)return false;
 if(scenario.fullRegiments){
  const counts=new Map();
  for(const unit of state.squads){
   if(unit.retired||unit.cost<=0)continue;
   if(unit.archetype!=='regiment')return false;
   counts.set(unit.owner,(counts.get(unit.owner)||0)+1);
  }
  if(!state.players.length||!state.players.every(owner=>counts.get(owner)===MAX_SLOTS))return false;
 }
 return true;
}

function benchmarkSetShadow(on){
 if(shadowsEnabled===on)return;
 shadowsEnabled=on;
 updateShadowToggle();
}

function benchmarkResizeShadowMap(width,height){
 const shadow=sun.shadow;
 if(shadow.mapSize.x===width&&shadow.mapSize.y===height)return;
 shadow.mapSize.set(width,height);
 // Three.js r180 only allocates this BasicShadowMap target when map is null.
 const oldMap=shadow.map;
 shadow.map=null;
 oldMap?.dispose();
}

function benchmarkApplyRenderVariant(run){
 const variant=run.renderVariant;
 if(variant==='reference')return;
 const {mapWidth,mapHeight}=run.originalGraphics;
 if(variant==='shadow-map-half')benchmarkResizeShadowMap(Math.max(1,Math.floor(mapWidth/2)),Math.max(1,Math.floor(mapHeight/2)));

}

function benchmarkRestoreRenderVariant(run){
 if(run.renderVariant==='shadow-map-half')benchmarkResizeShadowMap(run.originalGraphics.mapWidth,run.originalGraphics.mapHeight);

}

function benchmarkPrepare(run,now){
 const {scenario}=run;
 run.armedWave=benchmarkWaveIdentity();
 run.layout=null;run.held=null;
 if(scenario.showcase)run.layout={allies:state.squads.map(({x,z})=>[x,z]),enemies:[]};
 if(scenario.armies||scenario.companion){
  const prepared=runLocalMutation('local-benchmark-setup',()=>{
   if(scenario.armies){
    benchmarkTrainingSetup=true;
    try{run.layout=benchmarkPrepareTraining(scenario);}
    finally{benchmarkTrainingSetup=false;}
   }else{
    $('soloAiCount').value='3';
    startSoloWithAI(benchmarkDraftRandom());
    if(!draftPick(0,'regiment'))throw Error('The opening companion draft failed.');
    setSelected(state.squads.find(unit=>unit.owner===0).id);
    resetCameraView();
   }
   return true;
  });
  if(!prepared)return false;
  if(scenario.companion){
   $('pauseBtn').click();
   if(net.frameFatal)return false;
   run.held=state;
  }
 }
 run.battle=state;run.session=net.session;
 benchmarkSetShadow(run.plan[run.index].shadows);
 benchmarkApplyRenderVariant(run);
 syncWebGLResolution();
 run.phase='warmup';
 run.warmedAt=Math.max(now,performance.now())+run.preset.warmupMs;
 run.nextUi=0;
}

function benchmarkReleaseHold(run){
 const held=run.held;
 run.held=null;
 if(held===state&&state.paused&&state.phase==='combat')$('pauseBtn').click();
}

function benchmarkText(value){
 return typeof value==='string'?value.trim().slice(0,240):null;
}

function benchmarkStart(options={}){
 if(net.frameFatal)throw Error('Return to the menu before starting Performance Lab.');
 if(rendererLoss)throw Error('Wait for WebGL to restore before starting Performance Lab.');
 if(benchmarkRun)throw Error('A benchmark is already running.');
 const scenarioId=options.scenario||'training-50-idle',presetId=options.preset||'quick';
 const scenario=BENCHMARK_SCENARIOS[scenarioId],preset=BENCHMARK_PRESETS[presetId];
 if(!Object.hasOwn(BENCHMARK_SCENARIOS,scenarioId)||!Object.hasOwn(BENCHMARK_PRESETS,presetId))throw Error('Choose a valid scenario and preset.');
 const automatic=!!(scenario.armies||scenario.companion||scenario.showcase);
 if(!!scenario.showcase!==(state.phase==='showcase'))throw Error('Choose a scenario for the current level.');
 if(automatic&&!scenario.showcase&&(net.mode!=='solo'||(state.phase!=='menu'&&!state.training)))
  throw Error('Return to the main menu or Training Ground before starting an automatic scenario.');
 if(scenario.online&&(!['host','guest'].includes(net.mode)||(scenario.role&&net.mode!==scenario.role)))
  throw Error('Join the multiplayer session in the requested role first.');
 if(!automatic&&state.training)throw Error('Leave Training Ground and prepare a normal battle first.');
 if(!automatic&&state.phase==='menu')throw Error('Prepare the normal-map run, then arm the capture.');
 const renderVariant=options.renderVariant||'reference';
 if(!Object.hasOwn(BENCHMARK_RENDER_VARIANTS,renderVariant))throw Error('Choose a valid rendering diagnostic.');
 const sphereMode=options.sphereMode??(renderVariant===BENCHMARK_SELECTIVE_RECEIVERS?'fast':'full');
 const sphereReceivers=options.sphereReceivers??(sphereMode==='fast'||renderVariant===BENCHMARK_SELECTIVE_RECEIVERS?'selective':'full');
 const terrainMode=options.terrainMode??activeTerrainMode();
 const renderResolution=options.renderResolution??renderResolutionPreference;
 if(!validRenderResolution(renderResolution))throw Error('Choose a valid render resolution.');
 const figureSilhouetteMode=options.figureSilhouetteMode??activeFigureSilhouetteMode();
 if(!['instanced','pooled'].includes(figureSilhouetteMode))throw Error('Choose a valid silhouette mode.');
 if(!['fast','full'].includes(sphereMode)||!['selective','full'].includes(sphereReceivers)||
    !['batched','pooled'].includes(terrainMode))throw Error('Choose valid sphere, receiver and terrain modes.');
 if(sphereMode==='fast'&&sphereReceivers==='full')
  throw Error('Full sphere receivers require ordinary sphere meshes. Compare the sphere modes with selective receivers.');
 if(renderVariant==='figure-sphere-casters-off'&&(sphereMode==='fast'||sphereReceivers==='selective'))
  throw Error('The sphere caster diagnostic requires Full spheres with Full receivers.');
 const diagnostic=renderVariant!=='reference';
 if(diagnostic&&(!scenario.armies||scenario.matched||['off','compare'].includes(options.shadows)))
  throw Error('Rendering diagnostics require an individual Training scenario with shadows on.');
 const shadowMode=diagnostic?'on':scenario.matched?'compare':options.shadows||'current';
 if(!['current','on','off','compare'].includes(shadowMode))throw Error('Choose a valid shadow condition.');
 const rawManual=options.manual||{},hz=Number(rawManual.displayHz);
 const manual={device:benchmarkText(rawManual.device),os:benchmarkText(rawManual.os),
  displayHz:Number.isFinite(hz)&&hz>0&&hz<=1000?hz:null,session:benchmarkText(rawManual.session),notes:benchmarkText(rawManual.notes)};
 const report={schemaVersion:1,benchmarkVersion:BENCHMARK_VERSION,sourceCommit:BENCHMARK_BUILD.commit,
  sourceDirty:BENCHMARK_BUILD.dirty,referenceCommit:BENCHMARK_REFERENCE,scenario:{id:scenarioId,label:scenario.label,
   syntheticStress:!!(scenario.armies&&scenario.armies>MAX_SLOTS),automatic,layout:null},
  renderingExperiment:{id:renderVariant,label:BENCHMARK_RENDER_VARIANTS[renderVariant],baselineCommit:BENCHMARK_SHADOW_BASELINE},
  preset:{id:presetId,...preset},startedUtc:new Date().toISOString(),status:'running',captures:[]};
 const originalGraphics=diagnostic?{mapWidth:sun.shadow.mapSize.x,mapHeight:sun.shadow.mapSize.y}:null;
 const run={scenario,preset,manual,report,automatic,renderVariant,sphereMode,sphereReceivers,terrainMode,figureSilhouetteMode,renderResolution,originalGraphics,originalShadows:shadowsEnabled,
  nextWave:!automatic&&!!options.nextWave,plan:benchmarkPlan(preset,shadowMode,shadowsEnabled),index:0,phase:'setup'};
 benchmarkReport=report;benchmarkRun=run;
 run.onVisibility=()=>{if(document.hidden)benchmarkFinishRun('page-hidden');};
 document.addEventListener('visibilitychange',run.onVisibility);
 canvas.addEventListener('webglcontextlost',benchmarkFailRender);
 try{if(benchmarkPrepare(run,performance.now())===false)return benchmarkStatus();}
 catch(error){benchmarkFinishRun('setup-failed');throw error;}
 benchmarkUpdatePanel();
 return benchmarkStatus();
}

function benchmarkCloseCapture(now,status,errors){
 const run=benchmarkRun,capture=benchmarkCapture;
 if(!capture)return;
 benchmarkCapture=null;
 const end=Math.min(capture.until,Math.max(capture.start,now));
 benchmarkCleanupStep(errors,'Check final capture conditions',()=>benchmarkCheckConditions(capture));
 benchmarkCleanupStep(errors,'Record final population',()=>capture.observe(end,true));
 const report=benchmarkCleanupStep(errors,'Finalize capture',()=>capture.close(end,benchmarkUpdatePanel));
 if(report)run.report.captures.push({repetition:run.plan[run.index].rep,shadowCondition:run.plan[run.index].shadows,renderVariant:run.renderVariant,
  status,environment:run.environment,settings:run.settings,rosterAtStart:run.roster,...report});
}

function benchmarkFinishRun(status,errors=[]){
 const run=benchmarkRun;
 if(!run)return;
 benchmarkCleanupStep(errors,'Close capture',()=>benchmarkCloseCapture(performance.now(),status,errors));
 // Detach the run before releasing a hold. A faulty unpause can stop the
 // session through the local mutation boundary, which also tries Lab cleanup.
 benchmarkRun=null;
 benchmarkCleanupStep(errors,'Release benchmark hold',()=>benchmarkReleaseHold(run));
 // Resize uses the saved viewer preference again once the run is cleared.
 // The normal render loop retries if the immediate framebuffer resize fails.
 benchmarkCleanupStep(errors,'Restore player resolution',syncWebGLResolution);
 benchmarkCleanupStep(errors,'Restore shadow-map diagnostic',()=>benchmarkRestoreRenderVariant(run));
 benchmarkCleanupStep(errors,'Restore original shadows',()=>benchmarkSetShadow(run.originalShadows));
 benchmarkCleanupStep(errors,'Remove visibility listener',()=>document.removeEventListener('visibilitychange',run.onVisibility));
 benchmarkCleanupStep(errors,'Remove context-loss listener',()=>canvas.removeEventListener('webglcontextlost',benchmarkFailRender));
 run.report.status=errors.length?'cleanup-failed':status;
 run.report.endedUtc=new Date().toISOString();
 if(errors.length)run.report.cleanupErrors=errors.map(error=>error.message);
 const result=benchmarkCleanupStep(errors,'Update Performance Lab panel',()=>{benchmarkUpdatePanel();return true;});
 if(!result){
  run.report.status='cleanup-failed';
  run.report.cleanupErrors=errors.map(error=>error.message);
 }
 if(errors.length)console.error(new AggregateError(errors,'Performance Lab cleanup failed'));
}

function benchmarkFailRender(){
 if(benchmarkRun)benchmarkFinishRun(benchmarkRun.renderVariant==='reference'?'render-failed':'diagnostic-failed');
}

function benchmarkContinue(){
 const run=benchmarkRun;
 if(run?.phase!=='between')throw Error('There is no pending repetition.');
 const wave=benchmarkWaveIdentity();
 if(run.previousRun===wave.run&&wave.run!==null)throw Error('Start a fresh run or room for the next repetition.');
 try{if(benchmarkPrepare(run,performance.now())===false)return benchmarkStatus();}
 catch(error){benchmarkFinishRun('setup-failed');throw error;}
 benchmarkUpdatePanel();
 return benchmarkStatus();
}

function benchmarkCheckConditions(capture){
 const now=benchmarkRig(),start=benchmarkRun.settings;
 for(const key of Object.keys(start))if(JSON.stringify(start[key])!==JSON.stringify(now[key]))capture.changed.add(key);
 if(net.mode!==benchmarkRun.environment.role)capture.changed.add('role');
 if(document.hidden)capture.changed.add('visibility');
}

function benchmarkCompareCases(run,capture){
 const first=run.report.captures[0];
 if(!first)return;
 for(const key of ['camera','selection','viewport','framebuffer','devicePixelRatio','renderPixelRatio','renderResolution','terrainMode','sphereMode','figureSilhouetteMode'])
  if(JSON.stringify(first.settings[key])!==JSON.stringify(run.settings[key]))capture.changed.add('betweenCases.'+key);
 const rosterKey=roster=>JSON.stringify(roster.map(({owner,archetype,type,cost,level})=>[owner,archetype,type,cost,level]).sort());
 if(rosterKey(first.rosterAtStart)!==rosterKey(run.roster))capture.changed.add('betweenCases.roster');
 const a=first.populationTrajectory[0],b=capture.trajectory[0];
 if(a.encounter!==b.encounter||a.wave!==b.wave||a.speed!==b.speed)capture.changed.add('betweenCases.waveOrSpeed');
}

function benchmarkTick(now){
 const run=benchmarkRun;
 if(document.hidden){benchmarkFinishRun('page-hidden');return null;}
 const diagnostic=run.renderVariant!=='reference';
 if(diagnostic&&(state!==run.battle||net.mode!=='solo')){
  benchmarkFinishRun('diagnostic-scenario-ended');return null;
 }
 // Manual repetitions may intentionally return to the menu or rejoin a room between cases.
 if(!diagnostic&&run.phase!=='between'&&(state.phase==='menu'||net.session!==run.session||(run.automatic&&state!==run.battle))){
  benchmarkFinishRun('scenario-ended');return null;
 }
 if(diagnostic&&!shadowsEnabled){benchmarkFinishRun('shadows-changed');return null;}
 if(run.phase==='capture'&&now>=benchmarkCapture.until){
  const errors=[];
  benchmarkCloseCapture(now,'complete',errors);
  if(errors.length){benchmarkFinishRun('complete',errors);return null;}
  run.previousRun=state.run?.id??null;
  if(++run.index===run.plan.length){benchmarkFinishRun('complete');return null;}
  run.phase='between';
  run.nextUi=0;
 }
 if(run.phase==='between'&&run.automatic){
  // Defer rebuilding to a later frame, outside both recorded windows.
  if(run.nextUi===0){run.nextUi=now+250;benchmarkUpdatePanel();return null;}
  if(now<run.nextUi)return null;
  try{if(benchmarkPrepare(run,now)===false)return null;}catch(error){benchmarkFinishRun('setup-failed');benchmarkUpdatePanel(error.message);return null;}
 }
 if(run.phase==='warmup'&&now>=run.warmedAt){
  if(shadowsEnabled!==run.plan[run.index].shadows){
   benchmarkFinishRun('shadows-changed');return null;
  }
  if(benchmarkReady(run)){
   syncWebGLResolution();
   benchmarkReleaseHold(run);
   if(net.frameFatal)return null;
   run.report.scenario.layout=run.layout;
   run.environment=benchmarkEnvironment(run.manual);run.settings=benchmarkRig();run.roster=benchmarkRoster();
   const start=performance.now();
   benchmarkCapture=new BenchmarkCapture(start,run.preset.durationMs,run.preset.windowMs);
   benchmarkCapture.observe(start,true);
   if(!run.scenario.showcase)benchmarkCapture.markBattle(start);
   benchmarkCompareCases(run,benchmarkCapture);
   run.phase='capture';run.nextUi=start+1000;
   if(benchmarkPanel)benchmarkPanel.open=false;
   benchmarkUpdatePanel();
   return null;
  }
 }
 if(now>=run.nextUi){
  run.nextUi=now+1000;
  if(benchmarkCapture){benchmarkCheckConditions(benchmarkCapture);benchmarkCapture.observe(now);}
  benchmarkUpdatePanel();
 }
 if(benchmarkCapture)benchmarkCapture.markBattle(now);
 return benchmarkCapture;
}

function benchmarkStatus(){
 const run=benchmarkRun,capture=benchmarkCapture,now=performance.now();
 if(!run)return {phase:benchmarkReport?.status||'idle',captures:benchmarkReport?.captures.length||0};
 return {phase:run.phase,case:run.index+1,cases:run.plan.length,shadows:run.plan[run.index]?.shadows,renderVariant:run.renderVariant,
  remainingMs:Math.max(0,(capture?.until??run.warmedAt??now)-now),captures:run.report.captures.length};
}

function benchmarkJson(){
 if(!benchmarkReport?.captures.length&&!benchmarkReport?.cleanupErrors?.length)throw Error('Complete or stop a capture first.');
 if(benchmarkReport.captures.some(c=>c.network.transportStatus==='pending'))throw Error('Waiting for browser transport statistics.');
 return JSON.stringify(benchmarkReport);
}

function benchmarkDownload(){
 const data=benchmarkJson(),url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 const anchor=document.createElement('a');
 const build=benchmarkReport.sourceCommit?.slice(0,8)??'opt-04c';
 const dirty=benchmarkReport.sourceDirty?'-dirty':'';
 anchor.href=url;anchor.download='veilwards-'+build+dirty+'-'+benchmarkReport.scenario.id+'.json';
 anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function benchmarkUpdatePanel(message){
 if(!benchmarkPanel)return;
 const state=benchmarkStatus();
 if($('showcaseControls'))$('showcaseControls').disabled=!!benchmarkRun;
 const times=state.remainingMs===undefined?'':' · '+Math.ceil(state.remainingMs/1000)+' s left';
 const condition=state.shadows===undefined?'':' · shadows '+(state.shadows?'on':'off');
 const label=state.phase==='between'?(benchmarkRun?.automatic?'Preparing next case':'Prepare a fresh run and continue'):
  state.phase==='warmup'&&!state.remainingMs?'Waiting for the selected combat condition':state.phase;
 const cleanupMessage=benchmarkReport?.cleanupErrors?.join(' · ');
 $('benchmarkProgress').textContent=message||(cleanupMessage?label+' · '+cleanupMessage:
  label+(state.cases?' · '+state.case+'/'+state.cases:'')+condition+times);
 $('benchmarkStart').disabled=!!benchmarkRun;
 $('benchmarkStop').disabled=!benchmarkRun;
 $('benchmarkContinue').hidden=state.phase!=='between'||!!benchmarkRun?.automatic;
 $('benchmarkExport').disabled=(!state.captures&&!cleanupMessage)||benchmarkReport.captures.some(c=>c.network.transportStatus==='pending');
}

function syncPerformanceLabAccess(){
 const dock=stage.querySelector('.cameraDock');
 const available=state.training||developmentDiagnostics&&state.phase!=='showcase';
 let button=$('battlePerformanceLab');
 if(available&&!button){
  button=document.createElement('button');
  button.type='button';button.id='battlePerformanceLab';
  button.setAttribute('aria-label','Open Performance Lab');
  button.textContent='Lab';button.onclick=benchmarkOpen;dock.append(button);
 }else if(!available)button?.remove();
 if(benchmarkPanel&&!benchmarkTrainingSetup&&!state.training&&state.phase!=='showcase'&&!developmentDiagnostics){
  if(benchmarkRun)benchmarkFinishRun('mode-changed');
  benchmarkPanel.remove();benchmarkPanel=null;
 }
}

function benchmarkOpen(){
 if(!state.training&&state.phase!=='showcase'&&!developmentDiagnostics)return false;
 if(!benchmarkPanel){
  benchmarkPanel=document.createElement('details');
  benchmarkPanel.id='benchmarkPanel';
  benchmarkPanel.innerHTML=`<summary>Performance Lab <output id="benchmarkProgress" aria-live="polite"></output></summary>
   <form id="benchmarkForm">
    <label>Scenario <select id="benchmarkScenario"></select></label>
    <label>Preset <select id="benchmarkPreset"><option value="quick">Quick · 10 + 30 s</option><option value="formal">Formal · 15 + 60 s × 3</option><option value="thermal">Android thermal · 5 min capture</option></select></label>
    <label>Shadows <select id="benchmarkShadows"><option value="current">Current</option><option value="on">On</option><option value="off">Off</option><option value="compare">Compare on/off</option></select></label>
    <label>Rendering diagnostic <select id="benchmarkRenderVariant"></select></label>
    <label>Spheres <select id="benchmarkSpheres"><option value="">Diagnostic default</option><option value="fast">Fast</option><option value="full">Full</option></select></label>
    <label>Sphere receivers <select id="benchmarkSphereReceivers"><option value="">Sphere-mode default</option><option value="selective">Selective</option><option value="full">Full</option></select></label>
    <label>Render resolution <select id="benchmarkResolution"><option value="">Player setting</option></select></label>
    <label>Figure silhouettes <select id="benchmarkSilhouettes"><option value="instanced">Instanced</option><option value="pooled">Pooled</option></select></label>
    <label>Ordinary terrain <select id="benchmarkTerrain"><option value="batched">Batched</option><option value="pooled">Pooled</option></select></label>
    <label><input type="checkbox" id="benchmarkNextWave"> Wait for next wave (manual scenarios)</label>
    <details><summary>Device and session details</summary>
     <label>Device <input id="benchmarkDevice" maxlength="240"></label>
     <label>Operating system <input id="benchmarkOS" maxlength="240"></label>
     <label>Display refresh (Hz) <input id="benchmarkHz" type="number" min="1" max="1000" step="any"></label>
     <label>Session label <input id="benchmarkSession" maxlength="240"></label>
     <label>Run notes <input id="benchmarkNotes" maxlength="240"></label>
    </details>
    <div class="benchmarkActions"><button id="benchmarkStart">Start</button><button type="button" id="benchmarkContinue" hidden>Continue</button><button type="button" id="benchmarkStop">Stop</button><button type="button" id="benchmarkExport">Export JSON</button><button type="button" id="benchmarkHide">Hide</button></div>
   </form>`;
  stage.querySelector('.hudPanels').insertBefore(benchmarkPanel,$('trainingPanel'));
  addRenderResolutionOptions($('benchmarkResolution'));
  const variants=$('benchmarkRenderVariant'),shadowSelect=$('benchmarkShadows');
  for(const [id,label] of Object.entries(BENCHMARK_RENDER_VARIANTS))variants.add(new Option(label,id));
  variants.onchange=()=>{
   shadowSelect.disabled=variants.value!=='reference';
   if(shadowSelect.disabled)shadowSelect.value='on';
  };
  const perform=fn=>()=>{try{fn();}catch(error){benchmarkUpdatePanel(error.message);}};
  $('benchmarkForm').onsubmit=event=>{
   event.preventDefault();
   perform(()=>benchmarkStart({scenario:$('benchmarkScenario').value,preset:$('benchmarkPreset').value,
    shadows:shadowSelect.value,renderVariant:variants.value,sphereMode:$('benchmarkSpheres').value||undefined,
    sphereReceivers:$('benchmarkSphereReceivers').value||undefined,terrainMode:$('benchmarkTerrain').value,
    figureSilhouetteMode:$('benchmarkSilhouettes').value,renderResolution:$('benchmarkResolution').value||undefined,nextWave:$('benchmarkNextWave').checked,
    manual:{device:$('benchmarkDevice').value,os:$('benchmarkOS').value,displayHz:$('benchmarkHz').value,
     session:$('benchmarkSession').value,notes:$('benchmarkNotes').value}}))();
  };
  $('benchmarkContinue').onclick=perform(benchmarkContinue);
  $('benchmarkStop').onclick=()=>benchmarkFinishRun('stopped');
  $('benchmarkExport').onclick=perform(benchmarkDownload);
  $('benchmarkHide').onclick=()=>{benchmarkPanel.hidden=true;};
  for(const type of ['keydown','pointerdown','pointerup'])benchmarkPanel.addEventListener(type,event=>event.stopPropagation());
 }
 const scenarios=Object.entries(BENCHMARK_SCENARIOS).filter(([,scenario])=>
  state.phase==='showcase'?scenario.showcase:!scenario.showcase&&(developmentDiagnostics||scenario.armies));
 const select=$('benchmarkScenario'),selectedId=select.value;
 select.replaceChildren(...scenarios.map(([id,scenario])=>new Option(scenario.label,id)));
 if(scenarios.some(([id])=>id===selectedId))select.value=selectedId;
 benchmarkPanel.hidden=false;benchmarkPanel.open=true;
 benchmarkUpdatePanel();
}
const benchmarkDev={open:benchmarkOpen,start:benchmarkStart,stop:()=>benchmarkFinishRun('stopped'),
 continue:benchmarkContinue,status:benchmarkStatus,exportJson:benchmarkJson};
let showcasePopulation=50,showcaseDefaults=null,showcaseLifetime=null;
let editorColorSuite,editorWeaponPalette;

const SHOWCASE_REGIMENT_COUNTS={50:2,100:7,200:17};
const SHOWCASE_REGIMENT_PAIRS=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
const SHOWCASE_REGIMENT_POSITIONS=[
 [6,8],[11,8],[3,8],[14,8],[5,6],[8,6],[12,6],
 [2,6],[15,6],[2,4],[7,4],[10,4],[14,4],[3,2],[6,2],[9,2],[13,2]
];
const SHOWCASE_LONES=[
 ['Lone Swordsman',2],['Champion Swordsman',3],['Legendary Swordsman',4],
 ['Champion Swordsman',3],['Lone Swordsman',2]
];
const SHOWCASE_HEROES=[...specs,specs[0]];
const SHOWCASE_HERO_X=[3,6,9,12,15];
const SHOWCASE_LONE_X=[4,6,8,10,13];
const className=type=>type[0].toUpperCase()+type.slice(1);
const SHOWCASE_CAMERA_SPANS={50:12,100:14,200:16.6};

function addShowcaseSquad(archetype,type,name,x,z,soldiers,regimentHalf=null,cost=regimentHalf===1?0:1){
 if(blocked(x,z))throw Error('Showcase formation is on blocked terrain.');
 const id=state.squads.length;
 const speed=archetype==='lone'?2.7:specs.find(entry=>entry.type===type)?.speed??2;
 state.nextId=id+1;
 state.squads.push({id,owner:0,archetype,type,name,x,z,soldiers,regimentHalf,speed,
  cost,level:0,alive:true,formation:'balanced',
  hp:1,maxHp:1,route:[],moveVelocity:0,heading:0,bodyHeading:0,turnTo:0,turnProgress:1});
}

function showcaseHome(){
 resetCameraView();
 const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
 cameraRig.span=SHOWCASE_CAMERA_SPANS[showcasePopulation]*Math.max(1,1.15/Math.max(.1,aspect));
 cameraRig.z=showcasePopulation===50?2:showcasePopulation===100?1:0;
 resize(canvas.getBoundingClientRect());
}

function selectShowcaseSquad(id){
 selected=id;
 selectedSquadIds.clear();
 if(id>=0)selectedSquadIds.add(id);
 $('unitPicker').value=String(id);
 dirty=true;
}

function rebuildShowcase(population,regimentPair){
 showcasePopulation=population;
 state.flatTerrain=$('terrainLayout').value==='open';
 state.squads=[];
 state.nextId=0;
 clearWalkingVisuals();
 cancelSessionInput();
 SHOWCASE_HEROES.forEach(({name,type},i)=>{
  addShowcaseSquad('hero',type,name+' · '+className(type),SHOWCASE_HERO_X[i],10,4);
 });
 SHOWCASE_LONES.forEach(([name,tier],i)=>{
  addShowcaseSquad('lone','vanguard',name,SHOWCASE_LONE_X[i],12,0,null,tier);
 });
 const regimentCount=SHOWCASE_REGIMENT_COUNTS[population];
 for(let i=0;i<regimentCount;i++){
  const [x,z]=SHOWCASE_REGIMENT_POSITIONS[i];
  const type=REGIMENTS[population===50?SHOWCASE_REGIMENT_PAIRS[regimentPair][i]:i%REGIMENTS.length];
  const name=className(type)+' Regiment '+(i+1);
  addShowcaseSquad('regiment',type,name+' · Alpha',x,z,5,0);
  addShowcaseSquad('regiment',type,name+' · Bravo',x+1,z,5,1);
 }
 const picker=$('unitPicker');
 picker.replaceChildren(new Option('None','-1'));
 for(const [archetype,label] of [['hero','Hero + Army'],['lone','Lone Hero'],['regiment','Regiment']]){
  const group=document.createElement('optgroup');
  group.label=label;
  const units=state.squads.filter(unit=>unit.archetype===archetype);
  for(const squad of units){
   const matches=units.filter(unit=>unit.name===squad.name);
   const label=matches.length>1?squad.name+' '+(matches.indexOf(squad)+1):squad.name;
   group.append(new Option(label,squad.id));
  }
  picker.append(group);
 }
 selectShowcaseSquad(-1);
 $('population').value=String(population);
 $('regimentPair').value=String(regimentPair);
 $('regimentPairField').hidden=population!==50;
 $('heroCount').textContent=SHOWCASE_HEROES.length*5;
 $('loneCount').textContent=SHOWCASE_LONES.length;
 $('regimentCount').textContent=regimentCount*10;
 showcaseHome();
}


function readShowcaseOptions(){
 const settings={};
 for(const id of SHOWCASE_SELECT_IDS)settings[id]=$(id).value;
 for(const id of SHOWCASE_RANGE_IDS)settings[id]=$(id).valueAsNumber;
 for(const id of SHOWCASE_TOGGLE_IDS)settings[id]=$(id).checked;
 return settings;
}

function readShowcaseControls(){
 return {...readShowcaseOptions(),originalMaterials:$('originalMaterials').checked,materials:exportColorSuite(editorColorSuite),weapons:exportWeaponPalette(editorWeaponPalette)};
}

function writeShowcaseControls(settings,parsedSuite=parseColorSuite(settings.materials),parsedWeapons=parseWeaponPalette(settings.weapons)){
 for(const id of [...SHOWCASE_SELECT_IDS,...SHOWCASE_RANGE_IDS])$(id).value=settings[id];
 for(const id of SHOWCASE_TOGGLE_IDS)$(id).checked=settings[id];
 $('originalMaterials').checked=settings.originalMaterials;
 editorColorSuite=parsedSuite;
 editorWeaponPalette=parsedWeapons;
 renderColorEditors();renderWeaponEditors();
 applyShowcaseAppearance();
}

function setShowcaseComparison(condition,swordModel=condition==='vis01'?'original':showcaseDefaults.swordModel){
 const legacy=condition==='vis01';
 writeShowcaseControls({...showcaseDefaults,swordModel,bannerMode:legacy?'legacy':'class',
  swordAttachment:'adjusted',warbandEnabled:!legacy,bannerAnimated:condition==='animated'});
 $('appearancePreset').value=condition;
}


function captureShowcaseAppearance(){
 return {schema:APPEARANCE_SCHEMA,schemaVersion:APPEARANCE_VERSION,version:'veilwards-v4.47',
  ...readShowcaseControls(),population:showcasePopulation,regimentPair:$('regimentPair').value};
}

function exportShowcaseAppearance(){
 downloadAppearanceJson(captureShowcaseAppearance(),'veilwards-v4.47-appearance.json');
}

function applyShowcaseAppearance(){
 const settings=readShowcaseOptions(),flat=settings.terrainLayout==='open';
 if(state.flatTerrain!==flat){
  const blockedOnBattlefield=unit=>[unit,...unit.route].some(({x,z})=>obstacles.has(Math.round(x)+','+Math.round(z)));
  if(!flat&&state.squads.some(blockedOnBattlefield))rebuildShowcase(showcasePopulation,Number($('regimentPair').value));
  else state.flatTerrain=flat;
 }
 presentAppearance({
  appearance:{...settings,originalMaterials:$('originalMaterials').checked},
  suite:editorColorSuite,weapons:editorWeaponPalette
 },true);
 $('globalBannerControls').hidden=settings.bannerMode!=='global';
 $('regimentDimensions').disabled=settings.bannerMode==='legacy';
 $('warbandDimensions').disabled=!settings.warbandEnabled;
 $('animationDimensions').disabled=!settings.bannerAnimated;
 $('swordAttachmentField').hidden=settings.swordModel!=='refined';
 for(const id of SHOWCASE_RANGE_IDS)$(id+'Value').value=settings[id].toFixed(2);
 $('appearancePreset').selectedIndex=-1;
}
function reportAppearance(message,error=false){
 const notice=$('appearanceNotice');
 notice.value=message;
 notice.dataset.error=String(error);
 notice.hidden=false;
}

function restoreShowcaseAppearance({appearance,suite,weapons}){
 $('regimentPair').value=appearance.regimentPair;
 rebuildShowcase(appearance.population,Number(appearance.regimentPair));
 writeShowcaseControls(appearance,suite,weapons);
}

function bindShowcaseTabs(){
 const tabs=[...document.querySelectorAll('.showcase-tabs [role="tab"]')];
 function selectTab(tab){
  for(const item of tabs){
   const active=item===tab;
   item.setAttribute('aria-selected',String(active));
   item.tabIndex=active?0:-1;
   $(item.getAttribute('aria-controls')).hidden=!active;
  }
 }
 for(const [index,tab] of tabs.entries()){
  tab.onclick=()=>selectTab(tab);
  tab.onkeydown=event=>{
   const offset={ArrowRight:1,ArrowLeft:-1}[event.key];
   const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):
    offset?tabs[(index+offset+tabs.length)%tabs.length]:null;
   if(next){event.preventDefault();selectTab(next);next.focus();}
  };
 }
}

function bindShowcaseControls(){
 $('unitPicker').onchange=()=>selectShowcaseSquad(Number($('unitPicker').value));
 const rebuildFromControls=()=>rebuildShowcase(Number($('population').value),Number($('regimentPair').value));
 for(const id of ['population','regimentPair'])$(id).onchange=rebuildFromControls;
 $('rebuild').onclick=rebuildFromControls;
 bindShowcaseTabs();
 bindColorSuite();
 bindWeaponPalettes();
 bindAppearanceLibrary();
 for(const id of [...SHOWCASE_SELECT_IDS,...SHOWCASE_TOGGLE_IDS])$(id).onchange=applyShowcaseAppearance;
 for(const id of SHOWCASE_RANGE_IDS)$(id).oninput=applyShowcaseAppearance;
 $('appearancePreset').onchange=()=>setShowcaseComparison($('appearancePreset').value);
 $('resetAppearance').onclick=()=>{
  setShowcaseComparison('animated');
  scheduleWorkingAppearance();
 };
 $('exportAppearance').onclick=exportShowcaseAppearance;
 $('importAppearance').onclick=()=>$('appearanceFile').click();
 bindAppearanceUpload('appearanceFile',data=>{
  restoreShowcaseAppearance(parseShowcaseAppearance(data));
  scheduleWorkingAppearance();
  reportAppearance('Appearance restored.');
 });
 $('originalProportions').onclick=()=>{
  $('regimentWidth').value=.38;$('regimentHeight').value=.39;$('regimentPole').value=1.97;
  $('bannerSize').value='original';
  applyShowcaseAppearance();
  scheduleWorkingAppearance();
 };
 $('showcasePerformanceLab').onclick=benchmarkOpen;
 const editorButton=$('toggleShowcaseEditor'),editor=$('showcaseControls'),presets=$('showcasePresetActions');
 function setEditorVisible(visible){
  editor.hidden=!visible;presets.hidden=visible;
  editorButton.textContent=visible?'Hide editor':'Show editor';
  editorButton.setAttribute('aria-expanded',String(visible));
  stage.classList.toggle('showcase-collapsed',!visible);
  invalidatePlayableView();
 }
 editorButton.onclick=()=>setEditorVisible(editor.hidden);
 presets.onclick=()=>{setEditorVisible(true);$('presetsTab').click();$('presetsTab').focus();};
 $('exitShowcase').onclick=localMutationHandler('local-showcase-exit',()=>reset());

}

function startVisualShowcase(){
 if(net.frameFatal||net.mode!=='solo'||state.phase!=='menu'||benchmarkRun)return false;
 reset();
 benchmarkPanel?.remove();benchmarkPanel=null;
 state.phase='showcase';
 state.flatTerrain=true;
 stage.classList.add('showcase-active');
 canvas.tabIndex=0;
 stage.append($('visualShowcaseTemplate').content.cloneNode(true));
 syncFullscreenControls();
 document.documentElement.classList.add('showcase-open');
 showcaseLifetime=new AbortController();
 syncPerformanceLabAccess();
 $('mainMenu').hidden=true;
 $('lobby').hidden=true;
 editorColorSuite=defaultColorSuite();
 editorWeaponPalette=defaultWeaponPalette();
 showcaseDefaults=readShowcaseControls();
 bindShowcaseControls();
 rebuildShowcase(50,0);
 setShowcaseComparison('animated');
 restoreAppearanceLibrary();
 refreshGameplayAppearanceStatus();
 $('lineupTab').focus();
 return true;
}

function closeVisualShowcase(){
 if(benchmarkRun)benchmarkFinishRun('mode-changed');
 benchmarkPanel?.remove();benchmarkPanel=null;
 flushWorkingAppearance();
 showcaseLifetime?.abort();
 showcaseLifetime=null;
 $('visualShowcasePanel')?.remove();
 for(const group of Object.keys(colorEditors))delete colorEditors[group];
 editorColorSuite=null;editorWeaponPalette=null;showcaseDefaults=null;
 stage.classList.remove('showcase-active','showcase-collapsed');
 invalidatePlayableView();
 canvas.removeAttribute('tabindex');
 document.documentElement.classList.remove('showcase-open');
 releaseShowcaseRenderResources();
}

function showcaseCommandAt(point,forced,pressedId){
 if(benchmarkRun)return false;
 const tile=pickTile(point);
 const unit=!forced&&(state.squads[pressedId]??findSquad(point)??squadOnOccupiedTile(tile,point));
 if(unit){selectShowcaseSquad(unit.id);return true;}
 const squad=state.squads[selected];
 if(!squad||!tile||blocked(tile.x,tile.z))return false;
 if(state.squads.some(other=>other!==squad&&(dist(other,tile)<.7||(other.route.length&&dist(other.route.at(-1),tile)<.7)))){
  notify('That tile is occupied.',1.2);return false;
 }
 const route=pf(squad,tile,null,true,'showcaseCommand');
 if(!route.length&&dist(squad,tile)>.7){notify('Choose a reachable tile.',1.2);return false;}
 squad.route=route;
 return true;
}

function showcaseKeyCommand(event){
 if(benchmarkRun||document.activeElement!==canvas||event.altKey||event.ctrlKey||event.metaKey)return;
 const center={x:canvas.clientWidth/2,y:canvas.clientHeight/2};
 const pan=(x,y)=>panCameraPixels(center,{x:center.x+x,y:center.y+y});
 const commands={
  ArrowLeft:()=>pan(30,0),ArrowRight:()=>pan(-30,0),ArrowUp:()=>pan(0,30),ArrowDown:()=>pan(0,-30),
  q:()=>turnCamera(-Math.PI/8),e:()=>turnCamera(Math.PI/8),r:showcaseHome,Home:showcaseHome,
  '+':()=>zoomCameraAt(.83,center),'-':()=>zoomCameraAt(1.2,center),Escape:()=>selectShowcaseSquad(-1)
 };
 if(Object.hasOwn(commands,event.key)){event.preventDefault();commands[event.key]();}
}

function updateVisualShowcase(dt){
 if(benchmarkRun)return;
 state.time+=dt;
 for(const squad of state.squads){
  if(!squad.route.length&&!squad.moveVelocity)continue;
  stepSquadMovement(squad,dt);
  squad.bodyHeading=squad.heading;
 }
}

function syncShowcaseCounts(){
 let regiment=0,warband=0;
 for(const {design} of bannerCloths.values()){
  if(design.family==='regiment')regiment++;
  else warband++;
 }
 if(renderAppearance?.bannerMode==='legacy')regiment=SHOWCASE_REGIMENT_COUNTS[showcasePopulation]*2;
 for(const [id,count] of [['bannerCount',regiment],['warbandCount',warband]]){
  const label=$(id);
  if(label.textContent!==String(count))label.textContent=count;
 }
}

function showGameplayAppearance(entry){
 let stored=true;
 try{
  if(entry)localStorage.setItem(GAMEPLAY_APPEARANCE_KEY,JSON.stringify({name:entry.name,appearance:entry.appearance}));
  else localStorage.removeItem(GAMEPLAY_APPEARANCE_KEY);
 }catch{stored=false;}
 gameplayAppearance=entry;
 refreshGameplayAppearanceStatus();
 reportAppearance(stored?'Gameplay appearance updated.':'Applied for this tab. Browser storage is unavailable.',!stored);
}

function refreshGameplayAppearanceStatus(){
 $('activeGameplayAppearance').textContent=gameplayAppearance?
  'Active in gameplay: '+gameplayAppearance.name:'Active in gameplay: Production colors';
 $('clearGameplayAppearance').disabled=!gameplayAppearance;
}
const colorEditors={};
function selectedColorTargets(){return COLOR_TARGETS[$('colorTarget').value];}

function editColorGroup(group,edit){
 for(const archetype of selectedColorTargets()){
  editorColorSuite[archetype][group]=edit(editorColorSuite[archetype][group]);

 }
 $('originalMaterials').checked=false;
 applyShowcaseAppearance();
 renderColorEditors();
 scheduleWorkingAppearance();
}

function resetColorTargets(){
 for(const archetype of selectedColorTargets()){
  for(const group of Object.keys(MATERIAL_GROUPS)){
   editorColorSuite[archetype][group]=colorGroupDefault();

  }
 }
 $('originalMaterials').checked=false;
 applyShowcaseAppearance();
 renderColorEditors();
 scheduleWorkingAppearance();
}

function commonColorValue(configs,read){
 const first=read(configs[0]);
 return configs.every(config=>read(config)===first)?first:MIXED_COLOR;
}

function materialField(editor,name){return editor.querySelector('[data-field="'+name+'"]');}

function renderColorEditors(){
 for(const [group,editor] of Object.entries(colorEditors)){
  const configs=selectedColorTargets().map(archetype=>editorColorSuite[archetype][group]);
  const reference=colorHsl(MATERIAL_GROUPS[group].reference);
  const master=commonColorValue(configs,config=>config.hsl?hslHex(config.hsl):null);
  const hex=materialField(editor,'hex'),picker=materialField(editor,'picker');
  hex.value=typeof master==='string'?master:'';
  hex.placeholder=master===MIXED_COLOR?'Mixed':'Original';
  hex.setAttribute('aria-invalid','false');
  picker.value=typeof master==='string'?master:MATERIAL_GROUPS[group].reference;
  for(const key of [...COLOR_CHANNELS,'darker','lighter',...(group==='head'?['exposed']:[])]){
   const channel=COLOR_CHANNELS.includes(key);
   const value=commonColorValue(configs,config=>channel?config.hsl?.[key]??null:
    config[key]??(config.hsl?SHADE_DEFAULTS[key]:0));
   const input=materialField(editor,key),output=editor.querySelector('[data-value="'+key+'"]');
   input.value=value===MIXED_COLOR||value===null?(channel?reference[key]:key==='exposed'?0:SHADE_DEFAULTS[key]):value;
   output.dataset.state=value===MIXED_COLOR?'mixed':'value';
   const suffix=key==='hue'?'°':channel?'%':' pt';
   output.value=value===MIXED_COLOR?'Mixed':value===null?'Original':
    (key==='exposed'&&value>0?'+':'')+Math.round(value)+suffix;
   input.setAttribute('aria-valuetext',output.value);
  }
  for(const shade of groupShades(group)){
   const value=commonColorValue(configs,config=>config.hsl?hslHex(config.hsl,shadeOffset(config,shade)):null);
   const output=editor.querySelector('[data-shade="'+shade+'"]');
   output.dataset.state=value===MIXED_COLOR?'mixed':value?'color':'original';
   output.value=value===MIXED_COLOR?'Mixed':value?'':'Original';
   output.style.setProperty('--shade-color',typeof value==='string'?value:'');
   output.setAttribute('aria-label',typeof value==='string'?value:output.value);
   output.title=typeof value==='string'?value:output.value;
  }
 }
}

function bindMaterialEditor(group,definition){
 const editor=$('materialEditorTemplate').content.firstElementChild.cloneNode(true);
 editor.id=group+'Material';
 editor.open=group==='uniform';
 editor.querySelector('summary').textContent=definition.label;
 if(group!=='head')for(const node of editor.querySelectorAll('[data-exposed]'))node.remove();
 const field=name=>materialField(editor,name);
 for(const control of editor.querySelectorAll('[data-field]'))control.id=group+'-'+control.dataset.field;
 const preset=field('preset');
 preset.append(new Option('Choose a preset',''));
 for(const [name,hex] of Object.entries(definition.presets))preset.append(new Option(name,hex));
 const useHex=hex=>{
  const hsl=colorHsl(hex);
  editColorGroup(group,config=>({...config,hsl}));
 };
 preset.onchange=()=>{if(preset.value)useHex(preset.value);preset.selectedIndex=0;};
 field('picker').oninput=()=>useHex(field('picker').value);
 const hex=field('hex');
 hex.oninput=()=>{
  const value='#'+hex.value.trim().replace(/^#/,'');
  hex.setAttribute('aria-invalid',String(!HEX_COLOR.test(value)));
  if(HEX_COLOR.test(value))useHex(value);
 };
 hex.onblur=renderColorEditors;
 for(const channel of COLOR_CHANNELS){
  const input=field(channel);
  input.oninput=()=>{
   const value=input.valueAsNumber;
   editColorGroup(group,config=>({...config,hsl:{...(config.hsl??colorHsl(definition.reference)),[channel]:value}}));
  };
 }
 for(const key of group==='head'?['darker','lighter','exposed']:['darker','lighter']){
  const input=field(key);
  input.oninput=()=>{
   const value=input.valueAsNumber;
   editColorGroup(group,config=>({...config,[key]:value}));
  };
 }
 field('reset').onclick=()=>editColorGroup(group,colorGroupDefault);
 colorEditors[group]=editor;
 $('materialEditors').append(editor);
}

function bindColorSuite(){
 for(const [group,definition] of Object.entries(MATERIAL_GROUPS))bindMaterialEditor(group,definition);
 $('colorTarget').onchange=renderColorEditors;
 $('originalMaterials').onchange=applyShowcaseAppearance;
 $('resetTargetColors').onclick=resetColorTargets;
 renderColorEditors();
}

function renderWeaponEditors(){
 $('weaponMode').querySelector('[value="legacy"]').disabled=!editorWeaponPalette.legacy;
 $('weaponMode').value=editorWeaponPalette.mode;
 $('weaponEditors').disabled=editorWeaponPalette.mode!=='global';
 const family=$('weaponFamily').value;
 $('swordModelField').hidden=family!=='sword';
 for(const panel of $('weaponEditors').children){
  panel.hidden=panel.dataset.family!==family;
  if(panel.hidden)continue;
  for(const editor of panel.children){
   const key=editor.dataset.region;
   const hsl=editorWeaponPalette.colors[family][key];
   const reference=WEAPON_FAMILIES[family].regions[key][1];
   const hex=hsl?hslHex(hsl):reference;
   materialField(editor,'picker').value=hex;
   const hexField=materialField(editor,'hex');
   hexField.value=hsl?hex:'';
   hexField.placeholder='Authored';
   hexField.setAttribute('aria-invalid','false');
   const channels=hsl??colorHsl(reference);
   for(const channel of COLOR_CHANNELS){
    const input=materialField(editor,channel),value=Math.round(channels[channel]);
    input.value=value;
    editor.querySelector('[data-value="'+channel+'"]').value=value+(channel==='hue'?'°':'%');
   }
  }
 }
}

function editWeaponColor(family,key,hsl){
 if(editorWeaponPalette.mode!=='global')return;
 editorWeaponPalette.colors[family][key]=hsl;
 if(hsl)paintColorSlot(weaponSlots[family][key],hsl,0);
 if(family==='lance')for(const view of lanceShaftViews)paintLanceGeometry(view);
 $('originalMaterials').checked=false;
 applyShowcaseAppearance();
 if(family==='sword')updateSwordFacings();
 renderWeaponEditors();
}

function bindWeaponRegion(family,key,label,reference){
 const editor=$('weaponRegionTemplate').content.firstElementChild.cloneNode(true);
 editor.dataset.region=key;
 editor.id='weapon-'+family+'-'+key;
 editor.querySelector('legend').textContent=label;
 const picker=materialField(editor,'picker'),hex=materialField(editor,'hex');
 picker.oninput=()=>editWeaponColor(family,key,colorHsl(picker.value));
 hex.oninput=()=>{
  const value='#'+hex.value.trim().replace(/^#/,'');
  hex.setAttribute('aria-invalid',String(!HEX_COLOR.test(value)));
  if(HEX_COLOR.test(value))editWeaponColor(family,key,colorHsl(value));
 };
 hex.onblur=renderWeaponEditors;
 for(const channel of COLOR_CHANNELS){
  const field=materialField(editor,channel);
  field.oninput=()=>editWeaponColor(family,key,{
   ...(editorWeaponPalette.colors[family][key]??colorHsl(reference)),[channel]:field.valueAsNumber
  });
 }
 materialField(editor,'reset').onclick=()=>{
  editWeaponColor(family,key,null);
  scheduleWorkingAppearance();
 };
 return editor;
}

function bindWeaponPalettes(){
 for(const [family,{label,regions}] of Object.entries(WEAPON_FAMILIES)){
  $('weaponFamily').append(new Option(label,family));
  const panel=document.createElement('div');
  panel.dataset.family=family;
  for(const [key,[name,reference]] of Object.entries(regions))panel.append(bindWeaponRegion(family,key,name,reference));
  $('weaponEditors').append(panel);
 }
 $('weaponMode').onchange=()=>{
  editorWeaponPalette.mode=$('weaponMode').value;
  $('originalMaterials').checked=false;
  applyShowcaseAppearance();
  renderWeaponEditors();
 };
 $('weaponFamily').onchange=renderWeaponEditors;
 $('swordAttachment').onchange=applyShowcaseAppearance;
 renderWeaponEditors();
}

let appearancePresets=[],workingAppearance=null,workingTimer=null,storageWritable=true,appearanceLibraryLoaded=false;

function downloadAppearanceJson(payload,filename){
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}));
 const anchor=document.createElement('a');
 anchor.href=url;anchor.download=filename;
 anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function bindAppearanceUpload(id,accept){
 let generation=0;
 const {signal}=showcaseLifetime;
 $(id).onchange=async event=>{
  const input=event.target,file=input.files[0];
  input.value='';
  if(!file)return;
  const request=++generation;
  try{
   const json=JSON.parse(await file.text());
   if(signal.aborted||request!==generation)return;
   if(benchmarkRun)throw Error('Finish the Performance Lab capture first.');
   accept(json,file);
  }catch(error){
   if(!signal.aborted&&request===generation)reportAppearance(error instanceof SyntaxError?'The file is not valid JSON.':error.message,true);
  }
 };
}

function presetName(value){
 if(typeof value!=='string'||!value.trim()||value.trim().length>80)throw Error('Enter a preset name of 1 to 80 characters.');
 return value.trim();
}

function parseNamedPreset(value){
 return {name:presetName(value?.name),appearance:parseShowcaseAppearance(value.appearance).appearance};
}

function parseAppearanceLibrary(data){
 if(data?.schema!==LIBRARY_SCHEMA||data.schemaVersion!==APPEARANCE_VERSION||!Array.isArray(data.presets)){
  throw Error('Choose a supported Veilwards preset library file.');
 }
 return data.presets.map(parseNamedPreset);
}

function libraryEnvelope(){
 return {schema:LIBRARY_SCHEMA,schemaVersion:APPEARANCE_VERSION,presets:appearancePresets};
}

function persistAppearanceLibrary(){
 if(!storageWritable){$('storageNotice').hidden=false;return;}
 try{
  localStorage.setItem(LIBRARY_STORAGE_KEY,JSON.stringify({...libraryEnvelope(),workingAppearance}));
 }catch{
  $('storageNotice').hidden=false;
 }
}

function flushWorkingAppearance(){
 if(workingTimer===null)return;
 clearTimeout(workingTimer);
 workingTimer=null;
 if(benchmarkRun)return;
 workingAppearance=captureShowcaseAppearance();
 persistAppearanceLibrary();
}

function scheduleWorkingAppearance(){
 if(benchmarkRun)return;
 clearTimeout(workingTimer);
 workingTimer=setTimeout(flushWorkingAppearance,450);
}

function uniquePresetName(name,used){
 if(!used.has(name.toLowerCase()))return name;
 for(let index=2;;index++){
  const suffix=' ('+index+')',candidate=name.slice(0,80-suffix.length)+suffix;
  if(!used.has(candidate.toLowerCase()))return candidate;
 }
}

function mergeAppearancePresets(imported){
 const used=new Set(appearancePresets.map(entry=>entry.name.toLowerCase()));
 for(const entry of imported){
  const name=uniquePresetName(entry.name,used);
  used.add(name.toLowerCase());
  appearancePresets.push({...entry,name});
 }
 refreshPresetList(appearancePresets.length-1);
 persistAppearanceLibrary();
}

function refreshPresetList(index=$('presetList').selectedIndex){
 $('presetList').replaceChildren(...appearancePresets.map((entry,i)=>new Option(entry.name,String(i))));
 $('presetList').selectedIndex=appearancePresets.length?Math.max(0,Math.min(index,appearancePresets.length-1)):-1;
 showSelectedPreset();
}

function showSelectedPreset(){
 const selected=appearancePresets[$('presetList').selectedIndex];
 $('presetName').value=selected?.name??'';
 for(const id of ['loadPreset','updatePreset','renamePreset','duplicatePreset','deletePreset','exportPreset','applyGameplayAppearance']){
  $(id).disabled=!selected;
 }
}

function restoreAppearanceLibrary(){
 let payload;
 try{
  payload=JSON.parse(localStorage.getItem(LIBRARY_STORAGE_KEY)??'null');
  if(payload&&!appearanceLibraryLoaded)appearancePresets=parseAppearanceLibrary(payload);
  appearanceLibraryLoaded=true;
 }catch{
  storageWritable=false;
  $('storageNotice').hidden=false;
 }
 if(workingAppearance||payload?.workingAppearance){
  try{
   const parsed=parseShowcaseAppearance(workingAppearance??payload.workingAppearance);
   restoreShowcaseAppearance(parsed);
   workingAppearance=parsed.appearance;
  }catch{
   reportAppearance('The last working appearance could not be restored.',true);
  }
 }
 refreshPresetList();
}

function bindAppearanceLibrary(){
 const selectedIndex=()=>$('presetList').selectedIndex;
 const selected=()=>appearancePresets[selectedIndex()];
 const usedNames=exclude=>new Set(appearancePresets.filter((_,i)=>i!==exclude).map(entry=>entry.name.toLowerCase()));
 const checkedName=exclude=>{
  const name=presetName($('presetName').value);
  if(usedNames(exclude).has(name.toLowerCase()))throw Error('A preset already uses that name.');
  return name;
 };
 const action=(id,handler)=>{
  $(id).onclick=()=>{
   try{handler();}
   catch(error){reportAppearance(error.message,true);}
  };
 };
 $('presetList').onchange=showSelectedPreset;
 action('savePreset',()=>{
  const name=checkedName(-1);
  appearancePresets.push({name,appearance:captureShowcaseAppearance()});
  refreshPresetList(appearancePresets.length-1);
  persistAppearanceLibrary();
  reportAppearance('Preset saved.');
 });
 action('loadPreset',()=>{
  restoreShowcaseAppearance(parseShowcaseAppearance(selected().appearance));
  scheduleWorkingAppearance();
  reportAppearance('Preset loaded.');
 });
 action('updatePreset',()=>{
  selected().appearance=captureShowcaseAppearance();
  persistAppearanceLibrary();
  reportAppearance('Preset updated.');
 });
 action('renamePreset',()=>{
  const index=selectedIndex(),name=checkedName(index);
  selected().name=name;
  refreshPresetList(index);
  persistAppearanceLibrary();
  reportAppearance('Preset renamed.');
 });
 action('duplicatePreset',()=>{
  mergeAppearancePresets([selected()]);
  reportAppearance('Preset duplicated.');
 });
 action('deletePreset',()=>{
  const index=selectedIndex(),entry=selected();
  if(!window.confirm('Delete "'+entry.name+'"?'))return;
  appearancePresets.splice(index,1);
  refreshPresetList(index);
  persistAppearanceLibrary();
  reportAppearance('Preset deleted.');
 });
 action('exportPreset',()=>downloadAppearanceJson({
  schema:PRESET_SCHEMA,schemaVersion:APPEARANCE_VERSION,preset:selected()
 },'veilwards-appearance-preset.json'));
 action('exportLibrary',()=>downloadAppearanceJson(libraryEnvelope(),'veilwards-appearance-library.json'));
 $('importPreset').onclick=()=>$('presetFile').click();
 $('importLibrary').onclick=()=>$('libraryFile').click();
 bindAppearanceUpload('presetFile',(data,file)=>{
  if(data?.schema===PRESET_SCHEMA){
   if(data.schemaVersion!==APPEARANCE_VERSION)throw Error('This preset version is unsupported.');
   mergeAppearancePresets([parseNamedPreset(data.preset)]);
  }else{
   const name=file.name.replace(/\.json$/i,'').trim().slice(0,80)||'Imported appearance';
   mergeAppearancePresets([parseNamedPreset({name,appearance:data})]);
  }
  reportAppearance('Preset imported.');
 });
 bindAppearanceUpload('libraryFile',data=>{
  // Parse the whole file before adding any entries.
  const imported=parseAppearanceLibrary(data);
  if(imported.length)mergeAppearancePresets(imported);
  reportAppearance(imported.length+' presets imported.');
 });
 for(const type of ['input','change'])$('showcaseControls').addEventListener(type,event=>{
  if(!event.target.closest('#presetsPanel')&&event.target.type!=='file')scheduleWorkingAppearance();
 });
 action('applyGameplayAppearance',()=>{
  const preset=selected();
  showGameplayAppearance({name:preset.name,...parseShowcaseAppearance(preset.appearance)});
 });
 action('clearGameplayAppearance',()=>showGameplayAppearance(null));
 window.addEventListener('pagehide',flushWorkingAppearance,{signal:showcaseLifetime.signal});
}
// Lightweight profiler for sustained 4-player slowdown. Browser wall-clock
// CPU time is NOT GPU time; compare these with shadows ON vs OFF.
let hudLast=0,perfSampleAt=0,perfFrames=0,recvSample=0;
const RENDER_INTERVAL_MS=1000/60;
const RENDER_DEADLINE_TOLERANCE_MS=.1; // Allow for browser timestamp rounding.
let renderDeadline=RENDER_INTERVAL_MS;
const frameMetrics={simMs:0,drawMs:0,draws:0,casters:0,samples:0,frames:0,last:{}};
// Keep the shared retry budget until every failing path has completed ten
// times. Skipping an optional pass earns no credit.
const FRAME_PRESENTATION_FAILURE_LIMIT=3,FRAME_PRESENTATION_HEALTHY_PASSES=10;
let framePending=false,framePhase='idle',frameInLab=false,frameLabPresentationFailure=false;
let lastFrameFailure=null,lastFrameExitFailure=null,frameRecoveryIssues=null;
let outlineRestorePending=null,outlineRestoreError=null;
let failedRoom=null,frameExitPending=false;
const WEBGL_RESTORE_SECONDS=10,WEBGL_VISIBLE_GAP_MS=250;
let rendererLoss=null,verifyRestoredFrame=false;

function accumulateVisibleRecoveryTime(loss,now){
 if(loss.visibleSince===null)return;
 loss.visibleMs+=now-loss.visibleSince;
 loss.visibleSince=now;
}
function rendererRecoveryTimedOut(loss){
 // Charge the visible portions once per callback, including portions that
 // ended at a visibility transition. Apply the cap to their combined time.
 accumulateVisibleRecoveryTime(loss,performance.now());
 loss.remaining-=Math.min(loss.visibleMs,WEBGL_VISIBLE_GAP_MS)/1000;
 loss.visibleMs=0;
 return loss.remaining<=0;
}
function stopRendererVisibilityTracking(){
 if(rendererLoss)document.removeEventListener('visibilitychange',rendererLoss.onVisibilityChange);
}
function onRendererContextLost(){
 // Three handles preventDefault and marks the renderer lost first. Lab also
 // listens for this event, including synthetic events used by diagnostics.
 if(rendererLoss||!renderer.getContext().isContextLost())return;
 const loss=rendererLoss={info:renderer.info,remaining:WEBGL_RESTORE_SECONDS,
  visibleSince:document.hidden?null:performance.now(),visibleMs:0};
 loss.onVisibilityChange=()=>{
  const now=performance.now();
  accumulateVisibleRecoveryTime(loss,now);
  loss.visibleSince=document.hidden?null:now;
 };
 verifyRestoredFrame=false;
 try{
  if(!net.frameFatal)document.addEventListener('visibilitychange',loss.onVisibilityChange);
  resetViewerFocusInput();
  releaseLostRenderResources();
 }
 catch(error){stopFailedFrame('renderer-state-failure',1,error,'context-loss');}
}
function onRendererContextRestored(){
 if(!rendererLoss)return;
 try{
  stopRendererVisibilityTracking();
  if(renderer.info===rendererLoss.info||renderer.getContext().isContextLost())
   throw Error('Three.js did not restore the WebGL renderer.');
  renderer.resetState();
  renderer.setRenderTarget(null);
  rendererLoss=null;
  invalidatePlayableView();
  verifyRestoredFrame=true;
 }catch(error){stopFailedFrame('renderer-state-failure',1,error,'context-restore');}
}
function checkRestoredFrame(){
 const gl=renderer.getContext(),framebuffer=gl.checkFramebufferStatus(gl.FRAMEBUFFER),error=gl.getError();
 if(gl.isContextLost()||error!==gl.NO_ERROR||framebuffer!==gl.FRAMEBUFFER_COMPLETE||
    !renderer.info.render.calls||renderer.getRenderTarget()!==null)
  throw Error('The first restored WebGL frame was invalid (WebGL error 0x'+error.toString(16)+').');
 verifyRestoredFrame=false;
}

function scheduleFrame(){
 if(framePending||net.frameFatal)return;
 framePending=true;
 requestAnimationFrame(frame);
}
function frameErrorDetails(error){
 let name='Error',message='';
 try{
  if(typeof error?.name==='string')name=error.name.slice(0,48);
  if(typeof error?.message==='string')message=error.message.slice(0,200);
  else if(typeof error==='string')message=error.slice(0,200);
 }catch{}
 return {name,message};
}
function recordFrameFailure(classification,attempt,error,phase=framePhase){
 const failure={phase,classification,role:net.mode,attempt,
  statePhase:state?.phase,gameTime:state?.time,...frameErrorDetails(error)};
 if(classification==='exit-failed')lastFrameExitFailure=failure;
 else{lastFrameFailure=failure;lastFrameExitFailure=null;}
 try{console.warn('[Veilwards] Frame failure',failure);}catch{}
}
function tryFailureRecoveryStep(phase,step){
 try{step();}
 catch(error){(frameRecoveryIssues??={})[phase]=frameErrorDetails(error);}
}
function showFrameFailure(){
 const dialog=$('frameFailureDialog');
 if(dialog.open)return;
 try{dialog.showModal();}
 catch(error){
  (frameRecoveryIssues??={}).dialog=frameErrorDetails(error);
  dialog.classList.add('frameFailureFallback');
  dialog.open=true;
  $('leaveFailedFrame').focus();
 }
}
function stopFailedFrame(classification,attempt,error,phase=framePhase){
 if(net.frameFatal)return;
 net.frameFatal=classification;
 // Invalidate continuations that started before the fault, including Retry Join.
 net.session++;
 frameRecoveryIssues=null;
 if(outlineRestoreError)(frameRecoveryIssues={}).outline=frameErrorDetails(outlineRestoreError);
 recordFrameFailure(classification,attempt,error,phase);
 tryFailureRecoveryStep('network-publication',cancelSnapshotTransfers);
 net.guestAuthorityStale=false;
 tryFailureRecoveryStep('authority-status',()=>{if(net.mode==='guest')presentGuestAuthority();});
 if(rendererLoss)tryFailureRecoveryStep('context-visibility',stopRendererVisibilityTracking);
 tryFailureRecoveryStep('block-input',()=>{stage.inert=true;});
 tryFailureRecoveryStep('cancel-input',cancelSessionInput);
 tryFailureRecoveryStep('performance-lab',benchmarkFailRender);
 tryFailureRecoveryStep('graphics-dialog',()=>{if(graphicsDialog.open)graphicsDialog.close();});
 tryFailureRecoveryStep('failure-message',()=>{
  $('frameFailureMessage').textContent=['persistent-presentation','renderer-state-failure'].includes(classification)
   ?'The battlefield could not be displayed reliably. Return to the menu or reload the game.'
   :'This session has stopped. Return to the menu or reload the game.';
 });
 tryFailureRecoveryStep('failure-controls',showFrameFailure);
}
function reportFrameExitFailure(phase,error){
 frameExitPending=false;
 recordFrameFailure('exit-failed',1,error,phase);
 tryFailureRecoveryStep('exit-message',()=>{
  $('frameFailureMessage').textContent=phase==='room-close'
   ?'The room could not be closed. Try returning to the menu again or reload the game.'
   :'The menu could not be restored. Reload the game to start again.';
 });
}
function completeFailedFrameExit(){
 try{
  if(rendererLoss)throw Error('The WebGL renderer is still unavailable.');
  if(outlineRestorePending)restoreOutlineRendererState();
  if(renderer.getRenderTarget()===selectedOutlineMaskTarget)throw Error('The outline target is still bound.');
  $('lobby').hidden=true;
  reset();lobbyButtons();
  const dialog=$('frameFailureDialog');
  if(dialog.open)dialog.close();
  dialog.classList.remove('frameFailureFallback');
  stage.inert=false;
 }catch(error){
  reportFrameExitFailure('session-exit',error);
  return;
 }
 frameExitPending=false;
 net.frameFatal=null;
 scheduleFrame();
}
function exitFrameFailure(){
 if(!net.frameFatal||frameExitPending)return;
 frameExitPending=true;
 try{
  if(!failedRoom&&net.mode!=='solo')failedRoom=detachLocalRoom();
  if(failedRoom){
   const closing=closeRoom(failedRoom);
   if(closing?.then){
    tryFailureRecoveryStep('exit-message',()=>{$('frameFailureMessage').textContent='Closing the room. You can reload the game if it stays here.';});
    Promise.resolve(closing).then(()=>{
     failedRoom=null;completeFailedFrameExit();
    },error=>reportFrameExitFailure('room-close',error));
    return;
   }
   failedRoom=null;
  }
 }catch(error){
  reportFrameExitFailure('room-close',error);
  return;
 }
 completeFailedFrameExit();
}
function framePresentationPassed(phase){
 const recovery=net.frameRecovery;
 const healthy=recovery?.pending.get(phase);
 if(healthy===undefined)return;
 if(healthy+1<FRAME_PRESENTATION_HEALTHY_PASSES)recovery.pending.set(phase,healthy+1);
 else{
  recovery.pending.delete(phase);
  if(!recovery.pending.size)net.frameRecovery=null;
 }
}
function framePresentationFailed(error){
 const recovery=net.frameRecovery??={failures:0,pending:new Map()};
 const attempts=++recovery.failures;
 recovery.pending.set(framePhase,0);
 if(attempts>=FRAME_PRESENTATION_FAILURE_LIMIT)stopFailedFrame('persistent-presentation',attempts,error);
 else recordFrameFailure('recoverable-presentation',attempts,error);
 if(frameInLab){frameLabPresentationFailure=true;throw error;}
}

function frame(t){
 framePending=false;
 if(net.frameFatal)return;
 frameInLab=!!benchmarkRun;
 frameLabPresentationFailure=false;
 framePhase='frame-start';
 try{drawFrame(t);}
 catch(error){
  if(!frameLabPresentationFailure&&!net.frameFatal){
   const classification=framePhase==='authority-update'?'authoritative-failure':
    framePhase==='guest-update'?'guest-state-failure':'frame-runtime-failure';
   stopFailedFrame(classification,1,error);
  }
  if(frameInLab){
   if(!net.frameFatal)tryFailureRecoveryStep('performance-lab',benchmarkFailRender);
   throw error;
  }
 }finally{scheduleFrame();}
}
function drawFrame(t){const frameDelta=Math.max(0,(t-lastTime)/1000),dt=Math.min(frameDelta,.06);lastTime=t;
 // The recovery clock is independent of the authority/presentation clocks.
 if(rendererLoss&&rendererRecoveryTimedOut(rendererLoss)){
  stopFailedFrame('renderer-state-failure',1,Error('WebGL context restoration timed out.'),'context-restore');
  return;
 }
 const callbackAt=benchmarkRun?performance.now():0;
 const capture=benchmarkRun?benchmarkTick(callbackAt):null;
 if(net.frameFatal)return;
 const guest=net.mode==='guest';
 const simBefore=capture?state.time:0,speed=capture?state.speed:1;
 const advancing=capture&&state.phase==='combat'&&!state.ended&&!state.paused&&!battlefieldRecoveryPaused();
 if(capture){capture.callbacks.record(callbackAt);capture.pathScope=guest?null:'authoritativeSimulation';}
 const simBegin=developmentDiagnostics||capture?performance.now():0;
 framePhase=guest?'guest-update':'authority-update';
 if(state.phase==='showcase')updateVisualShowcase(dt);
 else{
  updateViewerFocusInput();
  if(guest)updateGuestPresentation(dt);else update(dt,frameDelta);
 }
 if(rescueTrace)recordRescueTraceContext();
 const cameraBegin=capture?performance.now():0;
 framePhase='camera';
 let cameraReady=true;
 try{
  const cameraRan=stepCameraFollow(dt);
  if(cameraRan&&net.frameRecovery)framePresentationPassed(framePhase);
 }catch(error){
  framePresentationFailed(error);cameraReady=false;
  if(net.frameFatal)return;
 }
 const simEnd=developmentDiagnostics||capture?performance.now():0;
 if(developmentDiagnostics){
  frameMetrics.simMs+=simEnd-simBegin;
  frameMetrics.frames++;perfFrames++;
 }
 if(capture){
  capture.pathScope=null;
  capture.add(guest?'guestPresentation':'authoritativeSimulation',cameraBegin-simBegin);
  capture.add('cameraUpdate',simEnd-cameraBegin);
  const elapsedSec=Math.min(frameDelta,(callbackAt-capture.start)/1000);
  capture.progression(elapsedSec,Math.min(dt,elapsedSec),advancing,speed,simBefore,state.time);
 }
 if(cameraReady&&!rendererLoss&&t>=renderDeadline-RENDER_DEADLINE_TOLERANCE_MS){
  const drawBegin=developmentDiagnostics||capture?performance.now():0;
  const renderCapture=capture?.includes(drawBegin)?capture:null;
  if(renderCapture)renderCapture.renders.record(drawBegin);
  framePhase='scene-preparation';
  try{
   render(renderCapture);
   if(verifyRestoredFrame){framePhase='context-restore';checkRestoredFrame();}
   if(developmentDiagnostics){
    frameMetrics.drawMs+=performance.now()-drawBegin;
    frameMetrics.draws+=renderer.info.render.calls;
    frameMetrics.casters+=lastShadowCasterCount;
    frameMetrics.samples++;
   }
  }catch(error){
   if(verifyRestoredFrame||outlineRestorePending||framePhase==='renderer-state'){
    stopFailedFrame('renderer-state-failure',1,error);
    if(frameInLab)throw error;
    return;
   }
   if(framePhase==='canvas-effects')fxLayer.width=fxLayer.width; // Clear any interrupted Canvas 2D save stack.
   framePresentationFailed(error);
   if(net.frameFatal)return;
  }
  // Keep the fractional phase through normal callback jitter.
  renderDeadline+=RENDER_INTERVAL_MS;
  // A stall that leaves two more deadlines due starts a fresh interval.
  if(t>=renderDeadline+RENDER_INTERVAL_MS)renderDeadline=t+RENDER_INTERVAL_MS;
 }
 framePhase='hud';
 try{presentFrameHUD(t);}
 catch(error){
  // UI stamps can have changed before the failed DOM update completed.
  uiStamp='';cardsStamp='';dirty=true;
  framePresentationFailed(error);
  if(net.frameFatal)return;
 }
 framePhase='network';
 if(net.mode==='host'&&t-net.lastSend>260){net.lastSend=t;sendSnapshot()}
 if(net.mode==='guest'&&net.guestConnectedAt!=null&&!net.guestAuthorityStale&&
    t-(net.recvCount?net.lastReceive:net.guestConnectedAt)>3000){
  net.guestAuthorityStale=true;
  presentGuestAuthority();
 }
 if(net.mode==='guest'&&net.hostPeer&&t-net.lastPing>2100){
  net.lastPing=t;net.pingSent=t;net.pingSequence++;
  p2pSend('ping',{seq:net.pingSequence},net.hostPeer);
 }
 if(net.mode==='connecting'&&net.intent==='guest'){
  // Guard against a missed hello/welcome exchange after a peer appears.
  if(net.candidates.size&&t-net.lastHello>1800){
   net.lastHello=t;
   for(const peerId of net.candidates)p2pSend('hello',{protocol:PROTOCOL,name:net.myName,focusVersion:HERO_FOCUS_VERSION},peerId);
  }
  // An empty room doesn't always trigger onJoinError. Show a useful next step.
  if(!net.waitingNotified&&t-net.waitingSince>15000){
   net.waitingNotified=true;
   netLabel('Still waiting for a connection. Confirm the code and that the host has their tab open; tap Retry Join. Some networks need a TURN relay.');
  }
 }
 if(capture)capture.add('wholeFrameCallback',performance.now()-callbackAt);
}
function presentFrameHUD(t){
 if(t-perfSampleAt>=1000&&developmentDiagnostics){
  framePhase='performance-hud';
  const fps=Math.round(perfFrames*1000/Math.max(1,t-perfSampleAt));
  const perf=$('netPerf');const inBattle=state.phase==='combat'&&
   (net.mode==='guest'||net.mode==='host'||(state.aiOwners?.length||0)>0);
  perf.hidden=!inBattle;
  const sim=frameMetrics.simMs/Math.max(1,frameMetrics.frames);
  const draw=frameMetrics.drawMs/Math.max(1,frameMetrics.samples);
  const calls=Math.round(frameMetrics.draws/Math.max(1,frameMetrics.samples));
  const casters=Math.round(frameMetrics.casters/Math.max(1,frameMetrics.samples));
  const shadowMeshVariant=activeShadowMeshVariant();
  const receiverPolicy=!shadowsEnabled||shadowMeshVariant==='receiver-overlays-off'?'off':
   shadowMeshVariant===BENCHMARK_SELECTIVE_RECEIVERS?'selective':'reference';
  frameMetrics.last={fps,callbackFps:fps,simMs:+sim.toFixed(2),drawMs:+draw.toFixed(2),calls,casters,
   renderFps:Math.round(frameMetrics.samples*1000/Math.max(1,t-perfSampleAt)),
   squadCount:state.squads.filter(s=>s.alive&&!s.retired).length,
   enemies:state.enemies.length,shadows:shadowsEnabled,receiverPolicy,
   aiOwners:[...(state.aiOwners||[])],aiNextThink:state.aiNextThink,gameTime:state.time};
  if(inBattle){
   const role=net.mode==='solo'?'SOLO + AI':net.mode==='host'?'HOST':'GUEST';
   perf.textContent=`${role} · ${fps} callback FPS · ${frameMetrics.last.renderFps} render FPS · sim ${sim.toFixed(1)}ms · draw ${draw.toFixed(1)}ms · ${calls} calls · ${casters} casters · shadows ${shadowsEnabled?'ON':'OFF'} · sphere receivers ${frameMetrics.last.receiverPolicy}`;
   perf.title=`CPU update/draw averages (NOT GPU time). Renderer calls include outline/shadow passes. Units ${frameMetrics.last.squadCount}, enemies ${frameMetrics.last.enemies}.`;
  }
  frameMetrics.simMs=0;frameMetrics.drawMs=0;frameMetrics.draws=0;frameMetrics.casters=0;frameMetrics.frames=0;frameMetrics.samples=0;
  perfSampleAt=t;perfFrames=0;recvSample=net.recvCount;
  if(net.frameRecovery)framePresentationPassed('performance-hud');
 }
 if(state.phase==='showcase')syncShowcaseCounts();
 if(dirty&&t-hudLast>150){
  framePhase='hud';hudLast=t;syncHUD();dirty=false;
  if(net.frameRecovery)framePresentationPassed('hud');
 }
 framePhase='toast-check';
 const toastDue=toastEl.classList.contains('show')&&t>toastTimeout;
 if(net.frameRecovery)framePresentationPassed('toast-check');
 if(toastDue){
  framePhase='toast';toastEl.classList.remove('show');
  if(net.frameRecovery)framePresentationPassed('toast');
 }
}
window.__VEILWARDS_DEV__={read:()=>state,selection:()=>({ids:selectedCommandableSquads().map(s=>s.id),focus:selected,groups:controlGroups.map(g=>[...g]),roster:[...rosterOrder],armed:armedTacticalMode}),project,select:id=>setSelected(id),draft:localMutationHandler('local-draft',choice=>draftPick(net.slot,choice)),purchase:localMutationHandler('local-shop',purchase=>processShop(net.slot,purchase)),command:(id,a)=>action(id,a),
 difficulty:(wave,playerCount)=>waveDifficulty(wave,playerCount),
 ordinaryCadence:()=>({config:{...ORDINARY_ACTION_CONFIG},armies:state.squads.map(u=>({id:u.id,...ordinaryActionStats(u)}))}),
 upgradeFramework:()=>({catalog:[...upgradeRegistry.values()],levels:state.upgradeLevels,offers:state.upgradeOffers,events:combatLedger().events}),
 p2p:()=>({mode:net.mode,room:net.room,slot:net.slot,members:net.members,hostPeer:net.hostPeer,intent:net.intent,lastNetError:net.lastNetError,recvCount:net.recvCount,packetBytes:net.mode==='host'?net.txBytes:net.rxBytes,lastReceiveAge:net.lastReceive?performance.now()-net.lastReceive:null,rttMs:net.rttMs,moveAckMs:net.moveAckMs,pendingMoves:net.pendingMoves.size}),
 viewerPalette:()=>({mode:BUILD_MODE,localSlot:net.slot,teamColors:ALLY_COLORS,enemyColor:colors.enemy,viewedOwner:(owner)=>({tint:otherAllyColor(owner),robe:teamTint(otherAllyColor(owner)||colors.vanguard,otherAllyColor(owner),!!otherAllyColor(owner))}),plumbobTriangles:plumbob.count/3,glowSprite:!!crystalGlow}), cameraFollow:()=>({active:cameraFollow.active,target:selected,span:cameraRig.span,centering:!!cameraCenter.target}),training:()=>({active:!!state.training,placing:trainingPlacementArmed,enemyAttacks:!!state.trainingEnemyAttacks,squadCount:ownDeployments().length,dummyCount:state.enemies.length}),
 performance:()=>({...frameMetrics.last}),companionAI:()=>({owners:[...state.aiOwners],nextThink:state.aiNextThink,time:state.time,phase:state.phase,mode:net.mode,squads:state.squads.filter(s=>state.aiOwners.includes(s.owner)).map(s=>({id:s.id,alive:s.alive,retired:s.retired,routeLength:s.route?.length||0,aiGoalX:s.aiGoalX,aiGoalZ:s.aiGoalZ,x:s.x,z:s.z}))}),
 runtimeFailure:()=>({fatal:net.frameFatal,last:lastFrameFailure?{...lastFrameFailure}:null,
  exit:lastFrameExitFailure?{...lastFrameExitFailure}:null,issues:frameRecoveryIssues?{...frameRecoveryIssues}:null}),
 renderer:'Three.js r180',threeRevision:THREE.REVISION,scene,rendererInstance:renderer,shadowsEnabled:()=>shadowsEnabled,setShadows:on=>{shadowsEnabled=!!on;updateShadowToggle()},
 receiverPolicy:()=>({selectiveEnabled:selectiveShadowReceiversEnabled,effectiveVariant:activeShadowMeshVariant(),benchmarkOverride:!!benchmarkRun}),
 setReceiverPolicy:on=>setSelectiveReceiverPolicy(on),terrainMode:activeTerrainMode,
 setTerrainBatching:on=>{terrainBatchingEnabled=!!on;},
 figureSilhouetteMode:activeFigureSilhouetteMode,
 setFigureSilhouetteInstancing:on=>{figureSilhouetteInstancingEnabled=!!on;},benchmark:benchmarkDev};
function blockStoppedSessionInput(event){
 if(!net.frameFatal)return;
 event.preventDefault();event.stopImmediatePropagation();
}
for(const type of ['click','input','change','contextmenu','pointerdown','pointerup','wheel'])
 stage.addEventListener(type,blockStoppedSessionInput,{capture:true});
$('frameFailureDialog').oncancel=event=>event.preventDefault();
$('leaveFailedFrame').onclick=exitFrameFailure;
$('reloadFailedFrame').onclick=()=>window.location.reload();
canvas.addEventListener('webglcontextlost',onRendererContextLost);
canvas.addEventListener('webglcontextrestored',onRendererContextRestored);
const bootParams=new URLSearchParams(window.location.search);
const developmentDiagnostics=bootParams.get('benchmark')==='1'||bootParams.get('diagnostics')==='1';
$('startShowcase').onclick=localMutationHandler('local-showcase-start',startVisualShowcase);
reset();lobbyButtons();resize();
syncFullscreenControls();
syncMobileOrientation();
window.addEventListener('resize',invalidatePlayableView);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(invalidatePlayableView).observe(canvas);
if(bootParams.get('focusTrace')==='1'){
 startFocusAttackTrace();
 const button=$('focusTraceExport');button.hidden=false;
 button.onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(focusAttackTraceReport())],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='veilwards-focus-attack-log.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),0);
 };
}
if(bootParams.get('rescueTrace')==='1'||window.location.hash==='#res-01'){
 startRescueTrace();recordRescueTraceContext();
 const button=$('rescueTraceExport');button.hidden=false;
 button.onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(rescueTraceReport())],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='veilwards-rescue-log.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),0);
 };
}
const inviteCode=bootParams.get('room');
if(bootParams.get('benchmark')==='1')benchmarkOpen();
if(BUILD_MODE==='online'&&inviteCode&&/^[A-F0-9]{6}$/i.test(inviteCode)){
 $('roomCode').value=inviteCode.toUpperCase();
 $('mainMenu').hidden=true;$('lobby').hidden=false;
 netLabel('Invitation for room '+inviteCode.toUpperCase()+'. Enter your name and tap Join.');
}
if(BUILD_MODE==='solo'){
 $('startMultiplayer').hidden=true;$('lobbyBtn').hidden=true;$('lobby').hidden=true;
 const brand=document.querySelector('.brand small');if(brand)brand.textContent='SOLO · '+brand.textContent;
 // No menu marketing copy or dynamic replacement. Intermission copy remains untouched.
}
scheduleFrame();
})();
