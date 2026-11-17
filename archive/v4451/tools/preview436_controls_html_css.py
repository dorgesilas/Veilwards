"""v4.36: Screenshot production HTML/CSS with illustrative battlefield-control reward cards.
Never label these as live WebGL screenshots. Uses only the built game template.
"""
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio,re
root=Path(__file__).resolve().parent.parent
html=(root/'dist/index.html').read_text()
html=re.sub(r'<script type="module" src="game3d.mjs"></script>','',html)
script='''() => {
 document.getElementById('mainMenu').hidden=true;
 document.getElementById('rewardScreen').hidden=false;
 document.getElementById('rewardStageLabel').textContent='Wave 3/3 — Select bonus';
 document.getElementById('rewardWallet').textContent='Supplies: 11';
 document.getElementById('rewardProgress').textContent='1/4 commanders finished · P1: Choosing · P2: Done · P3: Choosing · P4: Choosing';
 const cards=document.getElementById('rewardCards');cards.replaceChildren();
 const offers=[
  {name:'Movement Training',type:'Lone Heroes · walking',desc:'Normal marching speed +10%. Attacks, skills and dash movement stay unchanged.',stat:'Rank 0/1 → 1/1',summary:'Current Lone Hero: 2.27 → 2.50 tiles/s'},
  {name:'Blocking Presence',type:'Bran · Vanguard Warband',desc:'Lock the first 3 enemies entering a 3-tile radius. They can still attack.',stat:'Up to 3 enemies · 3-tile radius',summary:'Bran: 0/3 enemies currently locked'},
  {name:'Intimidating Banner',type:'Melee Regiments · Q and E',desc:'Nearby enemies move at half speed. Overlapping banners never stack.',stat:'2-tile radius · 50% movement',summary:'Two detachments eligible · no attack speed change'}
 ];
 offers.forEach((o,i)=>{
  const wrapper=document.createElement('div');wrapper.className='rewardCard'+(i===1?' selected':'');
  const b=document.createElement('button');b.type='button';b.className='rewardSelect';
  const name=document.createElement('strong');name.textContent=o.name;
  const unit=document.createElement('small');unit.textContent=o.type;
  const desc=document.createElement('small');desc.textContent=o.desc;
  const stat=document.createElement('div');stat.className='rewardStat';stat.textContent=o.stat;
  const summary=document.createElement('small');summary.textContent=o.summary;
  [name,unit,desc,stat,summary].forEach(el=>b.appendChild(el));wrapper.appendChild(b);
  const details=document.createElement('details');details.className='rewardExpanded';details.innerHTML='<summary>Show per-squad details</summary>';wrapper.appendChild(details);
  cards.append(wrapper);
 });
 document.getElementById('rewardConfirm').disabled=false;
 const note=document.createElement('div');note.textContent='HTML/CSS PREVIEW · SAMPLE VALUES · NOT A LIVE GAMEPLAY SCREENSHOT';
 note.style.cssText='position:absolute;bottom:7px;left:50%;transform:translateX(-50%);background:#0d1723ec;border:1px solid #7897a5;padding:5px 8px;border-radius:5px;font:600 10px system-ui;color:#d7e7e7;white-space:nowrap;z-index:70;pointer-events:none';
 document.getElementById('stage').appendChild(note);
}'''
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for name,dimensions in [
   ('Veilwards_v436_Android_Landscape_Reward_HTML_CSS_Preview.png',(854,480)),
   ('Veilwards_v436_Desktop_Reward_HTML_CSS_Preview.png',(1280,720))]:
   page=await browser.new_page(viewport={'width':dimensions[0],'height':dimensions[1]},device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate(script)
   await page.screenshot(path=str(root/'reference'/name))
   print(root/'reference'/name)
   await page.close()
  await browser.close()
asyncio.run(main())
