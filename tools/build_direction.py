"""Offline P01. Only transform the in-memory copy of the pinned C02 lab."""
import argparse
import hashlib
from pathlib import Path

from build_infantry import ROOT, build, one_replace

LAB = ROOT / 'src/experiments/direction'
NAME = 'Veilwards_P-VIS-03-P01_Visual_Direction_AB_Solo.html'


def assemble(three):
    html = build(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-02-P07-P02-P03-C02"', '"buildId":"P-VIS-03-P01"')
    change('</head>', (LAB/'panel.html').read_text() + '</head>')
    change('const blocked=mobile&&(portraitViewport.matches||!!embeddedPortrait);', 'const blocked=false;')
    change('const canvas=$(\'scene\'),', "let directionView='AB';\nconst canvas=$('scene'),")
    change('const span=cameraRig.span,aspect=w/h;', 'const span=cameraRig.span,aspect=w/h/directionView.length;')
    change('(_projectV.x+1)*playableView.w/2', '(_projectV.x+1)*playableView.w/2/directionView.length')
    change('p.x/w*2-1,1-p.y/h*2', 'p.x/w*2*directionView.length-1,1-p.y/h*2')
    change(' prepareIndividualVisuals(state.time);', ' directionPoses.length=0;\n prepareIndividualVisuals(state.time);')
    line, = (s for s in html.splitlines() if s.startswith('  soldier(ranged?gx-'))
    change(line, '  sampleDirection(s,i,individual,gx,gz,t,phase);')
    change(' renderer.render(scene,camera);', ' renderDirection();')
    change('submitBattlefieldScene();renderSelectedOutline();submitCanvasEffects();infantryStatus();',
           'submitBattlefieldScene();directionEffects();')
    change("if(!developmentDiagnostics&&!bootParams.has('menu')&&startTrainingGround())captainDrill('defaults');",
           (LAB/'figures.part').read_text() + '\n' + (LAB/'lab.part').read_text())
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path, help='three@0.180.0/build')
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    data = assemble(parser.parse_args().three)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
