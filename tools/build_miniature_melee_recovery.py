"""Opt-in Training Solo A07, based on the CP2 viewer."""
from build_miniature_adaptive import adaptive, build, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html'


def recovery(three):
    html = adaptive(three).decode()
    html = one_replace(html, '"buildId":"P-VIS-03-P02-C09-A06"',
                       '"buildId":"P-VIS-03-P02-C09-A07"')
    html = one_replace(html, 'C09 A06 · Adaptive Engagement & Readiness',
                       'C09 A07 · Melee Presentation Recovery')
    hook = ' const active=spearEngaged(group)&&(!group.organic||m.spearRank);'
    html = one_replace(html, hook, hook + '''
 if(m.guardDraw!==undefined&&!m.response&&!m.gesture.swing){
  if(!m.guardDraw||!m.guardLane)return 0;
  const held=m.guardBlocked;
  m.guardBlocked=spearBlocked(group,slot,x,z,heading,anchor,dir,smallSoldierScale,held)||
   spearBlocked(group,slot,m.off.x,m.off.z,heading,null,dir,smallSoldierScale,held);
  return m.guardBlocked?0:m.guardDraw;
 }''')
    return html.encode()


if __name__ == '__main__':
    build(recovery, NAME)
