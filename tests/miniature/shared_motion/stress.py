"""Use C06 stress grid and 195-step timings with three scene samples per run."""
from pathlib import Path
import os,subprocess
t=Path('tests/miniature/healer')
p=(t/'stress.js').read_text().replace("'idle','motion','crowd','fire','mixed'","'idle','recovery','crowd','fire','mixed'")
p=p.replace(" boot();",""" if(mode==='mixed'&&kind!=='healer')continue;
 boot();""").replace(" const start=nextFlight;", """ const start=nextFlight;
 const melee=kind==='vanguard'||kind==='lancer';
 if(melee&&mode==='fire')for(const s of state.squads)
  state.enemies.push({x:s.x,z:s.z+1.15,id:100+s.id,hp:50,kind:'wisp'});
 scans=0;""")
p=p.replace("  if(mode==='crowd'&&i%40", """  if(mode==='recovery'&&i%60===5)for(const s of state.squads){
   const g=individualVisuals.get(s.id),m=g.captain||g.members.get(4);
   m.off.x=1.18;m.off.z=0;if(m.anchored){m.anchorX=1.18;m.anchorZ=0}
  }
  if(mode==='crowd'&&i%40""")
p=p.replace("    if(s.type==='healer'){","""    if(melee){strike(s,state.enemies[s.id],'melee',state.enemies[s.id]);continue}
    if(s.type==='healer'){""")
p=p.replace('i%17===0','i%60===57').replace('[miniKits.archer.body,...','[miniKits.archer.body,miniKits.lancer.body,miniKits.vanguard.body,...')
p='let scans=0;const observe7=watchFriend;watchFriend=(...args)=>{scans++;return observe7(...args)};\n'+p.replace('kind,mode,bodies','kind,mode,scans,bodies')
# The Training fixture reserves five melee matrices per class. Grow only
# the test buffers, before timing, without changing nodes or geometry.
p="""if(['vanguard','lancer'].includes(process.env.KIND)){
 for(const batch of [miniKits[process.env.KIND].body,miniKits[process.env.KIND].weapon])
  batch.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(200*16),16);
}
"""+p
Path('dist/stress7.js').write_text(p)
with open('evidence/P-VIS-03-P03-C07/stress.jsonl','w') as f:
    for n in (6,7,7,6):
        for k in ['archer','healer','vanguard','lancer']:
            subprocess.run(['node','--expose-gc',t/'host.mjs',f'P03-C0{n}',t/'raster.js','dist/stress7.js'],env=dict(os.environ,KIND=k),stdout=f,check=True)
