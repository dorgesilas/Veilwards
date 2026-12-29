const assert=(v,m)=>{if(!v)throw Error(m)};
boot();render();
for(const i of [0,1,2,3]){
 controls[i].click();
 assert(chosenRole===Object.keys(lanes)[i],'choice');
 tick(.04);render();
}
const p=(id,x)=>({pointerId:id,target:panel,clientX:x,clientY:innerHeight*.5,pointerType:'touch'});
const n=paths,z=cameraRig.span;
panel.onpointerdown(p(1,110));panel.onpointerdown(p(2,220));panel.onpointermove(p(2,310));
panel.onpointerup(p(2,310));panel.onpointerup(p(1,110));
const zoom=cameraRig.span;
assert(n===paths&&zoom<z&&!liveRole('healer').route.length,'pinch');
controls[17].click();tick(.04);controls[10].click();
assert(liveRole('healer').route.length&&miraStats.cues===1,'cast and march');
for(let j=0;j<30;j++){tick(.04);render()}
assert(miraStats.rises===15&&miraStats.falls===15,'release');
controls[12].click();controls[9].click();
assert(liveRole('healer').hp===liveRole('healer').maxHp&&!activeLines.length,'reset');
console.log('simulated pointer handlers',innerWidth,innerHeight,playableView,z,zoom,'zero pinch orders, 15 pairs, reset passed');
