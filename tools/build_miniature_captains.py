"""Opt-in C08 viewer. mixed=True returns the original C07 fixture byte for byte."""
from build_miniature_shared_motion import LAB, build, one_replace, shared_motion

NAME = 'Veilwards_P-VIS-03-P03-C08_Captain_Combat_Articulation_Solo.html'


def captains(three, *, mixed=False, articulate=True):
    original = shared_motion(three)
    if mixed:
        return original
    html = original.decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def part(name):
        return (LAB / 'captains' / (name + '.part')).read_text()

    change('"buildId":"P-VIS-03-P03-C07"', '"buildId":"P-VIS-03-P03-C08"')
    change('P03 C07 · Shared movement and awareness', 'P03 C08 · Captain combat articulation')
    change(html[html.index('function spawnMiniature('):html.index('function liveRole(')], """function spawnMiniature(type){
 $('trainingFaction').value='ally';$('trainingUnit').value='hero:'+type;
 if(!trainingSpawnAt(lanes[type],5)||!fieldBand(state.squads.at(-1)))throw Error('Cannot place '+type);
}
""")
    change(' // The next Alpha reused the discarded tail ID. Rebuild labels from survivors.','')
    change('<button>Vanguard</button><button>Spearman</button><button>Archer</button><button>4 Mira / Healer Warband</button>',
           '<button>1 Bran</button><button>2 Kael</button><button>3 Wren</button><button>4 Mira</button>')
    change('1 Vanguard · 2 Spearman · 3 Archer · 4 Mira', '1 Vanguard · 2 Spearman · 3 Archer · 4 Healer')

    change('</nav></footer>`;', '</nav><nav><button>Formation</button></nav></footer>`;')
    change('controls.forEach((button,i)=>button.onclick=actions[i]);', '''actions.push(()=>{
 const s=liveRole(chosenRole);
 if(s)action(s.id,{type:'formation',key:({balanced:'spear',spear:'shield',shield:'balanced'})[s.formation]});
 syncRoles();
});
controls.forEach((button,i)=>button.onclick=actions[i]);''')
    change(' controls[13].parentElement.hidden=supportDrill;', ''' controls[26].textContent='Formation · '+(liveRole(chosenRole)?.formation||'—');
 controls[13].parentElement.hidden=supportDrill;''')

    # Only viewer sites. In particular supportMarch must still call bowAlpha.
    change('function prepareOccupation(t,dt){', part('field')+'function prepareOccupation(t,dt){')
    for start, end in [('function occupationGoal(', 'function planOccupationLanes('),
                       ('function watchThreat(', 'function fieldBand('),
                       ('function prepareOccupation(', 'function drawEnemy('),
                       ('function submitMiniature(', 'function cycleTargets(')]:
        block = html[html.index(start):html.index(end,html.index(start))]
        adapted = block.replace('bowAlpha(', 'fieldBow(').replace('guardAlpha(', 'fieldGuard(')
        adapted = adapted.replace('useMeleeLanes(s)', '(useMeleeLanes(s)||fieldMelee(s))')
        change(block, adapted)
    change("const regiment=s.archetype==='regiment';\n // On a diagonal",
           "const regiment=s.archetype==='regiment'||fieldMelee(s);\n // On a diagonal")
    change("if(target&&s.archetype==='regiment'){","if(target&&(s.archetype==='regiment'||fieldMelee(s))){")
    # Preserve the existing strike and ledger, pass the resolved action only
    # to the visual observer. Coordinated attacks have no primary token.
    change('function strike(from,to,kind,visualTarget=null,backup=false){',
           'function strike(from,to,kind,visualTarget=null,backup=false,primary=null){')
    for kind in ("sweep?'slash':'stab'", "s.type==='archer'?'bow':'stab'"):
        call = f'strike(s,enemies[0],{kind},enemies[0]'
        change(call+')', call+',false,basicAction)')
    change('rememberIndividualAttack(from,visualTarget,kind,backup);',
           'rememberIndividualAttack(from,visualTarget,kind,backup,state.time,primary);')
    change('function rememberIndividualAttack(s,target,kind,backup=false,at=state.time){',
           '''function rememberIndividualAttack(s,target,kind,backup=false,at=state.time,primary=null){
 if(fieldBand(s)&&!observePrimary(s,target,primary,at))return;''')
    change("if(!backup&&kind==='bow'&&bowAlpha(s))","if(!backup&&kind==='bow'&&fieldBow(s))")

    change('  if(accepted&&fieldBow(unit))interruptBow(unit,action,state.time);',
           '''  if(accepted&&fieldBow(unit))interruptBow(unit,action,state.time);
  if(accepted&&fieldMelee(unit)){
   const beat=captainBeats.get(unit);
   if(beat&&(action.type!=='attack'||action.targetId!==beat.target.id))beat.closed=true;
  }''')
    change(' b.frustumCulled=false;b.count=0;scene.add(b);miniBatches.push(b);return b;',
           ''' const write=b.setMatrixAt;
 b.setMatrixAt=function(index,matrix){
  if(index>=this.instanceMatrix.count)throw Error('Miniature capacity exceeded');
  write.call(this,index,matrix);
 };
 b.frustumCulled=false;b.count=0;scene.add(b);miniBatches.push(b);return b;''')

    # Keep gameplay layout and roster untouched. Reserve station 4 only
    # in this viewer's private layout. Exclude it from follower matching.
    change("   prepareMira(s,t,dt,enemyCells);\n   continue;\n  }\n  if(!s.alive||s.retired||s.archetype==='lone'||!s.soldiers)continue;\n  seen.add(s.id);",
           """   prepareMira(s,t,dt,enemyCells);\n   continue;\n  }\n  const band=fieldBand(s);
  if(!s.alive||s.retired||s.archetype==='lone'||(!band&&!s.soldiers))continue;\n  seen.add(s.id);""")
    change('  if(!group){group={members:new Map(),next:-Infinity};individualVisuals.set(s.id,group);}',
           '''  if(!group||band&&group.owner!==s){
   if(band)for(let i=0;i<5;i++)miniatureHistory.delete(s.id*8+i);
   group={owner:s,members:new Map(),next:-Infinity};individualVisuals.set(s.id,group);
  }''')
    change("const unifiedWarband=unified&&s.archetype==='hero';",
           "const unifiedWarband=!band&&unified&&s.archetype==='hero';")
    change("const steadyRegiment=readability&&s.archetype==='regiment';",
           "const steadyRegiment=readability&&(band||s.archetype==='regiment');")
    change('group.layout=formationLayout(s);}', 'group.layout=formationLayout(s);if(band)group.layout.soldiers.push(group.layout.hero);}')
    change('const slots=individualSlots(s),{members,layout}=group;',
           'const slots=individualSlots(s),{members,layout}=group;if(band)slots.push(4);')
    change('const off=unifiedWarband?localOff', 'const off=band||unifiedWarband?localOff')
    change('members.set(i,{slot:i,isBackup,isBanner,type,off,', 'members.set(i,{captain:band&&i===4,slot:i,isBackup,isBanner,type,off,')
    change('}else if(group.layout.hero)hero=', '}else if(!band&&group.layout.hero)hero=')
    change('const members=[...group.members.values()].filter(m=>!m.isBanner&&!m.isBackup);',
           'const members=[...group.members.values()].filter(m=>!m.captain&&!m.isBanner&&!m.isBackup);')
    change("}else if(s.archetype!=='regiment'){\n  const off=occupation", "}else if(!fieldBand(s)&&s.archetype!=='regiment'){\n  const off=occupation")
    change("(s.archetype==='regiment'||spearBand)&&s.type==='lancer'", "(fieldBand(s)||s.archetype==='regiment'||spearBand)&&s.type==='lancer'")
    change('if(dt&&group.anchored&&momentumEligible(s))','if(dt&&group.anchored&&(band||momentumEligible(s)))')
    change('if(m.anchored&&(m.support||momentumEligible(s)))','if(m.anchored&&(m.support||fieldBand(s)||momentumEligible(s)))')
    # No inherited gesture translation or speculative response for the leader.
    change('m.choice=!valid?', "m.choice=m.captain?'captain':!valid?")
    change('if(guard)playResponse(s,group,m,prior,t,dt,near);',
           '''if(m.captain)facePrimary(s,m,prior,t,dt);
    else if(guard)playResponse(s,group,m,prior,t,dt,near);''')
    change('if(p.preparedMelee)samplePreparation', 'if(p.preparedMelee&&!m.captain)samplePreparation')
    change('function submitMiniature(s,i,m,gx,gz,t,memberReady){',
           'const articulated='+str(articulate).lower()+';\n'+part('pose')+part('kit')+
           'function submitMiniature(s,i,m,gx,gz,t,memberReady){')
    change('const size=m.support?', 'const size=m.support||fieldBand(s)?')
    change(' miniRig.position.set(-.031-p.side,', ''' if(i===4&&(m.captain||m.support)&&articulated){
  poseCaptain(s,m,p,kit,size);return;
 }
 miniRig.position.set(-.031-p.side,''')
    change('function launchStreak(p,b){','function launchStreak(p,b,origin){')
    change(' f.tx=a.x+.19*', ''' if(origin){f.x=origin.x+MAP_CENTER.x;f.z=origin.z+(H-1)/2;f.y=origin.y;}
 f.tx=a.x+.19*''')
    change('if(personalRange(s,m,b.shot,p))launchStreak(p,b);',
           'if(personalRange(s,m,b.shot,p))launchStreak(p,b,handWorld.copy(grip).applyMatrix4(miniRoot));')
    return html.encode()


if __name__ == '__main__':
    build(captains, NAME)
