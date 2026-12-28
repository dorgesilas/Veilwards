"""Opt-in Training Solo frontage trial on the MOV-02 C08 chain."""
import argparse
import hashlib
from pathlib import Path

from build_miniature_arrival import LAB, ROOT, arrival, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09_A03_Contact_Front_Solo.html'


def frontage(three):
    html = arrival(three).decode()
    html = one_replace(html, '"buildId":"MOV-02-C08"', '"buildId":"P-VIS-03-P02-C09-A03"')
    html = one_replace(html, 'MOV-02 · Continuous Arrival (C08 playtest)',
                       'P-VIS-03-P02-C09-A03 · Contact Front')
    hook = 'function occupationGoal('
    html = one_replace(html, hook, (LAB/'frontage/support.part').read_text() + hook)
    hook = '  }else if(remap||slotsChanged||settle||changedTarget||'
    html = one_replace(html, hook, hook+'(arrived&&organic&&target&&momentumEligible(s)&&isFlatBattlefield())||')
    hook = '  m.goalX=m.home.x;m.goalZ=m.home.z;'
    html = one_replace(html, hook, hook+'m.onFront=false;')
    hook = '   occupationGoal(s,m,m.profile,aim,rear,side,aggression,claimed,hero,nearby,cs,sn);'
    html = one_replace(html, hook, hook + '''
   if(!group.travelling&&s.regimentHalf===0&&momentumEligible(s)&&useMeleeLanes(s)&&!m.isBackup){
    const dx=aim.x-s.x,dz=aim.z-s.z,d=Math.hypot(dx,dz);
    if(d>.001)contactFront(s,m,aim,claimed,nearby,dx/d,dz/d,(m.home.x*dz-m.home.z*dx)/d,d,rear,aggression);
   }''')
    hook = 'enemy?(aim?1.25:.56)'
    html = one_replace(html, hook, 'enemy?(aim?1.25:m.onFront&&!g.travelling?1.04:.56)')
    hook = ' if(!g.resting&&!(m.localMoving&&(dx||dz)))return;'
    html = one_replace(html, hook, '''
 if(enemy&&!g.travelling&&m.onFront&&!m.playCue&&!m.anchored&&
    supportGround(s.x+off.x,s.z+off.z,terrain(s.x+off.x,s.z+off.z))){
  m.heading=stepAngle(m.heading,Math.atan2(enemy.x-s.x-off.x,enemy.z-s.z-off.z),5*dt);
  return;
 }
''' + hook)
    # A retained standing point is the visible origin until walkAnchors releases it.
    html = one_replace(html, '   const x=target.x-s.x-m.off.x,z=target.z-s.z-m.off.z;',
                       '''   const retained=fresh&&m.anchored&&s.regimentHalf===0&&momentumEligible(s);
   const x=target.x-s.x-(retained?m.anchorX:m.off.x);
   const z=target.z-s.z-(retained?m.anchorZ:m.off.z);''')
    hook = '</nav></footer>'
    html = one_replace(html,hook,'</nav><nav><button>Reset + line</button><button>Reset + solo</button></nav></footer>')
    # Append the buttons in the footer to retain existing control indices.
    hook = 'controls.forEach((button,i)=>button.onclick=actions[i]);'
    html = one_replace(html,hook,(LAB/'frontage/review.part').read_text() +
                       'actions.push(()=>reviewFront(true),()=>reviewFront(false));\n' + hook)
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = frontage(parser.parse_args().three)
    dest = ROOT/'dist'/NAME
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(data)
    print(dest, len(data), hashlib.sha256(data).hexdigest())
