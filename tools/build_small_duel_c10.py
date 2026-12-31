"""P-VIS-03 / P04-C10 isolated Small Duel: recovery, transitional guard, compact sidestep & facing.

Extends the pinned C09 Small Duel builder cleanly without modifying src/engine/, build.py,
build_dueling.py, build_small_duel.py, build_small_duel_c08.py, build_small_duel_c09.py,
or any prior source, test, or artifact.

Implements three mutually exclusive comparison modes sharing C09's planted footwork bypass,
Spread ON, physical enemy flinch OFF, single contact-timed aggregate hit cue ON, and
visible-footprint distributed strike aim ON:
  A — C09 baseline:        C09 Mode B planted ready stance (no hop/sidestep), unchanged
  B — Recovery guard:      C09 planted bypass + Lancer scaled shaft fix + transitional combat stance
                           + weapon recovery/standby + smoothed visual facing; no sidestep
  C — Recovery + sidestep: Identical to B + compact low-lift optional post-attack follower sidestep (default)
"""
from build_dueling import build_dueling, LAB, one_replace, build
from build_small_duel_c09 import small_duel_c09

NAME = 'Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html'


def small_duel_c10(html):
    c09_folder = LAB / 'small_duel_c09'
    c10_folder = LAB / 'small_duel_c10'

    # 1. Swap isolated C09 controls / UI / CSS blocks cleanly with C10 modules.
    html = one_replace(
        html,
        (c09_folder / 'c09_controls.part').read_text(encoding='utf-8'),
        (c10_folder / 'c10_controls.part').read_text(encoding='utf-8'),
    )
    html = one_replace(
        html,
        (c09_folder / 'c09_ui.part').read_text(encoding='utf-8'),
        (c10_folder / 'c10_ui.part').read_text(encoding='utf-8'),
    )
    html = one_replace(
        html,
        (c09_folder / 'c09_ui.css').read_text(encoding='utf-8'),
        (c10_folder / 'c10_ui.css').read_text(encoding='utf-8'),
    )

    # 2. Section 4: Proven Lancer scaled shaft-lane fix in cueMemberReason & organicShaftClear (Modes B & C).
    html = one_replace(
        html,
        """function cueMemberReason(s,g,m,e){
 const spear=s.type==='lancer';""",
        """function cueMemberReason(s,g,m,e){
 const spear=s.type==='lancer';
 if(spear&&typeof c10IsBC==='function'&&c10IsBC(s))return c10CueMemberReasonLancer(s,g,m,e);""",
    )
    html = one_replace(
        html,
        """function organicShaftClear(g,m){
 const sin=Math.sin(m.heading),cos=Math.cos(m.heading);""",
        """function organicShaftClear(g,m){
 if(typeof c10OrganicShaftClear==='function'){
  const scaled=c10OrganicShaftClear(g,m);
  if(scaled!==null)return scaled;
 }
 const sin=Math.sin(m.heading),cos=Math.cos(m.heading);""",
    )

    # 3. Section 8: Smoothed visual facing with committed-strike lock in sampleMiniature (Modes B & C).
    html = one_replace(
        html,
        """ actionFacing(s,m,p,t,dt);
 guardGait(p,m,dx,dz,dt,reverse);""",
        """ actionFacing(s,m,p,t,dt);
 if(typeof c10SmoothVisualFacing==='function')c10SmoothVisualFacing(s,m,p,t,dt);
 guardGait(p,m,dx,dz,dt,reverse);""",
    )

    # 4. Section 5 & 6: Apply smooth weapon recovery/standby/lag offsets in equipMiniature (smooth fade into strike).
    html = one_replace(
        html,
        """ if(p.c09Active&&reach<=1e-4){
  if(!spear){
   miniKey[1]+=p.c09SwordY;miniKey[2]+=p.c09SwordZ;miniKey[3]+=p.c09SwordA;miniKey[4]+=p.c09SwordAz;
  }else{
   miniKey[3]+=p.c09SpearPitch;
  }
 }""",
        """ if(p.c09Active){
  const wFade=1-clamp(reach*4,0,1);
  if(wFade>1e-4){
   if(!spear){
    miniKey[1]+=(p.c09SwordY||0)*wFade;miniKey[2]+=(p.c09SwordZ||0)*wFade;
    miniKey[3]+=(p.c09SwordA||0)*wFade;miniKey[4]+=(p.c09SwordAz||0)*wFade;
   }else{
    miniKey[3]+=(p.c09SpearPitch||0)*wFade;
    miniKey[4]+=(p.c10SpearAz||0)*wFade;
   }
  }
 }""",
    )
    html = one_replace(
        html,
        '  firstGrip.addScaledVector(miniAxis,p.preparedMelee?p.slide:.064*stroke);',
        '  firstGrip.addScaledVector(miniAxis,(p.preparedMelee?p.slide:.064*stroke)+(p.c10SpearSlide||0)*(1-clamp(reach*4,0,1)));',
    )

    # 5. Section 5 & 6: Captain heavier recovery (Kael spear pullback & Bran weapon settle/lag) in equipCommander.
    html = one_replace(
        html,
        ' p.handZ=spear?.086+.044*ready-.044*a+.095*e:\n  .086+.031*guard-.031*a+.081*e+(p.c09SwordZ||0);',
        ' p.handZ=spear?.086+.044*ready-.044*a+.095*e+(p.c10CapHandZ||0):\n  .086+.031*guard-.031*a+.081*e+(p.c09SwordZ||0);',
    )
    html = one_replace(
        html,
        ' miniRig.rotation.set(p.angle*p.open-(spear?p.lean*(1-p.open):0),0,0,\'YXZ\');',
        ' miniRig.rotation.set(p.angle*p.open-(spear?p.lean*(1-p.open):0),(p.c10CapWeaponYaw||0)*(1-clamp(e*4,0,1)),0,\'YXZ\');',
    )

    # 6. Unique C10 build title and buildId stamp.
    html = one_replace(
        html,
        'P04 C09 · Posture, soft clearance & micro-hops',
        'P04 C10 · Recovery, transitional guard, sidestep & facing',
    )
    html = one_replace(
        html,
        '"buildId":"P-VIS-03-P04-C09"',
        '"buildId":"P-VIS-03-P04-C10"',
    )
    return html


def build_small_duel_c10(three):
    return small_duel_c10(small_duel_c09(build_dueling(three).decode('utf-8'))).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel_c10, NAME)
