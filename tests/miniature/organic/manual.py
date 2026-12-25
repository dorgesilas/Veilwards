"""Manual ground and target events through both browser input paths."""
from run import lab,old,current,OUT,sync_playwright
import json

def play(html,touch):
    page,js=lab.open_page(html,(390,844) if touch else (1100,650),touch,script=lab.candidate_probe)
    click=page.touchscreen.tap if touch else page.mouse.click
    out=[]
    def ground(x,z):
        pos=js(f'project({x},.1,{z})')
        before=js('orders.length')
        click(pos['x'],pos['y'])
        assert js('orders.length')==before+1,(x,z,pos)
        out.append(js('snapshot()'))
    for role,x,t in [('vanguard',7,68),('lancer',10,59)]:
        js(f"chosenRole='{role}';resetMiniatures();placeTargets();checkedFrame()")
        ground(x,7)
        js(f'tick({t});checkedFrame()')
        ground(x,3)
        assert js('!liveRole(chosenRole).tacticalOrder?.targetId')
        js(f'tick({89-t if x==7 else 78-t});checkedFrame()')
        frame=js('snapshot()')
        print(touch,role,frame[2+int(x==10)],flush=True)
        assert js('liveRole(chosenRole).moveVelocity>0&&liveRole(chosenRole).hitCount===2')
        out.append(frame)
        js('tick(8);checkedFrame()')
        if html is not old:
            assert js('Array.from(individualVisuals.get(liveRole(chosenRole).id).members.values()).some(m=>m.gesture.swing>.6)')
        js('resetMiniatures();placeTargets();checkedFrame()')
        ground(x,8)
        assert js('liveRole(chosenRole).tacticalOrder.targetId')==1+int(x==10)
    page.close()
    return out

with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    results={}
    for touch in [False,True]:
        a,b=play(old,touch),play(current(),touch)
        assert a==b
        results['touch' if touch else 'mouse']=b
    assert not lab.errors,lab.errors
    lab.browser.close()
(OUT/'manual.json').write_text(json.dumps(results,indent=1))
