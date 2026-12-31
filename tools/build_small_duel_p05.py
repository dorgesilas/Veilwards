"""P-VIS-03 / P05-ARCHER isolated Archer Animation standalone Solo HTML builder.

Extends the pinned C10 Small Duel builder cleanly without modifying src/engine/, build.py,
or any prior builder, source, test, or artifact (C07, C08, C09, C10 preserved untouched).

Implements three mutually exclusive Archer presentation modes sharing identical authoritative
ranged combat, projectile creation, trajectory, damage, targeting, range and cadence:
  A — Existing archer:        Current accepted Archer presentation, unchanged
  B — Archer preparation:     Lowered standby, early 27.5° elevated aim, compact draw,
                              deliberate recovery, slight forward-ready lean, smooth facing,
                              planted bypass (zero legacy footwork calls)
  C — Preparation + sidestep: Identical to B + optional 25% compact one-joint follower sidestep
                              (zero vertical hop, subtle protective bow carry; captains planted)
"""
from build_dueling import build_dueling, LAB, one_replace, build
from build_small_duel_c09 import small_duel_c09
from build_small_duel_c10 import small_duel_c10

NAME = 'Veilwards_P-VIS-03-P05_Archer_Solo.html'


def small_duel_p05(html):
    c10_folder = LAB / 'small_duel_c10'
    p05_folder = LAB / 'small_duel_p05'

    # 1. Inject isolated P05 Archer controls right before C10's combatFootwork dispatch,
    #    and swap the C10 UI/CSS for the P05 Archer comparison panel.
    p05_controls_js = (p05_folder / 'p05_archer_controls.part').read_text(encoding='utf-8')
    p05_ui_js = (p05_folder / 'p05_archer_ui.part').read_text(encoding='utf-8')
    p05_css = (p05_folder / 'p05_archer_ui.css').read_text(encoding='utf-8')

    html = one_replace(
        html,
        'function combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){\n'
        ' if(stepSmallDuelFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;',
        p05_controls_js + '\nfunction combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){\n'
        ' if(stepP05ArcherFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;\n'
        ' if(stepSmallDuelFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;',
    )
    html = one_replace(
        html,
        (c10_folder / 'c10_ui.css').read_text(encoding='utf-8'),
        p05_css,
    )
    html = one_replace(
        html,
        (c10_folder / 'c10_ui.part').read_text(encoding='utf-8') + '\nif(startTrainingGround())startSmallDuel(false);',
        (c10_folder / 'c10_ui.part').read_text(encoding='utf-8').split('// -------- Compact Collapsible Control Panel')[0]
        + '\n' + p05_ui_js + '\nif(startTrainingGround())startP05ArcherDuel(false);',
    )

    # 2. Support Dual-Half (10) ordinary archer regiments cleanly when P05 is active.
    html = one_replace(
        html,
        "function bowAlpha(s){\n return state.training&&s.type==='archer'&&s.archetype==='regiment'&&s.regimentHalf===0&&s.owner===net.slot;\n}",
        "function bowAlpha(s){\n"
        " if(typeof p05State!=='undefined'&&p05State.active&&state.training&&s.type==='archer'&&s.archetype==='regiment'&&s.owner===net.slot)return true;\n"
        " return state.training&&s.type==='archer'&&s.archetype==='regiment'&&s.regimentHalf===0&&s.owner===net.slot;\n}",
    )

    # 3. Hook prepareBows to run P05 Archer visual sequencer in Modes B & C (preserving b.start/b.end/b.emit 1:1).
    html = one_replace(
        html,
        "  }else b.pull=Math.max(0,b.pull-dt*7);\n }\n}",
        "  }else b.pull=Math.max(0,b.pull-dt*7);\n }\n"
        " if(typeof p05UpdateArcherPresentation==='function')p05UpdateArcherPresentation(s,g,t,dt);\n}",
    )

    # 4. Hook bowMarch to advance Mode C one-joint follower sidestep & bypass bowFooting shuffles in B/C.
    html = one_replace(
        html,
        " for(const m of g.members.values()){\n  const b=m.bow;\n  if(rangeStep(s,g,m,m.engagement,t,dt))continue;",
        " for(const m of g.members.values()){\n  const b=m.bow;\n"
        "  if(typeof p05StepArcherSidestep==='function'&&p05StepArcherSidestep(s,g,m,t,dt,dx,dz,moving,m.engagement||m.guardTarget))continue;\n"
        "  if(rangeStep(s,g,m,m.engagement,t,dt))continue;",
    )
    html = one_replace(
        html,
        "  if(!moving&&dt&&t>=(m.nextFoot??0)&&Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)<.025){\n"
        "   m.nextFoot=t+.22+.013*m.slot;\n"
        "   bowFooting(s,g,m,enemyCells(),t);\n  }",
        "  if(!moving&&dt&&t>=(m.nextFoot??0)&&Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)<.025){\n"
        "   m.nextFoot=t+.22+.013*m.slot;\n"
        "   if(typeof p05IsBC==='function'&&p05IsBC(s)){p05Metrics.bowFootingBypassed++;}\n"
        "   else bowFooting(s,g,m,enemyCells(),t);\n  }",
    )

    # 5. Hook equipBow (follower) & equipLongbow (Wren captain) for lowered standby, 27.5° elevation & recovery.
    html = one_replace(
        html,
        "function equipBow(kit,p,m,s){\n const b=m.bow;",
        "function equipBow(kit,p,m,s){\n"
        " if(p.p05Active&&typeof p05EquipFollowerBow==='function'){p05EquipFollowerBow(kit,p,m,s);return;}\n"
        " const b=m.bow;",
    )
    html = one_replace(
        html,
        "function equipLongbow(kit,p,m,s){\n const b=m.bow,d=b.pull,r=Math.max(b.raise,d);",
        "function equipLongbow(kit,p,m,s){\n"
        " if(p.p05Active&&typeof p05EquipCaptainLongbow==='function'){p05EquipCaptainLongbow(kit,p,m,s);return;}\n"
        " const b=m.bow,d=b.pull,r=Math.max(b.raise,d);",
    )

    # 6. Hook sampleMiniature for smooth Archer visual facing & Archer pose overlay (slight forward lean + one-joint boots).
    html = one_replace(
        html,
        " if(typeof c10SmoothVisualFacing==='function')c10SmoothVisualFacing(s,m,p,t,dt);",
        " if(typeof c10SmoothVisualFacing==='function')c10SmoothVisualFacing(s,m,p,t,dt);\n"
        " if(typeof p05SmoothArcherFacing==='function')p05SmoothArcherFacing(s,m,p,t,dt);",
    )
    html = one_replace(
        html,
        " sampleDuelPoseOverlay(s,m,p,t);\n return p;",
        " sampleDuelPoseOverlay(s,m,p,t);\n"
        " if(typeof p05SampleArcherPose==='function')p05SampleArcherPose(s,m,p,t);\n return p;",
    )

    # 7. Apply P05 slight forward-ready lean, subtle sidestep roll, and one-joint stepping boot in submitMiniature & captainCurve.
    html = one_replace(
        html,
        " miniRig.position.set(-.031-p.side-c09Sp+(p.wfLX||0),.057+p.leftLift+c09HL+(p.wfLLift||0)+(p.wfLY||0),.008-p.stride+c09St+(p.wfLZ||0));miniPut(miniBoots);\n"
        " miniRig.position.set(.031+p.side+c09Sp+(p.wfRX||0),.057+p.rightLift+c09HL+(p.wfRLift||0)+(p.wfRY||0),.008+p.stride-c09St+(p.wfRZ||0));miniPut(miniBoots);\n"
        " if(p.c09Active||c09HL>1e-5||(p.c09HopSquash||0)>1e-5){",
        " const p05L=p.p05StepDir>0?(p.p05StepBootSide||0):0,p05R=p.p05StepDir<0?(p.p05StepBootSide||0):0;\n"
        " const p05LL=p.p05StepDir>0?(p.p05StepBootLift||0):0,p05RL=p.p05StepDir<0?(p.p05StepBootLift||0):0;\n"
        " miniRig.position.set(-.031-p.side-c09Sp-p05L+(p.wfLX||0),.057+p.leftLift+c09HL+p05LL+(p.wfLLift||0)+(p.wfLY||0),.008-p.stride+c09St+(p.wfLZ||0));miniPut(miniBoots);\n"
        " miniRig.position.set(.031+p.side+c09Sp-p05R+(p.wfRX||0),.057+p.rightLift+c09HL+p05RL+(p.wfRLift||0)+(p.wfRY||0),.008+p.stride-c09St+(p.wfRZ||0));miniPut(miniBoots);\n"
        " if(p.p05Active){\n"
        "  beltFrame.makeRotationFromEuler(c09PivotEuler.set(p.p05Pitch||0,p.p05Yaw||0,p.p05Roll||0,'YXZ'));\n"
        "  const be=beltFrame.elements,h=.14;\n"
        "  beltFrame.setPosition((p.wfBodyX||0)-be[4]*h,p.bounce+(p.wfBodyY||0)+h*(1-be[5]),(p.wfBodyZ||0)-be[6]*h);\n"
        "  miniRoot.multiply(beltFrame);\n"
        " }else if(p.c09Active||c09HL>1e-5||(p.c09HopSquash||0)>1e-5){",
    )
    html = one_replace(
        html,
        " }else if(b){\n  p.lean=-.115*b.pull;\n  p.rise-=.008*p.stance+.006*b.pull;\n }",
        " }else if(b){\n  p.lean=p.p05Active?(p.p05Pitch||0)-.035*(p.p05Pull||0):-.115*b.pull;\n"
        "  p.rise-=.008*p.stance+.006*(p.p05Active?(p.p05Pull||0):b.pull);\n }",
    )

    # 8. Keep HP pills respecting p05State.hpVisible & step loop calling p05Step.
    html = one_replace(
        html,
        " if(typeof duelState!=='undefined'&&duelState.active&&!duelState.hpVisible)return;",
        " if(typeof p05State!=='undefined'&&p05State.active&&!p05State.hpVisible)return;\n"
        " if(typeof duelState!=='undefined'&&duelState.active&&!duelState.hpVisible)return;",
    )
    html = one_replace(
        html,
        "  if(guest)updateGuestPresentation(dt);else smallDuelStep(dt,frameDelta);",
        "  if(guest)updateGuestPresentation(dt);else p05Step(dt,frameDelta);",
    )
    html = one_replace(
        html,
        "function recordDuelImpact(side,target,attacker,amount,t,protectedContact=false){\n if(!duelState.active||!target||!(amount>0))return;",
        "function recordDuelImpact(side,target,attacker,amount,t,protectedContact=false){\n"
        " if(typeof p05State!=='undefined'&&p05State.active){recordP05Impact(side,target,attacker,amount,t,protectedContact);return;}\n"
        " if(!duelState.active||!target||!(amount>0))return;",
    )

    # 9. Also track catch-up in fluidStep for Mode C archer sidestep orders.
    html = one_replace(
        html,
        "const catchUp=off.x*off.x+off.z*off.z>.85**2||(m.hopCatchUpUntil>t);",
        "const catchUp=off.x*off.x+off.z*off.z>.85**2||(m.hopCatchUpUntil>t)||(m.p05StepCatchUpUntil>t);",
    )

    # 10. Unique P05 Archer build title and buildId stamp.
    html = one_replace(
        html,
        'P04 C10 · Recovery, transitional guard, sidestep & facing',
        'P05 Archer · Elevated preparation, recovery & sidestep',
    )
    html = one_replace(
        html,
        '"buildId":"P-VIS-03-P04-C10"',
        '"buildId":"P-VIS-03-P05-ARCHER"',
    )
    return html


def build_small_duel_p05(three):
    return small_duel_p05(small_duel_c10(small_duel_c09(build_dueling(three).decode('utf-8')))).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel_p05, NAME)
