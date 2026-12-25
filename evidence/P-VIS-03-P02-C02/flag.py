"""Fixed camera disengagement, with the entire flag in view."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
sys.path.insert(0,str(Path('tests/miniature/slim').resolve()))
import browser as lab
with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for name,html in [('slim',lab.slim),('parity',next(Path('dist').glob('*Animation_Parity*')).read_text())]:
        page,js=lab.open_page(html,(700,500),script=lab.candidate_probe)
        js("Object.assign(cameraRig,{x:-2,z:-.9,yaw:-1.3,span:3.7});checkedFrame();attackLane();tick(50);checkedFrame()")
        for i,n in enumerate([0,2,2,4,6]):
            js(f'tick({n});checkedFrame()')
            page.screenshot(path=Path(__file__).parent/name/f'flag{i}.png')
            if not i:js('marchTo(3)')
        page.close()
    assert not lab.errors,lab.errors
    lab.browser.close()
