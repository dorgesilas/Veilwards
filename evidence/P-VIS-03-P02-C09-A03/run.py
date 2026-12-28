from pathlib import Path
from playwright.sync_api import sync_playwright
import gzip,json,base64,hashlib,sys
root=Path('tests/miniature')
hook='let rng=51;Math.random=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296);\n'
hook+=(root/'parity/trace.js').read_text()+(root/'prep/record.js').read_text()+(root/'organic/observe.js').read_text().split('const sample=')[0]
hook+="""
const cues=[],remember=rememberIndividualAttack;
rememberIndividualAttack=(s,e,k,b,t=state.time)=>{
 cues.push([s.id,e.id,k,b,t]);return remember(s,e,k,b,t);
};
window.drill=async ([role,kind,clock,schedule])=>{
 rng=51;chosenRole=role;resetMiniatures();vulnerable(kind==='kill');
 if(kind==='ridge')resetMiniatures(true);
 const x=lanes[role],s=liveRole(role);
 if(kind==='empty'||kind==='surprise')marchTo(11);
 else{
  for(const d of [0,1,-1,2,-2].slice(0,kind==='wide'||kind==='crowd'?5:kind==='kill'?2:1))dummy(x+d,8);
  attackDummy(state.enemies[0]);
  if(kind==='crowd')applyAction(1-s.id,{type:'move',x:x+(s.id?-1:1),z:7},0);
 }
 const rows=[];
 let j=0;
 for(let ms=0;ms<8000;){
  if(kind==='empty'){
   if(ms===1200)marchTo(2);
   if(ms===3600)miniatureOrder({type:'hold'});
  }else{
   if(kind==='loss'&&ms===(role==='vanguard'?2120:1720))testDamage(role,'50');
   if(ms===1000&&kind==='surprise')dummy(x,7);
   if(ms===3000&&(kind==='wide'||kind==='crowd'))attackDummy(state.enemies[1]);
   if(ms===4800)marchTo(4);
   if(ms===5800&&state.enemies.some(e=>e.hp>0))attackDummy(state.enemies.find(e=>e.hp>0));
  }
  const dt=clock[j++%clock.length];ms+=dt;miniatureStep(dt/1000);
  const draw=schedule!=='absent'&&(schedule!=='skip'||j%3);
  const r=draw?trace(''):{auth:canonical()};
  if(draw){
   if(schedule==='repeat')trace('');
   const g=individualVisuals.get(s.id);
   r.target=g.target?.id;
   for(const m of r.members){
    const v=g.members.get(m.id),p=miniatureHistory.get(s.id*8+m.id),c=v.playCue;
    m.stroke=c?[c.at,c.target.id,v.playDelay,v.started,c.target.x,c.target.z]:null;
    m.contact=v.contact?.id;
    m.base=[v.anchored?v.anchorX:v.off.x,v.anchored?v.anchorZ:v.off.z];
    m.ready=p.ready;
    m.feet=m.boots.map(([u,y,w])=>[blocked(Math.round(u),Math.round(w)),y-.057-terrain(u,w)]);
   }
  }
  r.hits=logHits.splice(0);r.real=cues.splice(0);
  rows.push(r);
 }
 return pack(rows);
}
"""
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pages=[]
 for f in [next(Path('dist').glob('*Continuous*')),next(Path('dist').glob('*A03*html'))]:
  p=br.new_page(viewport={'width':480,'height':320},offline=True)
  p.on('pageerror',lambda e:print(e,flush=True))
  p.set_content(f.read_text().replace('scheduleFrame();\n})();',hook+'\n})();'))
  p.wait_for_function('typeof drill==="function"')
  pages.append(p)
 for role,kind in [(r,k) for k in ["wide","single","kill","surprise","ridge"] for r in ['vanguard','lancer']]:
  for clock in [[40]]:
   for sched in ["normal"]:
    key=f'{role}-{kind}-{clock[0]}-{sched}'
    if len(sys.argv)>1 and sys.argv[1] not in key:continue
    a,b=[json.loads(gzip.decompress(base64.b64decode(p.evaluate('drill',[role,kind,clock,sched])))) for p in pages]
    for i,(u,v) in enumerate(zip(a,b)):
     for k in ['auth','hits','real']:
      if u[k]!=v[k]:
       print(key,k,i,flush=True)
       Path('dist/fail.json').write_text(json.dumps([u[k],v[k]]));raise SystemExit(1)
    print(key,len(a),'pass',flush=True)
    for row in a+b:del row['auth']
    with gzip.open('dist/pre/'+key+'.gz','wt') as z:json.dump([a,b],z)
