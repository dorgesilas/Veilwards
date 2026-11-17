"""Render the actual production HTML/CSS with fixture combat cards (NO WebGL)."""
from pathlib import Path
import re,asyncio
from playwright.async_api import async_playwright
root=Path(__file__).resolve().parent.parent
html=(root/'dist/index.html').read_text()
html=re.sub(r'<script type="module" src="game3d.mjs"></script>','',html)
html=html.replace('<div class="flowScreen" id="mainMenu">','<div class="flowScreen" id="mainMenu" hidden>')
script='''() => {
 const perf=document.getElementById('netPerf');perf.hidden=false;
 perf.textContent='HOST · 38 FPS · sim 2.3ms · draw 18.7ms · 945 calls · 180 casters · shadows ON';
 const scene=document.getElementById('scene');scene.style.background='linear-gradient(140deg, #2e4751, #496568 68%, #334b54)';
 const hint=document.createElement('div');hint.textContent='LAYOUT PREVIEW — 3D SCENE NOT RENDERED';
 hint.style.cssText='position:absolute;top:54%;left:50%;transform:translate(-50%,-50%);padding:10px;color:#b7c6c7;font:600 12px system-ui;letter-spacing:.05em;text-align:center;background:#15273195;border-radius:8px;z-index:1';
 scene.insertAdjacentElement('afterend',hint);
 document.querySelector('#waveText').textContent='3 / 3';
 document.querySelector('#scaleText').textContent='4P · 275%';
 document.querySelector('#enemyText').textContent='18 left';
 document.querySelector('#beaconText').textContent='182 / 220';
 document.querySelector('#beaconFill').style.width='83%';
 document.querySelector('#notice').hidden=true;
 const bar=document.getElementById('bar');bar.innerHTML='';
 [['1','Regiment · Spears','Q: 5/5 · E: 5/5'],['2','Regiment · Swords','Q: 5/5 · E: 5/5'],['3','Kael · Lancer','5/5 soldiers'],['4','Lone Hero','2 skills']].forEach(([num,name,sub])=>{
  const c=document.createElement('div');c.className='card';c.innerHTML='<span class="slot">'+num+'</span><div class="cardContent"><div class="faceCol"><div class="face">◇</div></div><div class="rightPart"><div class="name">'+name+'</div><div class="sub">'+sub+'</div><div class="health"><div class="hpbar"><div class="hpfill" style="width:90%"></div></div><span>90%</span></div></div></div>';
  bar.appendChild(c);
 });
 }'''
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-web-security'])
  for filename,viewport in [('Veilwards_v433_Desktop_Performance_HUD_HTML_CSS_Preview.png',{'width':1280,'height':720}),('Veilwards_v433_Android_Landscape_Performance_HUD_HTML_CSS_Preview.png',{'width':854,'height':480})]:
   page=await browser.new_page(viewport=viewport,device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate(script)
   await page.screenshot(path=str(Path('/mnt/data')/filename))
   print('Created fixture preview:',filename)
   await page.close()
  await browser.close()
asyncio.run(main())
