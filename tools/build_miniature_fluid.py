"""Isolated C04 Solo. Apply checked viewer-only edits to C03 in memory."""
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
    change('P-VIS-03-P02-C03 · Organic Formation Movement',
           'P-VIS-03-P02-C04 · Fluid Formation')
    previous = (LAB/'organic/occupation.part').read_text()
    # Keep the finite stroke sequencer and actual shaft guard verbatim.
    stroke = previous[previous.index('// Keep the accepted'):previous.index('function organicStep')]
    guard = previous[previous.index('// Recheck a changing lane'):]
    change(previous, (LAB/'fluid/formation.part').read_text() + stroke + guard)

    change('  if(travelling&&!organic){\n   if(reassign)assignCoordinatedStations',
           '''  if(organic){
   fluidPlan(s,group,target,main,t,slotsChanged||formationChanged,changedTarget,
             travelling||turning,heading,enemyCells);
  }else if(travelling){
   if(reassign)assignCoordinatedStations''')
    change('''   organicContact(s,group,target,main,t,changedTarget||justDeparted||arrived||slotsChanged);
   for(const m of group.members.values()){
    organicStep(s,group,m,t,dt,dx,dz,finalHeading,reassign||justDeparted||leaveContact);''',
           '''   for(const m of group.members.values()){
    fluidStep(s,group,m,t,dt,dx,dz,finalHeading,turning);''')
    # A heading change no longer requests a match in the fluid path.
    change('const trackStationHeading=unifiedRecovery&&', 'const trackStationHeading=!organic&&unifiedRecovery&&')
    change('  const leaveContact=organic&&!!group.target&&!target;\n  const remap=organic&&justDeparted||',
           '  const remap=')
    change('const reassign=leaveContact||directionRemap||', 'const reassign=directionRemap||')
    change('const stationHeading=organic||reassign&&', 'const stationHeading=reassign&&')
    change('''  const targetMoved=organic&&travelling?target&&
   (s.x-group.tx)**2+(s.z-group.tz)**2>.18**2:(target&&''',
           '  const targetMoved=(target&&')
    change('   if(organic&&travelling){group.tx=s.x;group.tz=s.z;}\n', '')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = fluid(parser.parse_args().three)
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
