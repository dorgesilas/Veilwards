"""Layer C01 on the existing checked offline direction build, preserving P01."""
import argparse
import hashlib
from pathlib import Path

from build_direction import ROOT, LAB, assemble, one_replace

NAME = 'Veilwards_P-VIS-03-P01-C01_Visual_Direction_AB_Solo.html'


def stepping(three):
    html = assemble(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P01"', '"buildId":"P-VIS-03-P01-C01"')
    title = 'Veilwards · P-VIS-03-P01-C01 · Visual Direction'
    change('Veilwards — P-VIS-02-P07-P02-P03-C02 · Infantry Lab', title)
    change('Veilwards · P-VIS-03 P01 · Visual Direction', title)
    change('function directionReset(ridge=false){', '''// End the drill at Alpha's defeat. Keep UI and camera live until reset.
function directionStep(dt,frameDelta=dt){
 if(state.squads[0]?.alive)update(dt,frameDelta);
}
function directionReset(ridge=false){
 state.expeditionRecovery=newExpeditionRecovery();''')
    change('else update(dt,frameDelta);', 'else directionStep(dt,frameDelta);')
    change(' placeDirection(7,5);', (LAB/'c01/fixture.part').read_text())
    change('state.squads.filter(s=>s.alive&&!s.retired).map(s=>s.id);\n if(!ids.length)return;',
           'state.squads.filter(s=>s.regimentHalf===0&&s.alive&&!s.retired).map(s=>s.id);\n if(ids.length!==1)return;')
    # Share the exact original paints, upper silhouette and FX mirroring.
    original = (LAB/'figures.part').read_text()
    top = original[original.index('function directionGeometry'):original.index('const directionPoses')]
    top = one_replace(top, 'function directionGeometry()', 'function directionGeometry(foot=false)')
    top = one_replace(top, " for(const x of [-.052,.052])add(box(.082,.088,.115),'#383245',x,.044,.008);",
                      " if(foot)add(box(.082,.088,.115),'#383245',0,0,0);\n else{")
    top = one_replace(top, ' const geometry=new THREE.BufferGeometry();',
                      ' }\n const geometry=new THREE.BufferGeometry();')
    change(original, top + (LAB/'c01/steps.part').read_text() +
           original[original.index('function directionEffects'):])
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    data = stepping(parser.parse_args().three)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
