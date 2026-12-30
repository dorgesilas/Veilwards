"""Playwright offline browser verification for P04-C06 across desktop, portrait, and landscape."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

D = Path('evidence/P-VIS-03-P04-C06-A01')
D.mkdir(exist_ok=True, parents=True)
html = next(Path('dist').glob('*P04-C06*html')).read_text()

with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/google-chrome'),
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    )
    for w, h in [(1024, 768), (390, 844), (844, 390)]:
        p = b.new_page(viewport=dict(width=w, height=h), offline=True, has_touch=w != 1024)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
        p.set_default_timeout(120000)
        p.set_content(html)
        buttons = p.locator('#riderReview button')

        def shot(name):
            p.wait_for_timeout(300)
            p.screenshot(path=D / f'{name}{w}.png')

        def press(el):
            pos = el.bounding_box()
            x, y = pos['x'] + pos['width'] / 2, pos['y'] + pos['height'] / 2
            (p.mouse.click if w == 1024 else p.touchscreen.tap)(x, y)

        buttons.first.wait_for()
        shot('field')
        p.keyboard.press('3')
        press(buttons.nth(1))
        if w == 390:
            shot('alpha')
        if w == 1024:
            press(p.get_by_title('Orbit right', exact=True))
        for i in [2, 5]:
            if i == 5:
                press(buttons.nth(4))
                if w == 844:
                    shot('bravo')
            for n in [2, 1, 0, 3]:
                press(buttons.nth(i))
                assert buttons.nth(i).inner_text().endswith(str(n))
            press(buttons.nth(i + 1))
        press(buttons.first)
        press(buttons.first)
        assert p.locator('#miniLab header nav:first-child button').nth(2).get_attribute('aria-pressed') == 'true'
        for k in '1243':
            p.keyboard.press(k)
        if w != 1024:
            for j in [1, 0, 2, 3, 0]:
                el = p.locator('#miniLab header nav:first-child button').nth(j)
                press(el)
                assert el.get_attribute('aria-pressed') == 'true'
            press(p.get_by_title('Orbit right', exact=True))
        press(p.get_by_role('button', name='RTS', exact=True))
        press(p.get_by_role('button', name='Attack', exact=True))
        box = p.locator('#footControls')
        press(box.locator('summary'))
        shot('tuning')
        sliders = box.locator('input')

        def values():
            return sliders.evaluate_all('(a)=>a.map(x=>Number(x.value))')

        assert values() == [100, 120, 12, 18], values()
        assert box.locator('output').all_text_contents() == ['100%', '1.20 s', '0.12 tile', '0.18 tile']
        p.evaluate("""()=>{window.leaks=[];for(const n of ['pointerdown','pointermove','click','wheel','input'])
         document.querySelector('#miniLab').addEventListener(n,e=>{if(e.target.closest('#footControls'))leaks.push(n)})}""")

        def slide(i, end):
            el = sliders.nth(i)
            pos = el.bounding_box()
            x, y = pos['x'] + (pos['width'] - 2 if end else 2), pos['y'] + pos['height'] / 2
            assert 0 < x < w and 0 < y < h
            if w == 1024:
                p.mouse.click(x, y)
            else:
                p.touchscreen.tap(x, y)
            p.wait_for_timeout(100)

        slide(0, False)
        assert values()[0] == 0, values()
        slide(1, False)
        assert values()[1] == 30, values()
        slide(2, True)
        assert values() == [0, 30, 25, 25], values()
        slide(3, False)
        assert values() == [0, 30, 5, 5], values()
        slide(1, True)
        slide(3, True)
        slide(0, True)
        assert values() == [100, 240, 5, 25], values()
        assert box.locator('output').all_text_contents() == ['100%', '2.40 s', '0.05 tile', '0.25 tile']
        sliders.nth(1).focus()
        p.keyboard.press('ArrowLeft')
        assert values()[1] == 235, values()
        press(box.locator('button'))
        assert values() == [100, 120, 12, 18] and not p.evaluate('leaks'), (values(), p.evaluate('leaks'))
        press(box.locator('summary'))
        press(p.get_by_role('button', name='Stop', exact=True))
        press(p.get_by_role('button', name='March', exact=True))
        assert not errors, errors
        print(w, h, 'OK', flush=True)
        p.close()
    b.close()
