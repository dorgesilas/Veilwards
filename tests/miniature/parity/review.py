"""Reuse slim's unmodified C02 comparator, schedule, input checks and workloads."""
import hashlib
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path('tests/miniature/slim').resolve()))
import browser as lab

lab.OUT=Path('evidence/P-VIS-03-P02-C02')
lab.OUT.mkdir(parents=True,exist_ok=True)
lab.p02=lab.slim
assert hashlib.sha256(lab.p02.encode()).hexdigest()=='dfc6356cd6b7c7d911ae4077895d12b50ffd3e3b09be9f2ac02b95e39d481c23'
lab.slim=next(Path('dist').glob('*Animation_Parity*')).read_text()
assert not any(k in lab.slim for k in ['directionAtlas','bakeDirection','directionView','frameId,16.', 'Fake 3D'])
lab.candidate_probe=lab.candidate_probe.replace('  const tip=point(weapon', '''  if(!spear){
   const arm=new THREE.Line3(point(matrix(miniSleeves,offset+3)),point(weapon));
   for(let k=0;k<=20;k++){
    const steel=point(weapon,.061+.245*k/20);
    const d=steel.distanceTo(arm.closestPointToPoint(steel,true,new THREE.Vector3()));
    stats.steel=Math.min(stats.steel??1,d);
    ensure(d>.046,'blade through sleeve');
   }
  }
  const tip=point(weapon''')

def capture(html, name):
    page,js=lab.open_page(html,(840,540),script=lab.candidate_probe)
    folder=lab.OUT/name
    folder.mkdir(exist_ok=True)
    def frame(tag,cmd='',ticks=0,yaw=-1.2,span=2.65):
        js(f"""{cmd};tick({ticks});Object.assign(cameraRig,{{x:liveRole(chosenRole).x-9,z:liveRole(chosenRole).z-6.85,yaw:{yaw},span:{span}}});checkedFrame()""")
        page.screenshot(path=folder/(tag+'.png'))
    frame('idle',yaw=-.55)
    if name=='parity':
        print(js('miniBoots.geometry.computeBoundingBox();miniBoots.geometry.boundingBox.getSize(new THREE.Vector3()).toArray()'))
    for yaw,angle in [(-1.25,'side'),(.15,'front')]:
        frame(angle+'46','resetMiniatures();checkedFrame();attackLane()',46,yaw)
        for t,n in [(48,2),(50,2),(54,4),(61,7)]:
            frame(angle+str(t),'',n,yaw)
    for role,at in [('vanguard',50),('lancer',40)]:
        frame(role+'0',f"chosenRole='{role}';resetMiniatures();checkedFrame();attackLane()",at)
        for tick,delta in [(2,2),(5,3),(10,5),(18,8),(32,14)]:
            frame(role+str(tick),'marchTo(3)' if tick==2 else '',delta)
    frame('march',"chosenRole='vanguard';resetMiniatures();checkedFrame();marchTo(11)",38,-.4)
    for tick,delta in [(4,4),(10,6),(17,7),(25,8)]:
        frame('pivot'+str(tick),'marchTo(2)' if tick==4 else '',delta,-.4)
    for t,n in [(140,140),(143,3),(149,6)]:
        frame('arrival'+str(t),'resetMiniatures();checkedFrame();marchTo(11)' if t==140 else '',n,-.5,4)
    page.close()

def realtime():
    page=lab.browser.new_page(viewport={'width':800,'height':480},offline=True)
    page.on('pageerror',lambda e:lab.errors.append(str(e)))
    page.set_content(lab.slim,timeout=90000)
    page.wait_for_selector('#miniLab')
    for i,action in enumerate(['March','Reverse','Reset','Attack','Break away','Stop']):
        page.get_by_role('button',name=action,exact=True).click(timeout=60000)
        page.wait_for_timeout(1400 if action=='Attack' else 550)
        page.screenshot(path=lab.OUT/f'live{i}.png')
        assert not page.locator('dialog[open]').count()
    page.close()

with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for task in sys.argv[1:]:
        print(task,flush=True)
        if task=='compare':
            lab.compare(lab.slim,lab.compare(lab.c02))
        elif task=='controls':
            lab.controls(False)
            lab.controls(True)
        elif task=='performance':
            lab.performance()
            path=lab.OUT/'performance.json'
            # Historical harness keys denote the older and newer builds.
            path.write_text(path.read_text().replace('P02-', 'C01-').replace('Slim-', 'C02-'))
        elif task=='live':
            realtime()
        elif task in ('slim','parity'):
            capture(lab.slim if task=='parity' else lab.p02,task)
        else:
            raise ValueError(task)
        assert not lab.errors, lab.errors
    lab.browser.close()
