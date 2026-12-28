"""Opt-in Archer Training Solo, inheriting A10."""
from build_miniature_guards import LAB, build, one_replace, guards
NAME='Veilwards_P-VIS-03-P03-C01_Archer_Solo.html'
SOURCE=LAB/'archer'

def archer(three):
    html=guards(three).decode()
    def change(old,new):
        nonlocal html
        html=one_replace(html,old,new)
    change('"buildId":"P-VIS-03-P02-C09-A10"','"buildId":"P-VIS-03-P03-C01"')
    change('C09 A10 · Independent Guards','P03 C01 · Archer')
    change('vanguard:7,lancer:10};','vanguard:7,lancer:10,archer:4};')
    change("spawnMiniature('lancer');","spawnMiniature('lancer');if(!legacy)spawnMiniature('archer');")
    change('>Spearman</button>', '>Spearman</button><button>Archer</button>')
    change('controls[11].textContent','controls[12].textContent')
    change('2 Spearman ·','2 Spearman · 3 Archer ·')
    change('number===1||number===2','number===1||number===2||number===3')
    change("chooseRole(number===1?'vanguard':'lancer')","chooseRole(Object.keys(lanes)[number-1])")
    change('Reset both and march','Reset all and march')
    change('try{return issueArmedBattlefieldOrder(action);}', '''try{
  const accepted=issueArmedBattlefieldOrder(action);
  if(accepted&&bowAlpha(unit))interruptBow(unit,action,state.time);
  return accepted;
 }''')
    change('miniatureHistory.clear();','miniatureHistory.clear();\n bowFlights.length=0;')
    change(' const previous=cues[lane];',''' const previous=cues[lane];
 if(!backup&&kind==='bow'&&bowAlpha(s))authorizeBow(s,target,at);''')
    # Preserve the normal march and station planner. Ranged targets inform
    # facing only, never a displacement toward the enemy centre.
    change('  const changedTarget=coordinated?', '  if(bowAlpha(s))target=null;\n  const changedTarget=coordinated?')
    change('   sequenceOccupation(s,m,continuous?', '   if(!bowAlpha(s))sequenceOccupation(s,m,continuous?')
    change('  if(steadyWarband)group.warbandRecovery=', '''  if(bowAlpha(s))prepareBows(s,group,t,dt,state.enemies.length?enemyCells():null);
  if(steadyWarband)group.warbandRecovery=''')
    change('  const ranged=archerBound?', '  const ranged=archerBound&&!bowAlpha(s)?')
    change('function drawOccupationArrows(scale){','function drawOccupationArrows(scale){\n drawFlights(scale);')
    change('function drawStrike(f){','function drawStrike(f){\n if(bowRecords.has(f))return;')
    change('  const src=project(f.x,terrain(f.x,f.z)+.67', '''  if(bowRecords.has(f)){bowImpact(f,scale);continue;}
  const src=project(f.x,terrain(f.x,f.z)+.67''')
    change(' const radius=defensiveConfig().defensiveDetectionRadius;\n const held=m.guardTarget;', ''' const radius=bowAlpha(s)?s.range+.45:defensiveConfig().defensiveDetectionRadius;
 const held=m.guardTarget;''')
    change(' if(valid&&t>m.scanUntil)return;', ' if(valid&&t>m.scanUntil&&!bowAlpha(s))return;')
    change('  const helmet=profile=>','''  if(type==='archer'){
   rings(9,[[.33,.056,.056],[.41,.055,.057]],'#492f24');
   rings(9,[[.369,.064,.067,.009],[.405,.073,.075,.006],[.476,.06,.059,-.012],[.522,.016,.018,-.054]],colors.archer,.65);
   return;
  }
  const helmet=profile=>''')
    change("'#383245')),20);","'#383245')),420);")
    change("'#ffffff',1,cloth)),40);","'#ffffff',1,cloth)),840);")
    change('rotateX(-Math.PI/2),10,','rotateX(-Math.PI/2),210,')
    change('for(const type of Object.keys(miniKits))', (SOURCE/'bow.part').read_text()+(SOURCE/'shoot.part').read_text()+'for(const type of Object.keys(miniKits))')
    change(" equipMiniature(kit,p,s.type==='lancer',s,m);"," if(bowAlpha(s))equipBow(kit,p,m);else equipMiniature(kit,p,s.type==='lancer',s,m);")
    return html.encode()

if __name__=='__main__':
    build(archer,NAME)
