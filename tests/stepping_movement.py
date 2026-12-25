"""Compare the original P01 and the C01 drills on a fixed simulation clock."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path('evidence/P-VIS-03-P01-C01')
out.mkdir(parents=True, exist_ok=True)
boot = 'scheduleFrame();\n})();'
probe = """
let applied=[];
const applyOriginal=applyLocalSquadAction;
applyLocalSquadAction=(id,...args)=>{
 const ok=applyOriginal(id,...args);
 if(ok)applied.push(id);
 return ok;
};
window.drive=mode=>{
 directionReset(mode==='ridge');
 applied=[];
 if(mode==='combat')actions[14]();else directionMove(7,11);
 const route=state.squads.map(s=>s.route.map(p=>[p.x,p.z]));
 const rows=[];
 for(let i=1;i<=300;i++){
  if(i===51&&mode==='reverse')directionMove(7,2);
  update(.04);
  rows.push([state.time,...state.squads.map(s=>[s.x,s.z,s.navOccupancyMult,s.moveVelocity,s.route.length,s.hitCount])]);
 }
 return {applied,route,rows};
};
window.captureStep=n=>{
 if(!n){directionReset();directionMove(7,11);}
 for(let i=0;i<n;i++){
  update(.04);prepareIndividualVisuals(state.time);
  if(i<n-1){directionPoses.length=0;for(const s of state.squads)drawSquad(s,state.time);}
 }
 render();return directionPoses;
};
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for name in sys.argv[1:] or ['before','after']:
        file = next(Path('artifacts/P-VIS-03-P01').glob('*.html') if name=='before' else Path('dist').glob('*P01-C01*html'))
        html = file.read_text()
        assert html.count(boot)==1
        page = browser.new_page(viewport=dict(width=1280,height=720),offline=True)
        page.set_content(html.replace(boot,probe+'\n})();'))
        page.wait_for_function("typeof drive==='function'")
        data = {}
        for mode in ['straight','reverse','ridge','combat']:
            result = page.evaluate('drive',mode)
            assert result['applied']==([0,1] if name=='before' else [0])*(2 if mode=='reverse' else 1)
            data[mode]=result
            rows=result['rows']
            start=50 if mode=='reverse' else 0
            arrival=next((r[0] for r in rows[start:] if not r[1][4]),None)
            print(name,mode,result['applied'],'Alpha route end',arrival,
                  'min occupancy',min(r[1][2] for r in rows),flush=True)
            if name=='after':
                assert all(len(r)==2 and r[1][2]==1 for r in rows)
            elif mode=='combat':
                assert any(sum((a-b)**2 for a,b in zip(r[1][:2],r[2][:2]))<.02**2
                           and r[1][2]<1 for r in rows)
        (out/(name+'.json')).write_text(json.dumps(data))
        poses=[]
        for i,n in enumerate([0,36,2,2,2,2]):
            poses.append(page.evaluate('captureStep',n))
            page.screenshot(path=out/f'{name}{i}.png')
        if name=='after':
            for i in range(5):
                strides=[p[i]['stride'] for p in poses]
                assert min(strides)<0<max(strides)
                assert all(len(p)==5 and 'tilt' not in p[i] for p in poses)
        (out/(name+'-poses.json')).write_text(json.dumps(poses,indent=1))
        page.close()
    browser.close()
