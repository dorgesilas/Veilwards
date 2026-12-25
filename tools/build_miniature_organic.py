"""Checked C03 presentation hooks over the unmodified C02 delivery."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_parity import LAB, ROOT, one_replace, parity

NAME = 'Veilwards_P-VIS-03-P02-C03_Organic_Formation_Movement_Solo.html'


def organic(three):
    html = parity(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P02-C02"', '"buildId":"P-VIS-03-P02-C03"')
    change('P-VIS-03-P02-C02 · Animation Parity', 'P-VIS-03-P02-C03 · Organic Formation Movement')
    change('function prepareOccupation(t,dt){',
           (LAB/'organic/occupation.part').read_text()+'\nfunction prepareOccupation(t,dt){')
    change('  const incompatible=(continuous?travelling:moving)||', '''  const organic=state.training&&steadyRegiment&&useMeleeLanes(s)&&(s.type==='vanguard'||s.type==='lancer');
  group.organic=organic;
  const incompatible=!organic&&(continuous?travelling:moving)||''')
    change('  if(target&&(target.x-s.x)**2+(target.z-s.z)**2>(main.range+.28)**2)',
           '  if(target&&(target.x-s.x)**2+(target.z-s.z)**2>(organic?s.range+.001:main.range+.28)**2)')
    change('  if(order?.kind===\'manualAttack\'&&order.stage===\'target\'&&target&&target.id!==order.targetId)',
           "  if((!organic||t!==main?.at)&&order?.kind==='manualAttack'&&order.stage==='target'&&target&&target.id!==order.targetId)")
    change('   target=targets.main;backupTarget=targets.backup;',
           '''   target=organic&&main?.at===t&&target?target:targets.main;backupTarget=targets.backup;
   if(organic&&target?.retired)target=null;''')
    change('  const remap=formationChanged||turned||arrived||',
           '''  const leaveContact=organic&&!!group.target&&!target;
  const remap=organic&&justDeparted||formationChanged||turned||arrived||''')
    change('  const reassign=directionRemap||', '  const reassign=leaveContact||directionRemap||')
    change('  const stationHeading=reassign&&trackStationHeading?finalHeading:heading;',
           '  const stationHeading=organic||reassign&&trackStationHeading?finalHeading:heading;')
    change('  if(travelling){\n   if(reassign)assignCoordinatedStations',
           '  if(travelling&&!organic){\n   if(reassign)assignCoordinatedStations')
    change('   if(continuous)group.next=t+.32;', '''   if(continuous)group.next=t+.32;
   if(organic&&travelling){group.tx=s.x;group.tz=s.z;}''')
    change('  const targetMoved=(target&&', '''  const targetMoved=organic&&travelling?target&&
   (s.x-group.tx)**2+(s.z-group.tz)**2>.18**2:(target&&''')
    change('  if(!travelling)for(const m of group.members.values()){', '''  if(organic){
   organicContact(s,group,target,main,t,changedTarget||justDeparted||arrived||slotsChanged);
   for(const m of group.members.values()){
    organicStep(s,group,m,t,dt,dx,dz,finalHeading,reassign||justDeparted||leaveContact);
    organicStroke(s,group,m,t,dt);
   }
   separateMarch(s,group,dt);
  }else if(!travelling)for(const m of group.members.values()){''')
    change('const delay=(cue.opening?', 'const delay=cue===m.playCue?m.playDelay:(cue.opening?')
    change('group.target.retired&&!group.travelling;', 'group.target.retired&&(!group.travelling||group.organic);')
    change(' const active=spearEngaged(group);', ' const active=spearEngaged(group)&&(!group.organic||m.spearRank);')
    change('  choice.time=t;\n  choice.until=t;', '''  if(group.organic)ready=Math.min(ready,Math.max(0,choice.result-5*Math.max(0,t-choice.time)));
  choice.time=t;
  choice.until=t;''')
    change('d2>=.22*.22||a.finishing', 'd2>=.28*.28||a.finishing')
    change('(.22-d)/(a.finishing', '(.28-d)/(a.finishing')
    change(' m.readyTime=t;m.lastReady=ready;', ''' if(group?.organic&&ready>0){
  if(!organicShaftClear(group,m))ready=0;
  else ready=Math.min(ready,(m.lastReady??0)+dt*10);
 }
 m.readyTime=t;m.lastReady=ready;''')
    return html.encode()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('three',type=Path)
    data=organic(parser.parse_args().three)
    output=ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output,len(data),hashlib.sha256(data).hexdigest())
