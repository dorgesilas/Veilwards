"""Opt-in Training Solo A07, based on the CP2 viewer."""
from build_miniature_adaptive import adaptive, build, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html'


def recovery(three):
    html = adaptive(three).decode()
    html = one_replace(html, '"buildId":"P-VIS-03-P02-C09-A06"',
                       '"buildId":"P-VIS-03-P02-C09-A07"')
    html = one_replace(html, 'C09 A06 · Adaptive Engagement & Readiness',
                       'C09 A07 · Melee Presentation Recovery')
    hook = ' if(group?.organic&&ready>0){'
    html = one_replace(html, hook, ''' if(m.guardDraw!==undefined&&!m.response&&!m.gesture.swing)
  ready=m.guardDraw*m.guardLane;
''' + hook)
    return html.encode()


if __name__ == '__main__':
    build(recovery, NAME)
