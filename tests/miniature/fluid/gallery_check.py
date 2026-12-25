"""Exercise the offline, embedded comparison with keyboard, sliders and selects."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=br.new_page(viewport={'width':1100,'height':900},offline=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.message))
    page.set_content(Path(sys.argv[1]).read_text(),timeout=90000)
    def check():
        page.evaluate("Promise.all(Array.from(document.images,im=>im.decode())).then(()=>true)")
        assert page.evaluate("""Array.from(document.images).every(im=>{
          const r=im.getBoundingClientRect(),p=im.parentElement.getBoundingClientRect();
          return Math.abs(im.naturalWidth/6-p.width*im.naturalWidth/r.width)<.01 &&
            r.top<=p.top && r.bottom>=p.bottom-.1 && r.right>=p.right-.1 && r.left<=p.left+.1;
        })""")
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
    check()
    page.screenshot(path=Path(sys.argv[2]))
    page.keyboard.press('ArrowRight')
    assert page.locator('#clock').inner_text().startswith('Tick 93 ')
    pairs=0
    for name in ('jog','march45','reverse','late','pocket','inside','feint'):
        page.select_option('#kind',name)
        for role in (['vanguard','lancer'] if page.is_enabled('#role') else [None]):
            if role:page.select_option('#role',role)
            for view in ('RTS','detail'):
                page.select_option('#view',view)
                page.locator('#bar').press('Home')
                check()
                page.locator('#bar').press('End')
                check()
                assert page.is_disabled('#next')
                pairs+=1
    page.set_viewport_size({'width':360,'height':740})
    check()
    print('Checked',pairs,'pairs of sheets, both endpoints, keyboard, 360 and 1100 px widths, errors',errors)
    assert not errors
    br.close()
