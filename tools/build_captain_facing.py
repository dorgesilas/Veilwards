"""P04-C02. Compose over the stamped C01 viewer only."""
from build_mounted_review import review, build, one_replace, LAB

NAME = 'Veilwards_P-VIS-03-P04-C02_Captain_Facing_Mounted_Solo.html'
parts = LAB/'correction'


def facing(html, mixed=False):
    if not mixed:
        # Keep C01 station planning identical. A large bearing error should
        # finish only the old occupation turn, never close the visible beat.
        html = one_replace(html, ' const aim=Math.atan2(e.x-s.x-m.off.x,e.z-s.z-m.off.z);\n m.heading=stepAngle(prior,aim,17*dt);',
                           ''' if(beat.turnEnded)return;
 const aim=Math.atan2(e.x-s.x-m.off.x,e.z-s.z-m.off.z);
 m.heading=stepAngle(prior,aim,17*dt);''')
        html = one_replace(html, 'angleDelta(m.heading,aim))>.30)beat.closed=true;',
                           'angleDelta(m.heading,aim))>.30)beat.turnEnded=true;')
    marker = 'function sampleMiniature(s,i,m,gx,gz,t,memberReady){'
    html = one_replace(html, marker, (parts/'facing.part').read_text()+marker)
    html = one_replace(html, ' guardGait(p,m,dx,dz,dt,reverse);',
                       ' actionFacing(s,m,p,t,dt);\n guardGait(p,m,dx,dz,dt,reverse);')
    return one_replace(html, 'const accepted=issueArmedBattlefieldOrder(action);',
                       '''const accepted=issueArmedBattlefieldOrder(action);
  if(accepted&&action.type!=='attack')interruptedAt.set(unit,state.time);''')


def corrected(three):
    html = review(three).decode()
    start = html.index('function captainArm(')
    end = html.index('function commandCoat', start)
    html = html[:start] + (parts/'arms.part').read_text() + html[end:]
    # Slide both grips on the unchanged spear. Its tested sweep stays intact.
    html = one_replace(html, 'secondGrip.copy(firstGrip).addScaledVector(miniAxis,.145);\n  miniElbow.set(-.108',
                       '''firstGrip.addScaledVector(miniAxis,-Math.max(0,(firstGrip.z-.090)*.58));
  secondGrip.copy(firstGrip).addScaledVector(miniAxis,.060);\n  miniElbow.set(-.108''')
    html = one_replace(html, '.086+.031*guard-.031*a+.122*e', '.086+.031*guard-.031*a+.081*e')
    html = one_replace(html, '.086+.053*a,.157+.238*a,(m.slot===4?.083:.046)+.093*a',
                       '.086+(m.slot===4?.034:.053)*a,.157+(m.slot===4?.206:.238)*a,m.slot===4?.083+.074*a:.046+.093*a')
    start = html.index(' // Keep both the wood')
    end = html.index(' for(let side=-1;side<=1;side+=2){',start)
    html = html[:start] + (parts/'bow.part').read_text() + html[end:]
    html = one_replace(html, '  const inner=.14+.27*d,outer=.69+.50*d;', '')
    html = one_replace(html, '.lerp(nock,r);', '''.lerp(nock,r);
  secondGrip.z+=.21*r*(1-r);secondGrip.y+=.16*r*(1-r);''')
    html = one_replace(html, 'P04 C01 · Mounted review', 'P04 C02 · Captain facing and mounted review')
    html = one_replace(html, '"buildId":"P-VIS-03-P04-C01"', '"buildId":"P-VIS-03-P04-C02"')
    start = html.index(' // Body pivot at the barrel.')
    end = html.index(" bake('pennant'", start)
    html = html[:start] + (parts/'saddle.part').read_text() + html[end:]
    start = html.index('function riderArm(')
    end = html.index('function showRider', start)
    html = html[:start] + (parts/'seat.part').read_text() + html[end:]
    for old, new in [
        ('.143,.267', '.108,.267'),
        ('.081*side,z=.163', '.060*side,z=.163'),
        ('.073*side,.299', '.055*side,.299'),
        ('archer?-.20:-.212,y=archer?.266:.223,z=.125', 'archer?-.148:-.157,y=archer?.266:.244,z=.103'),
        ('riderArm(body,1,.08,.195,.116);', 'riderArm(body,1,0,.217,.088);'),
        ("for(const sign of [-1,1])rideLink('rein',body,sign*.066,.157,.351,.08,.195,.116);", "submitReins(body);"),
        ("bake('rein',()=>bar([0,0,0],[0,1,0],.005,leather,.005,3),12);",
         """bake('rein',()=>{
  bar([.066,.157,.351],[.081,.195,.143],.004,leather,.004,3);
  bar([.081,.195,.143],[0,.217,.088],.004,leather,.004,3);
 },12);"""),
    ]:
        assert old in html
        html = html.replace(old,new)
    return facing(html).encode()


if __name__ == '__main__':
    build(corrected, NAME)
