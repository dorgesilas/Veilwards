"""P04-C01 isolated Training Solo."""
from build_miniature_articulation import articulation, build, one_replace, LAB

NAME = 'Veilwards_P-VIS-03-P04-C01_Mounted_Review_Solo.html'


def review(three):
    html = articulation(three).decode()
    start = html.index(' // Match relaxed grip depth')
    end = html.index(' nock.copy(grip)', start)
    html = one_replace(html, html[start:end], (LAB/'articulation/longbow.part').read_text())
    return html.encode()


if __name__ == '__main__':
    build(review, NAME)
