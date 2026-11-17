"""Production HTML/CSS screenshot of fixture general upgrade cards; no WebGL. 2026-11-07."""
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
  const cards=document.getElementById('rewardCards'); cards.innerHTML='';
  const upgrades=[
   {name:'Damage Training',unit:'Lone Heroes · all damage',desc:'Increase all Lone Hero damage by 10% per rank, up to +50%.',stat:'Lv 1/5 → 2/5 · +20% total damage',sum:'1 eligible Lone Hero · +10 estimated base hit damage'},
   {name:'Piercing Strike',unit:'Wren · Archer Warband',desc:'Every fifth Main Attack becomes a piercing shot for 70% combined power.',stat:'5-tile line · full damage to each enemy',sum:'Current Wren · 20 damage per pierced target'},
   {name:'Inspired Strike',unit:'Regiments · Q/E detachments',desc:'Every third Main Attack splashes the center and four adjacent tiles.',stat:'10% → 40% · cardinal splash only',sum:'4 detachments · expandable per-squad damage'}
  ];
  upgrades.forEach((u,i)=>{
   const card=document.createElement('div');card.className='rewardCard'+(i===2?' selected':'');
   const b=document.createElement('button');b.className='rewardSelect';b.type='button';
   const name=document.createElement('strong');name.textContent=u.name;
   const unit=document.createElement('small');unit.textContent=u.unit;
   const desc=document.createElement('small');desc.textContent=u.desc;
   const stats=document.createElement('div');stats.className='rewardStat';stats.textContent=u.stat;
   const sum=document.createElement('small');sum.textContent=u.sum;
   [name,unit,desc,stats,sum].forEach(x=>b.append(x));card.appendChild(b);
   const details=document.createElement('details');details.className='rewardExpanded';
   details.innerHTML='<summary>Show per-squad calculations</summary>';
   card.appendChild(details);cards.appendChild(card);
  });
  document.getElementById('rewardConfirm').disabled=false;
  const sample=document.createElement('div');sample.textContent='PRODUCTION HTML/CSS PREVIEW · ILLUSTRATIVE DATA · 3D GAMEPLAY NOT CAPTURED';
  sample.style.cssText='position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#0d1723e9;border:1px solid #7897a5;padding:5px 8px;border-radius:5px;font:600 10px system-ui;color:#d7e7e7;white-space:nowrap;z-index:70;pointer-events:none';
  document.getElementById('stage').append(sample);
 }'''
async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for filename,viewport in [('Veilwards_v434_Desktop_Reward_HTML_CSS_Preview.png',{'width':1280,'height':720}),('Veilwards_v434_Android_Landscape_Reward_HTML_CSS_Preview.png',{'width':854,'height':480})]:
   page=await browser.new_page(viewport=viewport,device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate(script)
   await page.screenshot(path='/mnt/data/'+filename)
   print(filename)
   await page.close()
  await browser.close()
asyncio.run(main())
