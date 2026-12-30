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
    html = one_replace(html, prior, shared + walk + (folder/'footwork.part').read_text())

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

    # Checkpoint 2 baseline fighting gait hook (superseded by CF-34 in Checkpoint 3).
    html = one_replace(html, ' const travel=speed>.14?Math.min(speed,2.5):0;',
                       ''' const fighting=m.foot?.stride===t;
 const travel=fighting?speed:speed>.14?Math.min(speed,2.5):0;''')
    html = one_replace(html, '(reverse?-10:10)*travel*dt',
                       '(reverse?-1:1)*(fighting?19:10)*travel*dt')
    html = one_replace(html, ' guardGait(p,m,dx,dz,dt,reverse);',
                       ''' guardGait(p,m,dx,dz,dt,reverse);
 if(fighting||m.foot?.placed&&!m.foot.returning&&!travel){
  p.leftLift*=.58;p.rightLift*=.58;p.stride*=.62;p.bounce*=.45;
  p.fighting=true;
 }else p.fighting=false;''')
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
