"""P04-C06 isolated Training Solo dueling footwork over the pinned C04 viewer."""
from build_footwork import cinematic, LAB, one_replace, build

NAME = 'Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html'


def dueling(html):
    folder = LAB/'dueling'
    prior = (LAB/'footwork/station.part').read_text()
    # Retain C04 keys, accepted-order observation and normal return controller.
    shared = prior[:prior.index('// The existing neighborhood')]
    walk = prior[prior.index('function walkCombatAnchor'):prior.index('function combatFootwork')]
    walk = walk[:walk.index(' if(f.active)')] + walk[walk.index(' // A new recipient'):]
    html = one_replace(
        html,
        prior,
        shared + walk + (folder/'footwork.part').read_text() + (folder/'weight.part').read_text(),
    )

    # CF-33: Keep each moving figure and pausing initiator focused on its own
    # opponent, restoring normal threat awareness outside the maneuver.
    html = one_replace(html, """
  if(m.foot?.placed&&!m.foot.returning){
   const watch=m.guardTarget||m.foot.enemy;
   if(guardObservable(watch)){
    const bearing=Math.atan2(watch.x-s.x-footX(m),watch.z-s.z-footZ(m));
    p.yaw=stepAngle(before,bearing,(bow?9:11)*dt);
   }
  }""", """
  if(m.foot?.placed&&!m.foot.returning){
   const locked=m.foot.active||m.foot.paused;
   const watch=locked?m.foot.enemy:(m.guardTarget||m.foot.enemy);
   if(guardObservable(watch)){
    const bearing=Math.atan2(watch.x-s.x-footX(m),watch.z-s.z-footZ(m));
    p.yaw=stepAngle(before,bearing,(bow?9:11)*dt);
   }
  }""")

    # CF-34 Trial B: Progress-driven lead-foot step, weight transfer and gather
    # during ordinary dueling steps; preserve accelerated fast-finish & normal march gait.
    html = one_replace(html, ' const travel=speed>.14?Math.min(speed,2.5):0;',
                       ''' const fighting=m.foot?.stride===t;
 const duelingStep=!!(m.foot&&!m.foot.fast&&m.foot.wfDist>1e-6&&(m.foot.active||fighting&&m.foot.stepProg>=1));
 const travel=duelingStep?0:fighting?speed:speed>.14?Math.min(speed,2.5):0;''')
    html = one_replace(html, '(reverse?-10:10)*travel*dt',
                       '(reverse?-1:1)*(fighting?19:10)*travel*dt')
    html = one_replace(html, ' guardGait(p,m,dx,dz,dt,reverse);',
                       ''' guardGait(p,m,dx,dz,dt,reverse);
 if(fighting||m.foot?.placed&&!m.foot.returning&&!travel){
  p.leftLift*=.58;p.rightLift*=.58;p.stride*=.62;p.bounce*=.45;
  p.fighting=true;
 }else p.fighting=false;
 sampleWeightTransfer(s,i,m,p,gx,gz,t,dt);''')

    # Follower boot and upper-body weight-transfer application (zero allocation).
    html = one_replace(html, ''' miniRig.scale.setScalar(size);miniRig.position.set(p.x,p.ground+.009,p.z);
 miniRig.rotation.set(0,0,0);miniRig.updateMatrix();
 miniShadow.setMatrixAt(miniShadow.count++,miniRig.matrix);
 miniRig.position.y=base;miniRig.rotation.y=p.yaw;miniRig.updateMatrix();''',
                       ''' const wfCs=p.wfBodyX||p.wfBodyZ?Math.cos(p.yaw):1,wfSn=p.wfBodyX||p.wfBodyZ?Math.sin(p.yaw):0;
 const wfShX=size*((p.wfBodyX||0)*wfCs+(p.wfBodyZ||0)*wfSn),wfShZ=size*(-(p.wfBodyX||0)*wfSn+(p.wfBodyZ||0)*wfCs);
 miniRig.scale.setScalar(size);miniRig.position.set(p.x+wfShX,p.ground+.009,p.z+wfShZ);
 miniRig.rotation.set(0,0,0);miniRig.updateMatrix();
 miniShadow.setMatrixAt(miniShadow.count++,miniRig.matrix);
 miniRig.position.set(p.x,base,p.z);miniRig.rotation.y=p.yaw;miniRig.updateMatrix();''')

    html = one_replace(html, ''' miniRig.position.set(-.031-p.side,.057+p.leftLift,.008-p.stride);miniPut(miniBoots);
 miniRig.position.set(.031+p.side,.057+p.rightLift,.008+p.stride);miniPut(miniBoots);
 miniRoot.elements[13]+=size*p.bounce;''',
                       ''' miniRig.position.set(-.031-p.side+(p.wfLX||0),.057+p.leftLift+(p.wfLLift||0)+(p.wfLY||0),.008-p.stride+(p.wfLZ||0));miniPut(miniBoots);
 miniRig.position.set(.031+p.side+(p.wfRX||0),.057+p.rightLift+(p.wfRLift||0)+(p.wfRY||0),.008+p.stride+(p.wfRZ||0));miniPut(miniBoots);
 miniRoot.elements[12]+=wfShX;
 miniRoot.elements[13]+=size*(p.bounce+(p.wfBodyY||0));
 miniRoot.elements[14]+=wfShZ;''')

    # Captain articulated 2-link 3D leg IK and upper-body weight transfer.
    if "function captainLeg(" in html:
        html = one_replace(html, '''function captainLeg(side,p){
 const left=side<0;
 const x=side*(.031+p.side+.012*p.stance);
 const z=.008+side*(p.stride-.043*p.stance);
 const lift=left?p.leftLift:p.rightLift;
 miniRig.position.set(x,.057+lift,z);miniRig.scale.setScalar(1);miniRig.quaternion.identity();
 miniPut(miniBoots);
 ankleJoint.set(x,.083+lift,z);
 hipJoint.set(side*.029,.18+p.rise,p.weight);
 const dz=ankleJoint.z-hipJoint.z,dy=hipJoint.y-ankleJoint.y;
 const flex=Math.sqrt(Math.max(.00004,.056**2-(dy*dy+dz*dz)/4));
 const bend=flex/Math.hypot(dy,dz);
 kneeJoint.lerpVectors(ankleJoint,hipJoint,.5);
 kneeJoint.y+=dz*bend;kneeJoint.z+=dy*bend;
 bowSpan(captainLegs,ankleJoint,kneeJoint);bowSpan(captainLegs,kneeJoint,hipJoint);
}''', '''function captainLeg(side,p){
 const left=side<0;
 const x=side*(.031+p.side+.012*p.stance)+(left?(p.wfLX||0):(p.wfRX||0));
 const z=.008+side*(p.stride-.043*p.stance)+(left?(p.wfLZ||0):(p.wfRZ||0));
 const lift=(left?p.leftLift+(p.wfLLift||0)+(p.wfLY||0):p.rightLift+(p.wfRLift||0)+(p.wfRY||0));
 miniRig.position.set(x,.057+lift,z);miniRig.scale.setScalar(1);miniRig.quaternion.identity();
 miniPut(miniBoots);
 ankleJoint.set(x,.083+lift,z);
 hipJoint.set(side*.029+(p.wfBodyX||0),.18+p.rise+(p.wfBodyY||0),p.weight+(p.wfBodyZ||0));
 const dx=ankleJoint.x-hipJoint.x,dz=ankleJoint.z-hipJoint.z,dy=hipJoint.y-ankleJoint.y;
 const d2=dx*dx+dy*dy+dz*dz;
 const flex=Math.sqrt(Math.max(.00004,.056**2-d2/4));
 const bend=flex/(Math.hypot(dy,dz)||1e-6);
 kneeJoint.lerpVectors(ankleJoint,hipJoint,.5);
 kneeJoint.y+=dz*bend;kneeJoint.z+=dy*bend;
 bowSpan(captainLegs,ankleJoint,kneeJoint);bowSpan(captainLegs,kneeJoint,hipJoint);
}''')
        html = one_replace(html, ''' beltFrame.makeRotationX(p.lean);
 beltFrame.setPosition(0,p.rise+.18*(1-Math.cos(p.lean)),p.weight-.18*Math.sin(p.lean));''',
                           ''' beltFrame.makeRotationX(p.lean);
 if(p.wfRoll){
  const cr=Math.cos(p.wfRoll),sr=Math.sin(p.wfRoll),e=beltFrame.elements;
  const e0=e[0],e1=e[1],e2=e[2],e4=e[4],e5=e[5],e6=e[6];
  e[0]=e0*cr+e4*sr;e[1]=e1*cr+e5*sr;e[2]=e2*cr+e6*sr;
  e[4]=-e0*sr+e4*cr;e[5]=-e1*sr+e5*cr;e[6]=-e2*sr+e6*cr;
 }
 beltFrame.setPosition(p.wfBodyX||0,p.rise+(p.wfBodyY||0)+.18*(1-Math.cos(p.lean)),p.weight+(p.wfBodyZ||0)-.18*Math.sin(p.lean));''')
    if "function captainCurve(" in html:
        html = one_replace(html, 'const stance=plant?1-p.gait:0;',
                       'const stance=plant?1-p.gait*(p.fighting?.2:1):0;')

    if 'reviewControls();' in html:
        html = one_replace(html, 'reviewControls();', 'reviewControls();\n'+(folder/'controls.part').read_text())
        html = one_replace(html, '#miniLab{z-index:9999;', (folder/'tuning.css').read_text()+'#miniLab{z-index:9999;')
    return html


def build_dueling(three):
    html = dueling(cinematic(three).decode())
    html = one_replace(html, 'P04 C04 · Cinematic footwork', 'P04 C06 · Dueling footwork')
    return one_replace(html, '"buildId":"P-VIS-03-P04-C04"', '"buildId":"P-VIS-03-P04-C06"').encode()


if __name__ == '__main__':
    build(build_dueling, NAME)
