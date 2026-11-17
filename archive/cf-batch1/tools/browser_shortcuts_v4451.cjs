// HEADed Chromium, nine NATIVE tabs in ONE window, real XTest keys. CDP-only
// keyboard dispatch and separate page windows do not prove tab-shortcut behavior.
const {chromium}=require('playwright'),{promisify}=require('node:util'),assert=require('node:assert/strict');
const execFile=promisify(require('node:child_process').execFile);
(async()=>{
 const xdo=process.env.XDOTOOL_PATH||'xdotool';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:false,args:['--no-sandbox']});
 try{
  const context=await browser.newContext(),pages=[await context.newPage()];
  await pages[0].setContent('<title>Veilwards shortcut probe 1</title><h1>Native tab 1</h1>');
  const ids=(await execFile(xdo,['search','--onlyvisible','--class','chromium'])).stdout.trim().split(/\s+/);
  await execFile(xdo,['windowfocus','--sync',ids[0]]);
  for(let i=2;i<=9;i++){
   const opened=context.waitForEvent('page',{timeout:10000});await execFile(xdo,['key','--clearmodifiers','ctrl+t']);
   const page=await opened;await page.goto('about:blank');await page.setContent(`<title>Veilwards shortcut probe ${i}</title><h1>Native tab ${i}</h1>`);pages.push(page);
  }
  const windows=[];
  for(const page of pages){const session=await context.newCDPSession(page);windows.push((await session.send('Browser.getWindowForTarget')).windowId);await session.send('Emulation.setFocusEmulationEnabled',{enabled:false});await session.detach();
   await page.evaluate(()=>{window.keys=[];window.intercept=true;addEventListener('keydown',e=>{if(/^Digit[1-8]$/.test(e.code)&&e.ctrlKey){if(intercept)e.preventDefault();keys.push({code:e.code,ctrl:e.ctrlKey,shift:e.shiftKey,prevented:e.defaultPrevented})}})});
  }
  assert.equal(new Set(windows).size,1,'probe must use a single tab strip');
  const result=[];
  for(const prevent of [false,true])for(const shift of [false,true])for(let number=1;number<=8;number++){
   await pages[8].bringToFront();await pages[8].locator('body').click({position:{x:150,y:150}});
   await pages[8].evaluate(prevent=>{window.keys=[];window.intercept=prevent},prevent);
   await execFile(xdo,['key','--clearmodifiers',`ctrl+${shift?'shift+':''}${number}`]);await pages[8].waitForTimeout(100);
   // Playwright focus emulation can report background documents visible; use the
   // native X11 window title (active tab's title) as the independent UI evidence.
   const activeTitle=(await execFile(xdo,['getwindowname',ids[0]])).stdout.trim();
   const match=activeTitle.match(/Veilwards shortcut probe (\d+)/);assert.ok(match,'native active-tab title: '+activeTitle);
   result.push({preventDefault:prevent,shortcut:`Ctrl+${shift?'Shift+':''}${number}`,activeTab:Number(match[1]),activeTitle,events:await pages[8].evaluate(()=>window.keys)});
  }
  console.log(JSON.stringify({browser:await browser.version(),mode:'headed Chromium; one window, nine native tabs; Xvfb + XTest/xdotool; no desktop shortcut manager',windowCount:new Set(windows).size,results:result},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
