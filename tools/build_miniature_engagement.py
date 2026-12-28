"""Opt-in Training Solo comparison on corrected MOV-02 C08."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_arrival import LAB, ROOT, arrival, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html'


def engagement(three):
    html = arrival(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"MOV-02-C08"', '"buildId":"P-VIS-03-P02-C09-A04-M01"')
    change('MOV-02 · Continuous Arrival (C08 playtest)', 'C09 A04 M01 · Engagement Spacing (Solo trial)')
    hook = 'function applyManualTarget(s,a,owner,fromQueue=false){'
    change(hook, (LAB/'engagement.part').read_text() + hook)
    hook = "if(mode==='defend')s.tacticalOrder.anchor={...destination};\n localMoveTargets.delete(s.id);s.route=[];updateManualTargetOrder(s);"
    change(hook, 'if(!fromQueue)startEngagement(s,previous);\n ' + hook)
    hook = 'function pursueTacticalTarget(s,o,target,allowed=null){'
    change(hook, hook + '\n if(continueEngagement(s,o,target))return true;')
    # Preserve the actual direction for reversal braking. Only turn the
    # formation toward the enemy, and cap walking speed during this leg.
    change('function momentumTurn(s,desired,dt,profile){',
           'function momentumTurn(s,desired,dt,profile,travelBearing=desired){')
    change('angleDelta(m.bearing,desired)', 'angleDelta(m.bearing,travelBearing)')
    change('const turn=momentum?momentumTurn(s,desired,dt,profile):null;', '''const back=momentum&&engagementSteps.has(s.tacticalOrder);
 if(back)maxSpeed=Math.min(maxSpeed,1.05);
 const facing=back?Math.atan2(s.x-next.x,s.z-next.z):desired;
 const turn=momentum?momentumTurn(s,facing,dt,profile,desired):null;''')
    # Fluid march normally faces displacement. Free members follow the
    # formation facing on this leg, after all committed/contact overrides.
    hook = 'if(!g.resting&&!(m.localMoving&&(dx||dz)))return;'
    change(hook, '''if(engagementSteps.has(s.tacticalOrder)){
  m.heading=stepAngle(m.heading,s.heading,12*dt);
  return;
 }
 ''' + hook)
    change('p.beat=(p.beat+10*travel*dt)%miniCycle;',
           '''const reverse=engagementSteps.has(s.tacticalOrder)&&dx*Math.sin(aim)+dz*Math.cos(aim)<0;
 p.beat=(p.beat+(reverse?-10:10)*travel*dt)%miniCycle;''')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = engagement(parser.parse_args().three)
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
