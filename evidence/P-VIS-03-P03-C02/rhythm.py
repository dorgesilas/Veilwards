from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 p=page(b,True,(here/'trials.js').read_text())
 for line in (here/'archer.jsonl').read_text().splitlines():
  clock,mode,c=json.loads(line)
  a=p.evaluate('testRun',[mode,clock])
  assert all(a[k]==c[k] for k in ('cues','releases','hash','paths','orders','interrupt')),mode
  print(clock,mode,len(c['releases']))
 p.close()
 for mode in ['flank','crowd','close']:
  pair=[]
  for ref in (True,False):
   p=page(b,ref,(here/'drill.js').read_text()+"""
const emitted=[],real=launchStreak;
launchStreak=(p,b)=>{emitted.push([b.shot.at,p.id%8,p.t,b.shot.id]);real(p,b)};
""")
   pair.append(p.evaluate('run',f"""(()=>{{
    init(['{mode}','archer']);
    for(let i=0;i<185;i++)advance(i,.04);
    return emitted
   }})()"""))
   p.close()
  assert pair[0]==pair[1]
  print(mode,len(pair[0]))
