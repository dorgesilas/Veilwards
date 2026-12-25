"""Measure both delivered geometries and capture a synchronized march."""
from pathlib import Path
import json
import browser as lab
from playwright.sync_api import sync_playwright


def measure(html, folder):
    page, js = lab.open_page(html)
    script = Path(__file__).with_suffix('.js').read_text()
    data = {}
    for pose in ['idle', 'march']:
        if pose == 'march':
            js("for(const role of Object.keys(lanes)){chosenRole=role;marchTo(11)};tick(24)")
        js("Object.assign(cameraRig,{x:-.5,z:-.6,yaw:0,span:16.6});checkedFrame()")
        assert js('renderer.getPixelRatio()===1 && cameraRig.span===16.6')
        for role in ['vanguard', 'lancer']:
            result = js(script + f"\nmeasure('{role}')")
            data[role+'-'+pose] = result
            assert len(result['members']) == 5
            if html is lab.slim:
                assert len(result['paint']) == 1
                for member in result['members']:
                    assert all(s['paint'] == result['paint'] for s in member['sleeves'])
        for angle in range(3):
            js(f'cameraRig.yaw={angle}*Math.PI/2;checkedFrame()')
            page.screenshot(path=folder/f'{pose}-{angle}.png')
    page.close()
    return data


with sync_playwright() as pw:
    lab.browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    results = {}
    for name, html in [('before', lab.p02), ('after', lab.slim)]:
        folder = lab.OUT/name
        folder.mkdir(exist_ok=True)
        results[name] = measure(html, folder)
    for key, before in results['before'].items():
        after = results['after'][key]
        for part, scale in [('tunic', .6), ('head', .65), ('boot', .5), ('sleeve', .5), ('weapon', 1)]:
            for i, (x, y) in enumerate(zip(before['parts'][part], after['parts'][part])):
                assert abs(x*(scale if i < 2 else 1)-y) < .000002
        for a, b in zip(before['members'], after['members']):
            assert a['id'] == b['id'] and a['stride'] == b['stride']
            assert a['figure'][2] == b['figure'][2]
            for kind in ['figure', 'equipped']:
                assert all(x > y for x, y in zip(a[kind][:2], b[kind][:2]))
    assert not lab.errors, lab.errors
    (lab.OUT/'dimensions.json').write_text(json.dumps(results, indent=1))
    lab.browser.close()
