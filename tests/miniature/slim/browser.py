"""Run from repo root with the slim build and the accepted C02 reference in dist/."""
import hashlib
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path('evidence/P-VIS-03-P02-C01')
OUT.mkdir(exist_ok=True, parents=True)
lab = Path('src/experiments/miniature')
slim = next(Path('dist').glob('*P02-C01_Slim*')).read_text()
c02 = next(Path('dist').glob('*P03-C02*')).read_text()
p02 = next(Path('artifacts/P-VIS-03-P02').glob('*.html')).read_text()
assert hashlib.sha256(p02.encode()).hexdigest()=='3d96292e1772c9333239eac9cd745f7e322c1ea1bba82d7fdb73610b8b76e5a6'
assert hashlib.sha256(c02.encode()).hexdigest()=='b7c7c970f61b92bdb7e11ede2118d66fc22468ae4e0ed9455eb26ae3fcd28403'
boot = 'scheduleFrame();\n})();'
hook = "captainDrill('defaults');\n"+boot
assert c02.count(hook)==1
c02 = c02.replace("if(!developmentDiagnostics&&!bootParams.has('menu')&&startTrainingGround())"+hook,
                  (lab/'fixture.part').read_text()+'\nstartTrainingGround();resetMiniatures();\n'+boot)
probe = (Path(__file__).parents[1]/'probe.js').read_text()
assert probe.count('j?.052:-.052')==1
candidate_probe=probe.replace('j?.052:-.052','j?.031:-.031')
assert all(k not in slim for k in ['directionAtlas','bakeDirection','directionView','frameId,16.', 'Fake 3D'])
errors=[]


def open_page(html, size=(1280,720), touch=False, script=probe):
    page=browser.new_page(viewport=dict(zip(('width','height'),size)),has_touch=touch,offline=True)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    if html is slim and script==probe:
        script=candidate_probe
    assert html.count(boot)==1
    page.set_content(html.replace(boot,'{'+script+'\nwindow.go=code=>eval(code);\n}\n})();'),timeout=90000)
    page.wait_for_function("typeof go==='function'",timeout=45000)
    return page,lambda code:page.evaluate('go',code)


schedule=[
 ('idle','',0),('march','marchTo(11)',38),('reverse','marchTo(2)',4),
 ('turn','',17),('stop',"miniatureOrder({type:'hold'})",10),
 ('diagonal',"miniatureOrder({type:'move',x:5,z:8})",26),
 ('arrival','',120),('ridge',"chosenRole='lancer';resetMiniatures(true);marchTo(11)",37),
 ('spearMarch','resetMiniatures();marchTo(11)',24),('spearTurn','marchTo(2)',21),
 ('carry','resetMiniatures();attackLane()',28),('lower','',5),('thrust','',5),
 ('extend','',2),('retract','',3),('ready','',12),('sustain','',14),
 ('repeat','',16),('interrupt','marchTo(4)',4),('leave','',38),
 ('swordMarch',"chosenRole='vanguard';resetMiniatures();attackLane()",34),
 ('swordWind','',12),('point','',4),('swordReturn','',4),('recover','',16),
 ('second','',30),('break','marchTo(4)',5),
 ('switch','attackDummy(state.enemies[1])',35),
 ('damage',"testDamage('vanguard','50')",3),('fallen',"testDamage('vanguard','lethal')",3),
 ('survivor','marchTo(11)',700),('bothDown',"testDamage('lancer','lethal')",3),
 ('reset','resetMiniatures()',0),('spearLoss',"testDamage('lancer','50')",2),
 ('spearDown',"testDamage('lancer','lethal')",4),('swordAlone','marchTo(11)',675),
 ('restored','resetMiniatures(true)',0),
 ('east',"resetMiniatures();miniatureOrder({type:'move',x:9,z:5})",25),
 ('south',"marchTo(10)",28),('halt',"miniatureOrder({type:'hold'})",15)
]


def compare(html,reference=None):
    folder=OUT/('before' if html is p02 else 'after')
    folder.mkdir(exist_ok=True)
    page,js=open_page(html)
    result={}
    for name,cmd,ticks in schedule:
        print(folder.name if reference else 'C02',name,flush=True)
        frame=js(f'{cmd};tick({ticks});checkedFrame()')
        result[name]=frame
        if reference:
            assert frame['state']==reference[name]['state'],(name,frame['state'],reference[name]['state'])
            if name in ('idle','march','reverse','turn','stop','arrival','ridge','spearMarch','break','switch','survivor','swordAlone'):
                page.screenshot(path=folder/(name+'.png'))
            if name=='march':
                same=js('checkedFrame()')
                assert [(p['id'],p['beat'],p['gait']) for p in same['models']]==[(p['id'],p['beat'],p['gait']) for p in frame['models']]
            if name=='idle':
                result['resources']=js('resources()')
                for i in range(4):
                    js(f'cameraRig.yaw={i}*Math.PI/2;checkedFrame()')
                    page.screenshot(path=folder/f'angle{i}.png')
                js('cameraRig.yaw=.15;checkedFrame()')
    if reference:
        for k in ('thrust','extend','ready','sustain'):
            assert {p['ready'] for p in result[k]['models'] if p['type']=='lancer'}=={0,1},k
        assert max(p['swing']*p['ready'] for p in result['extend']['models'])>.6
        assert max(p['swing'] for p in result['point']['models'])>.6
        assert all(p['ready']==0 for p in result['leave']['models'])
        assert len(result['survivor']['models'])==len(result['swordAlone']['models'])==5
        assert result['bothDown']['models']==[]
        result['poseChecks']=js('stats')
        (folder/'trace.json').write_text(json.dumps(result,indent=1))
    page.close()
    return result


def controls(touch):
    page,js=open_page(slim,(390,844) if touch else (1100,650),touch)
    click=page.touchscreen.tap if touch else page.mouse.click
    def press(label):
        b=page.get_by_role('button',name=label,exact=True)
        b.tap() if touch else b.click()
    js('checkedFrame()')
    for label,x,id_ in [('Spearman',10,1),('Vanguard',7,0)]:
        press(label)
        for z in [10,8]:
            if z==8:
                press('Targets')
            pos=js(f'project({x},.1,{z})')
            before=js('orders.length')
            click(pos['x'],pos['y'])
            assert js('orders.length')==before+1 and js('orders.at(-1)')==id_
            if z==8:
                assert js(f'state.squads[{id_}].tacticalOrder?.targetId')==id_+1
            else:
                assert js(f'state.squads[{id_}].route.length>0')
            js('checkedFrame()')
    for label in ['Reset','Reset + ridge','Stop','March','Reverse','Targets','Attack','Break away']*2:
        press(label)
        assert len(js('checkedFrame().models'))==10
    js("testDamage('vanguard','lethal');tick(2);checkedFrame()")
    assert page.get_by_role('button',name='Vanguard',exact=True).is_disabled()
    press('March')
    assert js('orders.at(-1)')==1
    press('Reset')
    js('checkedFrame()')
    if touch:
        page.screenshot(path=OUT/'portrait.png')
    page.close()


def details(html):
    folder=OUT/('before' if html is p02 else 'after')
    folder.mkdir(exist_ok=True)
    page,js=open_page(html)
    for role,x,frames in [('vanguard',-2,[43,46,50,54,61]),('lancer',1,[28,33,38,40,44,55])]:
        js(f"chosenRole='{role}';resetMiniatures();Object.assign(cameraRig,{{x:{x},z:-2,yaw:-.55,span:2.4}});checkedFrame()")
        page.screenshot(path=folder/f'{role}.png')
        js('attackLane()')
        last=0
        for tick in frames:
            js(f'tick({tick-last});cameraRig.z=liveRole(chosenRole).z-6.81;cameraRig.yaw=-1.19;checkedFrame()')
            page.screenshot(path=folder/f'{role}{tick}.png')
            last=tick
    page.close()


def performance():
    data=dict(browser=browser.version)
    for key,html in [('P02-five',p02),('Slim-five',slim),('P02-ten',p02),('Slim-ten',slim)]:
        page,js=open_page(html,(640,360),script='')
        data['gpu']=js("""(()=>{const g=renderer.getContext();return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()""")
        data['dpr']=js('renderer.getPixelRatio()')
        if key.endswith('five'):
            js('state.squads.pop();reconcileViewerControls();clearNavSpatialGrid()')
        cmds=['marchTo(11)','marchTo(2)','attackLane()']
        js('Object.assign(cameraRig,{x:-.5,z:-.6,yaw:.15,span:16.6});render()')
        page.screenshot(path=OUT/(key+'.png'))
        data[key]={}
        data[key+'-batches']=js("""(()=>{
         const draws=[];
         for(const b of miniBatches)b.onAfterRender=()=>{
          if(b.count)draws.push([miniBatches.indexOf(b),b.count,
           b.count*(b.geometry.index??b.geometry.attributes.position).count/3]);
         };
         render();
         for(const b of miniBatches)b.onAfterRender=()=>{};
         return draws;
        })()""")
        assert len(data[key+'-batches'])==(5 if key.endswith('five') else 7)
        for name,cmd,warm in zip(['march','reverse','attack'],cmds,[8,2,76]):
            if key.endswith('ten'):
                js("for(const role of Object.keys(lanes)){chosenRole=role;"+cmd+"}")
            else:
                js(cmd)
            data[key][name]=js("""(()=>{
             const gl=renderer.getContext(),px=new Uint8Array(4),out=[];
             for(let i=-WARM;i<16;i++){
              const start=performance.now();update(.04);render();
              gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
              const {calls,triangles}=renderer.info.render;
              if(i>=0)out.push([performance.now()-start,calls,triangles,state.time,
               ...state.squads.map(s=>[s.x,s.z,s.hitCount])]);
             }
             return out;
            })()""".replace('WARM',str(warm)))
        page.close()
        print('performance',key,flush=True)
    for count in ['five','ten']:
        for phase in data['P02-'+count]:
            assert [r[3:] for r in data['P02-'+count][phase]]==[r[3:] for r in data['Slim-'+count][phase]]
    (OUT/'performance.json').write_text(json.dumps(data,indent=1))


if __name__=='__main__':
    import sys
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
            args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for task in sys.argv[1:] or ['compare','details','controls','performance']:
            print(task,flush=True)
            if task=='compare':
                reference=compare(c02)
                before=compare(p02,reference)
                after=compare(slim,reference)
                for name,_,_ in schedule:
                    for frame in [before,after]:
                        for model in frame[name]['models']:
                            del model['tip']
                    assert before[name]==after[name],name
                assert before['poseChecks']['closest']==after['poseChecks']['closest']
            elif task=='details':
                details(p02)
                details(slim)
            elif task=='controls':
                controls(False)
                controls(True)
            elif task=='performance':
                performance()
            else:
                raise ValueError(task)
            assert not errors,errors
        browser.close()
