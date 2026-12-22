const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await b.newPage({viewport:{width:1250,height:650},offline:true});
p.setDefaultTimeout(180000);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const file=process.argv[2]||'dist/Veilwards_P-VIS-02-P07-P02-P01-C01_Solo.html';
const raw=fs.readFileSync(file,'utf8');
const skipGpu=process.env.VEILWARDS_CAMERA_INPUT_ONLY==='1';
if(skipGpu)console.log('Input test skips GPU submission after normal scene preparation');
const input=skipGpu?raw.replace('const sphereInstances=finishDraw();','const sphereInstances=finishDraw();return;'):raw;
const html=input.replace('scheduleFrame();\n})();',`window.inspectEdge=()=>({
 training:state.training,fullscreen:isFullscreenActive(),enabled:trainingEdgeEnabled(),
 speed:desktopCameraNav.edgePanSpeed,x:cameraRig.x,z:cameraRig.z,
 pointer:{...desktopEdgePointer},reason:desktopEdgePanBlockedReason(),
 saved:JSON.parse(localStorage.getItem(DESKTOP_CAMERA_NAV_KEY))
});scheduleFrame();\n})();`);
await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
await p.goto('http://localhost:3000/');
const read=()=>p.evaluate(()=>inspectEdge());
const wait=async()=>p.waitForFunction(()=>window.inspectEdge?.().training);
await wait();
const first=await read();assert.equal(first.enabled,false);assert.equal(first.fullscreen,false);assert.equal(first.speed,13.5);assert.equal(first.saved,null);
async function edge(active){
 const scene=await p.locator('#scene').boundingBox();
 const x=scene.x+3,y=scene.y+scene.height*.45;
 await p.mouse.move(x+60,y);await p.mouse.move(x,y);
 await p.waitForFunction(()=>inspectEdge().pointer.overCanvas);
 const a=await read();
 if(active)await p.waitForFunction(({x,z})=>Math.hypot(inspectEdge().x-x,inspectEdge().z-z)>.05,a);
 else{
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const b=await read();assert.deepEqual([b.x,b.z],[a.x,a.z]);
 }
 await p.mouse.move(scene.x+scene.width*.5,y);
 console.log('edge',active,'x',a.x,'z',a.z,'result',(await read()).x);
}
await edge(false);
console.log('entering fullscreen');
const toggle=p.locator(".fullscreenQuick");
await toggle.click();
console.log('clicked fullscreen');
await p.waitForFunction(()=>inspectEdge().fullscreen&&inspectEdge().enabled);
console.log('native fullscreen',await p.evaluate(()=>document.fullscreenElement.id));
await edge(true);
await p.evaluate(()=>document.exitFullscreen());
await p.waitForFunction(()=>!inspectEdge().fullscreen&&!inspectEdge().enabled);
await edge(false);
await p.bringToFront();
await p.locator('#scene').evaluate(e=>{e.tabIndex=-1;e.focus()});
const start=await read();
await p.keyboard.down('d');
await p.waitForFunction(x=>Math.abs(inspectEdge().x-x)>.05,start.x);
await p.keyboard.up('d');
console.log('WASD motion checked');
await p.locator('#edgePanToggle').evaluate(e=>{e.checked=true;e.dispatchEvent(new Event('change'))});
assert.equal((await read()).saved.edgePanExplicit,true);
await p.reload();await wait();assert.equal((await read()).enabled,true);console.log('explicit true persisted');
await p.locator('#edgePanToggle').evaluate(e=>{e.checked=false;e.dispatchEvent(new Event('change'))});
await toggle.click();
await p.waitForFunction(()=>inspectEdge().fullscreen);
assert.equal((await read()).enabled,false);
await p.locator('#edgePanAuto').evaluate(e=>e.click());
assert.equal((await read()).enabled,true);
await p.locator('#edgePanSpeed').evaluate(e=>{e.value='18.5';e.dispatchEvent(new Event('input'))});
assert.equal((await read()).saved.edgePanExplicit,false);
await p.evaluate(()=>document.exitFullscreen());
await p.waitForFunction(()=>!inspectEdge().fullscreen&&!inspectEdge().enabled);
assert.equal((await read()).speed,18.5);
await p.evaluate(()=>localStorage.setItem('veilwards.desktopCameraNav.v1',JSON.stringify({edgePanEnabled:true,edgePanSpeed:21})));
await p.reload();await wait();assert.equal((await read()).enabled,false);assert.equal((await read()).speed,21);
await p.evaluate(()=>localStorage.setItem('veilwards.desktopCameraNav.v1',JSON.stringify({edgePanEnabled:false,edgePanSpeed:21})));
await p.reload();await wait();
await toggle.click();await p.waitForFunction(()=>inspectEdge().fullscreen);assert.equal((await read()).enabled,false);
assert.deepEqual(errors,[]);
console.log('PASS fullscreen defaults, detected actual mouse movement, WASD, override, reset, sensitivity and legacy migration');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
