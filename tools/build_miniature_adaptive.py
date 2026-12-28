"""Training-only A06 second checkpoint. Inherit the exact CP1 build."""
from build_miniature_readiness import LAB, build, readiness, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09-A06_Adaptive_Engagement_Readiness_Solo.html'


def adaptive(three):
    html = readiness(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P02-C09-A06-CP1"', '"buildId":"P-VIS-03-P02-C09-A06"')
    change('C09 A06 · Readiness (CP1)', 'C09 A06 · Adaptive Engagement & Readiness')
    hook = 'function organicContact(s,g,target,cue,t,changed){'
    change(hook, (LAB/'adaptive/participation.part').read_text()+hook)
    change('const committed=m.playCue||m.started||m.finishing||m.gesture.swing;',
           'const committed=m.response||m.gesture.swing;')
    change('const delay=cue===m.playCue?', 'const delay=cue===m.response?m.responseDelay:cue===m.playCue?')
    hook = ' const active=m.started?m.playCue:null;'
    change(hook, ' if(guardAlpha(s))return;\n' + hook)
    hook = '   const guard=guardAlpha(s),near=guard&&state.enemies.length?enemyCells():null;'
    change(hook, hook + '\n   if(guard)assignResponses(s,group,main,t);')
    hook = '    organicStroke(s,group,m,t,dt);'
    change(hook, hook + '\n    if(guard)playResponse(s,group,m,prior,t,dt,near);')
    return html.encode()


if __name__ == '__main__':
    build(adaptive, NAME)
