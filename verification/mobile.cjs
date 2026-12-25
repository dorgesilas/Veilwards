const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert/strict');
const file=process.argv[2]||'dist/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_Solo.html';
function expose(){
 window.redraw=()=>{if(performance.now()>toastTimeout)toastEl.classList.remove("show");resize();render()};
 window.survey=()=>{
  const rect=s=>{const n=document.querySelector(s),{x,y,width:w,height:h}=n.getBoundingClientRect();return [x,y,w,h,n.scrollLeft,n.scrollTop,n.scrollWidth,n.scrollHeight].map(Math.round)};
  const p=project(9,terrain(9,9),9),g=pickTile(p);
  return {field:rect('#scene'),fx:rect('#fxLayer'),menu:rect('#reviewMenu'),bar:rect('#bar'),doc:rect('html'),view:[innerWidth,innerHeight],dpr:devicePixelRatio,px:[canvas.width,canvas.height,fxLayer.width,fxLayer.height],ratio:[renderer.getPixelRatio(),playableView.fxRatio],tile:[p.x,p.y,g?.x,g?.z],target:project(10,terrain(10,9),9),play:{...playableView},camera:[cameraRig.x,cameraRig.z,cameraRig.span,cameraRig.yaw],selected,arm:mounted?.armed||false,goal:mounted?.goal,root:mounted?[mounted.x,mounted.z]:null,fixture:mounted?[mounted.pairs,mounted.count,mounted.backup]:null,edge:trainingEdgeEnabled(),contacts:activeCanvasPointers.size,place:trainingPlacementArmed,rotate:rotateDevice.open,fs:!!document.fullscreenElement,lock:landscapeLock,paused:state.paused,units:state.squads.map(s=>[s.x,s.z]),orders:state.squads.map(s=>s.route?.length)};
 };
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 const c=await p.context().newCDPSession(p),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const html=fs.readFileSync(file,'utf8').replace(' requestAnimationFrame(frame);',' if(!window.freeze)requestAnimationFrame(frame);').replace('scheduleFrame();\n})();',()=> '('+expose.toString()+')();window.freeze=true;redraw();scheduleFrame();\n})();');
 await p.route('**/*',r=>r.request().url()==='http://localhost:3000/'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
 await p.goto('http://localhost:3000/',{timeout:180000});await p.waitForFunction(()=>window.survey!==undefined,null,{timeout:60000});
 const sleep=ms=>p.waitForTimeout(ms),get=()=>p.evaluate(()=>survey()),log=async name=>console.log(name,JSON.stringify(await get()));
 const tap=async selector=>{await p.locator(selector).first().tap({timeout:45000});await sleep(240)};
 const shot=async name=>{await sleep(200);await p.evaluate(()=>redraw());await log(name);await p.screenshot({path:'../fix/screens/'+name+'.png'})};
 const touch=(type,...points)=>c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
 const swipe=async(x,y,X,Y,n=8)=>{await touch('Start',[x,y]);for(let i=1;i<=n;i++){await touch('Move',[x+(X-x)*i/n,y+(Y-y)*i/n]);await sleep(38)}await sleep(115);await touch('End');await sleep(350)};
 const size=async(width,height)=>{await p.setViewportSize({width,height});await sleep(500)};
 const run=async s=>eval('(async()=>{'+s+'})()');
 if(process.argv[3]==='repl'){
  const rl=require('readline').createInterface({input:process.stdin});
  console.log('ready');
  for await(const l of rl){if(l==='quit')break;try{await run(l)}catch(e){console.log(e.message.slice(0,650))}console.log('done')}
 }else await run(fs.readFileSync('../fix/verification/'+(process.argv[3]||'cases')+'.js','utf8'));
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
