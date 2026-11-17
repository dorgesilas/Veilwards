"""Render production Training Ground HTML/CSS with clearly labeled fixture log entries (no WebGL)."""
from pathlib import Path
from playwright.async_api import async_playwright
import re,asyncio
ROOT=Path(__file__).resolve().parent.parent
html=(ROOT/'dist/index.html').read_text()
html=re.sub(r'<script type="module" src="game3d.mjs"></script>','',html)

JS='''() => {
 document.getElementById('mainMenu').hidden=true;
 const stage=document.getElementById('stage');stage.classList.add('training-active');
 stage.style.background='radial-gradient(ellipse at 43% 40%,#314a59 0%,#20374c 52%,#101e2e 100%)';
 const panel=document.getElementById('trainingPanel');panel.hidden=false;
 const controls=document.getElementById('trainingControls');controls.hidden=false;
 document.getElementById('trainingLog').open=true;
 document.getElementById('trainingUpgrades').open=false;
 document.getElementById('trainingLogStatus').textContent='6 recorded · 6 matching · showing 6 newest (max 240)';
 const root=document.getElementById('trainingEvents');root.replaceChildren();
 const records=[
  ['14.8s · main · attack · #3','source=basic · target=41 · action=82'],
  ['14.8s · main · damage · #3 · 22.0 dmg','source=basic · target=41 · action=82'],
  ['13.2s · secondary · trigger · #8','source=regiment-inspired-strike · target=41'],
  ['13.2s · secondary · damage · #8 · 9.0 dmg','source=regiment-inspired-strike · target=42'],
  ['11.5s · main · attack · #0','source=wren-piercing-strike · target=41'],
  ['11.5s · main · damage · #0 · 20.0 dmg','source=wren-piercing-strike · target=41'],
 ];
 for(const [title,meta] of records){const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent=title;p.textContent=meta;d.append(s,p);root.append(d)}
 root.firstElementChild.open=true;
 const tag=document.createElement('div');tag.textContent='HTML/CSS PREVIEW — SAMPLE EVENTS · NO GAMEPLAY CAPTURE';
 tag.style.cssText='position:absolute;bottom:6px;left:8px;z-index:44;font:700 10px system-ui;color:#deebeb;background:#122a38ed;padding:5px;border:1px solid #648f9e;border-radius:5px';
 stage.appendChild(tag);
 panel.scrollTop=document.getElementById('trainingLog').offsetTop+25;
}'''

async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu'])
  for filename,width,height in [('Veilwards_v435_Desktop_Training_Log_HTML_CSS_Preview.png',1280,720),('Veilwards_v435_Android_Landscape_Training_Log_HTML_CSS_Preview.png',854,480)]:
   page=await browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate(JS)
   await page.screenshot(path=str(ROOT/'reference'/filename),full_page=False)
   await page.close()
  await browser.close()

asyncio.run(main())
