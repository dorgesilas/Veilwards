"""Viewer-local arm guides for C03. Compose with the pinned C02 builder."""
from build_captain_facing import corrected, build, LAB, one_replace

NAME = 'Veilwards_P-VIS-03-P04-C03_Compact_Poses_Solo.html'


def compact(three):
    html = corrected(three).decode()
    anchor = 'function captainArm(type,side,elbow,hand){'
    html = one_replace(html, anchor, (LAB/'compact/pose.part').read_text() + anchor)
    start = html.index(' reachAxis.subVectors(hand,captainSocket);', html.index(anchor))
    end = html.index(' const coat=type', start)
    original = html[start:end]
    html = html[:start] + """ if(type!=='lancer')compactArm(type,side,elbow,hand);
 else{
""" + original + ' }\n' + html[end:]
    html = one_replace(html, 'P04 C02 · Captain facing and mounted review',
                       'P04 C03 · Compact captain poses')
    return one_replace(html, '"buildId":"P-VIS-03-P04-C02"',
                       '"buildId":"P-VIS-03-P04-C03"').encode()


if __name__ == '__main__':
    build(compact, NAME)
