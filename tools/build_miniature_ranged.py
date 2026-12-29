"""Isolated C04 Training Solo. Compose without modifying inherited inputs."""
from build_miniature_healer import LAB, build, healer, one_replace

NAME = 'Veilwards_P-VIS-03-P03-C04_Ranged_Occupation_Solo.html'


def ranged(three):
    html = healer(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def part(name):
        return (LAB / 'ranged' / (name + '.part')).read_text()

    change('"buildId":"P-VIS-03-P03-C03"', '"buildId":"P-VIS-03-P03-C04"')
    change('P03 C03 · Mira and Archer', 'P03 C04 · Ranged occupation')
    change('const miraRecords=new WeakSet(),miraStats={',
           part('stations')+'const miraRecords=new WeakSet(),miraStats={bowRange:0,lineRange:0,')
    change('  const planted=b?.pending', '''  const focus=b?.pending?b.shot:shot&&!shot.closed&&t-shot.at<.60?shot:
   guardObservable(m.guardTarget)?m.guardTarget:null;
  if(!moving&&rangeStep(s,g,m,focus,t,dt))continue;
  if(moving||!focus)m.approaching=false;
  const planted=b?.pending''')
    change('b.pending=true;b.quick=false;', 'b.pending=true;b.checked=false;b.quick=false;')
    change('  const aim=b.pending?b.shot:m.guardTarget;', '''  if(b.pending&&!b.checked&&t>=b.start){
   b.checked=true;
   if(!personalRange(s,m,b.shot)){b.pending=false;miraStats.bowRange++;}
  }
  const aim=b.pending?b.shot:m.guardTarget;''')
    change('function equipBow(kit,p,m){','function equipBow(kit,p,m,s){')
    change('equipBow(kit,p,m);','equipBow(kit,p,m,s);')
    change('  launchStreak(p,b);', '''  if(personalRange(s,m,b.shot,p))launchStreak(p,b);
  else miraStats.bowRange++;''')
    change('g.travelling=travel;g.resting=!travel;\n const cast=castStorage(s);',
           '''g.travelling=travel;
 const cast=castStorage(s);
 const view=supportArrival(s,g,cast,t,dt,travel,turning,changed,remap,dx,dz,cells);''')
    change('''  const cue=nextGesture(cast[i],t);
  if(t>=m.watchAt)watchFriend(s,m,t,cells());
  const friend=m.watch?.alive&&!m.watch.retired?m.watch:null;
  const aim=cue||friend;
  if(i!==4&&!travel&&dt&&t>=(m.nextFoot??0)){''',
           '''  const friend=m.patient,aim=m.focus;
  if(i!==4&&!travel&&!aim&&!view.anchored&&dt&&t>=(m.nextFoot??0)){''')
    change('''  if((dx||dz)&&i!==4){
   const lag=.022+.022*((i*3+s.id)%5);
   yieldMini(s,m,-dx*lag,-dz*lag);
  }
  fluidStep(s,g,m,t,dt,dx,dz,s.heading,turning);
  if(i===4)g.hero=m.off;''',
           '''  if(travel||turning||!aim)m.approaching=false;
  if(travel||turning||!rangeStep(s,view,m,aim,t,dt))
   fluidStep(s,view,m,t,dt,dx,dz,s.heading,turning);
  if(i===4)g.hero=m.off;
  m.beforeAim=prior;
 }
 separateMarch(s,g,dt);
 for(const m of g.members.values()){
  const x=m.off.x-g.hero.x,z=m.off.z-g.hero.z,d=Math.hypot(x,z);
  if(d<.32){
   const step=Math.min(.32-d,dt*.95)/(d||1);
   yieldMini(s,m,x*step,z*step);
  }
 }
 if(dt&&view.anchored)walkAnchors(s,view,dt,dx,dz);
 for(const m of view.members.values()){
  const i=m.slot,prior=m.beforeAim,friend=m.patient,aim=m.focus;
  const cue=nextGesture(cast[i],t,s,m);''')
    change(''' separateMarch(s,g,dt);
 for(const m of g.members.values()){
  const x=m.off.x-g.hero.x,z=m.off.z-g.hero.z,d=Math.hypot(x,z);
  if(d<.32){
   const step=Math.min(.32-d,dt*.95)/(d||1);
   yieldMini(s,m,x*step,z*step);
  }
 }
 stepIndependentBanner''', ' stepIndependentBanner')
    change('m.anchored&&momentumEligible(s))placeAnchor', 'm.anchored&&(m.support||momentumEligible(s)))placeAnchor')
    change('function nextGesture(q,t){', 'function nextGesture(q,t,s,m){')
    change('   if(!cue.started){cue.started=true;', '''   if(!cue.started&&!personalRange(s,m,cue)){
    miraStats.lineRange+=3;q.first=(q.first+1)%4;q.count--;continue;
   }
   if(!cue.started){cue.started=true;''')
    change('function releaseMira(cue,p,hand){','function releaseMira(cue,p,hand,s,m){')
    change('  const k=cue.sent++,line=freeLines.pop();','''  const k=cue.sent++;
  if(!personalRange(s,m,cue,p)){miraStats.lineRange++;continue;}
  const line=freeLines.pop();''')
    change('function equipMira(m,p){',part('wands')+'function equipMira(m,p,s){')
    change('equipMira(m,p);','equipMira(m,p,s);')
    change('releaseMira(m.cue,p,handWorld.setFromMatrixPosition(miniPart));',
           '''releaseMira(m.cue,p,handWorld.setFromMatrixPosition(miniPart),s,m);
 miniRig.position.copy(firstGrip);miniRig.scale.setScalar(.27);
 miniRig.rotation.z=m.slot===4?.24:.13;
 miniPut(m.slot===4?staffBatch:rodBatch);''')
    return html.encode()


if __name__ == '__main__':
    build(ranged, NAME)
