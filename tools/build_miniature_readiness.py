"""Opt-in Training viewer, checkpoint 1 on M01."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_engagement import LAB, ROOT, engagement, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09-A06_CP1_Readiness_Solo.html'


def readiness(three):
    html = engagement(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P02-C09-A04-M01"', '"buildId":"P-VIS-03-P02-C09-A06-CP1"')
    change('C09 A04 M01 · Engagement Spacing (Solo trial)', 'C09 A06 · Readiness (CP1)')
    hook = 'function organicContact(s,g,target,cue,t,changed){'
    change(hook, (LAB/'adaptive/guard.part').read_text() + hook)
    hook = '   organicContact(s,group,target,main,t,changedTarget||slotsChanged);'
    change(hook, hook + '''
   const guard=guardAlpha(s),near=guard&&state.enemies.length?enemyCells():null;''')
    hook = '    fluidStep(s,group,m,t,dt,dx,dz,heading,turning);'
    change(hook, '''    const prior=m.heading;
''' + hook + '''
    if(guard)guardMember(s,m,t,dt,prior,near);''')
    change('const reverse=engagementSteps.has(s.tacticalOrder)&&',
           'const reverse=(engagementSteps.has(s.tacticalOrder)||m.guarding)&&')
    hook = 'if(m.anchored&&momentumEligible(s))placeAnchor(s,m,p);'
    change(hook, hook + '\n guardGait(p,m,dx,dz,dt);')
    change('set(-.031,.057+p.leftLift', 'set(-.031-p.side,.057+p.leftLift')
    change('set(.031,.057+p.rightLift', 'set(.031+p.side,.057+p.rightLift')
    hook = " miniRig.rotation.set(miniKey[3],miniKey[4],0,'YXZ');"
    change(hook, ' drawGuard(p,spear);\n' + hook)
    return html.encode()


def build(builder, name):
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = builder(parser.parse_args().three)
    output = ROOT/'dist'/name
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())


if __name__ == '__main__':
    build(readiness, NAME)
