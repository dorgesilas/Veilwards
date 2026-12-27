"""Run the pinned order workload with per-step state recording and viewer stress."""
from capture import *
code=seed+base.script()+probe+(pin/'extra.js').read_text()
code=code.replace('rows.push([state.time,units','rows.push([canonical(),state.time,units').replace('logHits.splice(0),cpu','logHits.splice(0)')
code+="""
function stress(clock,role,mode){
 rng=51;chosenRole=role;resetMiniatures();
 const rows=[],s=liveRole(role);
 let f=0;
 function draw(){
  beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();
  prepareIndividualVisuals(state.time);
  for(const u of state.squads)if(u.alive&&!u.retired)drawSquad(u,state.time);
  const g=individualVisuals.get(s.id);
  return g?.slots.map(i=>{
   const m=g.members.get(i),p=miniatureHistory.get(s.id*8+i);
   return [p?.yaw,p?.x,p?.z,p?.stride,m.playCue?.at,m.contact?.id,m.started];
  });
 }
 for(let i=0;i<144;i++){
  if(!i)marchTo(11);
  if(i===38||i===114)marchTo(2);
  if(i===41)state.paused=true;
  if(i===45)state.paused=false;
  if(i===53)miniatureOrder({type:'hold'});
  if(i===67)marchTo(11);
  if(i===88)placeTargets();
  if(i===119)testDamage(role,'lethal');
  if(i===124){chosenRole=role;resetMiniatures();marchTo(11);}
  for(let j=0;j<(clock.length===1?1:2);j++){
   const dt=clock[f++%clock.length]/1000;
   if(!state.paused)miniatureStep(dt);
   let pose;
   if(mode==='always'||mode==='repeat'||mode==='skip'&&f%3===0){
    pose=draw();
    if(mode==='repeat'&&JSON.stringify(pose)!==JSON.stringify(draw()))throw Error('repeat '+i);
   }
   rows.push([canonical(),pose?.map(m=>m.slice(4))]);
  }
 }
 return rows;
}
"""
def test():
    with browser():
        pages=[lab.open_page(src,(480,320),script=code) for src in (A,B)]
        for clock,times in clocks.items():
            with zipfile.ZipFile(out/(clock+'-orders.zip'),'w') as z:
                def check(name,expr):
                    pair=[]
                    for tag,(p,js) in zip('AB',pages):
                        data=base64.b64decode(js('events=[];physical=[];pack('+expr+')'))
                        z.writestr(name+tag+'.gz',data)
                        pair.append(gzip.decompress(data))
                    if pair[0]!=pair[1]:
                        x,y=map(json.loads,pair)
                        print(name,next((i for i,(a,b) in enumerate(zip(x,y)) if a!=b),None))
                        raise AssertionError(name)
                    rows=json.loads(pair[0])
                    print(clock,name,len(rows.get('rows',[]) if isinstance(rows,dict) else rows),flush=True)
                check('excluded','exclusions('+json.dumps(times)+')')
                for role in ['vanguard','lancer']:
                    for mode in ['always','skip','none','repeat']:
                        check(role+mode,'stress(...'+json.dumps([times,role,mode])+')')
                for name in 'cost queue attackMove defend manual passage block duel mixed crowd'.split():
                    check(name,'scenario(...'+json.dumps([name,times])+')')
        for p,_ in pages:p.close()
if __name__=='__main__':test()
