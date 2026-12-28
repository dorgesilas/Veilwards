from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64,gzip,json,hashlib,math,types
from math import dist
here=Path(__file__).parent
tests=Path('tests/miniature')
hook='\n'.join(p.read_text() for p in [tests/'parity/trace.js',tests/'prep/record.js',here/'watch.js'])
M01=next(Path('dist').glob('*M01*html'))
assert hashlib.sha256(M01.read_bytes()).hexdigest()=='084a74f2764720443ea84502a05670c8faa9d9684d8ef22dcd4ca36650b1f1fa'
A=next(Path('dist').glob('*A08*html'))
assert hashlib.sha256(A.read_bytes()).hexdigest()=='f6b4be5a13d80012353b1ee2886624b6f8c9be77216dfede7c056c2f2ed14971'
def launch(pw):
 return pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
def page(b,f,extra=''):
 p=b.new_page(viewport={'width':640,'height':480})
 p.on('pageerror',lambda e:print(str(e)[:300]))
 data=f.read_text().replace('scheduleFrame();\n})();',hook+extra+'\n})();')
 p.route('**/*',lambda r:r.fulfill(content_type='text/html',body=data) if r.request.url=='http://localhost/' else r.abort())
 p.goto('http://localhost/',timeout=90000)
 p.wait_for_function("typeof runTrial==='function'",timeout=10000)
 return p
view=types.ModuleType('view')
exec(Path('evidence/P-VIS-03-P02-C03/verify.py').read_text().split('def stats(')[0],vars(view))
exec('def sweep('+Path('tests/miniature/prep/check.py').read_text().split('def sweep(')[1].split('def inspect(')[0])
def metrics(rows,spear):
 stat=dict(peer=10,weapon=10,lowered=10,boot=10,step=0,ground=0,yaw=0,plant=0)
 old=None
 for r in rows:
  now=r['members']
  if old and len(old)==len(now):
   sweep(old,now,spear,stat)
   for m,n in zip(now,old):
    stat['step']=max(stat['step'],dist(view.pos(m),view.pos(n)))
    stat['yaw']=max(stat['yaw'],abs(view.delta(m['visible'][2],n['visible'][2])))
    if m['committed']:stat['plant']=max(stat['plant'],dist(m['visible'][:2],n['visible'][:2]))
  for m in now:
   stat['ground']+=int(m['ground'] or any(y<.06098 or y>.0831 for x,y,z in m['boots']))
   if spear and m['visible'][5]>.99:
    stat['lowered']=min(stat['lowered'],*(view.shaft(m,n,spear) for n in now if n!=m))
  old=now
 return {k:round(v,7) for k,v in stat.items()}
clocks={'40':[[40]],'20':[[20,20]],'mix':[[9,31],[27,13],[16,24],[33,7]]}
if __name__=='__main__':
 tag=sys.argv[1];out=Path('dist')/tag;out.mkdir(exist_ok=True)
 B=next(Path('dist').glob('*'+('Adaptive' if tag=='CP2' else tag)+'*html'))
 print('build',hashlib.sha256(B.read_bytes()).hexdigest())
 with sync_playwright() as pw:
  b=launch(pw);pages=[page(b,f) for f in [A,B,M01]]
  for clock in clocks:
   for mode in ('march lock flank rear front close direct row loss return switch short'.split()+(['cancel'] if tag in ('CP2','A07','A08','A09') else []) if clock=='40' else ['flank','close','short']):
    for role in ('vanguard','lancer'):
     key=f'{clock}-{mode}-{role}'
     n=210 if mode in ['close','direct','return','row'] else 135 if mode=='short' and tag in ('CP2','A07','A08','A09') else 115 if mode!='march' else 190
     pair=[json.loads(gzip.decompress(base64.b64decode(p.evaluate('runTrial',[role,mode,n,clocks[clock]])))) for p in pages]
     (out/(key+'.gz')).write_bytes(gzip.compress(json.dumps(pair,separators=(',',':')).encode(),1))
     (u,a),(v,c),(w,d)=pair
     assert u==w and all(all(r[k]==s[k] for k in ('root','ledger','paths','step')) for r,s in zip(a,d))
     parity=u==v and all([r[k] for k in ('root','ledger','paths','step')]==[s[k] for k in ('root','ledger','paths','step')] for r,s in zip(a,c))
     m=metrics(c,role=='lancer')
     fails=[k for k,t in dict(peer=.19,weapon=.07,lowered=.15,boot=.05).items() if m[k]<=t]
     if m['ground'] or m['step']>.16 or m['plant']>.000001:fails.append('motion')
     print(key,parity,fails,m,flush=True)
