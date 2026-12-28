"""Opt-in Training Solo frontage trial on the MOV-02 C08 chain."""
import argparse
import hashlib
from pathlib import Path

from build_miniature_arrival import LAB, ROOT, arrival, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09_A02_Target_Oriented_Engagement_Solo.html'


def frontage(three):
    html = arrival(three).decode()
    html = one_replace(html, '"buildId":"MOV-02-C08"', '"buildId":"P-VIS-03-P02-C09-A02"')
    html = one_replace(html, 'MOV-02 · Continuous Arrival (C08 playtest)',
                       'P-VIS-03-P02-C09-A02 · Target-Oriented Engagement')
    hook = 'function occupationGoal('
    html = one_replace(html, hook, (LAB/'frontage/support.part').read_text() + hook)
    hook = '  m.goalX=gx;m.goalZ=gz;'
    html = one_replace(html, hook, hook + '''
  if(lanes&&rear&&s.type==='vanguard'&&front<-.2&&freeSupport(s,m))
   supportOpening(s,m,target,claimed,nearby,ux,uz,lateral,span);''')
    hook = ' if(!g.resting&&!(m.localMoving&&(dx||dz)))return;'
    html = one_replace(html, hook, '''
 if(enemy&&!g.travelling&&m.localMoving&&freeSupport(s,m)&&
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
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = frontage(parser.parse_args().three)
    dest = ROOT/'dist'/NAME
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(data)
    print(dest, len(data), hashlib.sha256(data).hexdigest())
