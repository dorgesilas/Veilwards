"""Reuse timed C05 stages and add a stationary out-of-range awareness load."""
from pathlib import Path
import os, subprocess
t=Path('tests/miniature/healer')
p=(t/'stress.js').read_text().replace("'idle','motion','crowd','fire','mixed'","'fire','mixed','outside'")
p=p.replace('  state.squads.push(s);', '''  if(mode==='outside'){
   s.x=3+4*(j%4)+.10*(Math.floor(j/4)%3);
   s.z=4+.04*Math.floor(j/4);
   if(j<4){
    if(kind==='healer'){s.z=7.45;s.hp-=5}
    else state.enemies.push({x:s.x,z:7.8,id:100+j,hp:50,kind:'wisp'});
   }
  }
  state.squads.push(s);''')
p=p.replace(' const start=nextFlight;', ' let claims=0; const start=nextFlight;').replace('  if(i%17===0){','''  if(mode==='outside')for(const s of state.squads){
   const g=individualVisuals.get(s.id);
   if(g.captain?.post)claims++;
   for(const m of g.members.values())if(m.post)claims++;
  }
  if(i%17===0){''').replace('kind,mode,bodies','kind,mode,claims,bodies')
Path('dist/stress6.js').write_text(p)
with open('evidence/P-VIS-03-P03-C06/stress.jsonl','w') as f:
    for n in (5,6,6,5):
        for k in ['archer','healer']:
            subprocess.run(['node','--expose-gc',t/'host.mjs',f'P03-C0{n}',t/'raster.js','dist/stress6.js'],env=dict(os.environ,KIND=k),stdout=f,check=True)
