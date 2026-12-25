"""Smoke the downloaded, uninstrumented slim HTML with networking offline."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
                               args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=960,height=600),offline=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.message))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(Path(sys.argv[1]).resolve().as_uri(),timeout=90000)
    page.wait_for_selector('#miniLab')
    assert 'P-VIS-03-P02-C01' in page.title()
    page.mouse.click(435,355)
    for label in ['Spearman','Targets','Attack','Vanguard','March','Reverse','Stop','Reset + ridge','Reset']:
        page.get_by_role('button',name=label,exact=True).click(timeout=60000)
        if label in ('Spearman','Vanguard'):
            assert page.locator('#miniLab [aria-pressed=true]').inner_text()==label
    page.wait_for_timeout(600)
    assert not errors and not page.locator('dialog[open]').count(),errors
    print(page.title(),'offline smoke passed')
    browser.close()
