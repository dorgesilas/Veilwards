"""A10 Training Solo experiment. Compose from the original A09 sources."""
from build_miniature_polish import LAB, build, one_replace, polish

NAME = 'Veilwards_P-VIS-03-P02-C09-A10_Independent_Guards_Solo.html'
SOURCE = LAB/'guards'


def guards(three):
    html = polish(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def section(start, end, new):
        a = html.index(start)
        change(html[a:html.index(end, a)], new)

    change('"buildId":"P-VIS-03-P02-C09-A09"', '"buildId":"P-VIS-03-P02-C09-A10"')
    change('C09 A09 · Melee Polish', 'C09 A10 · Independent Guards')
    section('function watchThreat(', 'function guardMember(', (SOURCE/'awareness.part').read_text())
    # Pending turns have a real deadline. Keep their bearing through release,
    # without ever assigning a personal threat from an attack event.
    # A click on the very same live target can replace a Move just as its
    # automatic hit lands. Keep the reservation, including its original time.
    change('m.responseOrder!==s.tacticalOrder||g.target',
           '(m.responseOrder!==s.tacticalOrder&&s.tacticalOrder?.targetId!==e.id)||g.target')
    section('   if(!interrupted&&m.responseStart&&Math.hypot', '   if(interrupted)m.choice',
            '   m.heading=prior;\n')
    change(' const active=m.responseStart?m.response:null;', ''' if(cue&&!m.response){
  m.guardNext=t;
  guardMember(s,m,t,dt,prior,cells);
 }
 const active=m.responseStart?m.response:null;''')
    change(' const committed=m.response||m.gesture.swing;',
           ' const committed=m.response;')
    change('  m.goalX=gx;m.goalZ=gz;\n  return;', '''  m.goalX=gx;m.goalZ=gz;
  if(guardAlpha(s))preferStation(s,m,target,claimed,nearby);
  return;''')
    change('function organicContact(', (SOURCE/'station.part').read_text()+'function organicContact(')
    change('function shaftAtPose(s,m,p,draw,slide){\n const yaw=p.yaw,sn=',
           'function shaftAtPose(s,m,p,draw,slide,yaw=p.yaw){\n const sn=')
    section('function settleShaft(', 'function swordPose(', (SOURCE/'shaft.part').read_text())
    section('function protectBlade(', 'function samplePreparation(', (SOURCE/'blade.part').read_text())
    # Keep the authored preparation clock independent of the clearance cap.
    assert html.count('  p.preparedFrom=p.guard;') == 2
    html = html.replace('  p.preparedFrom=p.guard;', '  p.preparedFrom=p.requestDraw??p.guard;')
    change(' if(spear)settleShaft(s,m,p,t,safe);',' p.requestDraw=p.guard;\n if(spear)settleShaft(s,m,p,t,safe);')
    return html.encode()


if __name__ == '__main__':
    build(guards, NAME)
