// Staged target positions and a fixed inspection camera in the CPU host only.
(()=>{
 const tag=process.argv[2],view=softwareView(.6);
 const unused=fs.openSync('dist/'+tag+'-still.rgb','w');
 const old=render;
 // Omit enemy meshes and other squads during still exposure only.
 const enemy=drawEnemy,band=drawSquad;
 let isolate=false;
 drawEnemy=(...a)=>{if(!isolate)enemy(...a)};
 drawSquad=(s,...a)=>{if(!isolate||s===unit)band(s,...a)};
 let lift;const previous=submitMiniature;submitMiniature=(s,i,m,...a)=>{if(s===unit&&i===4)lift=m.raise;previous(s,i,m,...a)};
 let framing;
 render=()=>{
  old();ink.length=0;
  if(framing){
   const {x,z,y,yaw}=framing;
   camera.position.set(x+10*Math.sin(yaw),y+3.3,z+10*Math.cos(yaw));
   camera.lookAt(x,y,z);camera.updateMatrixWorld();
  }
 };
 function picture(key,x,z,y,span,yaw,film=false){
  framing={x,z,y,yaw};cameraRig.span=span;resize();
  const data=view().rgb;
  if(film)fs.writeSync(movie,data);else fs.writeFileSync('dist/'+tag+'-'+key+'.rgb',data);
 }
 boot();tick(0);
 for(const [i,a] of [0,-1.57,-.78].entries())
  picture('mount'+i,5.65-MAP_CENTER.x,4.02-(H-1)/2,.37,2.65,a);
 picture('field',8.3-MAP_CENTER.x,4.2-(H-1)/2,.34,7.1,-.15);
 for(const [i,a] of [0,-1.57,-.78].entries()){
  picture('backup'+i,11.48-MAP_CENTER.x,2.45-(H-1)/2,.32,1.22,a);
  picture('solo'+i,5.89-MAP_CENTER.x,3.55-(H-1)/2,.45,1.34,a);
 }
 isolate=true;reviewVisible=false;refreshReview();
 for(const role of ['archer','lancer','vanguard','healer' ]){
  const cross=role==='cross',heal=role==='healer';
  boot();enterRole(cross?'vanguard':role);unit=liveRole(chosenRole);
  const s=unit,e=heal?liveRole('vanguard'):state.enemies[0],f=state.enemies[1];
  state.squads=heal?[s,e]:[s];state.enemies=[];
  Object.assign(e,{x:s.x,z:s.z+(role==='archer'?2:1.22)});
  if(!cross&&!heal){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75')}
  clearNavSpatialGrid();miniatureOrder({type:'hold'});tick(0);
  let n=0;
  for(let i=0;i<(role==='lancer'||role==='vanguard'?75:36);i++){
   if(i===5){
    if(heal)woundRole('vanguard','50');else state.enemies=cross?[e,f]:[e];
    clearNavSpatialGrid();
   }
   if(cross){
    const a=Math.cos((i-5)*.36);
    e.x=s.x-.71*a;f.x=s.x+.84*a;e.z=s.z+.87-.17*a;f.z=s.z+.85+.17*a;clearNavSpatialGrid();
   }
   tick(.04);
   const p=miniatureHistory.get(s.id*8+4);
   if(!p)throw Error(role);
   const size=cross?2.4:1.18;

   if(!cross){
    const beat=captainBeats.get(s);
    const measures=[p.load,p.extend,p.pull,lift];
    console.log(JSON.stringify({role,i,variant:beat?.variant,measures}));
    const frames=role==='archer'?[2,13,17,20]:role==='lancer'?[2,11,17,58,62,68]:role==='vanguard'?[2,7,12,61]:[2,10,15,21];
    if(frames.includes(i)){
     for(const [j,a] of [0,-Math.PI/2,-.8].entries())picture(role+n+'-'+j,p.x,p.z+.105,.365,size,a);
     n++;
    }
   }
  }
 }
})();
