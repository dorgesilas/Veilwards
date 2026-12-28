from check import *
with sync_playwright() as pw:
 b=launch(pw)
 p=page(b,next(Path('dist').glob('*A08*html')),'window.readRole=()=>[chosenRole,[...selectedSquadIds],W,H];')
 for key in '212':
  p.keyboard.press(key)
  print(key,p.evaluate('readRole()'))
 for mode in ['return','switch','close','loss','row','short']:
  rows=p.evaluate("""mode=>{setup(['lancer',mode]);return Array.from({length:210},(_,i)=>stepTrial(i,.04).members.map(m=>[m.draw,m.started,m.visible[6],m.preparedBlocked]))}""",mode)
  print(mode,'folds',[(i,j) for i,r in enumerate(rows) if i for j,m in enumerate(r) if rows[i-1][j][0]>.7 and m[0]==0 and m[3]][:8],'compact positive samples',sum(m[2]>.4 and m[0]<.5 for r in rows for m in r))
