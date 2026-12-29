"""P04-C01 isolated Training Solo."""
from build_miniature_articulation import articulation, build, one_replace, LAB

NAME = 'Veilwards_P-VIS-03-P04-C01_Mounted_Review_Solo.html'


def review(three):
    html = articulation(three).decode()
    start = html.index(' // Match relaxed grip depth')
    end = html.index(' nock.copy(grip)', start)
    html = one_replace(html, html[start:end], (LAB/'articulation/longbow.part').read_text())
    html = one_replace(html, '-.112,.196+.082*r', '-.155,.196+.082*r')
    html = one_replace(html, '.064+.054*r-.060*d', '.084+.054*r-.040*d')
    parts = LAB/'mounted'
    hook = 'if(startTrainingGround())resetMiniatures();'
    html = one_replace(html, hook, (parts/'art.part').read_text() +
                       (parts/'review.part').read_text() + hook)
    html = one_replace(html, ' chooseRole(chosenRole);\n if(typeof syncRoles',
                       ' chooseRole(chosenRole);refreshReview();\n if(typeof syncRoles')
    html = one_replace(html, 'P03 C10 · Post-attack recovery and materials',
                       'P04 C01 · Mounted review')
    html = one_replace(html, '"buildId":"P-VIS-03-P03-C10"',
                       '"buildId":"P-VIS-03-P04-C01"')
    return html.encode()


if __name__ == '__main__':
    build(review, NAME)
