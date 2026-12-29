// Local wall and a separate valid fighter. Deny cosmetic ground only.
boot();enterRole('healer');unit=liveRole('healer');
const band7=unit,patient7=liveRole('vanguard'),fighter7=liveRole('lancer');
patient7.x=band7.x;patient7.z=band7.z+2.99;fighter7.x=band7.x+1.65;
clearNavSpatialGrid();tick(0);woundRole('vanguard','50');
const ground7=occupationGroundOpen,formation7=individualVisuals.get(band7.id).arrival;
let probes7=0;
occupationGroundOpen=(s,x,z,ox,oz)=>{
 if(s===band7&&z>oz){probes7++;return false}
 return ground7(s,x,z,ox,oz);
};
const samples7=[];
for(let i=0;i<150;i++){
 if(i===75)occupationGroundOpen=ground7;
 if(i%30===0)fighter7.attackPulse=.3;
 tick(.04);drawMiraLines(state.time,1);
 const frame=[...formation7.members.values()].map(m=>[m.slot,m.focus?.id,m.engagement?.id,m.cue?.id,m.post,m.off.z]);
 if(i>=16&&i<45)for(const [slot,face,move,cue,post,z] of frame){
  if(face!==fighter7.id||move!==patient7.id||cue!==undefined||post)throw Error('fallback '+slot+' '+i);
 }
 if(i%5===0)samples7.push([i,state.time,frame]);
}
if(!probes7||!miraStats.rises||miraStats.duplicates||miraStats.drops)throw Error('wall');
console.log(JSON.stringify({probes7,samples7,miraStats}));
