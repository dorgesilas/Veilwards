"""Opt-in Training Solo. Independent fixture/viewer switches for paired replays."""
from build_miniature_ranged import LAB, build, ranged, one_replace

NAME = 'Veilwards_P-VIS-03-P03-C05_Unified_Occupation_Solo.html'


def unified(three, *, shared=True, viewer=True):
    html = ranged(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P03-C04"', '"buildId":"P-VIS-03-P03-C05"')
    change('P03 C04 · Ranged occupation', 'P03 C05 · Unified occupation')
    if viewer:
        start = html.index('function personalRange(')
        end = html.index('function supportArrival(', start)
        change(html[start:end], (LAB / 'unified/stations.part').read_text())
        change('if(moving||!focus)m.approaching=false;', 'if(moving||!focus)m.post=false;')
        change('if(travel||turning||!aim)m.approaching=false;', 'if(travel||turning||!aim)m.post=false;')
        change('miniRig.position.copy(firstGrip);miniRig.scale.setScalar(.27);',
               'miniRig.position.copy(secondGrip);miniRig.scale.setScalar(.27);')
        change('miniRig.rotation.z=m.slot===4?.24:.13;', 'miniRig.rotation.z=m.slot===4?-.24:-.13;')
    if shared:
        change(html[html.index('function enterRole('):html.index('function spawnMira(')],
               'function enterRole(role){chooseRole(role);syncRoles();}\n')
        change("supportDrill=!legacy&&requested==='healer';", "supportDrill=false;")
        change("if(supportDrill)spawnMira();", "if(!legacy)spawnMira();")
        change("supportDrill&&type==='archer'?8:lanes[type],\n    supportDrill&&type==='archer'?3:5",
               "lanes[type],5")
        change('if(!ridge&&!legacy&&!supportDrill)', 'if(!ridge&&!legacy)')
        change('chosenRole=role;\n replaceViewerSelection', """chosenRole=role;
 supportDrill=role==='healer';
 replaceViewerSelection""")
        change("role!=='healer'&&!liveRole(role)", "!liveRole(role)")
        change('if(survivor)chooseRole', 'if(survivor&&!liveRole(chosenRole))chooseRole')
        change('3 Archer · Tap ground', '3 Archer · 4 Mira · Tap ground')
    return html.encode()


if __name__ == '__main__':
    build(unified, NAME)
