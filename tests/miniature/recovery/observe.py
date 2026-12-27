import sys
sys.path.insert(0,'tests/miniature/prep')
from capture import *
dst=Path('evidence/P-VIS-03-P02-C07')
dst.mkdir(exist_ok=True)
extraProbe="""
const observedTrace=trace;
trace=c=>{
 const r=observedTrace(c),s=liveRole(chosenRole),g=individualVisuals.get(s.id);
 r.quiet=g.quietAt;
 for(const m of r.members){
  const p=miniatureHistory.get(s.id*8+m.id);
  m.pose=[p.gait,p.leftLift,p.rightLift,p.bounce,p.ground];
 }
 return r;
};
"""
def source(n):return next(Path('dist/returned').glob(f'*C0{n}*html')).read_text()
def recordMouse(n):
 with browser():
  page,js=lab.open_page(source(n),(800,600),script=seed+replay.script('40')+extra+probe+extraProbe)
  for role,x in [('vanguard',7),('lancer',10)]:
   for name,(a,b) in {'click':(x-3,8),'short':(x,6),'east':(x+2,7)}.items():
    js("rng=51;chosenRole='"+role+"';resetMiniatures();render();")
    pos=js(f'project({a},terrain({a},{b})+.025,{b})')
    print(n,role,name,pos,flush=True)
    page.mouse.click(pos['x'],pos['y'])
    assert js('liveRole(chosenRole).route.at(-1).x')==a
    raw=base64.b64decode(js('pack(runSteps([["",242]]))'))
    rows=json.loads(gzip.decompress(raw));assert rows[-1]['root'][:2]==[a,b]
    (dst/f'{role}-{name}-{n}.gz').write_bytes(raw)
    print(rows[-1]['root'],flush=True)
  page.close()
if __name__=='__main__':
 for n in sys.argv[1:]:recordMouse(n)
