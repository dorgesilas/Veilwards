const capture=softwareView(2);
boot();enterRole('healer');unit=liveRole('healer');
Object.assign(cameraRig,{x:-1.42,z:-2,span:2.25,yaw:.09});
for(let i=0;i<82;i++){
 if(i===6)controls[17].click();
 if(i===29)controls[18].click();
 if(i===58)miniatureOrder({type:'move',x:8,z:9});
 tick(.04);cameraRig.x=i<31?-1.42:Math.min(-.20,-1.42+(i-31)*.065);cameraRig.z=unit.z-7;
 const frame=capture();
 fs.writeSync(1,frame.rgb);
}
