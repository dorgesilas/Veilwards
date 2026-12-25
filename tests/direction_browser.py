"""Run from repository root after building C02 and P01. No external assets."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path('evidence/P-VIS-03-P01')
OUT.mkdir(parents=True, exist_ok=True)
source = next(Path('dist').glob('*Direction_AB*')).read_text()
baseline = next(Path('dist').glob('*P03-C02*')).read_text()
boot = 'scheduleFrame();\n})();'
# A fixed clock drives the original update and occupation passes. Only draw
# selected checkpoints on SwiftShader. Use the same training commands in C02.
setup = source[source.index('function placeDirection('):source.index('function directionZoom(')]
setup = setup.replace('directionHistory.clear();', '')
baseline = baseline.replace("captainDrill('defaults');\n"+boot,
                            'directionReset();\n'+setup+boot)
probe = """
let orders=0;
const issue=applyLocalSquadAction;
applyLocalSquadAction=(...args)=>{orders++;return issue(...args)};
function tick(n){
 for(let i=0;i<n;i++){
  update(.04);prepareIndividualVisuals(state.time);
  if(typeof sampleDirection==='function'&&i<n-1){
   directionPoses.length=0;
   for(const s of state.squads)drawSquad(s,state.time);
  }
 }
}
function snapshot(){
 return [state.time,orders,...state.squads.map(s=>[s.id,s.hp,s.x,s.z,s.heading,s.bodyHeading,
  s.soldiers,s.alive,s.hitCount,s.mainActionCount,s.attack,s.tacticalOrder?.targetId,s.route.length])];
}
function target(i){
 directionTargets();const e=state.enemies[i];
 directionOrder(tacticalBattlefieldAction({x:e.x,z:e.z},e));
}
function hurt(command){selectTrainingDamageTarget('ally',0);applyTrainingDamage(command)}
window.inspectDirection=code=>eval(code);
"""
schedule = [
    ('idle', '', 0), ('march', 'directionMove(7,11)', 24),
    ('reverse0', 'directionMove(7,2)', 2), ('reverse1', '', 7), ('reverse2', '', 11),
    ('arrival0', 'directionMove(7,7)', 22), ('arrival1', '', 16), ('arrival2', '', 65),
    ('stop', "directionOrder({type:'hold'})", 2),
    ('turn45', 'directionMove(10,10)', 17), ('turn90', 'directionMove(5,10)', 20),
    ('turn180', 'directionMove(12,3)', 15), ('again45', 'directionMove(6,11)', 26),
    ('again90', 'directionMove(12,6)', 26), ('again180', 'directionMove(2,6)', 26),
    ('reset', 'directionReset()', 0),
    ('attack0', 'target(0)', 61), ('attack1', '', 4), ('attack2', '', 4),
    ('attack3', '', 4), ('attack4', '', 4), ('recovery', '', 17), ('strike', '', 29), ('interrupt', 'directionMove(4,4)', 4),
    ('retarget', 'target(1)', 36), ('exit', 'directionMove(4,4)', 42),
    ('casualty', "hurt('50')", 4), ('lethal', "hurt('lethal')", 3),
    ('ridge', 'directionReset(true);directionMove(7,11)', 40)
]


def open_page(html, width=1280, height=720, touch=False):
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=touch, offline=True)
    page.on('pageerror', lambda error: errors.append(str(error)))
    assert html.count(boot) == 1
    page.set_content(html.replace(boot, probe+'\n})();'), timeout=90000)
    page.wait_for_function("typeof window.inspectDirection==='function'", timeout=60000)
    return page, lambda code: page.evaluate('s=>inspectDirection(s)', code)


def run(html, reference=None):
    page, js = open_page(html)
    results = {}
    for name, cmd, ticks in schedule:
        before = js(f'{cmd};tick({ticks});snapshot()')
        if reference is not None:
            assert before == reference[name], (name, before, reference[name])
            js("directionMode('"+dict(turn45='A', turn90='B').get(name, 'AB')+"')")
            if name in ('turn45', 'turn90', 'turn180'):
                js('turnCamera(Math.PI/4)')
        js('render()')
        assert before == js('snapshot()')
        results[name] = before
        if reference is None:
            continue
        poses = js('directionPoses')
        assert len(poses) == js('solid.count') == js('flat.count')
        assert len(poses) == len(set(p['id'] for p in poses))
        assert js('directionPoses.every((p,i)=>[0,1,2].every(k=>Math.abs(solid.instanceMatrix.array[16*i+12+k]-[p.x,p.ground+p.bounce+.004,p.z][k])<1e-5))')
        # Undo B's sole depth offset before comparing the projected pivots.
        assert js('''directionPoses.every((p,i)=>[0,1,2].every(k=>Math.abs(
            flat.instanceMatrix.array[16*i+12+k]-.096*flat.instanceMatrix.array[16*i+8+k]
            -solid.instanceMatrix.array[16*i+12+k])<1e-5))''')
        assert js('directionPoses.every((p,i)=>frames.getX(i)===p.frame&&Math.abs(signedTurn(p.aim-cameraRig.yaw-p.frame*sector))<sector/2+.013)')
        trace[name] = dict(state=before, poses=poses)
        print(name, before[0], before[2][2:4], len(poses),
              [round(p['swing'], 2) for p in poses], flush=True)
        if name not in ('stop','reset','turn45','turn90','lethal'):
            page.screenshot(path=OUT/(name+'.png'))
    if reference is not None:
        assert len(trace['idle']['poses']) == 10 and len(trace['lethal']['poses']) == 5
        assert results['recovery'][2][8] > 0
        assert any(p['swing'] > .1 for k in trace if k.startswith('attack') for p in trace[k]['poses'])
        js('directionReset();render()')
        for i in range(17):
            js(f'cameraRig.yaw={i}*sector;resize();directionPoses.length=0;state.squads.forEach(s=>drawSquad(s,state.time))')
            assert js('directionPoses[0].frame') == -i % 16
            if i in (4, 8, 12):
                js('render()')
                page.screenshot(path=OUT/f'orbit{i}.png')
        js('cameraRig.span=3;cameraRig.z=-2;render()')
        page.screenshot(path=OUT/'detail.png')
        js('directionReset();directionTargets();render()')
        for x, z, side in [(7,10,0),(7,8,1),(9,8,0)]:
            p = js(f'project({x},.2,{z})')
            count = js('orders')
            page.mouse.click(p['x']+640*side,p['y'])
            assert js('orders') == count+2
        assert js('state.squads[0].tacticalOrder.targetId===state.enemies[1].id')
    page.close()
    return results


def portrait():
    page, js = open_page(source, 390, 844, True)
    js('render()')
    p = js('project(7,0,10)')
    page.touchscreen.tap(p['x']+195,p['y'])
    assert js('orders===2&&state.squads[0].route.length>0')
    for mode in ('A only','B only','Compare'):
        page.locator('#directionLab button',has_text=mode).tap()
        js('render()')
        assert js('orders===2&&state.time===0&&!rotateDevice.open')
        if mode == 'B only':
            page.screenshot(path=OUT/'portrait.png')
    assert js("directionView==='AB'")
    page.close()


def measure():
    page, js = open_page(source, 640, 360)
    data = dict(browser=browser.version, gpu=js("""(()=>{const gl=renderer.getContext();
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()"""))
    for mode in ('A','B','AB'):
        js(f"directionMode('{mode}');directionReset();directionMove(7,11)")
        samples = js("""(()=>{
         const gl=renderer.getContext(),pixel=new Uint8Array(4),result=[];
         for(let i=0;i<26;i++){
          const start=performance.now();update(.04);render();
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          const {calls,triangles}=renderer.info.render;
          if(i>=6)result.push([performance.now()-start,calls,triangles]);
         }
         return result;
        })()""")
        data[mode] = samples
        print(mode,sorted(s[0] for s in samples),samples[-1][1:],flush=True)
    (OUT/'performance.json').write_text(json.dumps(data,indent=1))
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    trace, errors = {}, []
    run(source, run(baseline))
    (OUT/'trace.json').write_text(json.dumps(trace,indent=1))
    portrait()
    measure()
    browser.close()
    assert not errors, errors
