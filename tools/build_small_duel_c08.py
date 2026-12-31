"""P-VIS-03 / P04-C08 isolated Small Duel: spread the attacks, land the contact.

Extends the pinned A01 dueling viewer cleanly without altering build.py,
build_dueling.py, build_small_duel.py, src/engine/, or any prior build.
Reuses EN-VIS-INT-01-P01 enemy rigid-section renderer & occupation controller
and replaces the five-mode menu with three independent viewer-only ON/OFF
switches (Spread, Contact, Footwork) over the exact A02 Mode A baseline.
"""
from pathlib import Path

from build_dueling import build_dueling, LAB, one_replace, build
from build_small_duel import ROOT, pack_enemy_visual_assets

NAME = 'Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html'


def small_duel_c08(html):
    shared_folder = LAB / 'small_duel'
    c08_folder = LAB / 'small_duel_c08'
    p01_enemy_js = (shared_folder / 'p01_enemy_visual.part').read_text(encoding='utf-8')

    # Inject C08 enemy flinch / optional legacy impact response inside P01 drawEnemyVisual
    # (strictly zero effect when Contact OFF and Legacy Impact OFF).
    p01_enemy_js = one_replace(
        p01_enemy_js,
        """  const tilt=.015+m.gait*.052+strike*(full?.16:.14)+follow*.085-load*profile.cue.weight*.78+fall*fall*1.18;
  const roll=idle*.45+m.bank*.105*freeze+profile.cue.weight*(load-.52*follow)+fall*.42*(index%2?1:-1);
  enemyVisualRoot.setFromEuler(enemyVisualEuler.set(tilt,m.heading,roll));
  const modelScale=scale*(1-.23*fall*fall);""",
        """  const eImp=typeof sampleEnemyImpact==='function'?sampleEnemyImpact(e,m,time,strike,ratio):null;
  const eImpTilt=eImp?eImp.tilt:0;
  const eImpRoll=eImp?eImp.roll:0;
  const eImpYaw=eImp?eImp.yaw:0;
  const tilt=.015+m.gait*.052+strike*(full?.16:.14)+follow*.085-load*profile.cue.weight*.78+fall*fall*1.18+eImpTilt;
  const roll=idle*.45+m.bank*.105*freeze+profile.cue.weight*(load-.52*follow)+fall*.42*(index%2?1:-1)+eImpRoll;
  enemyVisualRoot.setFromEuler(enemyVisualEuler.set(tilt,m.heading+eImpYaw,roll));
  const modelScale=scale*(1-.23*fall*fall)*(eImp?eImp.scale:1);""",
    )
    p01_enemy_js = one_replace(
        p01_enemy_js,
        '  const y=footY-.85*compression+.010*ratio+lift-.118*fall*fall*ratio;',
        '  const y=footY-.85*compression+.010*ratio+lift-.118*fall*fall*ratio-(eImp?eImp.dip:0);',
    )
    p01_enemy_js = one_replace(
        p01_enemy_js,
        """    if(external)writeEnemyVisualPart(part,modelScale,baseX,y,baseZ,sweep.pitch*.72+gait*.55+idle,fall,-sweep.yaw*.64,-sweep.roll*.35);""",
        """    const armHit=eImp?eImp.armJolt:0;
    if(external)writeEnemyVisualPart(part,modelScale,baseX,y,baseZ,sweep.pitch*.72+gait*.55+idle-armHit*.55,fall,-sweep.yaw*.64,-sweep.roll*.35);""",
    )
    p01_enemy_js = one_replace(
        p01_enemy_js,
        """    const pitch=j===0?0:j%2?gait*side:
     -gait*side*(1-.38*load-.4*strike)+profile.cue.armLoad*lead*load-armPitch*(strike+.56*follow)+idle;""",
        """    const armHit=eImp?eImp.armJolt*(j===2?1:.75):0;
    const pitch=j===0?0:j%2?gait*side:
     -gait*side*(1-.38*load-.4*strike)+profile.cue.armLoad*lead*load-armPitch*(strike+.56*follow)+idle-armHit;""",
    )

    # 1. Pack verified ENEMY_VISUAL_ASSETS inside the engine IIFE.
    enemy_assets_js = pack_enemy_visual_assets(ROOT / 'src')
    html = one_replace(
        html,
        "(()=>{'use strict';",
        "(()=>{'use strict';\n" + enemy_assets_js,
    )

    # 2. P01 engine hook: growPaintedFigureBatch optional instanceColors=true.
    html = one_replace(
        html,
        """function growPaintedFigureBatch(geometry,previous,name){
 const capacity=previous?previous.instanceMatrix.count*2:32;
 const batch=new THREE.InstancedMesh(geometry,paintedVertexMaterial('#ffffff'),capacity);
 batch.name=name;
 // Match the individual meshes in both the camera and light views.
 batch.frustumCulled=false;
 batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  .setUsage(THREE.DynamicDrawUsage);
 batch.count=previous?.count??0;
 if(previous){
  batch.instanceMatrix.array.set(previous.instanceMatrix.array);
  batch.instanceColor.array.set(previous.instanceColor.array);""",
        """function growPaintedFigureBatch(geometry,previous,name,instanceColors=true){
 const capacity=previous?previous.instanceMatrix.count*2:32;
 const batch=new THREE.InstancedMesh(geometry,paintedVertexMaterial('#ffffff'),capacity);
 batch.name=name;
 // Match the individual meshes in both the camera and light views.
 batch.frustumCulled=false;
 batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 if(instanceColors)batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  .setUsage(THREE.DynamicDrawUsage);
 batch.count=previous?.count??0;
 if(previous){
  batch.instanceMatrix.array.set(previous.instanceMatrix.array);
  if(instanceColors)batch.instanceColor.array.set(previous.instanceColor.array);""",
    )

    # 3. P01 engine hook: releaseLostRenderResources & clearIndividualVisuals.
    html = one_replace(
        html,
        ' for(const batch of figureSilhouetteBatches.values())batch.userData.allocateInstanceBuffers=true;',
        ' for(const batch of figureSilhouetteBatches.values())batch.userData.allocateInstanceBuffers=true;\n'
        ' if(typeof releaseEnemyVisualResources===\'function\')releaseEnemyVisualResources();',
    )
    html = one_replace(
        html,
        ' individualVisualTime=null;individualVisualPhase=null;individualVisualBattle=null;\n}',
        ' individualVisualTime=null;individualVisualPhase=null;individualVisualBattle=null;\n'
        ' if(typeof resetEnemyVisualPresentation===\'function\')resetEnemyVisualPresentation();\n}',
    )

    # 4. P01 engine hook: beginLooseMarch / stepLooseMarch / advanceFormationOffset / stepCoordinated adapters.
    html = one_replace(
        html,
        """function beginLooseMarch(s,m,t,steadyRegiment=false){
 const {off,gesture}=m,regiment=s.archetype==='regiment';
 const max=looseMarchLimits[s.archetype]-.20,scale=Math.min(regiment?(steadyRegiment?1:1.14):1.04,""",
        """function beginLooseMarch(s,m,t,steadyRegiment=false,limit=looseMarchLimits[s.archetype]){
 const {off,gesture}=m,regiment=s.archetype==='regiment';
 const max=limit-.20,scale=Math.min(regiment?(steadyRegiment?1:1.14):1.04,""",
    )
    html = one_replace(
        html,
        """function stepLooseMarch(s,m,heading,dx,dz,t,dt,consolidated,waypoint,spread,steadyRegiment=false){
 const {off}=m,limit=looseMarchLimits[s.archetype];
 const oldX=off.x-dx,oldZ=off.z-dz;
 const lag=oldX*oldX+oldZ*oldZ;
 if(t<m.departAt&&lag<(limit-.10)**2){
  off.x=oldX;off.z=oldZ;m.localMoving=false;
  return;
 }""",
        """function stepLooseMarch(s,m,heading,dx,dz,t,dt,consolidated,waypoint,spread,steadyRegiment=false,motion){
 const {off}=m,limit=motion?.limit??looseMarchLimits[s.archetype];
 const oldX=motion?off.x:off.x-dx,oldZ=motion?off.z:off.z-dz;
 const lag=oldX*oldX+oldZ*oldZ;
 if(t<m.departAt&&lag<(limit-.10)**2){
  if(motion){motion.move(m,oldX,oldZ,dt);return;}
  off.x=oldX;off.z=oldZ;m.localMoving=false;
  return;
 }""",
    )
    html = one_replace(
        html,
        """ let x=oldX+(goalX-oldX)*mix+dx*(1-mix)*.88;
 let z=oldZ+(goalZ-oldZ)*mix+dz*(1-mix)*.88;
 if(x*x+z*z>limit*limit){""",
        """ const correction=mix*(motion?.stationScale??1);
 let x=oldX+(goalX-oldX)*correction+dx*(1-mix)*.88;
 let z=oldZ+(goalZ-oldZ)*correction+dz*(1-mix)*.88;
 if(motion){motion.move(m,x,z,dt);return;}
 if(x*x+z*z>limit*limit){""",
    )
    html = one_replace(
        html,
        """function advanceFormationOffset(s,off,gx,gz,dt,speed,minSpeed=.55){
 const dx=gx-off.x,dz=gz-off.z,distance2=dx*dx+dz*dz;
 if(distance2<=1e-10||dt<=0)return 0;
 const distance=Math.sqrt(distance2),step=Math.min(distance,dt*Math.min(speed,minSpeed+6*distance));""",
        """function advanceFormationOffset(s,off,gx,gz,dt,speed,minSpeed=.55,response=1){
 const dx=gx-off.x,dz=gz-off.z,distance2=dx*dx+dz*dz;
 if(distance2<=1e-10||dt<=0)return 0;
 const distance=Math.sqrt(distance2),step=Math.min(distance,dt*Math.min(speed,response*(minSpeed+6*distance)));""",
    )
    html = one_replace(
        html,
        """function stepCoordinated(s,m,group,hero,target,dt,marching,waypoint,speedLimit=m.isBanner?1.5:m.profile.step){
 const off=m.off;
 let gx=waypoint?.x??m.detour?.x??m.goalX,gz=waypoint?.z??m.detour?.z??m.goalZ;
 if(group.formationSpread&&!m.isBanner&&!m.detour){
  const lateral=group.layout.soldiers[m.stationSlot??m.slot][0];
  const x=gx+lateral*group.formationSpreadX,z=gz+lateral*group.formationSpreadZ;
  // Leave an already accepted destination alone if expansion cannot fit.
  if(x*x+z*z<=looseMarchLimits.hero**2){gx=x;gz=z;}
 }
 const dx=gx-off.x,dz=gz-off.z;
 const distance2=dx*dx+dz*dz;
 let moved=0;
 if(distance2<=.018**2){
  m.detour=null;
  m.velocity=0;
 }else if(dt>0){
  const distance=Math.sqrt(distance2);
  const speed=Math.min(speedLimit,.38+6*distance,(m.velocity||0)+8*dt);
  const step=Math.min(distance,speed*dt),ux=dx/distance,uz=dz/distance;
  const x=off.x+ux*step,z=off.z+uz*step;
  const clearanceHero=m.isBanner&&group.members.size===1?null:hero;
  if(canMoveOccupation(s,m,x,z,group,clearanceHero,target)){
   off.x=x;off.z=z;moved=step;m.velocity=step/dt;
  }else if(waypoint){
   m.heroYield=null;m.velocity=0;
  }else{
   m.velocity=0;
   if(!m.triedSidestep){
    m.triedSidestep=true;
    const side=m.slot%2?1:-1;
    for(const sign of [side,-side]){
     const sx=off.x+.055*ux+.17*uz*sign,sz=off.z+.055*uz-.17*ux*sign;
     if(canMoveOccupation(s,m,sx,sz,group,clearanceHero,target)&&
        canMoveOccupation(s,m,(sx+off.x)*.5,(sz+off.z)*.5,group,clearanceHero,target)){
      m.detour={x:sx,z:sz};break;
     }
    }
   }else m.detour=null;
   if(!m.detour){
    m.goalX=off.x;m.goalZ=off.z;
    group.stalled=true;
   }
  }
 }""",
        """const coordinatedAcceleration=8;
function stepCoordinated(s,m,group,hero,target,dt,marching,waypoint,speedLimit=m.isBanner?1.5:m.profile.step,motion){
 const off=m.off;
 let gx=waypoint?.x??m.detour?.x??m.goalX,gz=waypoint?.z??m.detour?.z??m.goalZ;
 if(group.formationSpread&&!m.isBanner&&!m.detour){
  const lateral=group.layout.soldiers[m.stationSlot??m.slot][0];
  const x=gx+lateral*group.formationSpreadX,z=gz+lateral*group.formationSpreadZ;
  // Leave an already accepted destination alone if expansion cannot fit.
  if(x*x+z*z<=looseMarchLimits.hero**2){gx=x;gz=z;}
 }
 const dx=gx-off.x,dz=gz-off.z;
 const distance2=dx*dx+dz*dz;
 let moved=0;
 if(distance2<=.018**2){
  m.detour=null;
  if(motion)motion.move(m,off.x,off.z,dt);
  else m.velocity=0;
 }else if(dt>0){
  const distance=Math.sqrt(distance2);
  const response=motion?.stationScale??1;
  const speed=Math.min(speedLimit,response*(.38+6*distance),(m.velocity||0)+coordinatedAcceleration*response*dt);
  const step=Math.min(distance,speed*dt),ux=dx/distance,uz=dz/distance;
  const x=off.x+ux*step,z=off.z+uz*step;
  const clearanceHero=m.isBanner&&group.members.size===1?null:hero;
  if(motion?motion.canMove(m,x,z):canMoveOccupation(s,m,x,z,group,clearanceHero,target)){
   if(motion)moved=motion.move(m,x,z,dt);
   else{off.x=x;off.z=z;moved=step;m.velocity=step/dt;}
  }else if(waypoint){
   m.heroYield=null;if(motion)motion.move(m,off.x,off.z,dt);else m.velocity=0;
  }else{
   if(motion)motion.move(m,off.x,off.z,dt);
   else m.velocity=0;
   if(!m.triedSidestep){
    m.triedSidestep=true;
    const side=m.slot%2?1:-1;
    for(const sign of [side,-side]){
     const sx=off.x+.055*ux+.17*uz*sign,sz=off.z+.055*uz-.17*ux*sign;
     const mx=(sx+off.x)*.5,mz=(sz+off.z)*.5;
     if(motion?motion.canMove(m,sx,sz)&&motion.canMove(m,mx,mz):
        canMoveOccupation(s,m,sx,sz,group,clearanceHero,target)&&canMoveOccupation(s,m,mx,mz,group,clearanceHero,target)){
      m.detour={x:sx,z:sz};break;
     }
    }
   }else m.detour=null;
   if(!m.detour){
    m.goalX=off.x;m.goalZ=off.z;
    group.stalled=true;
   }
  }
 }
 if(motion)return;""",
    )

    # 5. P01 combat hooks: observeEnemyOccupationTarget & recordEnemyOccupationStrike (exact 1.10 reach preserved).
    html = one_replace(
        html,
        """ if(state.training&&e.trainingDummy&&!state.trainingEnemyAttacks){e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);continue;}
 if(state.pointControl&&typeof pointControlEnemyStep==='function'&&pointControlEnemyStep(e,dt))continue;
 const near=closestActiveAlly(e,(state.training?99:2.5)-1e-7);const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});if(!t){e.route=[];continue;}const d=dist(e,t);
 if(d<1.1){
  // Engaged enemies stop marching and snap to the threat as readily as allies.
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);
  e.heading=stepAngle(e.heading||0,Math.atan2(t.x-e.x,t.z-e.z),19*dt);
  if(e.attack<=0){
   e.attack=e.rate;e.attackPulse=.23;const enemyAction=beginCombatAction(e,'enemy',{source:'enemy-basic'});
   const dx=t.x-e.x,dz=t.z-e.z,dl=Math.hypot(dx,dz)||1;e.strikeDir={x:dx/dl,z:dz/dl};
   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}
   else resolveIncomingAllyDamage(enemyAction,t,enemyAction.offense.combinedATK,e);
  }}""",
        """ if(state.training&&e.trainingDummy&&!state.trainingEnemyAttacks){
  if(typeof observeEnemyOccupationTarget==='function')observeEnemyOccupationTarget(e,null,Infinity,1.1,'hold');
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);continue;
 }
 if(state.pointControl&&typeof pointControlEnemyStep==='function'&&pointControlEnemyStep(e,dt))continue;
 const near=closestActiveAlly(e,(state.training?99:2.5)-1e-7);const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});
 if(!t){if(typeof observeEnemyOccupationTarget==='function')observeEnemyOccupationTarget(e,null,Infinity,1.1,'invalid');e.route=[];continue;}
 const d=dist(e,t);
 if(!t.beacon&&typeof observeEnemyOccupationTarget==='function')observeEnemyOccupationTarget(e,t,d,1.1);
 if(d<1.1){
  // Engaged enemies stop marching and snap to the threat as readily as allies.
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);
  e.heading=stepAngle(e.heading||0,Math.atan2(t.x-e.x,t.z-e.z),19*dt);
  if(e.attack<=0){
   e.attack=e.rate;e.attackPulse=.23;const enemyAction=beginCombatAction(e,'enemy',{source:'enemy-basic'});
   const dx=t.x-e.x,dz=t.z-e.z,dl=Math.hypot(dx,dz)||1;e.strikeDir={x:dx/dl,z:dz/dl};
   if(!t.beacon&&typeof recordEnemyOccupationStrike==='function')recordEnemyOccupationStrike(e,t);
   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}
   else resolveIncomingAllyDamage(enemyAction,t,enemyAction.offense.combinedATK,e);
  }}""",
    )

    # 6. C08 viewer-local observation hooks at confirmed damage / protected-contact resolution.
    # Zero modification to damage math, ordering, authoritative immunity, lifesteal, HP, or facing!
    html = one_replace(
        html,
        " const old=target.hp;\n hurt(target,resolved);",
        " const old=target.hp;\n"
        " const c08EffectsBefore=state.effects.length;\n"
        " hurt(target,resolved);\n"
        " const c08EarlyEffect=state.effects.length>c08EffectsBefore?state.effects[c08EffectsBefore]:null;",
    )
    html = one_replace(
        html,
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n return actual;",
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n"
        " if(typeof recordDuelImpact==='function'){\n"
        "  const c08Prot=!!(defense.invulnerable&&amount>0&&!target.trainingDummy&&typeof duelState!=='undefined'&&duelState.active&&duelState.invincibleEnemies);\n"
        "  const c08Nominal=c08Prot?amount*Math.max(0,1-(defense.netDR||0)):0;\n"
        "  const c08Covered=typeof c08ObserveEnemyHit==='function'?c08ObserveEnemyHit(action,target,actor,removed,c08Nominal,c08Prot,c08EarlyEffect):false;\n"
        "  if(removed>0&&!defense.invulnerable)recordDuelImpact('enemy',target,actor,removed,state.time,false,c08Covered);\n"
        "  else if(c08Prot&&c08Nominal>0)recordDuelImpact('enemy',target,actor,c08Nominal,state.time,true,c08Covered);\n"
        " }\n"
        " return actual;",
    )
    html = one_replace(
        html,
        " if(defense.invulnerable){\n"
        "  const before=combatRecorderBefore(target,'ally');\n"
        "  combatRecorderDamage(action,target,before,incoming?.raw??amount,0,defense,0);return 0;\n"
        " }",
        " if(defense.invulnerable){\n"
        "  const before=combatRecorderBefore(target,'ally');\n"
        "  combatRecorderDamage(action,target,before,incoming?.raw??amount,0,defense,0);\n"
        "  if(typeof duelState!=='undefined'&&duelState.active&&duelState.invincibleAllies&&target.invulnerable===true){\n"
        "   const rawIn=incoming&&Number.isFinite(incoming.raw)?incoming.raw:amount;\n"
        "   const nominal=rawIn*Math.max(0,1-(defense.netDR||0));\n"
        "   if(nominal>0){\n"
        "    target.flash=.16;\n"
        "    if(typeof recordDuelImpact==='function')recordDuelImpact('ally',target,attacker,nominal,state.time,true,false);\n"
        "   }\n"
        "  }\n"
        "  return 0;\n"
        " }",
    )
    html = one_replace(
        html,
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n // Keep the ordinary enemy's reaction-before-defeat ordering.",
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n"
        " if(actual>0&&typeof recordDuelImpact==='function')recordDuelImpact('ally',target,attacker,actual,state.time,false,false);\n"
        " // Keep the ordinary enemy's reaction-before-defeat ordering.",
    )

    # 7. Attach C08 contact cue in rememberIndividualAttack & suppress duplicate early effects/strikes when Contact ON.
    html = one_replace(
        html,
        " cues[lane]={target,kind,at,range,interval:backup?1.08:Math.max(.5,s.ordinaryScheduledInterval||2)};\n}",
        " cues[lane]={target,kind,at,range,interval:backup?1.08:Math.max(.5,s.ordinaryScheduledInterval||2)};\n"
        " if(typeof c08AttachPrimaryCue==='function')c08AttachPrimaryCue(s,target,kind,backup,at,primary,cues[lane],state.strikes?.at(-1));\n}",
    )
    html = one_replace(
        html,
        " for(const e of state.effects){let [x,,z]=world(e.x,0,e.z),r=e.size*(1-e.life/e.max+.45);draw(cone,x,terrain(e.x,e.z)+.05,z,r,.09,r,e.c)}",
        " for(const e of state.effects){if(typeof c08SuppressEarlyEffect==='function'&&c08SuppressEarlyEffect(e))continue;let [x,,z]=world(e.x,0,e.z),r=e.size*(1-e.life/e.max+.45);draw(cone,x,terrain(e.x,e.z)+.05,z,r,.09,r,e.c)}\n"
        " if(typeof drawC08ContactRings==='function')drawC08ContactRings(state.time);",
    )
    html = one_replace(
        html,
        "function drawStrike(f){\n if(bowRecords.has(f)||miraRecords.has(f))return;",
        "function drawStrike(f){\n if(bowRecords.has(f)||miraRecords.has(f)||(typeof c08SuppressEarlyStrike==='function'&&c08SuppressEarlyStrike(f)))return;",
    )
    html = one_replace(
        html,
        " for(const f of state.strikes||[]){\n  if(miraRecords.has(f))continue;",
        " for(const f of state.strikes||[]){\n  if(miraRecords.has(f)||(typeof c08SuppressEarlyStrike==='function'&&c08SuppressEarlyStrike(f)))continue;",
    )
    html = one_replace(
        html,
        " drawFieldSlotLabels(scale);\n}",
        " if(typeof drawC08ContactOverlay==='function')drawC08ContactOverlay(scale,state.time);\n drawFieldSlotLabels(scale);\n}",
    )

    # 8. Hook Spread scheduling into assignResponses & extra cancellation guard into playResponse.
    html = one_replace(
        html,
        "function assignResponses(s,g,cue,t,cells){",
        "function assignResponses(s,g,cue,t,cells){\n if(typeof assignSpreadResponses==='function'&&assignSpreadResponses(s,g,cue,t,cells))return;",
    )
    html = one_replace(
        html,
        """  const interrupted=!validResponseTarget(e,cells)?'invalid':
   ((m.responseOrder!==s.tacticalOrder&&s.tacticalOrder?.targetId!==e.id)||g.target&&g.target!==e&&t!==cue.at)?'order':null;""",
        """  const interrupted=typeof c08ResponseInterrupted==='function'?c08ResponseInterrupted(s,g,m,cue,e,t,cells):
   (!validResponseTarget(e,cells)?'invalid':
    ((m.responseOrder!==s.tacticalOrder&&s.tacticalOrder?.targetId!==e.id)||g.target&&g.target!==e&&t!==cue.at)?'order':null);""",
    )

    # 9. Hook render-confirmed contact samplers into poseCaptain (captain) and equipMiniature (followers).
    html = one_replace(
        html,
        " if(p.poseTime!==p.t)captainCurve(s,m,p,dt);\n p.poseTime=p.t;",
        " if(p.poseTime!==p.t)captainCurve(s,m,p,dt);\n p.poseTime=p.t;\n if(typeof c08CheckCaptainContact==='function')c08CheckCaptainContact(s,m,p,p.t);",
    )
    html = one_replace(
        html,
        " miniRig.rotation.set(miniKey[3],miniKey[4],0,'YXZ');",
        " if(typeof c08CheckFollowerContact==='function')c08CheckFollowerContact(s,m,p,spear,p.t);\n miniRig.rotation.set(miniKey[3],miniKey[4],0,'YXZ');",
    )

    # 10. P01 rendering hooks: drawEnemy, drawFieldHealthPills (HP visibility toggle), render, drawFrame.
    html = one_replace(
        html,
        'function drawEnemy(e,t){\n // Defeated Training records remain available to Reset Combat, not rendering.',
        p01_enemy_js + '\nfunction drawEnemy(e,t){\n'
        ' if(typeof enemyVisualHasRemodel===\'function\'&&enemyVisualHasRemodel(e)){drawEnemyVisual(e,t,false);return;}\n'
        ' // Defeated Training records remain available to Reset Combat, not rendering.',
    )
    html = one_replace(
        html,
        """function drawFieldHealthPills(){
 const {w,h}=playableView,pixelsPerTile=h/cameraRig.span;
 const width=clamp(pixelsPerTile*.82,18,clamp(w*.046,18,44));
 const height=clamp(pixelsPerTile*.13,4.5,w<760?5.5:6.5);
 const radius=height/2,offset=clamp(pixelsPerTile*.30,5,19);
 fxCtx.save();fxCtx.strokeStyle='#f1f6f5';fxCtx.lineWidth=1;
 for(const s of state.squads){
  if(s.retired||!s.alive)continue;
  const anchor=project(s.x,terrain(s.x,s.z),s.z);
  const x=anchor.x-width/2,y=anchor.y+offset;
  if(x<-width||x>w||y<-height||y>h)continue;
  const health=clamp(s.hp/s.maxHp,0,1),critical=health>0&&health<=.25;
  const fill=critical?'#f26969':health<.55?'#e5b365':'#80bda7';
  fxCtx.globalAlpha=critical?1:.80;
  fxCtx.fillStyle=health===1?fill:critical?'#4e2930':'#182932';
  fxCtx.beginPath();fxCtx.roundRect(x,y,width,height,radius);fxCtx.fill();
  if(health>0&&health<1){
   fxCtx.save();fxCtx.clip();
   fxCtx.fillStyle=fill;
   fxCtx.fillRect(x,y,width*health,height);fxCtx.restore();
  }
  fxCtx.stroke();
 }
 fxCtx.restore();
}""",
        """function drawFieldHealthPills(){
 if(typeof duelState!=='undefined'&&duelState.active&&!duelState.hpVisible)return;
 const {w,h}=playableView,pixelsPerTile=h/cameraRig.span;
 const width=clamp(pixelsPerTile*.82,18,clamp(w*.046,18,44));
 const height=clamp(pixelsPerTile*.13,4.5,w<760?5.5:6.5);
 const radius=height/2,offset=clamp(pixelsPerTile*.30,5,19);
 fxCtx.save();fxCtx.lineWidth=1;
 const drawPill=(unit,outline)=>{
  const anchor=project(unit.x,terrain(unit.x,unit.z),unit.z);
  const x=anchor.x-width/2,y=anchor.y+offset;
  if(x<-width||x>w||y<-height||y>h)return;
  const health=clamp(unit.hp/unit.maxHp,0,1),critical=health>0&&health<=.25;
  const fill=critical?'#f26969':health<.55?'#e5b365':'#80bda7';
  fxCtx.globalAlpha=critical?1:.80;
  fxCtx.strokeStyle=outline;
  fxCtx.fillStyle=health===1?fill:critical?'#4e2930':'#182932';
  fxCtx.beginPath();fxCtx.roundRect(x,y,width,height,radius);fxCtx.fill();
  if(health>0&&health<1){
   fxCtx.save();fxCtx.clip();
   fxCtx.fillStyle=fill;
   fxCtx.fillRect(x,y,width*health,height);fxCtx.restore();
  }
  fxCtx.stroke();
 };
 if(usesBattlefieldReadabilityAnimation())for(const s of state.squads){
  if(!s.retired&&s.alive)drawPill(s,'#f1f6f5');
 }
 if(typeof enemyVisualHasRemodel==='function'&&typeof enemyVisualActive==='function'&&enemyVisualActive()){
  for(const e of state.enemies){
   if(e.hp>0&&enemyVisualHasRemodel(e))drawPill(e,'#ff3948');
  }
 }
 fxCtx.restore();
}""",
    )
    html = one_replace(
        html,
        ' if(usesBattlefieldReadabilityAnimation())drawFieldHealthPills();',
        ' if(usesBattlefieldReadabilityAnimation()||(typeof enemyVisualActive===\'function\'&&enemyVisualActive()))drawFieldHealthPills();',
    )
    html = one_replace(
        html,
        """ const pieces=[...state.enemies.map(e=>({d:e.x+e.z,e,type:'enemy'})),...state.squads.map(s=>({d:s.x+s.z,e:s,type:'squad'}))];
 for(const p of pieces){p.type==='squad'?drawSquad(p.e,state.time):drawEnemy(p.e,state.time)}
 if(state?.pointControl&&typeof drawPointControlDormantEnemies==='function')drawPointControlDormantEnemies(state.time);
 drawInfantryStudy();""",
        """ const hasEnemyVisuals=typeof beginEnemyVisualFrame==='function'&&typeof enemyVisualActive==='function'&&enemyVisualActive();
 let enemyVisualCpuMs=0;
 if(hasEnemyVisuals)beginEnemyVisualFrame(state.time);
 const pieces=[...state.enemies.map(e=>({d:e.x+e.z,e,type:'enemy'})),...state.squads.map(s=>({d:s.x+s.z,e:s,type:'squad'}))];
 for(const p of pieces){
  if(p.type==='squad')drawSquad(p.e,state.time);
  else if(capture&&hasEnemyVisuals){
   const started=performance.now();drawEnemy(p.e,state.time);enemyVisualCpuMs+=performance.now()-started;
  }else drawEnemy(p.e,state.time);
 }
 if(state?.pointControl&&typeof drawPointControlDormantEnemies==='function')drawPointControlDormantEnemies(state.time);
 const enemyVisualFinish=capture&&hasEnemyVisuals?performance.now():0;
 const enemyVisualCasters=hasEnemyVisuals?finishEnemyVisualFrame(state.time,capture):0;
 if(enemyVisualFinish)capture.add('enemyVisualPoseAndUpload',enemyVisualCpuMs+performance.now()-enemyVisualFinish);
 drawInfantryStudy();""",
    )
    html = one_replace(
        html,
        ' lastShadowCasterCount=sphereInstanceCasters+(shadowsEnabled?figureSilhouetteFrame.instances:0);',
        ' lastShadowCasterCount=(typeof enemyVisualCasters===\'number\'?enemyVisualCasters:0)+sphereInstanceCasters+(shadowsEnabled?figureSilhouetteFrame.instances:0);',
    )
    html = one_replace(
        html,
        '  if(guest)updateGuestPresentation(dt);else miniatureStep(dt,frameDelta);',
        '  if(guest)updateGuestPresentation(dt);else smallDuelStep(dt,frameDelta);\n'
        '  if(typeof updateEnemyOccupation===\'function\'){\n'
        '   const poseStarted=capture?performance.now():0;\n'
        '   updateEnemyOccupation();\n'
        '   if(capture)capture.add(\'enemyVisualController\',performance.now()-poseStarted);\n'
        '  }',
    )

    # 11. Insert C08 controls right before combatFootwork & dispatch friendly melee through stepSmallDuelFootwork.
    c08_controls_js = (c08_folder / 'c08_controls.part').read_text(encoding='utf-8')
    html = one_replace(
        html,
        'function combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){',
        c08_controls_js + '\nfunction combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){\n'
        ' if(stepSmallDuelFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;',
    )

    # 12. Minimal legacy ally-impact pose hook ONLY (zero A02 B/D strong recovery or guard overlays!).
    html = one_replace(
        html,
        ' if(p.preparedMelee&&!m.captain)samplePreparation(s,p,m,t,s.type===\'lancer\');\n return p;',
        ' if(p.preparedMelee&&!m.captain)samplePreparation(s,p,m,t,s.type===\'lancer\');\n'
        ' sampleDuelPoseOverlay(s,m,p,t);\n return p;',
    )
    html = one_replace(
        html,
        ' hipJoint.set(side*.029+(p.wfBodyX||0),.18+p.rise+(p.wfBodyY||0),p.weight+(p.wfBodyZ||0));',
        ' hipJoint.set(side*.029+(p.wfBodyX||0)+(p.dBodyShiftX||0),.18+p.rise+(p.wfBodyY||0),p.weight+(p.wfBodyZ||0));',
    )
    html = one_replace(
        html,
        '  p.lean=.054*p.stance+.115*p.extend-.032*p.load;\n }',
        '  p.lean=.054*p.stance+.115*p.extend-.032*p.load+(p.dBodyLean||0);\n'
        '  p.rise+=(p.dBodyRise||0);\n }',
    )
    html = one_replace(
        html,
        ' beltFrame.setPosition(p.wfBodyX||0,p.rise+(p.wfBodyY||0)+.18*(1-Math.cos(p.lean)),p.weight+(p.wfBodyZ||0)-.18*Math.sin(p.lean));',
        ' beltFrame.setPosition((p.wfBodyX||0)+(p.dBodyShiftX||0),p.rise+(p.wfBodyY||0)+.18*(1-Math.cos(p.lean)),p.weight+(p.wfBodyZ||0)-.18*Math.sin(p.lean));',
    )
    html = one_replace(
        html,
        '  firstGrip.set(-.114,.209+.038*guard,.092+.034*guard);',
        '  firstGrip.set(-.114+(p.dBodyShiftX||0)*.4,.209+.038*guard,.092+.034*guard+.012*(p.dImp||0));',
    )
    html = one_replace(
        html,
        """ const wfCs=p.wfBodyX||p.wfBodyZ?Math.cos(p.yaw):1,wfSn=p.wfBodyX||p.wfBodyZ?Math.sin(p.yaw):0;
 const wfShX=size*((p.wfBodyX||0)*wfCs+(p.wfBodyZ||0)*wfSn),wfShZ=size*(-(p.wfBodyX||0)*wfSn+(p.wfBodyZ||0)*wfCs);""",
        """ const dShX=(p.wfBodyX||0)+(p.dBodyShiftX||0),dShZ=(p.wfBodyZ||0);
 const wfCs=dShX||dShZ?Math.cos(p.yaw):1,wfSn=dShX||dShZ?Math.sin(p.yaw):0;
 const wfShX=size*(dShX*wfCs+dShZ*wfSn),wfShZ=size*(-dShX*wfSn+dShZ*wfCs);""",
    )
    html = one_replace(
        html,
        ' miniRoot.elements[13]+=size*(p.bounce+(p.wfBodyY||0));',
        ' miniRoot.elements[13]+=size*(p.bounce+(p.wfBodyY||0)+(p.dBodyRise||0));',
    )
    html = one_replace(
        html,
        'const idleEnd=new THREE.Vector3(-.039,.147,.021);',
        'const idleEnd=new THREE.Vector3(-.039,.147,.021),duelLeftHand=new THREE.Vector3();',
    )
    html = one_replace(
        html,
        ' sleeveSegment(miniElbow,spear?firstGrip:idleEnd,kit.color);',
        ' const leftTarget=spear?firstGrip:duelLeftHand.set(idleEnd.x+(p.dBodyShiftX||0)*.5,idleEnd.y,idleEnd.z+.012*(p.dImp||0));\n'
        ' sleeveSegment(miniElbow,leftTarget,kit.color);',
    )

    # 13. Expose enemyVisual controls on __VEILWARDS_DEV__.
    html = one_replace(
        html,
        ',benchmark:benchmarkDev};',
        ',enemyVisual:()=>typeof enemyVisualStats===\'function\'?enemyVisualStats():null,\n'
        ' setEnemyContactShadows:on=>typeof setEnemyContactShadows===\'function\'?setEnemyContactShadows(on):false,\n'
        ' setEnemyVisualMode:mode=>typeof setEnemyVisualMode===\'function\'?setEnemyVisualMode(mode):false,\n'
        ' benchmark:benchmarkDev};',
    )

    # 14. Inject C08 UI CSS + JS and boot into baseline (Spread OFF, Contact OFF, Footwork ON, ON/ON, HP On).
    c08_css = (c08_folder / 'c08_ui.css').read_text(encoding='utf-8')
    c08_ui_js = (c08_folder / 'c08_ui.part').read_text(encoding='utf-8')
    html = one_replace(html, 'body>:not(#gameRoot,#miniLab)', 'body>:not(#gameRoot,#miniLab,#smallDuelPanel)')
    html = one_replace(html, '#miniLab{z-index:9999;', c08_css + '\n#miniLab{z-index:9999;')
    html = one_replace(
        html,
        'if(startTrainingGround())resetMiniatures();',
        c08_ui_js + '\nif(startTrainingGround())startSmallDuel(false);',
    )

    # 15. Update build title and unique buildId stamp cleanly.
    html = one_replace(html, 'P04 C06-A01 · Dueling footwork', 'P04 C08 · Spread attacks & contact sync')
    html = one_replace(html, '"buildId":"P-VIS-03-P04-C06-A01"', '"buildId":"P-VIS-03-P04-C08"')
    return html


def build_small_duel_c08(three):
    return small_duel_c08(build_dueling(three).decode('utf-8')).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel_c08, NAME)
