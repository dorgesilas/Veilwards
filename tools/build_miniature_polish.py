"""Compose the A09 Training-only viewer over the pinned A08 chain."""
from build_miniature_simplified_melee import LAB, build, one_replace, simplified_melee

NAME = 'Veilwards_P-VIS-03-P02-C09-A09_Melee_Polish_Solo.html'
SOURCE = LAB/'polish'


def polish(three):
    html = simplified_melee(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    def section(start, end, new):
        left = html.index(start)
        right = html.index(end, left)
        change(html[left:right], new)

    change('"buildId":"P-VIS-03-P02-C09-A08"', '"buildId":"P-VIS-03-P02-C09-A09"')
    change('C09 A08 · Simplified Melee', 'C09 A09 · Melee Polish')
    change('function resetMiniatures(ridge=false){','function resetMiniatures(ridge=false,legacy=false){')
    change("if(!liveRole(chosenRole))chosenRole='vanguard';", """if(!liveRole(chosenRole))chosenRole='vanguard';
 station=0;
 if(!ridge&&!legacy)placeTargets();
 chooseRole(chosenRole);""")
    change('if(survivor)chosenRole=survivor.type;', 'if(survivor)chooseRole(survivor.type);')
    change('finally{replaceViewerSelection([],null);refreshSelectionUI();}', 'finally{refreshSelectionUI();}')
    section('function placeTargets(){','function marchTo(z)',(SOURCE/'controls.part').read_text())
    section('function attackLane(){\n placeTargets();return', 'const panel=document', '')
    change('function syncRoles(){', """function syncRoles(){
 controls[11].textContent='Targets '+(station+1)+'/3';""")
    change("function refreshSelectionUI(){dirty=true;", """function refreshSelectionUI(){
 if(state.training&&typeof syncRoles==='function'&&document.getElementById('miniLab')){
  const unit=squadById(selected);
  if(unit&&liveRole(unit.type)===unit)chosenRole=unit.type;
  syncRoles();
 }
 dirty=true;""")
    change(' initialSelectionPending=false;\n const valid=[...new Set(ids)]', ''' initialSelectionPending=false;
 if(state.training&&document.getElementById('miniLab')&&ids.length>1){
  ids=[ids.includes(focus)?focus:ids.includes(selected)?selected:ids[0]];
 }
 const valid=[...new Set(ids)]''')
    change('const number=Number(k);\n  if(e.ctrlKey||e.shiftKey)', """const number=Number(k);
  if(state.training&&!e.ctrlKey&&!e.shiftKey&&(number===1||number===2)){
   chooseRole(number===1?'vanguard':'lancer');
   return;
  }
  if(e.ctrlKey||e.shiftKey)""")
    change('role=>()=>{chosenRole=role;syncRoles();}', 'role=>()=>chooseRole(role)')
    change(' placeTargets,attackLane,',' cycleTargets,attackLane,')
    change('Choose a class · Tap ground to move or a target to attack · Drag to pan',
           '1 Vanguard · 2 Spearman · Tap ground or enemy · Drag to pan · Pinch to zoom · Targets cycles left to right')
    section('panel.onpointerdown=e=>{',' if(drag?.id!==e.pointerId)return;', (SOURCE/'pinch.part').read_text())
    change('panel.onpointerup=e=>{\n if(drag?.id!==e.pointerId)return;\n const tap=!drag.moved;drag=null;',
           '''panel.onpointerup=e=>{
 const tap=drag?.id===e.pointerId&&!drag.moved;
 endPointer(e);''')
    change('panel.onpointercancel=()=>{drag=null;};','')

    change('function samplePreparation(s,p,m,t,spear){',(SOURCE/'pose.part').read_text()+
           'function samplePreparation(s,p,m,t,spear){')
    change('const want=safe&&wantsPreparation;', 'const want=wantsPreparation;')
    section(' // A new obstruction may intersect',' m.preparedDraw=p.guard;', ''' if(spear)settleShaft(s,m,p,t,safe);
 else if(m.responseStart&&p.swing<0)p.wind=Math.max(p.wind||0,clamp(-p.swing*3,0,1));
 else if(!m.responseStart||p.swing>.65)p.wind=0;
''')
    change('const wind=clamp(-p.swing*3,0,1);','const wind=(p.wind||0)*(1-easeTurn(clamp(reach/.65,0,1)));')
    change('function equipMiniature(kit,p,spear){','function equipMiniature(kit,p,spear,s,m){')
    change("equipMiniature(kit,p,s.type==='lancer');","equipMiniature(kit,p,s.type==='lancer',s,m);")
    change(" miniRig.rotation.set(miniKey[3],miniKey[4],0,'YXZ');",
           " if(!spear&&p.preparedMelee){\n  swordPose(p,reach);\n  protectBlade(s,m,p,p.t-(p.bladeTime??p.t));\n  p.bladeTime=p.t;\n }\n miniRig.rotation.set(miniKey[3],miniKey[4],0,'YXZ');")
    section('  const retract=p.preparedMelee?', '  firstGrip.z+=.025',
            '  firstGrip.addScaledVector(miniAxis,p.preparedMelee?p.slide:.064*stroke);\n')

    change("return Math.atan2(e.x-x,e.z-z)+(s.type==='lancer'?.028:-.30);",
           "return Math.atan2(e.x-x,e.z-z)+(s.type==='lancer'?.028:-.30)+(m.cueAngle||0);")
    change('  m.choice=!valid?', '  if(!m.response)m.cueAngle=0;\n  m.choice=!valid?')
    change('  if(m.choice)continue;\n  m.priority=', '''  if(m.choice==='lane'){
   for(const angle of [.18,-.18]){
    m.cueAngle=angle;
    if(!cueMemberReason(s,g,m,e)){m.choice=null;break;}
   }
   if(m.choice)m.cueAngle=0;
  }
  if(m.choice)continue;
  m.priority=''')
    return html.encode()


if __name__=='__main__':
    build(polish, NAME)
