"""P-VIS-03 / P06-HEALER isolated Mira & Acolytes Animation standalone Solo HTML builder.

Extends the pinned P05 Archer builder cleanly without modifying src/engine/, build.py,
or any prior builder, source, test, or artifact (C07, C08, C09, C10, P05 preserved untouched).

Implements two mutually exclusive Healer presentation modes sharing identical authoritative
healing, recipient selection, support movement, timing, range, casualties and combat:
  A — Previous healer: Exact inherited P05-composed visuals, animation and 100% streak spacing.
  B — New healer:      Tip-down neutral wand standby, contextual partial alert lift,
                       compact vertical sweep, brief raised hold + gradual lowering recovery,
                       smooth pre-release tracking + committed release facing lock, planted
                       casting (zero cosmetic sidestep/backstep), and adjustable horizontal
                       healing-streak spacing (80-150%, default 120%).
"""
from build_dueling import build_dueling, LAB, one_replace, build
from build_small_duel_c09 import small_duel_c09
from build_small_duel_c10 import small_duel_c10
from build_small_duel_p05 import small_duel_p05

NAME = 'Veilwards_P-VIS-03-P06_Healer_Solo.html'


def small_duel_p06(html):
    p05_folder = LAB / 'small_duel_p05'
    p06_folder = LAB / 'small_duel_p06'

    # 1. Inject isolated P06 Healer controls right before combatFootwork, and swap P05 UI/CSS
    #    for the P06 Healer A/B comparison panel (preserving P05 Archer C & C10 Melee C logic intact).
    p06_controls_js = (p06_folder / 'p06_healer_controls.part').read_text(encoding='utf-8')
    p06_ui_js = (p06_folder / 'p06_healer_ui.part').read_text(encoding='utf-8')
    p06_css = (p06_folder / 'p06_healer_ui.css').read_text(encoding='utf-8')

    html = one_replace(
        html,
        'function combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){\n'
        ' if(stepP05ArcherFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;',
        p06_controls_js + '\nfunction combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){\n'
        ' if(stepP05ArcherFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;',
    )
    html = one_replace(
        html,
        (p05_folder / 'p05_archer_ui.css').read_text(encoding='utf-8'),
        p06_css,
    )
    html = one_replace(
        html,
        (p05_folder / 'p05_archer_ui.part').read_text(encoding='utf-8') + '\nif(startTrainingGround())startP05ArcherDuel(false);',
        (p05_folder / 'p05_archer_ui.part').read_text(encoding='utf-8').split('// -------- Compact Collapsible Control Panel')[0]
        + '\n' + p06_ui_js + '\nif(startTrainingGround())startP06HealerLab(false);',
    )

    # 2. Hook prepareMira to run P06 Healer visual sequencer right after inherited m.raise/m.heading updates
    #    (preserving all organic support arrival, rangeStep, fluidStep & awareness untouched!).
    html = one_replace(
        html,
        "  m.heading=stepAngle(prior,bearing,dt*(cue?19:13+i));\n }\n stepIndependentBanner(",
        "  m.heading=stepAngle(prior,bearing,dt*(cue?19:13+i));\n }\n"
        " if(typeof p06UpdateHealerPresentation==='function')p06UpdateHealerPresentation(s,g,view,cast,t,dt,travel);\n"
        " stepIndependentBanner(",
    )

    # 3. Hook trimMira to clear P06 per-member visual/recovery state on casualty/death/retirement
    #    and record cancelled cue telemetry.
    html = one_replace(
        html,
        "   miraStats.cancelled+=3-cue.sent;\n   q.first=(q.first+1)%4;q.count--;\n  }\n  q.end=-1;\n  miniatureHistory.delete(s.id*8+i);\n }\n}",
        "   const rem=3-cue.sent;\n"
        "   miraStats.cancelled+=rem;\n"
        "   if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.cuesCancelled+=rem;logP06Event('mira_cancel',{actorId:s.id,actionId:cue.action,slot:i,rem});}\n"
        "   q.first=(q.first+1)%4;q.count--;\n  }\n  q.end=-1;\n  miniatureHistory.delete(s.id*8+i);\n }\n"
        " if(typeof p06OnTrimMira==='function')p06OnTrimMira(s);\n}",
    )

    # 4. Hook authorizeMira, nextGesture, releaseMira & drawMiraLines for trace counters and
    #    Mode B adjustable horizontal recipient-relative streak spacing (default 120%, Mode A always 100%).
    html = one_replace(
        html,
        " band.last=action.id;miraStats.cues++;",
        " band.last=action.id;miraStats.cues++;\n"
        " if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.cuesAuthorized++;logP06Event('mira_authorize',{actorId:s.id,actionId:action.id,source:action.source,targetId:target.id,amount:+amount.toFixed(4),followers,x:+target.x.toFixed(4),z:+target.z.toFixed(4)});}",
    )
    html = one_replace(
        html,
        "   if(!cue.started&&!personalRange(s,m,cue)){\n"
        "    miraStats.lineRange+=3;q.first=(q.first+1)%4;q.count--;continue;\n   }\n"
        "   if(!cue.started){cue.started=true;miraStats.gestures++;}",
        "   if(!cue.started&&!personalRange(s,m,cue)){\n"
        "    miraStats.lineRange+=3;\n"
        "    if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.cuesRangeSuppressed+=3;logP06Event('mira_cue_suppressed',{actorId:s.id,actionId:cue.action,slot:cue.slot,reason:'personalRange'});}\n"
        "    q.first=(q.first+1)%4;q.count--;continue;\n   }\n"
        "   if(!cue.started){cue.started=true;miraStats.gestures++;if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.cuesStarted++;logP06Event('mira_cue_start',{actorId:s.id,actionId:cue.action,slot:cue.slot,targetId:cue.id});}}",
    )
    html = one_replace(
        html,
        "  if(!personalRange(s,m,cue,p)){miraStats.lineRange++;continue;}\n"
        "  const line=freeLines.pop();\n"
        "  if(!line){miraStats.drops++;continue;}\n"
        "  line.action=cue.action;line.slot=cue.slot;line.index=k;line.at=p.t;\n"
        "  line.x=hand.x;line.z=hand.z;line.y=hand.y;\n"
        "  line.tx=cue.x-MAP_CENTER.x+.056*(k-1)+.019*(cue.slot-2);\n"
        "  line.tz=cue.z-(H-1)/2+.03*(cue.slot-2);line.ty=cue.y;\n"
        "  line.falling=false;\n"
        "  activeLines.push(line);miraStats.rises++;",
        "  if(!personalRange(s,m,cue,p)){miraStats.lineRange++;if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.linesRangeSuppressed++;logP06Event('mira_line_suppressed',{actorId:s.id,actionId:cue.action,slot:cue.slot,index:k});}continue;}\n"
        "  const line=freeLines.pop();\n"
        "  if(!line){miraStats.drops++;if(typeof p06State!=='undefined'&&p06State.active)p06Metrics.linesDropped++;continue;}\n"
        "  const sp=typeof p06LineSpacingScale==='function'?p06LineSpacingScale(s):1;\n"
        "  const ox=.056*(k-1)+.019*(cue.slot-2),oz=.03*(cue.slot-2);\n"
        "  line.action=cue.action;line.slot=cue.slot;line.index=k;line.at=p.t;\n"
        "  line.x=hand.x;line.z=hand.z;line.y=hand.y;\n"
        "  line.tx=cue.x-MAP_CENTER.x+sp*ox;\n"
        "  line.tz=cue.z-(H-1)/2+sp*oz;line.ty=cue.y;\n"
        "  line.falling=false;\n"
        "  activeLines.push(line);miraStats.rises++;\n"
        "  if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.linesEmitted++;logP06Event('mira_line_emit',{actorId:s.id,actionId:cue.action,slot:cue.slot,index:k,sp:+sp.toFixed(4),hx:+hand.x.toFixed(4),hy:+hand.y.toFixed(4),hz:+hand.z.toFixed(4),cx:+(cue.x-MAP_CENTER.x).toFixed(4),cz:+(cue.z-(H-1)/2).toFixed(4),tx:+line.tx.toFixed(4),tz:+line.tz.toFixed(4),ty:+line.ty.toFixed(4)});}",
    )
    html = one_replace(
        html,
        "  if(fall&&!line.falling){line.falling=true;miraStats.falls++;}",
        "  if(fall&&!line.falling){line.falling=true;miraStats.falls++;if(typeof p06State!=='undefined'&&p06State.active){p06Metrics.linesFalling++;logP06Event('mira_line_fall',{actionId:line.action,slot:line.slot,index:line.index,tx:+line.tx.toFixed(4),tz:+line.tz.toFixed(4)});}}",
    )

    # 5. Hook equipMira to dispatch to p06EquipMira when p.p06Active.
    html = one_replace(
        html,
        "function equipMira(m,p,s){\n const body=m.slot===4?miraBody:acolytes;",
        "function equipMira(m,p,s){\n"
        " if(p.p06Active&&typeof p06EquipMira==='function'){p06EquipMira(m,p,s);return;}\n"
        " const body=m.slot===4?miraBody:acolytes;",
    )

    # 6. Hook sampleMiniature for smooth Healer facing & pose overlay sampling.
    html = one_replace(
        html,
        " if(typeof p05SmoothArcherFacing==='function')p05SmoothArcherFacing(s,m,p,t,dt);",
        " if(typeof p05SmoothArcherFacing==='function')p05SmoothArcherFacing(s,m,p,t,dt);\n"
        " if(typeof p06SmoothHealerFacing==='function')p06SmoothHealerFacing(s,m,p,t,dt);",
    )
    html = one_replace(
        html,
        " if(typeof p05SampleArcherPose==='function')p05SampleArcherPose(s,m,p,t);\n return p;",
        " if(typeof p05SampleArcherPose==='function')p05SampleArcherPose(s,m,p,t);\n"
        " if(typeof p06SampleHealerPose==='function')p06SampleHealerPose(s,m,p,t);\n return p;",
    )

    # 7. Apply P06 subtle stationary knee bend & composed forward weight shift in captainCurve & submitMiniature.
    html = one_replace(
        html,
        " if(m.support){\n  if(m.cue){\n   const age=t-m.cue.start;\n   p.rise+=.006*accent(age,.08,.17,.42)-.014*accent(age,0,.067,.153);\n  }\n }",
        " if(m.support){\n"
        "  if(p.p06Active){\n"
        "   p.rise+=(p.p06Dip||0);\n"
        "   p.lean=(p.p06Pitch||0);\n"
        "  }else if(m.cue){\n"
        "   const age=t-m.cue.start;\n"
        "   p.rise+=.006*accent(age,.08,.17,.42)-.014*accent(age,0,.067,.153);\n"
        "  }\n }",
    )
    html = one_replace(
        html,
        " if(p.p05Active){\n"
        "  beltFrame.makeRotationFromEuler(c09PivotEuler.set(p.p05Pitch||0,p.p05Yaw||0,p.p05Roll||0,'YXZ'));\n"
        "  const be=beltFrame.elements,h=.14;\n"
        "  beltFrame.setPosition((p.wfBodyX||0)-be[4]*h,p.bounce+(p.wfBodyY||0)+h*(1-be[5]),(p.wfBodyZ||0)-be[6]*h);\n"
        "  miniRoot.multiply(beltFrame);\n"
        " }else if(p.c09Active||c09HL>1e-5||(p.c09HopSquash||0)>1e-5){",
        " if(p.p06Active){\n"
        "  beltFrame.makeRotationX(p.p06Pitch||0);\n"
        "  const h=.14;\n"
        "  beltFrame.setPosition(p.wfBodyX||0,p.bounce+(p.p06Dip||0)+(p.wfBodyY||0)+h*(1-Math.cos(p.p06Pitch||0)),(p.wfBodyZ||0)-h*Math.sin(p.p06Pitch||0));\n"
        "  miniRoot.multiply(beltFrame);\n"
        " }else if(p.p05Active){\n"
        "  beltFrame.makeRotationFromEuler(c09PivotEuler.set(p.p05Pitch||0,p.p05Yaw||0,p.p05Roll||0,'YXZ'));\n"
        "  const be=beltFrame.elements,h=.14;\n"
        "  beltFrame.setPosition((p.wfBodyX||0)-be[4]*h,p.bounce+(p.wfBodyY||0)+h*(1-be[5]),(p.wfBodyZ||0)-be[6]*h);\n"
        "  miniRoot.multiply(beltFrame);\n"
        " }else if(p.c09Active||c09HL>1e-5||(p.c09HopSquash||0)>1e-5){",
    )

    # 8. Keep HP pills respecting p06State.hpVisible & step loop calling p06Step.
    html = one_replace(
        html,
        " if(typeof p05State!=='undefined'&&p05State.active&&!p05State.hpVisible)return;",
        " if(typeof p06State!=='undefined'&&p06State.active&&!p06State.hpVisible)return;\n"
        " if(typeof p05State!=='undefined'&&p05State.active&&!p05State.hpVisible)return;",
    )
    html = one_replace(
        html,
        "  if(guest)updateGuestPresentation(dt);else p05Step(dt,frameDelta);",
        "  if(guest)updateGuestPresentation(dt);else p06Step(dt,frameDelta);",
    )

    # 9. Unique P06 Healer build title and buildId stamp.
    html = one_replace(
        html,
        'P05 Archer · Elevated preparation, recovery & sidestep',
        'P06 Healer · Deliberate casting, wand standby & recovery',
    )
    html = one_replace(
        html,
        '"buildId":"P-VIS-03-P05-ARCHER"',
        '"buildId":"P-VIS-03-P06-HEALER"',
    )
    return html


def build_small_duel_p06(three):
    return small_duel_p06(small_duel_p05(small_duel_c10(small_duel_c09(build_dueling(three).decode('utf-8'))))).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel_p06, NAME)
