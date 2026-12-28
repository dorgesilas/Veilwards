from check import *
extra="""
window.bands=role=>{
 setup([role,'lock']);
 const radius=role==='lancer'?3:2,s=liveRole(role),e=state.enemies[0],rows=[];
 for(const d of [3.95,radius-.1,radius+.15,radius+.31,radius+.15,radius-.1,3.91]){
  e.z=s.z-d;
  for(let i=0;i<10;i++){
   const r=stepTrial(-1,.04),m=r.members[0];
   if(r.ledger.length||r.members.some(p=>p.started||p.visible[6]))throw Error('action');
   if(i===9)rows.push([d,m.lock,m.draw,Math.acos(m.weapon[5]),m.weapon[13]]);
  }
 }
 return rows;
};
"""
with sync_playwright() as pw:
 b=launch(pw)
 p=page(b,next(Path('dist').glob('*A07*html')),extra)
 for role in ('vanguard','lancer'):
  rows=p.evaluate('bands',role)
  print(role,rows,flush=True)
  assert [m[2] for m in rows]==[0,1,1,0,0,1,0]
  assert [m[1] for m in rows]==[None,1,1,1,1,1,None]
