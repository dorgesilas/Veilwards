"""Matched C07 recovery recheck and paired C08 mixed-roster viewer timings."""
from pathlib import Path
import os,subprocess
t=Path('tests/miniature/healer')
d=Path('evidence/P-VIS-03-P03-C08')
p=(t/'stress.js').read_text()
p=p.replace("['idle','motion','crowd','fire','mixed']", "kind==='lancer'?['recovery']:['idle','motion','fire']")
p=p.replace(" const base=liveRole(kind);", " const teams=state.squads;").replace("mode==='mixed'&&j%2?archer:base","teams[kind==='lancer'?1:j%4]")
p=p.replace(' const start=nextFlight;',""" const start=nextFlight;
 if(mode==='fire')for(const s of state.squads)
  state.enemies.push({x:s.x,z:s.z+1.15,id:100+s.id,hp:50,kind:'wisp'});""")
p=p.replace("  if(mode==='crowd'&&i%40", """  if(mode==='recovery'&&i%60===5)for(const s of state.squads){
   const m=individualVisuals.get(s.id).members.get(4);
   m.off.x=1.18;m.off.z=0;if(m.anchored){m.anchorX=1.18;m.anchorZ=0}
  }
  if(mode==='crowd'&&i%40""")
p=p.replace("     const e={x:s.x+.1,z:s.z+2.3,id:100+s.id,hp:50,kind:'wisp'};\n     strike(s,e,'bow',e);","""     const e=state.enemies[s.id],a=beginCombatAction(s,'main',{source:'basic'});
     strike(s,e,s.type==='archer'?'bow':'stab',e,false,a);""")
p=p.replace("i%17===0","i%60===57").replace("[miniKits.archer.body,...","[miniKits.archer.body,miniKits.lancer.body,miniKits.vanguard.body,...(kind==='lancer'?[]:Object.values(captainBodies)),...")
p=p.replace("captains:c03?miraBody.count:0,followers:c03?acolytes.count:0","captains:kind==='lancer'?0:40,followers:kind==='lancer'?200:160")
p="""for(const k of ['vanguard','lancer'])for(const batch of [miniKits[k].body,miniKits[k].weapon])
 batch.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(200*16),16);
"""+p
Path('dist/stress8.js').write_text(p)
with (d/'stress.jsonl').open('w') as f:
    for v in ['P03-C06','P03-C07','P03-C07','P03-C06','ref8','P03-C08','P03-C08','ref8']:
        subprocess.run(['node','--expose-gc',t/'host.mjs',v,t/'raster.js','dist/stress8.js'],
           env=dict(os.environ,KIND='lancer' if v in ['P03-C06','P03-C07'] else 'bands'),stdout=f,check=True)
