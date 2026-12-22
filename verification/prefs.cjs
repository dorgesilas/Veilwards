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
const input=raw.replace('function render(capture=null){','function render(capture=null){return;');
const html=input.replace('scheduleFrame();\n})();',`window.inspectKeyboard=()=>({reason:desktopKeyboardPanBlockedReason(),keys:[...desktopCameraKeys]});window.inspectEdge=()=>({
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
const toggle=p.locator('.fullscreenQuick');
await p.locator('#scene').evaluate(e=>{e.tabIndex=-1;e.focus()});
await p.keyboard.down('d');
const sample=await p.evaluate(()=>inspectKeyboard());
await p.keyboard.up('d');
assert.deepEqual(sample.keys,['d']);
console.log('windowed native WASD input reached camera keys',sample.reason);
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
console.log('PASS override, reset, sensitivity and legacy migration with actual fullscreen events');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
