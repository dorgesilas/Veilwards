const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert/strict');
function probe(){
 window.info=()=>({camera:[cameraRig.x,cameraRig.z,cameraRig.yaw,cameraRig.span],selected,orders:state.squads.map(s=>s.route?.length),active:activeCanvasPointers.size,view:canvas.getBoundingClientRect().toJSON(),target:project(10,0,9),goal:mounted?.goal,arm:mounted?.armed,edge:trainingEdgeEnabled()});
 render()
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const runs=[];
 for(const file of ['../fix/base.html',process.argv[2]]){
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true}),rows=[];
 const html=fs.readFileSync(file,'utf8').replace('scheduleFrame();\n})();',()=> '('+probe.toString()+')();\n})();');
 await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
 await p.goto('http://localhost:3000/',{timeout:180000});await p.waitForFunction(()=>!!window.info,null,{timeout:90000});
 async function read(){const s=await p.evaluate(()=>info());rows.push(s);assert.equal(s.active,0);return s}
 const start=await read();assert(!start.edge);
 await p.locator('#bar .cardSelect').first().click();assert.notEqual((await read()).selected,-1);
 await p.mouse.move(400,361);await p.mouse.down({button:'middle'});await p.mouse.move(470,432,{steps:5});await p.mouse.up({button:'middle'});assert.notDeepEqual(start.camera,(await read()).camera);
 await p.keyboard.down('Shift');await p.mouse.click(531,334,{button:'right'});await p.keyboard.up('Shift');await read();
 await p.mouse.move(302,202);await p.mouse.down();await p.mouse.move(668,378,{steps:5});await p.mouse.up();await read();
 await p.click('#rideStart');await p.click('[data-ride=order]');const a=await read();assert(a.arm);await p.mouse.click(a.target.x,a.target.y);assert.deepEqual((await read()).goal,{x:1,z:2});
 await p.click('[data-ride=exit]');await read();
 console.log(file,JSON.stringify(rows));runs.push(rows);await p.close();
 }
 assert.deepEqual(runs[0],runs[1]);console.log('PASS desktop differential');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
