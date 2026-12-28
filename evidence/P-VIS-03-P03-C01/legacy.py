from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page()
 p.on('pageerror',lambda e:print(e))
 src=next(Path('dist').glob('*P07-P02-P03-C02*html')).read_text()
 hook="""window.bowDrill=()=>{
 startTrainingGround();infantryLineup('bow-drill');
 const s=state.squads[0],cues=new Set(),arrows=new Set();let draws=0;
 for(let i=0;i<150;i++){
  update(.04,.04);prepareIndividualVisuals(state.time);
  if(i%50===0)render();
  const g=individualVisuals.get(s.id);
  for(const m of g.members.values()){
   if(m.arrow)arrows.add(m.arrow);
   draws=Math.max(draws,m.gesture.draw);
  }
  const c=occupationAttacks.get(s.id)?.main;if(c)cues.add(c.at);
 }
 return [infantryChoice,individualAnimationMode,s.type,s.range,s.soldiers,!!individualVisuals.get(s.id).banner,[...cues],arrows.size,draws]
};"""
 p.set_content(src.replace('scheduleFrame();\n})();',hook+'\n})();'))
 p.wait_for_function('typeof bowDrill==="function"')
 print(p.evaluate('bowDrill()'))
