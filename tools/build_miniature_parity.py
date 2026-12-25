"""Assemble VIS-19 from C01 with checked, lab-only occupation hooks."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_slim import LAB, ROOT, one_replace, slim

NAME = 'Veilwards_P-VIS-03-P02-C02_Animation_Parity_Solo.html'


def parity(three):
    html = slim(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P02-C01"', '"buildId":"P-VIS-03-P02-C02"')
    change('P-VIS-03-P02-C01 · Slim Miniatures', 'P-VIS-03-P02-C02 · Animation Parity')
    change((LAB/'slim/motion.part').read_text(),
           (LAB/'parity/view.part').read_text() + (LAB/'parity/motion.part').read_text())
    change("miniGeometry(add=>add(new THREE.BoxGeometry(.039,.114,.052),'#383245'))",
           """miniGeometry((add,rings)=>rings(8,[
 [-.057,.009,.012],[-.050,.013,.017],[-.028,.015,.020],
 [.030,.0165,.022],[.049,.014,.019],[.057,.008,.011]],'#383245'))""")

    # Large infantry compression makes every peer depend on slot zero.
    # Retain the accepted conservative spear check before removing the
    # large-kit inset from drawing. Also check the actual station layout.
    blocked = 'spearBlocked(group,slot,x,z,heading,anchor,dir,smallSoldierScale,choice.blocked)'
    change(blocked+';', blocked+'''||
   spearBlocked(group,slot,m.off.x,m.off.z,heading,null,dir,smallSoldierScale,choice.blocked);''')
    change('  const memberReady=lanceGroup', '  const clearanceReady=lanceGroup')
    change('    individual.heading??body,centerMember,vd,t,ready,s.formation,!!spearBand):ready;',
           '''    individual.heading??body,centerMember,vd,t,ready,s.formation,!!spearBand):ready;
  const memberReady=miniReady(individual,t,clearanceReady,lanceGroup);
  dx=individual.x||0;dz=individual.z||0;''')
    change('const anchor=infantryAnchor(s,occupation);','const anchor=null;')
    # Match the previously displayed root including its small attack reach.
    change("const distances=members.map(m=>stations.map(p=>(p.x-m.off.x)**2+(p.z-m.off.z)**2));",
           """const distances=members.map(m=>{
  const x=m.off.x+(m.displayX||0),z=m.off.z+(m.displayZ||0);
  return stations.map(p=>(p.x-x)**2+(p.z-z)**2);
 });""")
    change('slotsChanged||arrived||directionChanged);',
           'slotsChanged||arrived||directionChanged||justDeparted&&!!group.target);')
    change('   const progress=clamp((age-delay)/duration,0,1);', '''   const progress=clamp((age-delay)/duration,0,1);
   if(progress>.02&&progress<1){
    m.finishAt=cue.at+delay+duration;m.strokeCue=cue;
   }''')
    change('    if(reassign){\n     const [x,z]=group.layout.soldiers', '''    if(justDeparted){
     m.finishing=t<m.finishAt&&m.sequenceCue===m.strokeCue;
     m.departAt=m.finishing?m.finishAt:t;
    }
    if(reassign){
     const [x,z]=group.layout.soldiers''')
    change('    stepLooseMarch(s,m,heading,dx,dz,t,dt,consolidated,', '''    if(finishMiniStroke(s,m,t,dt,dx,dz,group.attackers))continue;
    stepLooseMarch(s,m,heading,dx,dz,t,dt,consolidated,''')
    change('   group.target=group.backupTarget=null;', '''   separateMarch(s,group,dt);
   group.target=group.backupTarget=null;''')
    change('   if(warbandCarry)carryArrivalOffset(s,m.off', '''   if(finishMiniStroke(s,m,t,dt,dx,dz,group.attackers))continue;
   if(warbandCarry)carryArrivalOffset(s,m.off''')
    change('   stepIndependentBanner(group,t,dt,travelling,slotsChanged||justDeparted||arrived,unifiedRecovery,',
           '''   if(steadyRegiment)stepMiniBanner(s,group,t,dt,travelling);
   else stepIndependentBanner(group,t,dt,travelling,slotsChanged||justDeparted||arrived,unifiedRecovery,''')
    change('bannerX/shown.length),baseY,z+', 'bannerX/shown.length),flag?.height??baseY,z+')
    change(' for(const id of occupationAttacks.keys())if(!seen.has(id))occupationAttacks.delete(id);',
           ' for(const id of occupationAttacks.keys())if(!seen.has(id))occupationAttacks.delete(id);\n pruneMiniatures();')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = parity(parser.parse_args().three)
    output = ROOT / 'dist' / NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
