from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    for mode,viewport,emulate in [('Desktop',{'width':1280,'height':720},False),('Android_Emulated',{'width':412,'height':915},True)]:
        ctx=browser.new_context(viewport=viewport,is_mobile=emulate,has_touch=emulate,device_scale_factor=1,java_script_enabled=False)
        page=ctx.new_page()
        failures=[]
        page.on('pageerror',lambda e: failures.append(str(e)))
        page.set_content((ROOT/'dist'/'Veilwards_v428_Solo.html').read_text(encoding='utf8'),wait_until='domcontentloaded',timeout=15000)
        page.locator('h1.menuGameTitle').wait_for(timeout=6000)
        path=Path('/mnt/data')/f'Veilwards_v428_{mode}_Menu_Actual_Browser_Screenshot.png'
        page.screenshot(path=str(path),full_page=False)
        print(mode, 'screenshot',path,'title',page.locator('h1.menuGameTitle').inner_text(), 'phase',page.locator('div#mainMenu').is_visible(), 'pageerrors:',failures[:3])
        ctx.close()
    browser.close()
