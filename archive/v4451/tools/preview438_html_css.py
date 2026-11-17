"""Screenshot v4.38 reward UI using production HTML/CSS and illustrative values.
The actual WebGL game is not launched: never label as live gameplay.
"""
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio,re
root=Path(__file__).resolve().parent.parent
html=(root/'dist/index.html').read_text(encoding='utf-8')
html=re.sub(r'<script type="module" src="game3d.mjs"></script>','',html)
script='''() => {
 document.getElementById('mainMenu').hidden=true;
 document.getElementById('rewardScreen').hidden=false;
 document.getElementById('rewardStageLabel').textContent='Wave 3/3 — Select bonus';
 document.getElementById('rewardWallet').textContent='Supplies: 11';
 document.getElementById('rewardProgress').textContent='1/4 commanders finished · P1: Choosing · P2: Done · P3: Choosing · P4: Choosing';
 const cards=document.getElementById('rewardCards');cards.replaceChildren();
 const offers=[
  {name:'Regeneration',unit:'Lone Heroes · between fights',desc:'After 5 seconds without fighting, restore 1% maximum HP every second.',stat:'Single rank · Out-of-combat only',summary:'Current Lone Hero: 3.35 HP/s once active'},
  {name:'Additional Healing',unit:'Mira · Healer Warband',desc:'Heal one more wounded ally per rank at 70% power, up to 3 total targets.',stat:'Rank 0/2 → 1/2 · 2 total targets',summary:'Extra heal: 12 HP basic or 50 HP Focused Mend'},
  {name:'Veterancy Training',unit:'Regiments · Alpha & Bravo',desc:'Add one distinct Secondary target per rank at full current detachment power.',stat:'Rank 1/3 → 2/3 · 3 total targets',summary:'Two extra Secondary hits · 100% surviving power'}
 ];
 offers.forEach((o,i)=>{
  const wrapper=document.createElement('div');wrapper.className='rewardCard'+(i===2?' selected':'');
  const b=document.createElement('button');b.type='button';b.className='rewardSelect';
  const name=document.createElement('strong');name.textContent=o.name;
  const unit=document.createElement('small');unit.textContent=o.unit;
  const desc=document.createElement('small');desc.textContent=o.desc;
  const stat=document.createElement('div');stat.className='rewardStat';stat.textContent=o.stat;
  const summary=document.createElement('small');summary.textContent=o.summary;
  [name,unit,desc,stat,summary].forEach(el=>b.appendChild(el));wrapper.appendChild(b);
  const details=document.createElement('details');details.className='rewardExpanded';details.innerHTML='<summary>Show per-squad details</summary>';wrapper.appendChild(details);
  cards.append(wrapper);
 });
 document.getElementById('rewardConfirm').disabled=false;
 const note=document.createElement('div');note.textContent='HTML/CSS PREVIEW · ILLUSTRATIVE VALUES · NOT LIVE WEBGL';
 note.style.cssText='position:absolute;bottom:7px;left:50%;transform:translateX(-50%);background:#0d1723ec;border:1px solid #7897a5;padding:5px 8px;border-radius:5px;font:600 10px system-ui;color:#d7e7e7;white-space:nowrap;z-index:70;pointer-events:none';
 document.getElementById('stage').appendChild(note);
}'''
async def main():
 (root/'reference').mkdir(exist_ok=True)
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for name,viewport in [
   ('Veilwards_v438_Android_Landscape_Reward_HTML_CSS_Preview.png',(854,480)),
   ('Veilwards_v438_Desktop_Reward_HTML_CSS_Preview.png',(1280,720))]:
   page=await browser.new_page(viewport={'width':viewport[0],'height':viewport[1]},device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate(script)
   out=root/'reference'/name
   await page.screenshot(path=str(out))
   print(out)
   await page.close()
  await browser.close()
asyncio.run(main())
