"""Isolated P03-C03 Training Solo composition. No production entry point."""
from build_miniature_archer2 import LAB, build, corrected, one_replace

NAME = 'Veilwards_P-VIS-03-P03-C03_Healer_Warband_Solo.html'


def healer(three):
    html = corrected(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def part(name):
        return (LAB / 'healer' / (name + '.part')).read_text()

    change('"buildId":"P-VIS-03-P03-C02"', '"buildId":"P-VIS-03-P03-C03"')
    change('P03 C02 · Archer', 'P03 C03 · Mira and Archer')
    # Keep momentumEligible private to its existing users (pursuit, plant,
    # contact and clearance). Only the stepMarchRoute call gains two cases.
    change('rollingGoal===true,momentumEligible(s)', 'rollingGoal===true,momentumEligible(s)||supportMarch(s)')
    change('function stepSquadMovement(s,dt){', part('movement')+'function stepSquadMovement(s,dt){')
    change('function clearIndividualVisuals(){', '''function clearIndividualVisuals(){
 if(typeof clearMiraView==='function')clearMiraView();''')
    hook = """  if(!s.alive||s.retired||s.archetype==='lone'||!s.soldiers)continue;
  seen.add(s.id);
  let group=individualVisuals.get(s.id);
  if(!group){group={members:new Map(),next:-Infinity};"""
    change(hook, """  if(miraBand(s)){
   seen.add(s.id);
   prepareMira(s,t,dt,enemyCells);
   continue;
  }
"""+hook)
    change('if(!individualVisuals.get(id>>3)?.members.has(id%8))', '''if(!individualVisuals.get(id>>3)?.members.has(id%8)&&
     !(id%8===4&&individualVisuals.get(id>>3)?.captain))''')
    change(' if(independent&&shown.length&&s.archetype', ' if(independent&&(shown.length||occupation?.captain)&&s.archetype')
    change(" if(s.archetype!=='regiment'){\n  const off=occupation?.hero", """ if(occupation?.captain){
  const c=occupation.captain;
  submitMiniature(s,4,c,s.x+c.off.x,s.z+c.off.z,t,0);
 }else if(s.archetype!=='regiment'){
  const off=occupation?.hero""")
    change(' for(const p of g.members.values())if(p!==m&&\n   ((p.off.x-gx)', ''' if(m.support&&((gx-g.hero.x)**2+(gz-g.hero.z)**2<.34**2||
   g.banner&&(gx-g.banner.x)**2+(gz-g.banner.z)**2<.16**2))return;
 for(const p of g.members.values())if(p!==m&&
   ((p.off.x-gx)''')
    change('function submitMiniature(', part('casting')+part('model')+'function submitMiniature(')
    change(' miniRig.scale.set(1,1,1);miniRig.position.set(p.x', ''' const size=m.support?(i===4?captainPercent:followerPercent)/100:1;
 miniRig.scale.setScalar(size);miniRig.position.set(p.x''')
    change(' miniRig.quaternion.identity();\n miniRig.position.set(-.031',
           ' miniRig.quaternion.identity();miniRig.scale.setScalar(1);\n miniRig.position.set(-.031')
    change(' miniRoot.elements[13]+=p.bounce;', ''' miniRoot.elements[13]+=size*p.bounce;
 if(m.support){equipMira(m,p);return;}''')
    # Observe the exact returned amount and the associated strike, including
    # Mend's strike without visualTarget. Membership precedes self-restoration.
    for target, tail in [('friend', ''), ('t', ',t')]:
        call = f"recordCombatHeal(heal,{target},heal.primaryHealPower);strike(s,{target},'heal'{tail});"
        change(call, 'const participants=s.soldiers,restored='+call+
               f'authorizeMira(s,heal,{target},restored,participants);')
    change(" lifecycleEvent('dbno-entry',u,", " if(u.type==='healer')trimMira(u);\n lifecycleEvent('dbno-entry',u,")
    change('unit.soldiers=Math.min(unit.soldiers,remaining);', '''unit.soldiers=Math.min(unit.soldiers,remaining);
 if(unit.type==='healer')trimMira(unit);''')
    change(' if(bowRecords.has(f))return;', ' if(bowRecords.has(f)||miraRecords.has(f))return;')
    change('  if(bowRecords.has(f)){bowImpact', '  if(miraRecords.has(f))continue;\n  if(bowRecords.has(f)){bowImpact')
    change(' drawFlights(scale);', ' drawFlights(scale);drawMiraLines(state.time,scale);')
    # The old modulo cursor could overwrite a longer Archer flight.
    change(' const f=flightPool[nextFlight++%flightPool.length],a=b.shot;', ''' if(bowFlights.length===flightPool.length){miraStats.bowDrops++;return;}
 let f;
 do{f=flightPool[bowCursor++%flightPool.length];}while(f.busy&&p.t-f.at<f.span);
 f.busy=true;nextFlight++;
 const a=b.shot;''')
    change('let nextFlight=0;', 'let nextFlight=0,bowCursor=0;')
    change(' bowFlights.length=0;', ' bowFlights.length=0;for(const f of flightPool)f.busy=false;')

    change('lancer:10,archer:4};', 'lancer:10,archer:4,healer:8};')
    change(' if(liveRole(chosenRole))update(dt,delta);', ''' if(liveRole(chosenRole))update(dt,delta);
 if(supportDrill)showSupportStatus();''')
    change('function spawnMiniature(type){', part('fixture')+'function spawnMiniature(type){')
    change('trainingSpawnAt(lanes[type],5)', """trainingSpawnAt(supportDrill&&type==='archer'?8:lanes[type],
    supportDrill&&type==='archer'?3:5)""")
    change('function resetMiniatures(ridge=false,legacy=false){', """function resetMiniatures(ridge=false,legacy=false){
 const requested=chosenRole;
 supportDrill=!legacy&&requested==='healer';""")
    change("if(!legacy)spawnMiniature('archer');", """if(!legacy)spawnMiniature('archer');
 if(supportDrill)spawnMira();""")
    change(' if(!ridge&&!legacy)placeTargets();', """ if(!ridge&&!legacy&&!supportDrill)placeTargets();
 if(liveRole(requested))chosenRole=requested;""")
    change("number===1||number===2||number===3", "number>=1&&number<=4")
    change('chooseRole(Object.keys(lanes)[number-1])','enterRole(Object.keys(lanes)[number-1])')
    change('>Archer</button></nav>', '>Archer</button><button>4 Mira / Healer Warband</button></nav>')
    change('...Object.keys(lanes).map(role=>()=>chooseRole(role))','...Object.keys(lanes).map(role=>()=>enterRole(role))')
    change('controls[12].textContent', 'controls[13].textContent')
    change('controls[i].disabled=!liveRole(role);', "controls[i].disabled=role!=='healer'&&!liveRole(role);")
    change('ridge</button></nav></footer>', '''ridge</button></nav>
<nav id="miraTools"><button>Wound left</button><button>Wound right</button><button>Move ally</button>
<button>Wound all</button><button>Self −25%</button><button>Captain only</button>
<button>Focused Mend</button><button>Additional +0</button><button>Reset + ridge</button></nav></footer>''')
    change('controls.forEach((button,i)=>button.onclick=actions[i]);', '''actions.push(()=>woundRole('vanguard'),()=>woundRole('lancer'),moveFriend,
 ()=>{for(const r of ['vanguard','lancer','archer'])woundRole(r);},
 ()=>woundRole('healer'),()=>woundRole('healer','75'),()=>skill(liveRole('healer').id),rankMira,()=>{resetMiniatures(true);marchTo(11);});
controls.forEach((button,i)=>button.onclick=actions[i]);
const roleHint=panel.querySelector('small'),ordinaryHint=roleHint.textContent;''')
    change(" controls[13].textContent=", """ controls[13].parentElement.hidden=supportDrill;
 $('miraTools').hidden=!supportDrill;
 controls[24].textContent='Additional +'+upgradeLevel(0,'mira-additional-healing');
 roleHint.textContent=supportDrill?'Wound an ally for automatic heals · Tap ground to move · Reset restores the drill':ordinaryHint;
 controls[13].textContent=""")
    change('#miniLab small{text-align:center;', '''#miniLab [hidden]{display:none!important}
#miniLab header nav:first-child button:last-child{border-color:#c589e0}
#miniLab #miraTools{max-width:min(94vw,780px)}
@media(max-height:480px){#miniLab small{display:none}#miniLab button{font-size:11px;padding:3px 6px;min-height:29px}}
#miniLab small{text-align:center;''')
    change(' if(tile)miniatureOrder(tacticalBattlefieldAction(tile,enemy));',
           ' if(tile&&!(supportDrill&&enemy))miniatureOrder(tacticalBattlefieldAction(tile,enemy));')
    return html.encode()


if __name__ == '__main__':
    build(healer, NAME)
