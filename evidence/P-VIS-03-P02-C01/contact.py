"""Run from repo root after building and supplying C02 as for browser.py."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path('tests/miniature/slim').resolve()))
import browser as lab

with sync_playwright() as pw:
    lab.browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label, html in [('before', lab.p02), ('after', lab.slim)]:
        page, js = lab.open_page(html)
        js('checkedFrame()')
        js("chosenRole='lancer';resetMiniatures();attackLane()")
        # For each rear, blocked spear, check a capsule around the shaft
        # against each peer's vertical axis within the peer body height.
        result = js("""(()=>{
          let gap=Infinity,checks=0,at;
          for(let i=1;i<=85;i++){
           miniatureStep(.04);
           prepareIndividualVisuals(state.time);beginMiniatures();
           for(const s of state.squads)drawSquad(s,state.time);
           const group=models.filter(p=>p.type==='lancer');
           if(!group.some(p=>p.ready===1))continue;
           group.forEach((p,j)=>{
            if(p.ready!==0)return;
            const weapon=matrix(miniKits.lancer.weapon,j);
            for(const other of group)if(other!==p){
             for(let k=0;k<=100;k++){
              const v=point(weapon,-.168+k*.00708);
              if(v.y<other.ground||v.y>other.ground+.55)continue;
              const d=Math.hypot(v.x-other.x,v.z-other.z);checks++;
              if(d<gap){gap=d;at={i,k,id:p.id,peer:other.id,y:v.y-other.ground}}
             }
            }
           });
          }
          return {gap,checks,at};
        })()""")
        print(label,result,flush=True)
        assert result["checks"]
        for name, cmd, ticks in lab.schedule:
            if name not in ('swordMarch','swordWind','point','swordReturn','recover','second','break','switch'):
                continue
            if name == 'switch':
                ticks = 2
            js(f'{cmd};tick({ticks});checkedFrame()')
        result['closest'] = js('stats.closest')
        assert abs(result['closest']['time']-4.28) < .00001, result
        js("Object.assign(cameraRig,{x:liveRole('vanguard').x-MAP_CENTER.x,z:liveRole('vanguard').z-(H-1)/2,yaw:-.55,span:2.4});checkedFrame()")
        page.screenshot(path=lab.OUT/label/'overlap.png')
        print(label,json.dumps(result),flush=True)
        page.close()
    assert not lab.errors, lab.errors
    lab.browser.close()
