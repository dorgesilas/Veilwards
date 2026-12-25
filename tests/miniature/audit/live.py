"""Unmodified release artifact, real-time loop and physical pointer event interface."""
from common import *
import time,subprocess,tempfile
with browser() as br,tempfile.TemporaryDirectory() as tmp:
    size=(960,640)
    p,js=lab.open_page(html,size,script=lab.candidate_probe)
    frame=js('checkedFrame()')
    assert len(frame['models'])==10 and frame['banners']==[0,1]
    print('calibration',frame['state'],frame['banners'],js('cameraRig'))
    coords={x:{z:js(f'project({x},.1,{z})') for z in [3,5,6,7,8,10]} for x in [7,10]}
    print(coords)
    p.close()
    p=br.new_page(viewport=dict(zip(['width','height'],size)),offline=True)
    p.on('pageerror',lambda e:lab.errors.append(str(e)))
    p.set_content(html,timeout=90000)
    p.wait_for_selector('#miniLab')
    p.screenshot(path=out/'live-setup.png')
    for x,role in [(7,'Vanguard'),(10,'Spearman')]:
        def press(name):
            p.get_by_role('button',name=name,exact=True).click(timeout=60000)
        press('Reset');press(role);press('Targets')
        assert p.locator('#miniLab [aria-pressed=true]').inner_text()==role
        t=time.monotonic()
        images=[]
        for z,n in [(7,9),(6,4),(7,5),(6,4),(7,5),(3,6),(10,5),(3,4)]:
            q=coords[x][z]
            p.mouse.click(q['x'],q['y'])
            print(role,'pointer',x,z,round(time.monotonic()-t,3),flush=True)
            for i in range(n):
                path=Path(tmp)/f'f{len(images)}.png'
                p.wait_for_timeout(125)
                p.screenshot(path=path,clip=dict(x=300,y=180,width=360,height=284))
                images.extend(['-label',f'z={z}  wall +{time.monotonic()-t:.2f}s',str(path)])
        assert not p.locator('dialog[open]').count()
        subprocess.run(['montage','-background','#18212c','-fill','white','-font','DejaVu-Sans','-pointsize','15',*images,'-tile','6x7','-geometry','+2+3',str(out/f'live-{role}.png')],check=True)
    p.close()
