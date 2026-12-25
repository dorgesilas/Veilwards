"""Issue a new command during quiet reformation. Verify surviving objects on a casualty."""
from check import *
remember="""
let remembered;
function remember(){
 remembered=new Map(individualVisuals.get(liveRole(chosenRole).id).members);
}
const saveTrace=trace;
trace=cmd=>{
 const row=saveTrace(cmd);
 if(remembered){
  const members=individualVisuals.get(liveRole(chosenRole).id).members;
  for(const [id,m] of members)if(remembered.get(id)!==m)throw Error('lost identity');
 }
 return row;
}
"""
with browser():
    page,js=lab.open_page(source,(960,640),script=base.script()+observe+remember)
    ref,other=lab.open_page(audit.html,(960,640),script=base.script()+observe+remember)
    for role in ['vanguard','lancer']:
        key=role+'-rest45'
        entered=next(i for i,r in enumerate(json.load(gzip.open(out/(key+'.json.gz')))) if i and r['remaps'])
        steps=cases[key][:1]+[(cases[key][1][0],entered+2),('remember();marchTo(4)',22),
                            ("testDamage(chosenRole,'50')",200)]
        def replay(go):
            go('remembered=null')
            return json.loads(go('JSON.stringify(runSteps('+json.dumps(steps)+'))'))
        rows=replay(js)
        for i,(r,b) in enumerate(zip(rows,replay(other),strict=True)):
            for field in ['t','cmd','root','sim','hit','flag','target','eligible']:
                assert r[field]==b[field],(i,field)
        assert rows[entered]['formed'] and not rows[entered+3]['formed']
        assert max(math.dist(m['off'],m['home']) for m in rows[entered+2]['members'])>.1
        assert not rows[entered+3]['remaps']
        assert 0<len(rows[-1]['members'])<5
        assert all(math.dist(m['off'],m['home'])<1e-5 for m in rows[-1]['members'])
        print(role,'settle',entered,'interrupt',entered+3,'casualty',entered+25,'matches',
              [(i,len(r['members'])) for i,r in enumerate(rows) if r['remaps']],metrics(key,rows))
    ref.close()
    page.close()
