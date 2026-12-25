"""Run from repository root after building C02 and C01. No external assets."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path('evidence/P-VIS-03-P01-C01')
OUT.mkdir(parents=True, exist_ok=True)
source = next(Path('dist').glob('*P01-C01*html')).read_text()
baseline = next(Path('dist').glob('*P03-C02*')).read_text()
boot = 'scheduleFrame();\n})();'
# A fixed clock drives the original update and occupation passes. Only draw
# selected checkpoints on SwiftShader. Use the same training commands in C02.
setup = source[source.index('function placeDirection('):source.index('function directionZoom(')]
setup = setup.replace('directionHistory.clear();', '')
baseline = baseline.replace("captainDrill('defaults');\n"+boot,
                            'directionReset();\n'+setup+boot)
probe = """
let orders=0,banners=[],pills=0;
const flag=drawIndependentBanner,health=drawFieldHealthPills;
drawIndependentBanner=(s,...args)=>{banners.push(s.id);return flag(s,...args)};
drawFieldHealthPills=()=>{
 const rect=fxCtx.roundRect;
 fxCtx.roundRect=function(...args){pills++;return rect.apply(this,args)};
 try{return health()}finally{fxCtx.roundRect=rect}
};
function drawCheck(){
 banners=[];pills=0;
 render();
 const s=state.squads[0],n=s.alive?s.soldiers:0;
 rebuildNavSpatialGrid();
 const nav=navSpatial.allyBuckets.flat().map(u=>u.id);
 if(net.frameFatal||state.squads.length!==1||s.regimentHalf!==0||s.id!==0||s.owner!==0||s.retired||
    s.type!=='vanguard'||s.maxHp!==145||s.soldiersMax!==5||s.speed!==2||
    s.damage!==31.48148148148148||s.ordinaryScheduledInterval!==2||phase2RegimentHasBackup(s)||
    squadById(1)||commandableSquad(squadById(1))||nav.length!==Number(s.alive)||nav.some(id=>id!==0))
  throw Error('fixture '+JSON.stringify([snapshot(),nav]));
 if(banners.length!==Number(s.alive)||banners.some(id=>id!==0)||pills!==Number(s.alive))
  throw Error('flags/health '+JSON.stringify([banners,pills,s.alive]));
 if(typeof sampleDirection!=='function')return;
 const ids=directionPoses.map(p=>p.id);
 const slots=individualVisuals.get(s.id)?.slots??[];
 if([flat,solid,shade].some(b=>b.count!==n)||legs.count!==2*n||
    new Set(ids).size!==n||ids.length!==n||ids.some(id=>!slots.includes(id)))
  throw Error('instances '+JSON.stringify([n,ids,slots,flat.count,solid.count,legs.count]));
 const check=(a,b)=>{if(!(Math.abs(a-b)<1e-5))throw Error('transform '+a+' vs '+b)};
 const up=new THREE.Vector3(0,1,0),origin=new THREE.Vector3(),matrix=new THREE.Matrix4();
 for(const [i,p] of directionPoses.entries()){
  solid.getMatrixAt(i,matrix);
  const e=matrix.elements;
  check(e[0],Math.cos(p.yaw));check(e[8],Math.sin(p.yaw));
  check(e[4],0);check(e[5],1);check(e[6],0);
  check(e[12],p.x);check(e[13],p.ground+.004+p.bounce);check(e[14],p.z);
  origin.set(p.x,p.ground+.004,p.z);
  for(const side of [-1,1]){
   legs.getMatrixAt(2*i+(side>0?1:0),matrix);
   const foot=new THREE.Vector3().setFromMatrixPosition(matrix).sub(origin).applyAxisAngle(up,-p.yaw);
   check(foot.x,side*.052);check(foot.z,.008+side*p.stride);
   check(foot.y,.044+(side<0?p.leftLift:p.rightLift));
  }
  flat.getMatrixAt(i,matrix);
  check(Math.abs(new THREE.Quaternion().setFromRotationMatrix(matrix).dot(camera.quaternion)),1);
  for(let k=0;k<3;k++)check(e[12+k]-.096*e[8+k],origin.getComponent(k));
  check(frames.getX(i),16*p.row+p.frame);
  if(Math.abs(signedTurn(p.aim-cameraRig.yaw-p.frame*sector))>sector/2+.013)throw Error('heading');
  if(p.bounce>.009001||Math.abs(p.stride)>.054001)throw Error('extent');
 }
 return {nav,ids,banners,pills,legs:legs.count,A:solid.count,B:flat.count,shadows:shade.count};
}
function atlasCheck(){
 const img=directionAtlas.image;
 const seen=new Set();
 for(let r=0;r<17;r++)for(let a=0;a<16;a++){
  const beat=((r+7)%8)*cycle/8,strength=Math.ceil(r/8)/2;
  if(stepRow(beat,strength)!==r||stepRow(beat+cycle,strength)!==r)throw Error('cycle');
  let count=0,hash=0;
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
   const alpha=img.data[((r*96+y)*img.width+a*96+x)*4+3];
   if(alpha){
    if(x===0||y===0||x===95||y===95)throw Error('atlas bleed');
    count++;
   }
   hash=Math.imul(hash,31)+alpha|0;
  }
  if(count<500)throw Error('empty cell');
  seen.add(hash);
 }
 return [img.width,img.height,img.data.length,seen.size,bakeMs];
}
let phaseChecks=0;

const issue=applyLocalSquadAction;
applyLocalSquadAction=(...args)=>{if(args[0]!==0||!issue(...args))throw Error("invalid order");orders++;return true};
function tick(n){
 for(let i=0;i<n;i++){
  directionStep(.04);prepareIndividualVisuals(state.time);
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
if(typeof sampleDirection==='function'){
 const original=sampleDirection;
 sampleDirection=(s,i,m,x,z,t)=>{
  const old=directionHistory.get(i);
  original(s,i,m,x,z,t);
  const p=directionHistory.get(i);
  if(!old)return;
  const dt=t-old.t,d=Math.hypot(x-old.gx,z-old.gz);
  const increment=dt>0&&d>.14*dt?10*Math.min(d,2.5*dt):0;
  if(Math.abs(signedTurn(p.beat-old.beat-increment))>1e-6||
      (!dt&&p.gait!==old.gait))throw Error('phase discontinuity');
  phaseChecks++;
 };
}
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
    ('attack0', 'target(0)', 38), ('attack1', '', 4), ('attack2', '', 4),
    ('attack3', '', 4), ('attack4', '', 4), ('recovery', '', 17), ('strike', '', 29), ('interrupt', 'directionMove(4,4)', 4),
    ('retarget', 'target(1)', 36), ('exit', 'directionMove(4,4)', 42),
    ('casualty', "hurt('50')", 4), ('lethal', "hurt('lethal')", 3), ('dead', '', 800),
    ('ridge', 'directionReset(true);directionMove(7,11)', 40)
]


def open_page(html, width=1280, height=720, touch=False):
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=touch, offline=True)
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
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
        check = js('drawCheck()')
        assert before == js('snapshot()')
        results[name] = before
        if reference is None:
            continue
        poses = js('directionPoses')
        trace[name] = dict(state=before, poses=poses, checks=check)
        if name in ('idle','arrival2'):
            assert all(p['row']==p['gait']==0 for p in poses)
        print(name, before[0], before[2][2:4], len(poses),
              [round(p['swing'], 2) for p in poses], flush=True)
        if name not in ('stop','reset','turn45','turn90','lethal'):
            page.screenshot(path=OUT/(name+'.png'))
    if reference is not None:
        assert len(trace['idle']['poses']) == 5 and not trace['lethal']['poses'] and not trace['dead']['poses']
        assert results['dead']==results['lethal']
        assert results['ridge'][0]>1.5
        assert results['recovery'][2][8] > 0
        assert any(p['swing'] > .1 for k in trace if k.startswith('attack') for p in trace[k]['poses'])
        trace['atlas'] = js('atlasCheck()')
        print('atlas',trace['atlas'],flush=True)
        assert trace['atlas'][3] >= 128
        js('directionReset();drawCheck()')
        for i in range(17):
            js(f'cameraRig.yaw={i}*sector;resize();directionPoses.length=0;state.squads.forEach(s=>drawSquad(s,state.time))')
            assert js('directionPoses[0].frame') == -i % 16
            js('drawCheck()')
            if i in (4, 8, 12):
                page.screenshot(path=OUT/f'orbit{i}.png')
        js('directionMove(7,11);tick(38);cameraRig.span=2.4;cameraRig.x=-2;cameraRig.z=state.squads[0].z-7;cameraRig.yaw=Math.PI/3;drawCheck()')
        page.screenshot(path=OUT/'detail.png')
        frozen = js('directionPoses.map(p=>[p.beat,p.gait,p.row,p.yaw])')
        for mode in ('A','B','AB'):
            js(f"directionMode('{mode}');turnCamera(Math.PI/4);drawCheck()")
            assert js('directionPoses.map(p=>[p.beat,p.gait,p.row,p.yaw])') == frozen
        js('cameraRig.yaw=Math.PI/3;resize()')
        for i in range(5):
            js('tick(2);drawCheck()')
            page.screenshot(path=OUT/f'foot{i}.png')
        assert js('phaseChecks')>1000
        trace['phaseChecks']=js('phaseChecks')
        js('directionReset();directionTargets();drawCheck()')
        for x, z, side in [(7,10,0),(8,11,1),(7,8,1),(9,8,0)]:
            p = js(f'project({x},.2,{z})')
            count = js('orders')
            page.mouse.click(p['x']+640*side,p['y'])
            assert js('orders') == count+1
            js('drawCheck()')
        assert js('state.squads[0].tacticalOrder.targetId===state.enemies[1].id')
        for label in ['March','Reverse','Arrive','Stop','Targets','Attack','Break away','Reset','Ridge']*2:
            count = js('orders')
            page.get_by_role('button',name=label,exact=True).click()
            assert js('orders') == count + (label not in ('Targets','Reset'))
            assert js('drawCheck().A')==5
    page.close()
    return results


def portrait():
    page, js = open_page(source, 390, 844, True)
    js('drawCheck()')
    p = js('project(7,0,10)')
    page.touchscreen.tap(p['x']+195,p['y'])
    assert js('orders===1&&state.squads[0].route.length>0')
    page.touchscreen.tap(p['x'],p['y'])
    assert js('orders===2&&state.squads[0].route.length>0')
    js('directionTargets();drawCheck()')
    q=js('project(7,.2,8)')
    page.touchscreen.tap(q['x']+195,q['y'])
    assert js('orders===3&&state.squads[0].tacticalOrder.targetId===state.enemies[0].id')
    for mode in ('A only','B only','Compare'):
        page.locator('#directionLab button',has_text=mode).tap()
        js('drawCheck()')
        assert js('orders===3&&state.time===0&&!rotateDevice.open')
        if mode == 'B only':
            page.screenshot(path=OUT/'portrait.png')
    assert js("directionView==='AB'")
    page.close()


def measure():
    page, js = open_page(source, 640, 360)
    data = dict(browser=browser.version,bakeMs=js('bakeMs'),dpr=js('renderer.getPixelRatio()'), gpu=js("""(()=>{const gl=renderer.getContext();
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()"""))
    for mode in ('A','B','AB'):
        js(f"directionMode('{mode}');directionReset();directionMove(7,11)")
        samples = js("""(()=>{
         const gl=renderer.getContext(),pixel=new Uint8Array(4),result=[];
         for(let i=0;i<26;i++){
          const start=performance.now();directionStep(.04);render();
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
