"""C03 trace with passive event annotations. No alternate control law."""
from common import *

def observed():
    page=html
    def marker(anchor,code):
        nonlocal page
        assert page.count(anchor)==1,anchor
        page=page.replace(anchor,anchor+'\n'+code)
    marker('  const stationHeading=organic||reassign&&trackStationHeading?finalHeading:heading;',"""
  if(s.type===chosenRole)globalThis.audit={heading:stationHeading,range:s.range,causes:Object.keys(
   {slotsChanged,formationChanged,arrived,justDeparted,directionChanged,turned,leaveContact,changedTarget,settle,travelThreshold:t>=group.next&&!!targetMoved}
   ).filter(k=>({slotsChanged,formationChanged,arrived,justDeparted,directionChanged,turned,leaveContact,changedTarget,settle,travelThreshold:t>=group.next&&!!targetMoved})[k]),
   reassign,step:{},terrain:[],rejected:[]};""")
    marker('  planOccupation(s,group,t,target,backupTarget,stationHeading,remap,soldierHero,nearby,coordinated,consolidated,unified?reassign:remap);',
            'if(s.type===chosenRole)audit.plan=true;')
    marker(' g.checkTail=t+.24;', 'if(s.type===chosenRole)audit.rank=fresh?"cue":changed?"event":"timer";')
    marker(' const gx=aim?m.goalX:m.home.x,gz=aim?m.goalZ:m.home.z;',
           'if(s.type===chosenRole)audit.step[m.slot]={aim:aim?.id,offset:[gx,gz],velocityBefore:m.velocity};')
    marker(' if((dx||dz)&&!occupationGroundOpen(s,off.x,off.z,ox,oz)){',
           'if(s.type===chosenRole)audit.terrain.push(m.slot);')
    marker('   organicStroke(s,group,m,t,dt);','if(s.type===chosenRole)audit.step[m.slot].beforeYield=[m.off.x,m.off.z];')
    marker('    if(x*x+z*z<=1.35**2&&occupationOpen(s,x,z,ox,oz,aim,m.profile)){\n     off.x=x;off.z=z;\n    }',
           'else if(s.type===chosenRole)audit.rejected.push(m.slot);')
    return page

extra="""
const tracer=trace;
trace=cmd=>{
 const r=tracer(cmd);
 r.audit=globalThis.audit;
 if(r.audit){
  const g=individualVisuals.get(liveRole(chosenRole).id);
  for(const m of r.members){
   const p=g.members.get(m.id),d=r.audit.step[m.id];
   d.velocity=p.velocity;d.rank=p.spearRank;d.end=p.playEnd;
  }
 }
 return r;
}
"""
def record():
    pages=[lab.open_page(source,(960,640),script=base.script()+extra) for source in [html,observed()]]
    for key,steps in cases.items():
        if sys.argv[1:] and key.split("-")[1] not in sys.argv[1:]:continue
        code='JSON.stringify(runSteps('+json.dumps(steps)+'))'
        raw0,raw=(js(code) for p,js in pages)
        rows=json.loads(raw)
        compare=[{k:v for k,v in r.items() if k!='audit'} for r in rows]
        assert compare==json.loads(raw0),key
        with gzip.GzipFile(out/(key+'.json.gz'),'wb',compresslevel=3,mtime=0) as f:
            f.write(raw.encode())
        print(key,len(rows),'exact',hashlib.sha256(raw0.encode()).hexdigest()[:16],
              'hits',[(i,r['hit'][0][2]) for i,r in enumerate(rows) if r['hit']],
              'target changes',[(i,r['target']) for i,r in enumerate(rows) if r['target']!=rows[i-1]['target']],flush=True)
    for p,js in pages:p.close()
if __name__=='__main__':
    with browser():record()
