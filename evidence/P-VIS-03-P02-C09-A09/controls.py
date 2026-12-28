from check import *
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':960,'height':640},has_touch=True)
 p.on('pageerror',lambda e: print('error',e,flush=True))
 extra="""
 const record=[];
 const send=issueArmedBattlefieldOrder;
 issueArmedBattlefieldOrder=action=>{
  const result=send(action);
  record.push([chosenRole,[...selectedSquadIds],action.type,result]);
  return result;
 };
 window.probe=()=>[chosenRole,[...selectedSquadIds],controls.slice(0,2).map(b=>b.getAttribute('aria-pressed')),cameraRig.span,record,state.enemies.map(e=>[e.x,e.z]),cameraRig.x,cameraRig.z];
 window.at=([x,z])=>{render();return project(x,.05,z)};
 window.kill=()=>{liveRole(chosenRole).alive=false;miniatureStep(.04)};
 window.drill=([role,index])=>{
  chooseRole(role);resetMiniatures();
  const enemy=state.enemies[index],unit=liveRole(role);
  attackDummy(enemy);
  for(let i=0;i<420;i++){
   miniatureStep(.04);
   if(events.some(v=>{const a=JSON.parse(v)[0];return a.actorId===unit.id&&a.event==='hit'&&a.targetId===enemy.id}))return i;
  }
  return -1;
 };
 """
 data=next(Path('dist').glob('*A09*html')).read_text().replace('scheduleFrame();\n})();',hook+extra+'\n})();')
 p.route('**/*',lambda r:r.fulfill(content_type='text/html',body=data) if r.request.url=='http://localhost/' else r.abort())
 p.goto('http://localhost/',timeout=90000)
 p.wait_for_function("typeof probe==='function'",timeout=60000)
 def read():return p.evaluate('probe()')
 def button(name):p.locator('#miniLab').get_by_role('button',name=name,exact=True).click()
 def check(key):
  role,ids,pressed=read()[:3]
  assert (role,ids,pressed)==(('vanguard',[0],['true','false']) if key=='1' else ('lancer',[1],['false','true'])),read()
 def tap(x,z,touch=False):
  q=p.evaluate('at',[x,z])
  (p.touchscreen.tap if touch else p.mouse.click)(q['x'],q['y'])
 print('reset',read(),flush=True)
 assert read()[5]==[[3,10],[8,11],[10,11],[15,10],[14,12],[16,12]]
 for key in '2112':
  p.keyboard.press(key)
  check(key)
  button('March')
  button('Attack')
  tap(7,7)
  tap(8,11,True)
  tap(8,11)
  tap(7,7,True)
  check(key)
  print(key,read()[4][-6:],flush=True)
  assert [row[2] for row in read()[4][-6:]]==['move','attack','move','attack','attack','move']
  assert all(row[3] and row[1]==[int(key)-1] for row in read()[4][-6:])
 p.evaluate('''()=>{const input=document.createElement('input');document.getElementById('miniLab').append(input);input.focus()}''')
 p.keyboard.press('1');check('2')
 button('Vanguard');check('1')
 button('Spearman');check('2')
 button('Reset');check('2')
 for i in [1,2,3]:button(f'Targets {i}/3')
 assert len(read()[5])==6
 c=p.context.new_cdp_session(p)
 def touch(kind,points):
  c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=300,id=i) for i,x in enumerate(points)]))
 before=read()
 touch('Start',[360])
 touch('Start',[360,540])
 touch('Move',[300,600])
 zoom=read()[3]
 touch('Move',[390,510])
 out=read()[3]
 touch('End',[390])
 touch('End',[])
 touch('Start',[360,540])
 touch('Cancel',[])
 print('pinch',before[3],zoom,out,'orders',len(read()[4])-len(before[4]),flush=True)
 assert zoom<before[3]<out and before[4]==read()[4]
 touch('Start',[320]);touch('Move',[410]);touch('End',[])
 assert read()[6:]!=before[6:] and before[4]==read()[4]
 button('RTS')
 p.mouse.move(400,300);p.mouse.wheel(0,-200);p.wait_for_timeout(300)
 assert read()[3]<before[3]
 button('RTS')
 p.evaluate('kill()');p.keyboard.press('2');check('1')
 button('Reset + ridge');assert not read()[5]
 print('drag wheel RTS casualty focus ridge OK',flush=True)
 button('Reset');assert len(read()[5])==6
 for role in ['vanguard','lancer']:
  times=[p.evaluate('()=>{events=[];return drill('+json.dumps([role,i])+')}') for i in range(6)]
  print(role,'first matching hit frames',times,flush=True)
  assert min(times)>=0
