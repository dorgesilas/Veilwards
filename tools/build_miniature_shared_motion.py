"""Opt-in C07 Training Solo. Compose only viewer hooks over the C06 build."""
from build_miniature_eligibility import LAB, build, engagement, one_replace

NAME = 'Veilwards_P-VIS-03-P03-C07_Shared_Movement_Awareness_Solo.html'


def shared_motion(three, *, shared=True):
    html = engagement(three, shared=shared).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def part(name):
        return (LAB / 'shared_motion' / (name + '.part')).read_text()

    change('"buildId":"P-VIS-03-P03-C06"', '"buildId":"P-VIS-03-P03-C07"')
    change('P03 C06 · Engagement eligibility', 'P03 C07 · Shared movement and awareness')
    change('function visualRange(s)', part('cohesion')+'function visualRange(s)')
    change(html[html.index('function watchFriend('):html.index('function prepareMira(')], part('friends'))

    # Melee planning and the A10 lateral adjustment share the live primary axis.
    change('  if(!occupationOpen(s,gx,gz,x,z,target,profile)||',
           '  if(guardAlpha(s)&&!stationSector(s,target,gx,gz))continue;\n  if(!occupationOpen(s,gx,gz,x,z,target,profile)||')
    change('if(gx*gx+gz*gz>1.25**2||!occupationOpen(s,gx,gz,x,z,e,m.profile)',
           'if(!stationSector(s,e,gx,gz)||!occupationOpen(s,gx,gz,x,z,e,m.profile)')
    change('  if(restore&&dt&&!slotsChanged&&!formationChanged&&momentumEligible(s))\n   keepFormation(s,group,t);',
           '''  if(organic){
   group.reforming=formationChanged&&group.heading!==undefined;
   retryStand(s,group,t,dt,moving||dx||dz,target,group.reforming);
  }''')
    change('const remap=organic?restore||formationChanged||slotsChanged:',
           'const remap=organic?formationChanged||slotsChanged:')
    change('    const prior=m.heading;\n    fluidStep(s,group,', '''    const prior=m.heading;
    if(target&&!stationSector(s,target,m.goalX,m.goalZ)){
     m.goalX=m.home.x;m.goalZ=m.home.z;
     group.next=0;group.tx=Infinity;
    }
    fluidStep(s,group,''')

    # Ranged identity, preview and facing are separate from pursuit.
    change('  m.post=false;\n  m.retryPost=0;', '''  m.post=false;
  m.blockedPatient=null;
  m.retryPost=0;''')
    change('  m.patient=m.watch?.alive&&!m.watch.retired?m.watch:null;',
           '  m.patient=presentFriend(m.watch,cells)?m.watch:null;')
    change('  m.focus=cue||m.patient;\n  const live=cue?cue.live:m.patient;',
           '''  const live=cue?cue.live:m.patient;
  const alternate=m.blockedPatient===live&&presentFriend(m.fighter,cells)&&
   Math.hypot(s.x+m.off.x-m.fighter.x,s.z+m.off.z-m.fighter.z)<=4&&t<m.fightUntil?m.fighter:null;
  m.focus=cue||alternate||m.patient;''')
    change(' if((active||remap)&&view.anchored){', ''' groupBearing(view);
 view.reforming=remap;
 if(dt&&(active||remap)&&view.anchored){''')
    change(''' if(fluidRest(view,t,travel||turning,active,dx,dz)&&dt&&!changed&&!remap)
  keepFormation(s,view,t);''',''' fluidRest(view,t,travel||turning,active,dx,dz);
 retryStand(s,view,t,dt,travel||turning,active,changed||remap);''')
    change(''' }
 for(const m of g.members.values()){
  const b=m.bow;
  if(rangeStep''',''' }
 groupBearing(g);
 for(const m of g.members.values()){
  const b=m.bow;
  if(rangeStep''')
    change('  if(claim&&n.post&&', '''  if(claim&&n.landing&&n.sideX!==undefined&&(x-n.sideX)**2+(z-n.sideZ)**2<gap*gap)return false;
  if(claim&&n.landing&&(x-n.landX)**2+(z-n.landZ)**2<gap*gap)return false;
  if(claim&&n.post&&''')
    change('if(d>=old-.001||gx*gx+gz*gz>1.25**2)continue;',
           'if(d>=old-.001||!stationSector(s,g.axis,gx,gz))continue;')
    change(' if(m.post&&((m.goalX-x)', ''' if(m.post&&!stationSector(s,g.axis,m.goalX,m.goalZ)){m.post=false;m.retryPost=0;}
 if(m.post&&((m.goalX-x)''')
    change(' if(!m.post&&t>=(m.retryPost??0)&&((s.x+x-a.x)**2+(s.z+z-a.z)**2>visualRange(s)**2))planPost(s,g,m,a,t);',
           ''' const distant=(s.x+x-a.x)**2+(s.z+z-a.z)**2>visualRange(s)**2;
 if(!distant)m.blockedPatient=null;
 if(!m.post&&t>=(m.retryPost??0)&&distant){
  planPost(s,g,m,a,t);
  if(!m.post)m.blockedPatient=a;
 }''')
    change('  m.off.x=x;m.off.z=z;m.post=false;\n }\n m.vx=m.vz=0;', '''  m.off.x=x;m.off.z=z;m.post=false;m.blockedPatient=a;
 }
 if(!stationSector(s,g.axis,x,z))return false;
 m.landing=false;m.sideX=undefined;
 m.vx=m.vz=0;''')

    # Same integrator for travel, pursuit and free landings. No dt scaling.
    change('  const ex=(enemy?m.goalX:m.home.x)-off.x,ez=(enemy?m.goalZ:m.home.z)-off.z;',
           '''  const moving=!!(dx||dz||turning||g.travelling);
  cohesion(s,g,m,t,moving,enemy);
  const waiting=!enemy&&!moving&&!m.landing&&m.releaseHome;
  const ex=(enemy?m.goalX:m.landing?(m.sideX??m.landX):waiting?off.x:m.home.x)-off.x;
  const ez=(enemy?m.goalZ:m.landing?(m.sideX===undefined?m.landZ:m.sideZ):waiting?off.z:m.home.z)-off.z;''')
    change('const error=Math.max(0,d-(enemy?.035:g.resting?0:.10));',
           'const error=Math.max(0,d-(enemy?.035:m.landing||g.resting?0:.10));')
    change('const cap=catchUp?m.profile.step:enemy?(aim?1.25:.56):drift?.22+.01*m.slot:0;',
           '''const chase=enemy&&!moving;
  const cap=chase?pursuitCap(m,aim,catchUp):m.landing?Math.min(m.profile.step,.17+3*d):
   catchUp?m.profile.step:enemy?(aim?1.25:.56):drift?.22+.01*m.slot:0;''')
    change('Math.min(cap,Math.max(.65,2.5-speed),Math.sqrt(2*accel*error)',
           'Math.min(cap,Math.max(.65,2.5-speed)*(chase?1.65:1),Math.sqrt(2*accel*error)')
    change('   if(x*x+z*z<=1.35**2&&occupationOpen(s,x,z,ox,oz,enemy,m.profile)){',
           '''   if(m.landing&&(!occupationGroundOpen(s,x,z,ox,oz)||!clearPost(g,m,x,z,false))){
    m.landing=false;m.retryLand=t+.18;m.vx=m.vz=0;
   }else if(x*x+z*z<=1.35**2&&occupationOpen(s,x,z,ox,oz,enemy,m.profile)){''')
    return html.encode()


if __name__ == '__main__':
    build(shared_motion, NAME)
