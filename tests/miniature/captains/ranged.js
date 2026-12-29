(()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const original=occupationGroundOpen,shot=launchStreak;
 let emitted=[];
 launchStreak=(p,b,...a)=>{
  const id=[p.id,b.shot.at];
  check(!emitted.some(v=>v[0]===p.id&&v[1]===b.shot.at),'duplicate');
  emitted.push(id);shot(p,b,...a);
 };
 for(const mode of ['wall','edge','self','moving','full','compete','bow-wall','bow-edge']){
  const bow=mode.startsWith('bow');
  boot();enterRole(bow?'archer':'healer');unit=liveRole(chosenRole);
  const s=unit,a=bow?state.enemies[0]:liveRole('vanguard');
  if(!bow)state.enemies=[];
  const d=mode.includes('wall')?s.range-.01:mode.includes('edge')?.8*s.range:1;
  Object.assign(a,{x:s.x,z:s.z+d});clearNavSpatialGrid();miniatureOrder({type:'hold'});tick(0);
  if(mode.includes('wall'))occupationGroundOpen=(u,x,z,ox,oz)=>u===s&&z>oz?false:original(u,x,z,ox,oz);
  if(!bow){
   if(mode==='self')controls[22].click();
   else if(mode==='full')a.hp-=1;
   else woundRole('vanguard','50');
   if(mode==='compete')woundRole('lancer','75');
  }
  let low=0,high=0,casts=0;const seen=new Set(),moves=[];
  emitted=[];
  for(let j=0;j<72;j++){
   if(mode==='moving'&&j===4)marchTo(7);
   tick(.02);
   const p=miniatureHistory.get(s.id*8+4);
   if(individualVisuals.get(s.id).captain?.cue)casts++;
   low=Math.min(low,p.rise??0);high=Math.max(high,p.rise??0);
   for(const l of activeLines)if(l.slot===4&&l.at===state.time&&!l.falling){
    check(!seen.has(l.index),'duplicate line');seen.add(l.index);
    moves.push([l.index,l.at,s.z,l.tx,l.tz]);
   }
   drawMiraLines(state.time,1);
  }
  const events=combatLedger().events.filter(e=>e.event==='heal');
  console.log(JSON.stringify({mode,emitted,events,moves,casts,low,high,miraStats}));
  if(mode.includes('wall'))check(!casts&&!seen.size&&!emitted.some(e=>e[0]%8===4),'captain suppression');
  else if(bow)check(emitted.some(e=>e[0]%8===4),'bow edge');
  else{
   check(casts&&seen.size===3&&low<0&&high>0,'eligible cast');
   if(mode==='full')check(a.hp===a.maxHp,'completion');
   if(mode==='self')check(!s.soldiers&&miraStats.falls===3,'self');
   if(mode==='compete')check(events[0].targetId===liveRole('lancer').id,'ratio');
  }
  occupationGroundOpen=original;
 }
})();
