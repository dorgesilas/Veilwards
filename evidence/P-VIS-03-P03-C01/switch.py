from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 pairs=[]
 for ref in (True,False):
  p=page(b,ref,(here/'trials.js').read_text())
  pairs.append(p.evaluate('run',"""(async()=>{
   boot();tick(.04);
   const [a,b]=state.enemies;
   a.x=3;a.z=7;b.x=5;b.z=7;
   const rows=[],orders=[],targets=[];
   for(let i=0;i<140;i++){
    if(i===0||i===6)orders.push(attackDummy(i?b:a));
    tick(.04);
    const cue=occupationAttacks.get(unit.id)?.main;
    if(cue?.at===state.time)targets.push([cue.at,cue.target.id]);
    rows.push(JSON.stringify([state,paths,net.slot,ledger.splice(0),seed]));
   }
   return [Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(rows.join())))),orders,targets,releases]
  })()"""))
 assert pairs[0][:3]==pairs[1][:3]
 print(pairs[1])
