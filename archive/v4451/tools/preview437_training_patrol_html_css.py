"""Screenshot the real v4.37 HTML/CSS training controls with an explicitly
illustrative 2D patrol depiction. NOT a live WebGL game screenshot."""
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio,re
root=Path(__file__).resolve().parent.parent
html=(root/'dist/index.html').read_text()
html=re.sub(r'<script type="module" src="game3d.mjs"></script>','',html)
script="""() => {
 for(const id of ['mainMenu','lobby','rewardScreen','endOverlay']){
  const el=document.getElementById(id);if(el)el.hidden=true;
 }
 document.getElementById('trainingPanel').hidden=false;
 document.getElementById('trainingControls').hidden=false;
 document.getElementById('trainingFaction').value='enemy';
 document.getElementById('trainingUnit').hidden=true;
 document.getElementById('trainingEnemyType').hidden=false;
 document.getElementById('trainingEnemyType').value='patrol';
 document.getElementById('trainingPlace').textContent='✓ Placing — tap tiles (tap to stop)';
 document.getElementById('trainingPlace').setAttribute('aria-pressed','true');
 document.getElementById('trainingHint').textContent='Patrol Scout follows a straight 6-tile route and turns back indefinitely. Bran can freeze it; banners can slow it.';
 document.getElementById('notice').innerHTML='<strong>TRAINING GROUND · PATROL SCOUT</strong> · Reverses direction at the far endpoint. Enemies do not need their attack AI enabled.';
 const stage=document.getElementById('stage');stage.style.background='#263b4a';
 const canvas=document.getElementById('scene');
 const bounds=stage.getBoundingClientRect();const w=canvas.width=Math.floor(bounds.width),h=canvas.height=Math.floor(bounds.height);
 const c=canvas.getContext('2d');if(!c)return;
 const size=Math.min(w/18,h/11), cx=w*.34,cy=h*.52;
 c.fillStyle='#233844';c.fillRect(0,0,w,h);
 for(let gz=-4;gz<=5;gz++)for(let gx=-7;gx<=6;gx++){
  const x=cx+gx*size,y=cy+gz*size*.78;
  c.fillStyle=(gx+gz)%2?'#3b5967':'#415f6c';c.fillRect(x,y,size-2,size*.78-2);
 }
 const y=cy+.15*size,x0=cx-2.5*size,x1=cx+3.5*size;
 c.strokeStyle='#f6ba66';c.lineWidth=5;c.setLineDash([12,8]);
 c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();c.setLineDash([]);
 for(const [x,label] of [[x0,'START'],[x1,'TURN']]){
  c.fillStyle='#d9c891';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill();
  c.font='bold 11px system-ui';c.fillStyle='#eff3ea';c.textAlign='center';c.fillText(label,x,y+27);
 }
 const sc=cx+.4*size;
 c.save();c.translate(sc,y-11);c.fillStyle='#d6a860';c.strokeStyle='#fff0c6';c.lineWidth=2;
 c.beginPath();c.ellipse(0,24,16,6,0,0,Math.PI*2);c.fill();
 c.fillRect(-11,0,22,26);c.strokeRect(-11,0,22,26);
 c.beginPath();c.arc(0,-11,14,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle='#35424b';c.fillRect(-7,-13,14,5);c.restore();
 c.fillStyle='#fbdfa5';c.textAlign='center';c.font='bold 14px system-ui';c.fillText('PATROL SCOUT',sc,y-43);
 const footer=document.createElement('div');footer.textContent='HTML/CSS PREVIEW · ILLUSTRATIVE PATROL PATH · NOT LIVE WEBGL';
 footer.style.cssText='position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#0d1723ed;border:1px solid #7793a0;border-radius:5px;padding:6px 9px;color:#e2eaf0;font:bold 10px system-ui;z-index:99;white-space:nowrap;pointer-events:none';
 stage.appendChild(footer);
}"""
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for name,dimensions in [('Veilwards_v437_Android_Landscape_Training_Patrol_HTML_CSS_Preview.png',(854,480)),('Veilwards_v437_Desktop_Training_Patrol_HTML_CSS_Preview.png',(1280,720))]:
   page=await browser.new_page(viewport={'width':dimensions[0],'height':dimensions[1]},device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate(script)
   out=root/'reference'/name
   await page.screenshot(path=str(out))
   print(out)
   await page.close()
  await browser.close()
asyncio.run(main())
