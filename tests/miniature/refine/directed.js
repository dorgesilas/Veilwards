(()=>{
 const test=(condition,msg)=>{if(!condition)throw Error(msg);console.log(msg)};
 boot();enterRole('vanguard');
 const s=unit=liveRole('vanguard'),e=state.enemies[0];
 state.squads=[s];state.enemies=[e];Object.assign(e,{x:7,z:6.4});clearNavSpatialGrid();
 miniatureOrder({type:'hold'});tick(.04);
 const base=individualVisuals.get(s.id).members.get(0);
 const m=(slot,x,z)=>({slot,off:{x,z},profile:base.profile,gesture:{swing:0},
  foot:{phase:'free',focus:e,owner:s,sequence:1,key:17}});
 const g={members:new Map()},cells=()=>occupationNeighborGrid();
 const make=(positions)=>{g.members.clear();return positions.map(([x,z],i)=>{
  const a=m(i,x,z);g.members.set(i,a);return a;
 })};
 const plan=(a,d=.21,t=1,u=1,v=0)=>planFoot(s,g,{u,v,links:[{},{},{}]},a,e,t,d,cells());
 const run=(a,t=1)=>{for(let j=0;j<40&&a.foot.active;j++)walkLinks(s,g,a.foot.chain,t+=.025,.025,cells);return t};
 for(const n of [1,2,3,4]){
  const row=make([[-.74,0],[-.24,0],[.26,0],[.76,0]].slice(0,n));
  const why=plan(row[0]);
  if(n===4){test(why==='fourth'&&row.every(a=>!a.foot.active&&!a.foot.placed&&!a.foot.until),'blocked fourth leaves no state');continue}
  test(why==='start'&&row[0].foot.chain.n===n,'size '+n);
  if(n===3)row[1].profile={step:1.1};
  const t=run(row[0]);
  console.log('travel',row.map(a=>a.foot.covered));
  test(row.every((a,i)=>!a.foot.active&&a.foot.placed&&a.foot.covered>0&&(!i||a.foot.covered<row[i-1].foot.covered)),'retained diminishing '+n);
  if(n===2){
   const b=row[1];
   test(passiveReason(b,t+.499)==='cooldown'&&!passiveReason(b,t+.5),'cooldown 499 / 500 ms');
   test(chooseFoot(s,g,b,b.foot,e,cells,t+.1)==='start','voluntary during cooldown');
  }
 }
 let [a,b]=make([[-.42,0],[.08,0]]);
 b.foot.phase='plant';
 test(plan(a)==='attack'&&!b.foot.until,'planted wind-up');
 b.foot.phase='recover';
 test(plan(a)==='start','yield during recovery');
 test(chooseFoot(s,g,b,b.foot,e,cells,1)==='busy','contested participant');
 walkLinks(s,g,a.foot.chain,1.04,.04,cells);
 const x=footX(a),y=footX(b);
 b.foot.phase='plant';walkLinks(s,g,a.foot.chain,1.08,.04,cells);
 test(!a.foot.active&&footX(a)===x&&footX(b)===y&&b.foot.until===1.58,'plant both and cool partial');
 [a,b]=make([[-.42,0],[.08,0]]);
 plan(a);b.foot.phase='plant';walkLinks(s,g,a.foot.chain,1.04,.04,cells);
 test(!a.foot.placed&&!b.foot.until&&!b.foot.active,'zero travel cancellation');
 [a,b]=make([[-.42,0],[.08,0]]);
 plan(a);walkLinks(s,g,a.foot.chain,1.04,.04,cells);
 const keep=footX(a);
 g.members.set(1,m(1,.08,0));walkLinks(s,g,a.foot.chain,1.08,.04,cells);
 test(!a.foot.active&&footX(a)===keep&&!g.members.get(1).foot.until,'replacement unwinds links');
 [a]=make([[.76,0]]);
 test(plan(a)==='sector'&&!a.foot.placed,'individual edge');
 [a,b]=make([[-.5,0],[.4,0]]);
 b.landing=true;b.landX=-.25;b.landZ=0;
 test(plan(a)==='claim','landing claim');
 [a,b]=make([[-.5,0],[.1,0]]);
 b.foot.phase='plant';b.gesture.swing=.9;
 test(plan(a)==='attack','swept lunge reserve');
 [a,b]=make([[-.32,0],[0,-.35]]);
 a.bow={};b.bow={};e.z=5.78;
 test(plan(a,.5)==='start'&&plan(b,.5,1,0,1)==='reserved','crossing chords separated endpoints');
 e.z=6.4;
 let [j,k,l,h]=make([[-.45,-.33],[.05,-.33],[-.45,.33],[.05,.33]]);
 test(plan(j)==='start'&&plan(l)==='start'&&k.foot.active&&h.foot.active,'disjoint parallel chains');
 for(let i=0;i<14;i++)for(const u of [j,l])if(u.foot.active)walkLinks(s,g,u.foot.chain,1+(i+1)*.025,.025,cells);
 test([j,k,l,h].every(a=>a.foot.covered>0&&!a.foot.active),'both chains finish');
 for(const type of ['vanguard','lancer']){
  [a]=make([[-.48,0]]);
  const peer=m(0,-.6,0),other={...s,id:100,type,x:s.x+.8};
  state.squads.push(other);individualVisuals.set(other.id,{members:new Map([[0,peer]])});
  const before=JSON.stringify([peer,other]);
  test(plan(a,.4)==='unit'&&before===JSON.stringify([peer,other]),'foreign '+type+' unchanged');
  state.squads.pop();individualVisuals.delete(other.id);
 }
 [a,b]=make([[-.5,0],[.8,0]]);
 test(plan(a)==='start','midstep setup');
 walkLinks(s,g,a.foot.chain,1.025,.025,cells);
 const old=footX(a);b.off.x=-.05;
 walkLinks(s,g,a.foot.chain,1.05,.025,cells);
 test(!a.foot.active&&footX(a)===old,'new blocker');
 [a]=make([[-.49,0]]);s.x=e.x=0;
 test(plan(a)==='ground','impassable tile');s.x=e.x=7;
 const saved=seed;
 for(const role of ['vanguard','lancer','archer']){
  a.type=role;a.bow=role==='archer';const counts=[0,0,0,0];
  for(let i=1;i<=32768;i++)counts[footDraw(a,footHash(footKey(s,a,i)^Math.imul(1,0x9e3779b1)))]++;
  console.log(role,counts);
  const expected=a.bow?[.45,.45,.10,0]:[.35,.35,.10,.20];
  test(seed===saved&&counts.every((v,i)=>expected[i]?Math.abs(v/32768-expected[i])<.01:!v),'selection '+role);
 }
})();
(()=>{ const require=(v,x)=>{if(!v)throw Error(x)};
 boot();enterRole('healer');unit=liveRole('healer');woundRole('vanguard','50');
 for(let i=0;i<100;i++)tick(.04);
 const g=individualVisuals.get(unit.id);
 require(![...g.members.values()].some(m=>m.foot)&&!state.enemies.some(m=>m.foot),'excluded');
 console.log(JSON.stringify({support:g.members.size,enemies:state.enemies.length,steps:0}));
 boot();enterRole('vanguard');unit=liveRole('vanguard');const [a]=state.enemies;
 Object.assign(a,{x:7,z:6});state.enemies=[a];clearNavSpatialGrid();tick(.04);
 const group=individualVisuals.get(unit.id),old=new Map(group.members);
 selectTrainingDamageTarget('ally',unit.id);applyTrainingDamage('75');tick(.04);
 require(group.members.size===1,'remove');
 recoverAllyHP(unit,unit.maxHp);tick(.04);
 require(group.members.size===5,'regrow');
 for(const m of group.members.values())if(!m.captain)require(m!==old.get(m.slot)&&!m.foot?.placed,'reuse');
 unit.alive=false;tick(.04);require(!individualVisuals.has(unit.id),'death');
 console.log(JSON.stringify({removed:4,replacements:4,death:'cleared'}));
})();
(()=>{
 boot();enterRole('archer');const s=unit=liveRole('archer');
 state.squads=[s];const [a,b]=state.enemies;state.enemies=[a,b];
 Object.assign(a,{x:s.x-.72,z:s.z+2});Object.assign(b,{x:s.x+.76,z:s.z+2});
 clearNavSpatialGrid();miniatureOrder({type:'hold'});
 let prior=0,after=0,p=null;
 const old=chooseFoot;
 chooseFoot=(...args)=>{
  const r=old(...args);
  if(r==='start'){
   if(!tuning.chance)throw Error('zero');
   if(p)after++;else prior++;
  }
  return r;
 };
 for(let i=0;i<160;i++){
  tick(.025);
  if(!p){
   const m=[...individualVisuals.get(s.id).members.values()].find(m=>m.foot.active);
   if(!m)continue;
   const f=m.foot;
   p={f,tx:f.tx,tz:f.tz,speed:f.chain.speed,at:state.time};
   Object.assign(tuning,{chance:0,speed:10,min:40,max:50});
  }
  if(p.f.active&&(p.tx!==p.f.tx||p.tz!==p.f.tz||p.speed!==p.f.chain.speed))throw Error('retuned in flight');
 }
 if(!prior||after||!p.f.covered)throw Error('live edit');
 console.log('live edit kept accepted trajectory',p.at,p.f.covered,prior,after);
 Object.assign(tuning,footDefaults);
 for(let i=0;i<100;i++)tick(.025);
 if(!after)throw Error('reset');
 console.log('new starts after reset',after);
})();
