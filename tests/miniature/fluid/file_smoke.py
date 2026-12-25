"""Open the downloaded artifact directly from disk. No hooks, offline Chromium."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,Error
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
                               args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':960,'height':640},offline=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.message))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith(('http:','https:')) else None)
    path=Path(sys.argv[1]).resolve()
    mode='Direct file open'
    try:
        page.goto(path.as_uri(),timeout=90000)
    except Error as exc:
        if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(exc):raise
        print('Direct file navigation blocked by Chromium policy (ERR_BLOCKED_BY_ADMINISTRATOR).')
        mode='set_content from downloaded bytes'
        page.set_content(path.read_text(),timeout=90000)
    page.wait_for_selector('#miniLab')
    print(page.title(),browser.version)
    assert 'P-VIS-03-P02-C04' in page.title()
    for role in ('Vanguard','Spearman'):
        for label in [role,'March','Reverse','Stop','Targets','Attack','Break away','RTS','Reset']:
            page.get_by_role('button',name=label,exact=True).click(timeout=60000)
            if label==role:assert page.locator('#miniLab [aria-pressed=true]').inner_text()==role
        assert not page.locator('dialog[open]').count()
        print(role,'controls passed')
    assert not errors,errors
    browser.close()
    print(mode,'offline, no HTTP requests or browser errors.')
