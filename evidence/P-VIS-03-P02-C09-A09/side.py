from check import *
extra="""
const originalAssign=assignResponses;
let counts;
assignResponses=(s,g,c,t,cells)=>{
 const fresh=c&&g.responseSeen!==c&&g.consumed===c;
 originalAssign(s,g,c,t,cells);
 if(!fresh)return;
 for(const m of g.members.values()){
  if(m.choice!=='lane')continue;
  counts.blocked++;
  const e=c.target;
  if(g.travelling||m.anchored||m.finishing||m.localMoving||s.tacticalOrder?.targetId!==e.id)continue;
  counts.settled++;
  const yaw=Math.atan2(e.x-s.x-m.off.x,e.z-s.z-m.off.z);
  for(const sign of [-1,1]){
   const probe={...m,off:{...m.off}};
   const peers=Array.from(g.members.values(),p=>p===m?probe:p);
   const group={members:peers};
   let clear=true;
   for(const d of [.02,.045,.06,.08]){
    const x=m.off.x+sign*d*Math.cos(yaw),z=m.off.z-sign*d*Math.sin(yaw);
    if(Math.hypot(x,z)>1.25||!occupationOpen(s,x,z,m.off.x,m.off.z,e,m.profile)||
       peers.some(p=>p!==probe&&Math.hypot(x-(p.anchored?p.anchorX:p.off.x),z-(p.anchored?p.anchorZ:p.off.z))<.28)){clear=false;break;}
    probe.off={x,z};
    if(d>=.045&&![0,.18,-.18].some(a=>{
     probe.cueAngle=a;probe.heading=strikeBearing(s,probe,e);
     return !cueMemberReason(s,group,probe,e)&&(s.type!=='lancer'||organicShaftClear(group,probe));
    })){clear=false;break;}
   }
   if(clear)counts.usable++;
  }
 }
};
window.sideTrial=role=>{
 counts={blocked:0,settled:0,usable:0};
 for(const mode of ['close','direct','return','switch','short','row','cancel','loss']){
  setup([role,mode]);
  for(let i=0;i<210;i++)stepTrial(i,.04);
 }
 return counts;
};
"""
with sync_playwright() as pw:
 b=launch(pw)
 p=page(b,next(Path('dist').glob('*A09*html')),extra)
 for role in ('vanguard','lancer'):print(role,p.evaluate('sideTrial',role),flush=True)
