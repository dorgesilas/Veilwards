"""Isolated C10 Training Solo. Compose the pinned C09 viewer in memory."""
from build_miniature_stability import LAB, build, one_replace, stability

NAME = 'Veilwards_P-VIS-03-P03-C10_Post_Attack_Materials_Solo.html'


def articulation(three, *, mixed=False):
    html = stability(three, mixed=mixed).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    # A shortened forward stroke may never reach the old .65 reset.
    # Windup can only be spent once. Use the existing occupation wave's
    # positive half-cycle to finish unloading it even on a blocked strike.
    change(" else if(!m.responseStart||p.swing>.65)p.wind=0;", """ else if(!m.responseStart||p.swing>.65)p.wind=0;
 else if(p.wind&&m.response){
  const age=t-m.response.at-m.responseDelay;
  const progress=age/Math.min(.42,m.response.interval*.82*.85);
  const forward=clamp((progress-.32)/(.68/2),0,1);
  p.windSpent=Math.max(p.windSpent||0,forward,p.swing/.65);
 }
 if(!spear&&(!p.wind||p.swing<0))p.windSpent=0;""")
    change('const wind=(p.wind||0)*(1-easeTurn(clamp(reach/.65,0,1)));',
           'const wind=(p.wind||0)*(1-easeTurn(p.windSpent||0));')

    # The future full-travel probe must not reserve a temporary peer lunge
    # through recovery. shaftAtPose still checks the live, displayed reach.
    preview = html[html.index('function preparedShaftOpen('):html.index('function shaftAtPose(')]
    change(preview, one_replace(preview, 'const swing=.082*peer.gesture.swing;',
                                'const swing=peer.responseStart?0:.082*peer.gesture.swing;'))
    change(' let slide=reach?desired:', ''' let slide=!dt&&draw===last&&p.slide!==undefined?p.slide:reach?desired:''')
    # After a real fold, the recovery must not reopen past compact guard
    # while the full lane is still blocked. Keep the outgoing thrust intact.
    change(" }else draw=Math.min(draw,last+dt*9);", """ }else{
  draw=Math.min(draw,last+dt*9);
  if(!safe&&draw>last&&t>m.response.at+m.responseDelay+
     .66*Math.min(.42,m.response.interval*.82*.85))draw=Math.min(draw,Math.max(last,.38));
 }""")
    if not mixed:
        # Use the same flat finish as the cloth for exposed captain skin.
        # Keep ordinary heads, hair, trim and all follower kit unchanged.
        change('.rotateZ(angle),color,x,y,z);',
               '.rotateZ(angle),color,x,y,z,1,0,color===skin?cloth:undefined);')
        change('.rotateZ(lean),tint,x,y,z);',
               '.rotateZ(lean),tint,x,y,z,1,0,captain&&tint===skin?cloth:undefined);')
        change('function beginMiniatures(){', 'function beginMiniatures(){extraPalms=0;')
        change('function finishMiniatures(){', 'function finishMiniatures(){flushPalms();')
        change('function captainArm(type,side,elbow,hand){',
               (LAB/'articulation/hands.part').read_text()+
               'function captainArm(type,side,elbow,hand){')
        change(' sleeveSegment(elbow,hand,cuffs[type]);',
               ' sleeveSegment(elbow,hand,coat);\n captainHand(type,hand);')
        # captainHand already submitted Mira's palms. miniPart still holds
        # her actual casting grip when releaseMira snapshots the origin.
        old = """ miniRig.position.copy(firstGrip);miniPut(palms);
 miniRig.position.copy(secondGrip);miniPut(palms);"""
        change(old, ' if(m.slot!==4){\n'+old+'\n }')
        change('"buildId":"P-VIS-03-P03-C09"', '"buildId":"P-VIS-03-P03-C10"')
        change('P03 C09 · Stability and articulation','P03 C10 · Post-attack recovery and materials')
    return html.encode()


if __name__ == '__main__':
    build(articulation, NAME)
