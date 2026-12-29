const tag7=process.argv[2],v7=typeof stationSector==='function',film=!!process.env.FILM;
const snap7=film?softwareView():null;
boot();enterRole('healer');unit=liveRole('healer');
const root7=unit,left7=liveRole('vanguard'),right7=liveRole('lancer');
state.enemies=[];clearNavSpatialGrid();
left7.x=6.5;right7.x=9.55;left7.attackPulse=right7.attackPulse=.5;
tick(0);const members7=[...individualVisuals.get(root7.id).arrival.members.values()];
const frames7=[],count7=members7.map(()=>({switches:0,reversals:0})),auth7=[];
let shot7=0;
for(let i=0;i<300;i++){
 if(i<150){
  const side=i%30<15;
  left7.x=8-(side?1.44:2.05);right7.x=8+(side?2.05:1.44);
  if(i%30===0)left7.attackPulse=.32;
  if(i%30===15)right7.attackPulse=.32;
  if(i<8)right7.attackPulse=.32;
 }
 if(i===150)woundRole('vanguard');
 if(i===155)woundRole('lancer','50');
 if(i===220)woundRole('vanguard','50');
 tick(.04);drawMiraLines(state.time,1);
 const row=members7.map((m,j)=>{
  const c=count7[j],id=m.focus?.id;
  if(i<150&&id!=null){
   if(c.id!=null&&c.id!==id)c.switches++;
   const turn=Math.sign(m.heading-c.heading);
   if(turn&&c.turn&&turn!==c.turn)c.reversals++;
   if(turn)c.turn=turn;
   c.id=id;c.heading=m.heading;
  }
  if(v7&&i<150&&m.engagement)throw Error('passive pursuit');
  if(m.cue&&m.focus!==m.cue)throw Error('commit lost');
  return [m.slot,id,m.watch?.id,m.preview?.id,m.fighter?.id,m.engagement?.id,m.cue?.action,m.cue?.id,m.heading,m.raise];
 });
 frames7.push([state.time,left7.hp,right7.hp,row]);
 auth7.push([state.time,seed,paths,left7.hp,right7.hp,state.combatLedger.nextId,root7.heal]);
 if(film&&i%3===2){
  Object.assign(cameraRig,{x:8-MAP_CENTER.x,z:5-(H-1)/2,span:16.6,yaw:.1});resize();
  fs.writeFileSync('dist/'+tag7+'locks'+(shot7++)+'.rgb',snap7().rgb);
 }
}
console.log(count7,miraStats);
if(!film){
 fs.writeFileSync('evidence/P-VIS-03-P03-C07/'+tag7+'-locks.json',JSON.stringify({count7,frames7,stats:miraStats}));
 fs.writeFileSync('dist/'+tag7+'-lockauth.json',JSON.stringify(auth7));
}
if(v7){
 const a=left7,b=right7,s=root7,m=members7.at(-1);
 a.hp=.5*a.maxHp;b.hp=.4*b.maxHp;
 watchFriend(s,m,20,occupationNeighborGrid());if(m.preview!==b)throw Error('ratio');
 b.hp=.5*b.maxHp;watchFriend(s,m,21,occupationNeighborGrid());if(m.preview!==b)throw Error('equal');
 b.z=10;watchFriend(s,m,22,occupationNeighborGrid());if(m.preview!==a)throw Error('outside');
 b.z=5;b.hp=.3*b.maxHp;watchFriend(s,m,23,occupationNeighborGrid());if(m.preview!==b)throw Error('return');
 b.retired=true;watchFriend(s,m,24,occupationNeighborGrid());if(m.preview!==a)throw Error('retirement');
 a.alive=false;watchFriend(s,m,25,occupationNeighborGrid());if(m.watch)throw Error('death');
}
