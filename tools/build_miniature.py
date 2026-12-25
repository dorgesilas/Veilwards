"""Build the isolated P02 training playground from C02, without A/B assembly."""
import argparse
import hashlib
from pathlib import Path

from build_infantry import ROOT, build, one_replace

LAB = ROOT / 'src/experiments/miniature'
NAME = 'Veilwards_P-VIS-03-P02_Miniature_Anatomy_Solo.html'


def miniature(three):
    html = build(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-02-P07-P02-P03-C02"', '"buildId":"P-VIS-03-P02"')
    change('Veilwards — P-VIS-02-P07-P02-P03-C02 · Infantry Lab',
           'Veilwards · P-VIS-03-P02 · Miniature Anatomy')
    change('</head>', (LAB/'panel.html').read_text() + '</head>')
    change('const blocked=mobile&&(portraitViewport.matches||!!embeddedPortrait);', 'const blocked=false;')
    change('else update(dt,frameDelta);', 'else miniatureStep(dt,frameDelta);')
    change(' prepareIndividualVisuals(state.time);', ' beginMiniatures();\n prepareIndividualVisuals(state.time);')
    line, = (s for s in html.splitlines() if s.startswith('  soldier(ranged?gx-'))
    change(line, '  submitMiniature(s,i,individual,gx,gz,t,memberReady);')
    change(' const sphereInstances=finishDraw();', ' finishMiniatures();\n const sphereInstances=finishDraw();')
    change("if(!developmentDiagnostics&&!bootParams.has('menu')&&startTrainingGround())captainDrill('defaults');",
           '\n'.join((LAB/f'{part}.part').read_text() for part in ('model','motion','fixture','lab')))
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    data = miniature(parser.parse_args().three)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
