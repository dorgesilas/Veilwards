from pathlib import Path
import json
from playwright.sync_api import sync_playwright
hook=Path('tests/miniature/organic/observe.js').read_text().split('const sample=')[0]+"""
window.go=x=>eval(x);
function setup(role,n){
 chosenRole=role; resetMiniatures();vulnerable(n===2);
 const x=lanes[role];
 for(const d of [0,1,-1,2,-2].slice(0,n))dummy(x+d,8);
 attackDummy(state.enemies[0]);
}
function tick(dt,draw){
 miniatureStep(dt);
 if(draw)render();else{
 beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();
 prepareIndividualVisuals(state.time);for(const a of state.squads)drawSquad(a,state.time);
 }
 const s=liveRole(chosenRole),g=individualVisuals.get(s.id);
 return [state.time,s.x,s.z,g.target?.id,logHits.splice(0),state.enemies.map(e=>[e.id,e.hp]),g.slots.map(i=>{
 const m=g.members.get(i),p=miniatureHistory.get(s.id*8+i);
 return [i,p.x+MAP_CENTER.x-s.x,p.z+(H-1)/2-s.z,m.goalX,m.goalZ,m.contact?.id,m.playCue?.target.id,p.ready,p.swing,m.spearRank,m.heading]
 })];
}
"""
def load(br,file):
 p=br.new_page(viewport={'width':960,'height':640},offline=True)
 p.on('pageerror',lambda e:print(e))
 p.set_content(file.read_text().replace('scheduleFrame();\n})();',hook+'\n})();'))
 p.wait_for_function('typeof go==="function"')
 return p,lambda code:p.evaluate('go',code)
if __name__=='__main__':
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p,js=load(br,next(Path('dist').glob('*Continuous*')))
  for role in ('vanguard','lancer'):
   for n in [5,1,2]:
    js(f'setup("{role}",{n})')
    rows=[]
    for i in range(7):
     if i==3 and n==5:js('attackDummy(state.enemies[1]);true')
     if i==4:js('marchTo(4);true')
     if i==5:js('attackDummy(state.enemies.find(e=>e.hp>0));true') if js('state.enemies.some(e=>e.hp>0)') else None
     rows+=js('Array.from({length:25},(_,i)=>tick(.04,i===24))')
     if i==2:
      p.screenshot(path=f'dist/pre/{role}{n}.png',clip=dict(x=260,y=140,width=440,height=290))
      print(role,n,rows[-1][1:4],rows[-1][5],[[round(v,2) if isinstance(v,float) else v for v in m] for m in rows[-1][6]],flush=True)
    Path(f'dist/pre/{role}{n}.json').write_text(json.dumps(rows))
    print([r[4] for r in rows if r[4]][:3],flush=True)
