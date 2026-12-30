"""P04-C05 isolated Training Solo refinement over the pinned C04 viewer."""
from build_footwork import cinematic, LAB, one_replace, build

NAME = 'Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html'


def refine(html):
    folder = LAB/'refine'
    prior = (LAB/'footwork/station.part').read_text()
    # Retain C04 keys, accepted-order observation and normal return controller.
    shared = prior[:prior.index('// The existing neighborhood')]
    walk = prior[prior.index('function walkCombatAnchor'):prior.index('function combatFootwork')]
    walk = walk[:walk.index(' if(f.active)')] + walk[walk.index(' // A new recipient'):]
    html = one_replace(html, prior, shared + walk + (folder/'chain.part').read_text())
    html = one_replace(html, ' const travel=speed>.14?Math.min(speed,2.5):0;',
                       ''' const fighting=m.foot?.stride===t;
 const travel=fighting?speed:speed>.14?Math.min(speed,2.5):0;''')
    html = one_replace(html, '(reverse?-10:10)*travel*dt',
                       '(reverse?-1:1)*(fighting?19:10)*travel*dt')
    html = one_replace(html, ' guardGait(p,m,dx,dz,dt,reverse);',
                       ''' guardGait(p,m,dx,dz,dt,reverse);
 if(fighting||m.foot?.placed&&!m.foot.returning&&!travel){
  p.leftLift*=.58;p.rightLift*=.58;p.stride*=.62;p.bounce*=.45;
  p.fighting=true;
 }else p.fighting=false;''')
    if "function captainCurve(" in html:
        html = one_replace(html, 'const stance=plant?1-p.gait:0;',
                       'const stance=plant?1-p.gait*(p.fighting?.2:1):0;')
    if 'reviewControls();' in html:
        html = one_replace(html, 'reviewControls();', 'reviewControls();\n'+(folder/'controls.part').read_text())
        html = one_replace(html, '#miniLab{z-index:9999;', (folder/'tuning.css').read_text()+'#miniLab{z-index:9999;')
    return html


def refined(three):
    html = refine(cinematic(three).decode())
    html = one_replace(html, 'P04 C04 · Cinematic footwork', 'P04 C05 · Combat footwork refinement')
    return one_replace(html, '"buildId":"P-VIS-03-P04-C04"', '"buildId":"P-VIS-03-P04-C05"').encode()


if __name__ == '__main__':
    build(refined, NAME)
