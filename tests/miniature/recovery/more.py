from observe import *
def drills(clock):
 with browser():
  pages=[lab.open_page(source(n),(640,480),script=seed+replay.script(clock)+extra+probe+extraProbe) for n in [6,7]]
  for role,x in [('vanguard',7),('lancer',10)]:
   first=cases[role+'-rest45'][0]
   go=base.go(x-3,8)
   at=104 if x==7 else 97
   for name,seq in {
    'long':[(go,1000)],
    'carryOrder':[(go,at+1),(base.go(x,5),184)],
    'during':[(go,at+35),(base.go(x,4),200)],
    'holdTail':[(go,at+49),("miniatureOrder({type:'hold'})",120)],
    'fightTail':[(go,at+48),(f'dummy({x-3},9)',140),('marchTo(2)',230)],
    'lossTail':[(go,at+49),("testDamage(chosenRole,'50')",110)],
    'after':[(go,at+90),(base.go(x,5),36),(go,230)],
   }.items():
    if name=='long' and clock!='40':continue
    key=role+'-'+name
    for tag,(_,js) in zip('BC',pages):
     rows=js('rng=51;pack(runSteps('+json.dumps([first]+seq)+'))')
     (Path('dist/sealed')/clock/(key+tag+'.gz')).write_bytes(base64.b64decode(rows))
    print(clock,key,flush=True)
  for p,_ in pages:p.close()
for clock in clocks:drills(clock)
