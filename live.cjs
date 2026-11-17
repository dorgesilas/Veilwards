const auditBase=process.env.AUDIT_DIR||__dirname;
const exportRoot=process.env.AUDIT_EXPORT||'/workspace/cf2-audit/export';
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const result={kind:'real browser WebRTC attempt',errors:[],peers:[]};try{
 const pages=[];for(let i=0;i<2;i++){const ctx=await b.newContext();const p=await ctx.newPage();p.on('requestfailed',r=>result.errors.push({url:r.url(),error:r.failure()?.errorText}));await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.*.js',r=>r.fulfill({body:fs.readFileSync(auditBase+'/'+r.request().url().split('/').pop()),contentType:'application/javascript'}));await p.goto('http://127.0.0.1:8767/index.html');await p.waitForFunction(()=>window.__VEILWARDS_DEV__);await p.locator('#startMultiplayer').click();pages.push(p);}
 await pages[0].locator('#hostRoom').click();await pages[0].waitForFunction(()=>window.__VEILWARDS_DEV__.p2p().mode==='host'||document.querySelector('#netStatus').textContent.includes('Could not start'),null,{timeout:30000});
 const code=await pages[0].locator('#roomCode').inputValue();await pages[1].locator('#roomCode').fill(code);await pages[1].locator('#joinRoom').click();try{await pages[1].waitForFunction(()=>window.__VEILWARDS_DEV__.p2p().mode==='guest'||document.querySelector('#netStatus').textContent.includes('Could not start'),null,{timeout:30000});}catch(e){result.waitError=e.message;}
 for(const p of pages)result.peers.push(await p.evaluate(()=>({status:document.querySelector('#netStatus').textContent,p2p:window.__VEILWARDS_DEV__.p2p()})));
 result.connected=result.peers[1].p2p.mode==='guest';
}catch(e){result.failure=e.message;}finally{await b.close();fs.writeFileSync(auditBase+'/evidence/live-attempt.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}})();
