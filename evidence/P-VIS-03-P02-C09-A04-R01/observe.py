"""Run with C08 HTML and A03 HTML as arguments. Outputs beside script."""
import sys,json,gzip,math
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
out=Path(__file__).parent
hook="""
window.run=([role,dx,dz,mode])=>{
 chosenRole=role;resetMiniatures();const s=liveRole(role),x=s.x+3*dx,z=s.z+3*dz;
 $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
 trainingPlacementArmed=true;trainingSpawnAt(x,z);trainingPlacementArmed=false;
 const e=state.enemies[0],rows=[];
 const accepted=mode==='attack'?attackDummy(e):miniatureOrder(mode==='move'||mode==='moveThenAttack'?{type:'move',x,z}:{type:'tactical',mode:'attackMove',x,z});
 for(let i=0;i<150;i++){
 if(i===85&&mode==='moveThenAttack')attackDummy(e);
 miniatureStep(.04);beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();prepareIndividualVisuals(state.time);drawSquad(s,state.time);
 const g=individualVisuals.get(s.id),b=g.banner;
 rows.push({t:state.time,s:[s.x,s.z],e:[e.x,e.z],range:s.range,r:[navFootprintRadius(s),navFootprintRadius(e)],hit:s.mainActionCount,cue:occupationAttacks.get(s.id)?.main?.at,
 flag:b?[s.x+b.x,s.z+b.z]:null,m:g.slots.map(k=>{const p=miniatureHistory.get(s.id*8+k);return [p.x+MAP_CENTER.x,p.z+(H-1)/2,p.heading]}),
 heading:s.heading,order:s.tacticalOrder?.kind,goal:s.tacticalOrder?.destination,end:s.route.at(-1),blocked:s.navHostileBlocked,ground:terrain(s.x,s.z)});
 }
 cameraRig.span=CAMERA_DEFAULT_SPAN;resize();render();return {accepted,rows,root:project(s.x,0,s.z),enemy:project(e.x,0,e.z),edge:project(e.x+navFootprintRadius(e),0,e.z)};
};
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 summary=[]
 for build,file in zip(['C08','A03'],sys.argv[1:]):
  p=b.new_page(viewport={'width':960,'height':640},offline=True)
  p.set_content(Path(file).read_text().replace('scheduleFrame();\n})();',hook+'\n})();'))
  p.wait_for_function("typeof run==='function'")
  for role in ['vanguard','lancer']:
   for dx,dz in [(0,1),(0,-1),(1,0),(-1,0)]:
    for mode in (['attack','attackMove','move','moveThenAttack'] if dz==1 else ['attack']):
     key=f'{build}-{role}-{dx}-{dz}-{mode}'
     data=p.evaluate('run',[role,dx,dz,mode]);rows=data['rows'];assert data['accepted'],key
     ds=[math.dist(r['s'],r['e']) for r in rows]
     summary.append([key,rows[0]['range'],round(min(ds),3),next((round(r['t'],2) for r in rows if r.get('cue')!=None),None),rows[-1]['order']])
     with gzip.open(out/(key+'.json.gz'),'wt') as f:json.dump(rows,f)
     if role=='vanguard' and dz==1 and mode in ('attack','moveThenAttack'):
      import io
      img=Image.open(io.BytesIO(p.screenshot()));d=ImageDraw.Draw(img)
      for label,color,point in [('root','cyan',data['root']),('wisp','orange',data['enemy'])]:
       x,y=point.values();radius=3 if label=='root' else abs(data['edge']['x']-x)
       d.ellipse([x-radius,y-radius,x+radius,y+radius],outline=color,width=2)
       d.text((x+9,y-10),label,fill=color)
      x,y=data['root'].values();img.crop((int(x)-135,int(y)-85,int(x)+135,int(y)+85)).save(out/(build+('-close' if mode=='moveThenAttack' else '')+'.png'))
  p.close()
 print(json.dumps(summary));(out/'summary.json').write_text(json.dumps(summary,indent=1))
