// Compare simulation and submitted model centers, including both boot matrices.
const tag=process.env.REF||process.argv[2],clocks=[[20],[40],[9,31,27,13,16,24,33,7]];
const summary=[],traces=[];
for(const role of ['vanguard','lancer','archer',...(tag==='P03-C02'?[]:['healer'])]){
 for(const clock of clocks)for(const mode of ['aligned','right','reverse','redirect','brake','ridge','crowd']){
  boot(mode==='ridge');if(role==='healer'){chosenRole=role;resetMiniatures(mode==='ridge')}chooseRole(role);unit=liveRole(role);
  state.enemies=[];
  if(mode!=='crowd')state.squads=[unit];
  if(mode!=='ridge')Object.assign(unit,{x:7,z:5});
  if(mode==='crowd'){const other=state.squads.find(s=>s!==unit);other.x=7;other.z=6}
  clearNavSpatialGrid();
  const rows=[],orders=[],u=unit,mat=new THREE.Matrix4();
  function sample(ms){
   const g=individualVisuals.get(u.id),A=[ms,u.x,u.z,u.heading,u.turnProgress,u.moveVelocity,u.route.length,u.navOccupancyMult];
   const k=state.squads.indexOf(u)*10;
   for(const m of g.members.values()){
    const p=miniatureHistory.get(u.id*8+m.slot);
    A.push(p.yaw,p.x,p.z,p.ground);
    for(const i of [0,1]){
     miniBoots.getMatrixAt(k+m.slot*2+i,mat);
     A.push(mat.elements[12],mat.elements[14]);
    }
   }
   rows.push(A)
  }
  tick(0);sample(0);
  for(let ms=0,i=0;ms<9000;i++){
   const issue=(x,z)=>{const a=x?{type:'move',x,z}:{type:'hold'};
    orders.push({ms,a,ok:miniatureOrder(a),index:rows.length-1,leg:u.route[0]&&{...u.route[0]}})};
   if(!ms){
    if(mode==='right')issue(12,5);
    else if(mode==='reverse')issue(7,1);
    else issue(u.x,11);
   }
   if(mode==='redirect'&&ms===1600)issue(13,7);
   if(mode==='redirect'&&ms===3600)issue(2,7);
   if(mode==='brake'&&ms===1600)issue();
   if(mode==='brake'&&ms===2400)issue(7,2);
   const dt=clock[i%clock.length];ms+=dt;tick(dt/1000);sample(ms);
  }
  for(const o of orders){
   const r=rows[o.index],post=rows.slice(o.index+1);
   const first=(j,threshold=1e-7)=>post.slice(0,(orders.find(n=>n.ms>o.ms)?.index??rows.length)-o.index).find(a=>Math.hypot(a[j]-r[j],a[j+1]-r[j+1])>threshold)?.[0]-o.ms;
   Object.assign(o,{root:first(1),body:first(9),boot:first(12),body01:first(9,.01),
    facing:post.find(a=>a[4]>=.999)?.[0]-o.ms,velocity:post.find(a=>a[5]>0)?.[0]-o.ms});
  }
  const end=rows.at(-1);
  summary.push({role,clock:clock[0],mode,orders,end:end.slice(0,8),paths,seed,owner:u.owner,slot:net.slot,
   profile:marchProfile(u),maxSpeed:effectiveMarchMaxSpeed(u)});
  traces.push([role,clock[0],mode,rows]);
 }
}
fs.writeFileSync('dist/'+tag+'-motion.json',JSON.stringify(summary,null,1));
fs.writeFileSync('dist/'+tag+'-rows.json',JSON.stringify(traces));
for(const r of summary.filter(r=>r.clock===20))console.log(r.role,r.mode,r.orders.map(o=>[o.ok,o.root,o.body,o.boot,o.facing]),r.end.slice(1,3));
