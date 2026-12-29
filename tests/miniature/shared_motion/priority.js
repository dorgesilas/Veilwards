// Two genuine combat orders and a lower-ID tie at the real heal scheduler.
boot();enterRole('healer');unit=liveRole('healer');
const h7=unit,A7=liveRole('vanguard'),B7=liveRole('lancer'),ids7=[],events7=[];
const old7=pushCombatEvent;
pushCombatEvent=(...args)=>{events7.push([state.time,...args]);return old7(...args)};
for(const [i,u] of [A7,B7].entries()){
 const a=state.enemies[i];a.x=u.x;a.z=u.z+1;
 clearNavSpatialGrid();enterRole(u.type);attackDummy(a);
}
enterRole('healer');
let tie7,actual7;
for(let i=0;i<245;i++){
 if(i===190){h7.heal=.72;woundRole('lancer')}
 if(i===200)woundRole('vanguard');
 // Equalize incidental regeneration only in the paired tie fixture.
 if(i>=200&&i<208)A7.hp=B7.hp;
 tick(.04);drawMiraLines(state.time,1);
 const group=individualVisuals.get(h7.id).arrival;
 const row=[...group.members.values()].map(m=>[m.slot,m.watch?.id,m.preview?.id,m.focus?.id,m.cue?.id,m.engagement?.id]);
 if(i===206)tie7=row;
 if(!actual7&&i>206&&row.some(r=>r[4]!==undefined))actual7=row;
 ids7.push([state.time,A7.attackPulse,B7.attackPulse,A7.hp,B7.hp,row]);
}
console.log(JSON.stringify({tie7,actual7,events7,ids7}));
