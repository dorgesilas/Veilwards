"""Build the isolated A08 Training Solo playable using the A07 viewer."""
from build_miniature_adaptive import LAB, one_replace
from build_miniature_melee_recovery import build, recovery

NAME = 'Veilwards_P-VIS-03-P02-C09-A08_Simplified_Melee_Solo.html'
SOURCE = LAB/'simplified_melee'


def simplified_melee(three):
    html = recovery(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def replace_section(start, end, new):
        change(start+html.split(start, 1)[1].split(end, 1)[0]+end, new+end)

    change('"buildId":"P-VIS-03-P02-C09-A07"', '"buildId":"P-VIS-03-P02-C09-A08"')
    change('C09 A07 · Melee Presentation Recovery', 'C09 A08 · Simplified Melee')
    replace_section('function strikeFit(', 'function organicContact(', (SOURCE/'participation.part').read_text())
    change('assignResponses(s,group,main,t);', 'assignResponses(s,group,main,t,near);')

    replace_section(' const want=m.readyLock&&!committed?1:0;', 'function guardGait(',
                    ' m.preparedMelee=m.type===s.type;\n}\n'+(SOURCE/'readiness.part').read_text())
    change('p.side=0;p.guardLane=m.guardLane;p.guard=m.guardDraw||0;', 'p.side=0;p.guard??=0;')
    change(' guardGait(p,m,dx,dz,dt,reverse);', ''' guardGait(p,m,dx,dz,dt,reverse);
 p.preparedMelee=!!m.preparedMelee;
 if(p.preparedMelee)samplePreparation(s,p,m,t,s.type==='lancer');''')
    change(' const blend=spear?p.ready:clamp(-p.swing*2.2,0,1);',
           ' const blend=spear?p.ready:p.preparedMelee?p.guard:clamp(-p.swing*2.2,0,1);')
    change(' drawGuard(p,spear);\n','')
    change('firstGrip.addScaledVector(miniAxis,.064*stroke);',
           '''const retract=p.preparedMelee?spearRetraction*(blend-stroke):0;
  firstGrip.addScaledVector(miniAxis,.064*stroke-retract);''')
    replace_section(' if(m.guardDraw!==undefined&&!m.response&&!m.gesture.swing){',
                    ' let choice=spearChoices.get(m);', ''' if(m.preparedMelee){
  if(!m.readyLock&&!m.response&&!m.preparedDraw)return 0;
  const held=m.guardBlocked;
  m.guardBlocked=spearBlocked(group,slot,x,z,heading,anchor,dir,smallSoldierScale,held)||
   spearBlocked(group,slot,m.off.x,m.off.z,heading,null,dir,smallSoldierScale,held);
  return m.guardBlocked?0:1;
 }
''')
    change(' if(m.type!==\'lancer\')return ready;',''' if(m.type!=='lancer')return ready;
 if(m.preparedMelee){
  m.lastReady=ready&&organicShaftClear(group,m)?1:0;
  return m.lastReady;
 }''')
    return html.encode()


if __name__ == '__main__':
    build(simplified_melee, NAME)
