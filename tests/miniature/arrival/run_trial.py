"""In-memory replay of the exact returned C06 Training Solo, never a playable."""
import base64
import gzip
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0,'tests/miniature/recovery')
from observe import browser, lab, seed, replay, extra, probe, extraProbe, cases, base, clocks

HERE = Path(__file__).parent
OUT = Path('dist/arrival')
OUT.mkdir(exist_ok=True,parents=True)
HTML = next(Path('artifacts/P-VIS-03-P02-C06').glob('*.html')).read_bytes()
assert hashlib.sha256(HTML).hexdigest() == '40813cf2fa6d7e990a885e2f718ad6b2f6476d81f803de901fe9680a12eb9ba2'
TRIAL = (HERE/'retain.js').read_text()
NOTE = """
const sampleRow = trace;
trace = cmd => {
 const r = sampleRow(cmd), s = liveRole(chosenRole), g = individualVisuals.get(s.id);
 const a = retained.get(g);
 r.test = [!!a?.held,a?.reason||'',a?.travel||0];
 for (const m of r.members) {
  const h = g.members.get(m.id);
  m.lock = !!(h.retracting || h.finishing || h.started || h.playCue || h.departAt>r.t);
 }
 return r;
};
"""
go = base.go
def schedules():
    for role,x in [('vanguard',7),('lancer',10)]:
        start = cases[role+'-rest45'][:1]
        for name in ['rest45','rest90','straight','repeat180','rounded','mixed','edge','rapid','ridge']:
            yield role+'-'+name,cases[role+'-'+name]
        yield role+'-open90',start+[(go(x+3 if x==10 else x-3,5),190)]
        diag = go(x-3,8)
        at = 104 if x==7 else 97
        for key,seq in {
           'forward':[(go(x,6),110),(go(x,10),144)],
           'halt':[(diag,at+90),(go(x,5),24),("miniatureOrder({type:'hold'})",110)],
           'return':[(diag,at+90),(go(x,5),200)],
           'long':[(diag,1000)],
           'hold':[(diag,at+49),("miniatureOrder({type:'hold'})",120)],
           'early':[(diag,at+1),(go(x,5),184)],
           'during':[(diag,at+35),(go(x,4),200)],
           'after':[(diag,at+90),(go(x,5),36),(diag,230)],
        }.items():
            yield role+'-'+key,start+seq
        for wait in (6,35,90,300):
            for name,action in [('contact',f'dummy({x-3},9)'),('loss',"testDamage(chosenRole,'50')")]:
                yield f'{role}-{name}{wait}',start+[(diag,at+wait),(action,100)]
    yield 'lancer-peel',cases['lancer-rest45'][:1]+[(go(9,10),205),('placeTargets()',25),
        (go(10,9),115),(go(11,8),86),(go(12,7),133)]
    yield 'vanguard-peel',[("chosenRole='vanguard';resetMiniatures();placeTargets()",1),
        (go(8,7),170),(go(6,8),110),(go(7,10),104),(go(8,9),110),(go(8,10),112)]

def position(m):
    return m['root'][12::2]

def capture(clock, selected):
    with browser():
        script = seed+replay.script(clock)+extra+probe+extraProbe
        pages = [lab.open_page(HTML.decode(),(640,480),script=script+hook+NOTE)
                 for hook in ['const retained = new WeakMap();',TRIAL]]
        for key,steps in schedules():
            if selected and key.split('-')[1] not in selected: continue
            for n,(_,js) in enumerate(pages):
                data = js('rng=51;pack(runSteps('+json.dumps(steps)+'))')
                (OUT/f'{clock}-{key}-{n}.gz').write_bytes(base64.b64decode(data))
            print(clock,key,flush=True)
        for p,_ in pages:p.close()

if __name__=='__main__':
    capture(sys.argv[1],sys.argv[2:])
