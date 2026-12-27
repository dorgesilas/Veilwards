"""Uninstrumented offline file load, Training controls and repeated ground picks."""
from replay import *
with browser() as br:
    file=Path(sys.argv[1]).resolve()
    assert file.read_text()==new
    size=(960,640)
    p,js=lab.open_page(new,size,script=lab.candidate_probe)
    frame=js('checkedFrame()')
    assert len(frame['models'])==10 and frame['banners']==[0,1]
    coords={(x,z):js(f'project({x},.1,{z})') for x in (7,10) for z in (3,6,7,10)}
    p.close()
    p=br.new_page(viewport=dict(zip(['width','height'],size)),offline=True)
    p.on('pageerror',lambda e:lab.errors.append(str(e)))
    p.on('request',lambda r:lab.errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(file.as_uri(),timeout=90000)
    p.wait_for_selector('#miniLab')
    print(p.title(),hashlib.sha256(file.read_bytes()).hexdigest(),file.stat().st_size)
    assert 'P-VIS-03-P02-C04' in p.title()
    def press(label):
        p.get_by_role('button',name=label,exact=True).click(timeout=60000)
    for x,role in [(7,'Vanguard'),(10,'Spearman')]:
        for name in ('Reset',role,'Targets'):press(name)
        assert p.locator('#miniLab [aria-pressed=true]').inner_text()==role
        for z in [7,6,7,6,7,3,10,3]:
            q=coords[x,z]
            p.mouse.click(q['x'],q['y'])
            p.wait_for_timeout(450 if z!=7 else 800)
            print(role,x,z,flush=True)
        p.screenshot(path=out/(role+'-file.png'))
        for name in ('Attack','Break away','March','Reverse','Stop','Reset + ridge','Reset'):press(name)
        assert not p.locator('dialog[open]').count()
    p.close()
    print('PASS file controls')
