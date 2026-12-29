(()=>{
 boot();tick(0);
 const get=key=>mountedParts.get(key);
 const snapshot=()=>JSON.stringify([seed,paths,selected,net.slot,state.squads,state.enemies,state.strikes,state.effects,combatLedger().events]);
 const old=snapshot();
 function bounds(key,i){
  const m=new THREE.Matrix4(),mesh=get(key);
  mesh.getMatrixAt(i,m);
  return mesh.geometry.boundingBox.clone().applyMatrix4(m);
 }
 function gap(u,v){return Math.hypot(...[...'xyz'].map(k=>Math.max(0,u.min[k]-v.max[k],v.min[k]-u.max[k])))}
 let tested=0,nearest=Infinity,pole=Infinity,hoof=Infinity;
 for(const a of [[],[2],[0,2],[0,1,2]])for(const b of [[],[2],[0,2],[0,1,2]])
 for(const roles of [0,1,2,3]){
  const figures=[];
  reviewBands.forEach((g,i)=>{
   g.backup=!!(roles&(1<<i));g.slots=i?b:a;
   for(const slot of g.slots)figures.push([g,slot,g.backup&&slot===2]);
  });
  refreshReview();
  const n=figures.length,k=figures.filter(f=>f[2]).length;
  for(const [name,num] of Object.entries({barrel:n,neck:n,hoof:n*4,knight:n-k,archer:k,bow:k,lance:n-k,string:k,rein:n*2})){
   if(get(name).count!==num)throw Error(name);
  }
  let l=0,r=0;
  const boxes=[];
  for(const [i,[g,slot,bow]] of figures.entries()){
   const weapon=bounds(bow?'bow':'lance',bow?r:l),body=bounds(bow?'archer':'knight',bow?r++:l++);
   const neck=bounds('neck',i),base=bounds('barrel',i);
   const [dx,z]=reviewOffsets[slot],x=g.x+dx;
   if(Math.abs((base.min.x+base.max.x)/2+MAP_CENTER.x-x)>1e-5)throw Error('slot');
   // Head envelopes are narrower than either body's full bounds.
   const center=x-MAP_CENTER.x;
   if(weapon.max.x>=center-.80*.114||weapon.intersectsBox(neck))throw Error('head');
   const box=base.union(neck).union(body).union(weapon);
   box.union(bounds('tail',i));
   if(bow)box.union(bounds('string',r-1));
   for(const name of ['rein','mitt'])for(let j=0;j<2;j++)box.union(bounds(name,i*2+j));
   for(let j=0;j<4;j++){
    for(const name of ['arm','thigh','shin'])box.union(bounds(name,i*4+j));
    const h=bounds('hoof',4*i+j);hoof=Math.min(hoof,h.min.y-terrain(x,z));box.union(h);
   }
   for(const peer of boxes)nearest=Math.min(nearest,gap(box,peer));
   for(let j=0;j<get('pennant').count;j++)pole=Math.min(pole,gap(box,bounds('pennant',j)));
   boxes.push(box);
  }
  if(snapshot()!==old)throw Error('authority or random state');
  tested++;
 }
 if(Math.min(hoof,nearest,pole)<=0)throw Error('spacing');
 console.log(JSON.stringify({tested,hoof,nearest,pole,pools:[...mountedParts].map(([name,b])=>[name,b.count,b.instanceMatrix.count,b.geometry.attributes.position.count/3])}));
})();
