const fs=require('fs'),{chromium}=require('playwright-core');
function measure(){
 $('trainingClearAll').onclick();$('trainingUnit').value='regiment:knight';trainingPlacementArmed=true;trainingSpawnAt(9,7);trainingPlacementArmed=false;
 render();
 const boxes=[],m=new THREE.Matrix4(),v=new THREE.Vector3();
 for(const style of infantryStyles.values())if(style.frame===infantryFrame){
  for(let i=0;i<style.batches[0].count;i++){
   const box=new THREE.Box3();
   for(const b of style.batches){b.getMatrixAt(i,m);const p=b.geometry.attributes.position;for(let j=0;j<p.count;j++)box.expandByPoint(v.fromBufferAttribute(p,j).applyMatrix4(m))}
   boxes.push([box.min.toArray(),box.max.toArray()]);
  }
 }
 window.data=[boxes,state.squads.map(s=>[s.type,s.x,s.z,s.speed,effectiveMarchMaxSpeed(s),marchProfile(s)])];
}
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await b.newPage({offline:true});p.on('pageerror',e=>console.log(e.message));
const html=fs.readFileSync('../mount/base.html','utf8').replace('scheduleFrame();\n})();','('+measure.toString()+')();\n})();');
await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));await p.goto('http://localhost:3000/');await p.waitForFunction(()=>window.data);console.log(JSON.stringify(await p.evaluate(()=>data)));
}finally{await b.close()}
})();
