import re,asyncio
from pathlib import Path
from playwright.async_api import async_playwright
root=Path(__file__).resolve().parent.parent
html=(root/'dist/index.html').read_text()
# Render production HTML and CSS without trying to load Three.js/CDN; the sample
# offers shown here are intentionally test fixtures, not live game state.
html=re.sub(r'<script type="module" src="game3d.mjs"></script>', '', html)
html=html.replace('<div class="flowScreen" id="shopScreen" hidden>', '<div class="flowScreen" id="shopScreen">')
html=html.replace('<div class="flowScreen" id="mainMenu">', '<div class="flowScreen" id="mainMenu" hidden>')
async def go():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for filename,viewport in [(str(root/'reference/v432_desktop_three_card_shop_css_preview.png'),{'width':1280,'height':720}),(str(root/'reference/v432_android_landscape_three_card_shop_css_preview.png'),{'width':854,'height':480})]:
   page=await browser.new_page(viewport=viewport,device_scale_factor=1)
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate('''() => {
    document.querySelector('#shopWallet').innerHTML='12 <small>supplies</small>';
    document.querySelector('#shopHint').textContent='Wave 1/3 — Select bonus';
    document.querySelector('#shopStatus').textContent='2 free slots · Each offer can be claimed once per roll.';
    document.querySelector('#shopReady').textContent='Ready';
    const offers=document.querySelector('#shopOffers');offers.innerHTML='';
    [['Bran + Squad','Hero + four soldiers · 1 slot','3 supplies · Select'],['Lone Swordsman · Hero Slot','Promote Lone Hero · +1 slot and skill','3 supplies · Select'],['Spears Regiment','Two five-soldier groups · 1 slot','3 supplies · Select']].forEach(([name,desc,cost]) => {
     const cell=document.createElement('div');cell.className='offerCell';
     const button=document.createElement('button');button.className='offerBtn';button.innerHTML='<b>'+name+'</b><small>'+desc+'</small><span>'+cost+'</span>';cell.appendChild(button);offers.appendChild(cell);
    });
   }''')
   await page.screenshot(path=filename)
   print(filename,await page.locator('#shopOffers').count(),await page.locator('#shopOffers button').count())
   await page.close()
  await browser.close()
asyncio.run(go())
