"""C04 Solo. Checked viewer-only amendments to the verified C03 build."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_organic import LAB, ROOT, one_replace, organic

NAME = 'Veilwards_P-VIS-03-P02-C04_Fluid_Formation_Solo.html'


def fluid(three):
    html = organic(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P02-C03"', '"buildId":"P-VIS-03-P02-C04"')
    change('P-VIS-03-P02-C03 · Organic Formation Movement', 'P-VIS-03-P02-C04 · Fluid Formation')
    # Track relative displacement, including when a route starts or ends.
    change('organic&&travelling?target&&\n   (s.x-group.tx)**2+(s.z-group.tz)**2>.18**2',
           'organic?target&&(target.x-s.x-group.tx)**2+(target.z-s.z-group.tz)**2>.18**2')
    change('if(organic&&travelling){group.tx=s.x;group.tz=s.z;}',
           'if(organic&&target){group.tx=target.x-s.x;group.tz=target.z-s.z;}')
    change('''  const leaveContact=organic&&!!group.target&&!target;
  const remap=organic&&justDeparted||formationChanged||turned||arrived||coordinated&&slotsChanged||directionRemap;
  const reassign=leaveContact||directionRemap||unifiedWarband&&(formationChanged||slotsChanged);
  const stationHeading=organic||reassign&&trackStationHeading?finalHeading:heading;''',
           '''  // The resting basis stays fixed through orders, contact and pivots.
  const restore=organic&&fluidRest(group,t,moving,target,dx,dz);
  const remap=organic?restore||formationChanged||slotsChanged:
   formationChanged||turned||arrived||coordinated&&slotsChanged||directionRemap;
  const reassign=organic?remap:directionRemap||unifiedWarband&&(formationChanged||slotsChanged);
  const stationHeading=organic?(restore?heading:group.stationHeading??heading):
   reassign&&trackStationHeading?finalHeading:heading;''')
    change('organicContact(s,group,target,main,t,changedTarget||justDeparted||arrived||slotsChanged);',
           'organicContact(s,group,target,main,t,changedTarget||slotsChanged);')
    change('organicStep(s,group,m,t,dt,dx,dz,finalHeading,reassign||justDeparted||leaveContact);',
           'fluidStep(s,group,m,t,dt,dx,dz,heading,turning);')
    # Use the existing ranking only for facing, spear readiness and real cues.
    change('(!g.travelling||selected||m.playCue===cue&&cue&&t<m.playEnd)',
           '(selected||m.playCue===cue&&cue&&t<m.playEnd)')
    change('enemy.hp<=0||enemy.retired||t>=m.playEnd||',
           'enemy.hp<=0||enemy.retired||g.target&&g.target!==enemy||t>=m.playEnd||')
    change('   separateMarch(s,group,dt);\n  }else if(!travelling)for',
           "   separateMarch(s,group,dt);\n   if(dt&&s.type==='vanguard')fluidBlades(group);\n  }else if(!travelling)for")
    source = (LAB/'organic/occupation.part').read_text()
    change(source[source.index('function organicStep'):source.index('// Recheck a changing lane')],
           (LAB/'fluid/motion.part').read_text()+'\n')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = fluid(parser.parse_args().three)
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
