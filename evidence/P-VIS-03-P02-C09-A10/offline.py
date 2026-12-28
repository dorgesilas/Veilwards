"""Load the shipped bytes via set_content without instrumentation or a network."""
from replay import *
file=next(Path('artifacts/P-VIS-03-P02-C09-A10').glob('*.html'))
errors=[]
with sync_playwright() as pw:
    b=launch(pw)
    p=b.new_page(viewport={'width':960,'height':640},offline=True)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('request',lambda req: errors.append(req.url) if req.url.startswith('http') else None)
    p.set_content(file.read_text(),timeout=90000)
    p.wait_for_selector('#miniLab',timeout=30000)
    for role,key in [('Spearman','2'),('Vanguard','1')]:
        p.keyboard.press(key)
        assert p.locator('#miniLab').get_by_role('button',name=role,exact=True).get_attribute('aria-pressed')=='true'
        p.locator('#miniLab').get_by_role('button',name='Attack',exact=True).click()
    p.wait_for_timeout(500)
    print(file.name,b.version,p.title(),errors)
    assert not errors
    b.close()
