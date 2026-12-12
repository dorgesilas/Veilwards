// Tile units. Right-handed Y up, local +Z faces the viewer, runs extend on X.
// Pure geometry recipes shared by the standalone and the offline glTF exporter.
function fieldKit(){
 const palettes={
  vale:['898a80','aaa99a','72756d','c6b798','725747','926f50','9a5e48','b07957','494841','a58b59','737f80'],
  slate:['808781','aaaa9e','686f6c','bfbba7','604f43','876c52','586e78','73868a','40494a','ad945c','8b7160'],
  heath:['9f907a','b9a88c','807463','cbb78d','69513e','967651','717a61','89906d','4c493e','b28b52','8d6650']
 };
 // Pigment indices are stable. Tint and sunlight are applied by the renderer.
 const [stone,cap,base,plaster,beam,oak,roof,ridge,shade,brass,slate]=palettes.vale.map((_,i)=>i);
 const catalog={},tiers=['low','medium','high'];
 let v,ink,level;
 function part(id,family,rule,ports,build,footprint='solid'){
  const item=catalog[id]={family,rule,ports,footprint,tiers:{}};
  for(level=0;level<3;level++){
   v=[];ink=[];build();
   item.tiers[tiers[level]]={v:new Float32Array(v),ink:new Uint8Array(ink)};
  }
 }
 const run=(length,y=0)=>({left:[-length/2,y,0],right:[length/2,y,0]});
 const stack=h=>({bottom:[0,0,0],top:[0,h,0]});
 function solid(points,faces,color){
  const center=[0,1,2].map(j=>points.reduce((n,p)=>n+p[j],0)/points.length);
  for(const face of faces){
   const [a,b,c]=face.map(i=>points[i]);
   const [x,y,z]=b.map((n,i)=>n-a[i]),[u,w,t]=c.map((n,i)=>n-a[i]);
   const flip=(y*t-z*w)*(a[0]-center[0])+(z*u-x*t)*(a[1]-center[1])+(x*w-y*u)*(a[2]-center[2])<0;
   for(let i=2;i<face.length;i++){
    const l=points[face[i-1]],r=points[face[i]];
    v.push(...a,...(flip?r:l),...(flip?l:r));ink.push(color);
   }
  }
 }
 function loft(a,b,color){
  const n=a.length,k=a.map((_,i)=>i);
  solid([...a,...b],[k,k.map(i=>i+n),...k.map(i=>[i,(i+1)%n,(i+1)%n+n,i+n])],color);
 }
 function block(x,y,z,w,h,d,color,top=1,dx=0,dz=0){
  const ring=(y,s,u,v)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[u+i*w*s/2,y,v+j*d*s/2]);
  loft(ring(y,1,x,z),ring(y+h,top,x+dx,z+dz),color);
 }
 function prism(points,z,d,color){
  loft(...[-1,1].map(sign=>points.map(([x,y])=>[x,y,z+sign*d/2])),color);
 }
 function pane(x,y,z,w,h){
  block(x,y,z,w,h,.042,shade);
  if(level)block(x,y-.032,z,w+.085,.045,.076,oak);
  if(level===2){
   block(x,y,z,.03,h-.006,.058,beam);
   block(x,y+h*.54,z,w-.012,.027,.061,beam);
  }
 }
 function door(x,y,z){
  block(x,y,z,.335,.627,.08,beam);
  if(level){
   block(x,y,z+.031,.258,.544,.045,oak);
   block(x,y+.567,z+.004,.388,.06,.08,beam);
  }
  if(level===2){
   block(x+.074,y+.234,z+.055,.04,.035,.03,brass);
   for(const h of [.11,.41])block(x-.078,y+h,z+.055,.11,.035,.016,beam);
  }
 }
 // Trim owns its outer surface. Terminate underlying courses at its
 // underside, including on the narrow ends seen during camera rotation.
 function masonry(width,height,depth,band=false){
  const top=level?height-.13:height;
  if(band&&level){
   block(0,.16,0,width,.46,depth,stone);
   block(0,.62,0,width,.08,.76,base);
   block(0,.70,0,width,top-.70,depth,stone);
  }else block(0,.16,0,width,top-.16,depth,stone);
  block(0,0,0,width,.16,depth+.075,base);
  if(level)block(0,height-.13,0,width,.13,depth+.068,cap);
  if(level===2)for(const sign of [-1,1])for(const x of [-.27,.16])
   block(x*width,x<0?.29:.62,sign*depth/2,.23,.117,.021,x<0?base:cap);
 }
 part('curtain','walls','Repeat between piers. Crown at y=0.96.',{...run(1),crest:[0,.96,0]},()=>masonry(1,.96,.42));
 part('course','walls','Optional riser under each curtain section.',{...run(1),...stack(.32)},()=>{
  block(0,0,0,1,level ? .23 : .32,level===2 ? .482 : .49,base);if(level)block(0,.23,0,1,.09,.49,stone);
  if(level===2)block(.15,.05,0,.37,.14,.486,stone);
 });
 part('plinth','walls','Under each raised joint. Match course count.',stack(.32),()=>{
  block(0,0,0,.6,.32,.6,base);
 });
 part('merlons','walls','Seat on a wall crest or gate lintel.',{...run(1),...stack(.33)},()=>{
  block(0,0,0,1,.093,.53,cap);
  for(const x of [-.25,.25]){
   block(x,.093,0,.265,level ? .183 : .237,.45,stone);
   if(level)block(x,.276,0,.296,.054,.483,cap);
   if(level===2)block(x,.1,0,.276,.034,.467,base);
  }
 });
 for(const [name,w,h,ports] of [
  ['terminal',.57,1.36,{in:[0,0,0]}],['elbow',.68,1.43,{west:[0,0,0],south:[0,0,0]}],
  ['pier',.62,1.39,{west:[0,0,0],east:[0,0,0],branch:[0,0,0]}]
 ])part(name,'walls','Center over the terminal or intersecting run sockets.',ports,()=>{
  block(0,0,0,w*.82,h-.09,w*.82,stone);
  block(0,0,0,w,.22,w,base);
  block(0,h-.12,0,w,.12,w,cap);
  if(level)block(0,h-.2,0,w*.9,.08,w*.9,base);
  if(level===2)block(0,.22,0,w*.89,.08,w*.89,cap);
 });
 part('breach','walls','Substitute for one curtain without a crest.',run(1),()=>{
  block(0,0,0,1,.28,.51,base);
  prism([[-.5,.28],[-.06,.28],[-.16,.61],[-.5,.92]],0,.42,stone);
  prism([[.03,.28],[.5,.28],[.5,.61],[.24,.54]],0,.42,stone);
  if(level)block(-.39,.81,0,.21,.11,.45,cap);
  if(level===2)block(.32,.49,.02,.18,.11,.41,cap);
 });
 // Tower bodies stack at fixed intervals. Roof and gallery stay at human scale.
 part('tower-foot','towers','Base for both tower families.',stack(1.05),()=>{
  block(0,0,0,1.27,.32,1.27,base,.86);
  block(0,.32,0,1.08,level ? .60 : .73,1.08,stone);
  door(0,.12,.575);block(0,0,.63,.46,.12,.25,base);
  if(level)block(0,.92,0,1.155,.13,1.155,cap);
  if(level===2)for(const x of [-.44,.44])block(x,.32,.54,.155,.57,.048,cap);
 });
 part('tower-floor','towers','Insert between foot and either crown.',stack(.68),()=>{
  block(0,0,0,1.08,.596,1.08,stone);
  block(0,.596,0,1.155,.084,1.155,cap);
  for(const s of [-1,1]){
   block(0,.21,s*.54,.093,.244,.026,shade);
   if(level)block(s*.54,.21,0,.026,.244,.093,shade);
   if(level===2)block(0,.17,s*.54,.2,.04,.052,cap);
  }
 });
 part('stone-crown','towers','Finish a tower with a castellated parapet.',stack(.62),()=>{
  block(0,0,0,1.08,.18,1.08,base,1.24);
  block(0,.18,0,1.38,.17,1.38,cap);
  block(0,.35,0,.98,.018,.98,base);
  for(const x of [-.54,0,.54])for(const z of [-.54,0,.54])if(x||z){
   block(x,.35,z,.282,level ? .207 : .27,.282,stone);
   if(level)block(x,.557,z,.3,.063,.3,cap);
   if(level===2)block(x,.377,z,.291,.036,.291,base);
  }
 });
 part('lookout','towers','Open timber gallery and hipped roof.',stack(1.52),()=>{
  block(0,0,0,1.41,.16,1.41,beam);
  block(0,.16,0,1.31,.227,1.31,oak);
  for(const x of [-.56,.56])for(const z of [-.56,.56])block(x,.38,z,.108,.48,.108,beam);
  if(level)block(0,.354,0,1.38,.055,1.38,beam);
  block(0,.83,0,1.53,.08,1.53,beam);
  const rise=level===2 ? .56 : .61;
  block(0,.91,0,1.55,rise,1.55,roof,1-.855*rise/.61);
  if(level===2)block(0,1.47,0,.28,.05,.28,ridge);
 });
 // Two matched arch spans with invariant spring height. The voussoirs frame
 // real empty space, including in Low. No hidden collision plane.
 for(const width of [1.1,1.55]){
  const r=width/2,w=r+.22;
  part(width===1.1?'arch':'wide-arch','gates','Meet flanking walls at spring piers. Opening '+width,
   {left:[-w,0,0],right:[w,0,0],keystone:[0,1.54,0]},()=>{
    for(const s of [-1,1]){
     block(s*(r+.11),.18,0,.22,level ? .5 : .61,.49,stone);
     block(s*(r+.11),0,0,.22,.18,.59,base);
     if(level)block(s*(r+.11),.68,0,.22,.11,.59,cap);
    }
    const count=[6,10,14][level],p=i=>[r*Math.cos(i*Math.PI/count),.79+.565*Math.sin(i*Math.PI/count)];
    for(let i=0;i<count;i++){
     const a=p(i),b=p(i+1);
     // Keep the arch soffit on the facing alone. The backing begins
     // within the ring and remains below the lintel.
     const back=([x,y])=>level?[x*1.015+.004,.79+(y-.79)*1.03]:[x,y];
     const l=back(a),q=back(b);
     prism([l,q,[q[0],1.48],[l[0],1.48]],0,.49,stone);
     if(level){
      const outer=([x,y])=>[x*(1+.13/r),.79+(y-.79)*1.2];
      prism([a,b,outer(b),outer(a)],0,.545,i%3?cap:stone);
     }
    }
    for(const s of [-1,1])block(s*(r+.11),.79,0,.22,.69,.49,stone);
    block(0,1.48,0,w*2,.06,.59,cap);
   },'portal, open below arch');
 }
 part('gate-flank','gates','Offset center 0.075 outward from an arch end socket, crown at y=1.54.',stack(1.54),()=>{
  masonry(.58,1.54,.7,true);pane(0,.85,.349,.098,.281);
 });
 part('gate-stump','gates','Mirror around a ruined entry.',{base:[0,0,0]},()=>{
  block(0,0,0,.45,.84,.56,stone);
  block(0,0,0,.56,.2,.64,base);
  prism([[-.22,.84],[.22,.84],[.35,1.21],[-.06,1.14]],0,.5,cap);
  if(level)block(.02,.72,0,.48,.118,.61,base);
  if(level===2)block(-.14,.26,.28,.14,.11,.025,cap);
 });
 // One 0.8-tile bay along X. Gables and eaves match across all lengths.
 for(const [key,width] of [['small',1.26],['large',1.76]]){
  const z=width/2,h=width*.392;
  part('bay-'+key,'buildings','Foundation and plaster bay. Match roof size.',{...run(.8),eaves:[0,1,0]},()=>{
   if(level===2){
    block(0,0,0,.8,.088,width+.064,base);
    block(0,.146,0,.8,.088,width+.064,base);
   }else block(0,0,0,.8,.234,width+.07,base);
   block(0,level ? .309 : .234,0,.8,level ? .691 : .766,width,plaster);
   if(level)block(0,.234,0,.8,.075,width+.045,beam);
   if(level===2)block(0,.088,0,.8,.058,width+.07,stone);
  });
  part('roof-'+key,'buildings','Gabled roof on matching bay. Ridge along X.',run(.8),()=>{
   const end=x=>[[x,0,-z*1.14],[x,0,z*1.14],[x,h*1.14,0]];
   loft(end(-.4),end(.4),plaster);
   const slope=(x,s,t0,t1)=>[t0,t1].map(t=>[x,h*(1.14-t),s*z*t]).concat(
    [t1,t0].map(t=>[x,h*(1.14-t)+.088,s*z*t]));
   for(const s of [-1,1]){
    const n=level===2?3:1;
    for(let i=0;i<n;i++)loft(slope(-.4,s,i*1.14/n,(i+1)*1.14/n),slope(.4,s,i*1.14/n,(i+1)*1.14/n),i===2?ridge:roof);
    if(level)block(0,0,s*(z+.032),.79,.068,.07,beam);
   }
   block(0,h*1.14+.038,0,.79,.103,.12,ridge);
  });
 }
 part('post','buildings','Timber corner or seam on the bay grid.',stack(.998),()=>{
  block(0,0,0,.106,.998,.106,beam);
  block(0,0,0,.124,.24,.124,stone);
  if(level===2)block(0,.85,0,.121,.064,.121,oak);
 },'detail');
 part('door','buildings','Center on a bay, outward +Z.',{sill:[0,0,0]},()=>{
  door(0,.13,0);block(0,0,.075,.45,.13,.22,stone);
 },'detail');
 part('window','buildings','Seat on facade at sill height.',{sill:[0,0,0]},()=>{
  pane(0,.04,0,.227,.289);block(0,0,0,.341,.048,.085,beam);
  if(level===2)for(const x of [-.146,.146])block(x,.048,0,.049,.267,.051,oak);
 },'detail');
 part('flue','buildings','Seat in roof near ridge.',stack(.72),()=>{
  block(0,0,0,.202,level ? .59 : .649,.21,stone);block(0,.649,0,.261,level===2 ? .056 : .071,.27,cap);
  if(level)block(0,.59,0,.226,.059,.24,base);
  if(level===2)block(0,.705,0,.146,.015,.15,shade);
 },'detail');
 part('footing','ruins','Repeat on the same 0.8-tile bay grid.',run(.8),()=>{
  block(0,0,0,.8,.183,.26,base);block(-.13,.183,0,.54,level===2 ? .108 : .115,.23,stone);
  if(level)block(.26,.183,0,.21,.064,.2,stone);
  if(level===2)block(-.217,.298-.022,0,.19,.022,.25,cap);
 });
 part('broken-post','ruins','Set on a foundation corner or isolated.',{base:[0,0,0]},()=>{
  block(0,0,0,.57,.22,.57,base);
  prism([[-.18,.22],[.18,.22],[.18,.73],[-.18,1.05]],0,.36,stone);
  if(level)block(0,.25,0,.451,.088,.45,cap);
  if(level===2)block(-.132,.57,0,.13,.16,.369,cap);
 });
 part('fall','ruins','Rotate and cluster below exposed ends.',{base:[0,0,0]},()=>{
  block(-.16,0,.03,.52,.305,.46,stone,.67,.04,-.07);
  block(.21,0,-.1,.36,.209,.41,base,.64,-.06,.018);
  block(.18,0,.226,.26,.161,.21,cap,.74);
  if(level)block(-.034,.191,.075,.244,.103,.23,cap,.75,.04);
  if(level===2)block(-.28,0,.263,.17,.094,.098,stone,.49);
 },'debris');
 for(const wood of [true,false]){
  const mat=wood?oak:stone;
  part(wood?'plank':'span','bridges','Repeat one tile. Install supports at seams.',run(1,.48),()=>{
   block(0,.343,0,1,.073,1.14,wood?beam:base);
   const count=wood?[3,5,7][level]:[1,2,3][level];
   for(let i=0;i<count;i++)block((i+.5)/count-.5,.416,0,1/count-.01,.064,1.14,mat);
   for(const s of [-1,1]){
    if(wood)block(0,.7,s*.54,1,.081,.076,beam);
    else block(0,.48,s*.54,1,.238,.091,cap);
    if(!wood)for(const j of [-1,1])prism([[j*.495,.12],[j*.495,.345],[j*.21,.345]],s*.43,.17,stone);
    if(level===2)block(0,.35,s*.533,.99,.052,.076,wood?oak:cap);
   }
   for(const s of [-1,1])block(s*.455,0,0,.09,.343,1,wood?beam:base);
  },'deck, no traversal');
  part(wood?'timber-bent':'abutment','bridges','At each deck boundary including both ends.',stack(.84),()=>{
   for(const s of [-1,1]){
    block(0,0,s*.54,.15,level ? .76 : .84,.15,wood?beam:stone);
    if(level)block(0,.76,s*.54,.15,.08,.15,wood?oak:cap);
   }
   block(0,.239,0,.18,.104,1.205,mat);
   if(level===2)block(0,.16,0,.16,.079,1.15,wood?beam:base);
  },'support');
  part(wood?'timber-end':'stone-end','bridges','Low end points toward +X. Rotate opposite ramp by pi.',{deck:[-.39,.48,0],ground:[.39,0,0]},()=>{
   prism([[-.39,0],[.39,0],[.39,.044],[-.39,.48]],0,1.14,mat);
   for(const s of [-1,1])prism([[-.385,.43],[.385,0],[.385,.12],[-.385,.55]],s*.54,.092,wood?beam:cap);
   if(level)for(const x of [-.23,0,.23])block(x,.24-.56*x,0,.055,.046,1.04,wood?beam:base);
   if(level===2)block(.338,0,0,.071,.084,1.025,mat);
  },'approach');
 }
 return {palettes,catalog,tiers};
}
