import base64, gzip, json, math, hashlib, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).parent
inputs=[next(Path('dist').glob(pattern)) for pattern in ('*MOV-02*html','*C09*html')]
assert hashlib.sha256(inputs[0].read_bytes()).hexdigest()=='d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25'
hook='\n'.join(p.read_text() for p in [here.parent/'parity/trace.js',here.parent/'prep/record.js',here/'probe.js'])
def page(b,file):
 p=b.new_page(viewport={'width':960,'height':640},offline=True)
 p.on('pageerror',lambda e:print(str(e)[:400]))
 p.set_content(file.read_text().replace('scheduleFrame();\n})();',hook+'\n})();'))
 p.wait_for_function("typeof run==='function'",timeout=6000)
 return p
def launch(pw):
 return pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
def run(p,args):
 return json.loads(gzip.decompress(base64.b64decode(p.evaluate('run',args))))
import types
view=types.ModuleType('view')
exec(Path('evidence/P-VIS-03-P02-C03/verify.py').read_text().split('def stats(')[0],vars(view))
from math import dist
exec('def sweep('+Path('tests/miniature/prep/check.py').read_text().split('def sweep(')[1].split('def inspect(')[0])
def measure(rows,spear):
 stat=dict(peer=10,weapon=10,lowered=10,boot=10,step=0,minY=1,maxY=0,plant=0)
 old=None
 for r in rows:
  if r['t']<3.21 or not r.get('m'):continue
  now=r['m']
  if old:
   sweep(old,now,spear,stat)
   for m,n in zip(now,old):
    stat['step']=max(stat['step'],dist(view.pos(m),view.pos(n)))
    if m['committed']:stat['plant']=max(stat['plant'],dist(m['visible'][:2],n['visible'][:2]))
  for m in now:
   for x,y,z in m['boots']:
    stat['minY']=min(stat['minY'],y)
    stat['maxY']=max(stat['maxY'],y)
   if spear and m['visible'][5]>.99:
    stat['lowered']=min(stat['lowered'],*(view.shaft(m,n,spear) for n in now if n!=m))
  old=now
 return {k:round(v,7) for k,v in stat.items()}
def summary(rows,role):
 r=rows[-1]
 at=next(i for i,t in enumerate(rows) if t['t']>3.40001)
 def times(kind):
  return [round(t['t'],4) for t in rows for e in t['ledger'] if e['event']==kind and e['kind']=='main']
 return dict(end=round(r['d'],5),minimum=round(min(t['d'] for t in rows),5),
  travel=round(sum(dist(t['pos'],u['pos']) for t,u in zip(rows[at-1:],rows[at:])),6),
  lastMove=round(max([0]+[u['t']-3.4 for t,u in zip(rows[at-1:],rows[at:]) if t['pos']!=u['pos']]),4),
  steps=sum(t['active'] and not u['active'] for t,u in zip(rows[1:],rows)),
  actions=times('attack'),hits=times('hit'),incoming=sum(e['amount'] for t in rows for e in t['ledger'] if e['event']=='damage' and e['kind']=='enemy'),
  cues=sorted(set(round(t['cue'],4) for t in rows if t.get('cue')!=None)),
  pf=r['paths']-rows[at-1]['paths'],hp=r['hp'],**(measure(rows,role=='lancer') if r.get('m') else {}))
clocks={'40':[[40]],'20':[[20,20]],'mixed':[[9,31],[27,13],[16,24],[33,7]]}
def cases():
 for role in ['vanguard','lancer']:
  for clock in clocks:
   for mode in ['close','direct','am','move','reclick']+('panel blocked ally intrude shift lost replace hold break closing fight moving comfortable capture defend terrain'.split() if clock=='40' else []):
    for dx,dz in ([(0,1),(0,-1),(1,0),(-1,0)] if mode=='direct' else [(0,1)]):
     yield role,mode,dx,dz,clock
if __name__=='__main__':
 out=Path('dist/final')
 out.mkdir(exist_ok=True)
 with sync_playwright() as pw:
  b=launch(pw)
  pages=[page(b,f) for f in inputs]
  for role,mode,x,z,clock in cases():
   key=f'{role}-{mode}-{x}-{z}-{clock}'
   rows=[run(p,[role,mode,x,z,clocks[clock]]) for p in pages]
   a,c=rows
   result=dict(key=key,exact=a==c,A=summary(a,role),B=summary(c,role))
   print(json.dumps(result),flush=True)
   with gzip.open(out/(key+'.gz'),'wt',compresslevel=1) as f:json.dump(rows,f,separators=(',',':'))
