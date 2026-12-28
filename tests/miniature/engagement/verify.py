"""Run after check.py. Compare complete canonical rows and inspect the changed windows."""
from check import Path, gzip, json, math, dist, cases, inputs, hashlib
import sys

out=Path('dist/final')
results=[json.loads(line) for line in Path(sys.argv[1]).read_text().splitlines()]
errors=[]
def gate(ok,reason):
 if not ok:errors.append((key,reason))

for item,(role,mode,x,z,clock) in zip(results,cases()):
 key=item['key']
 assert key==f'{role}-{mode}-{x}-{z}-{clock}'
 a,b=json.load(gzip.open(out/(key+'.gz')))
 c=item['B']
 start=next(i for i,t in enumerate(b) if t['t']>3.40001)
 gate(c['weapon']>.07 and c['lowered']>.15,'weapon clearance')
 gate(a[:start]==b[:start],'pre-order')
 gate(c['steps']<=1 and not b[-1]['active'],'one shot')
 if mode in 'direct am move blocked ally closing moving comfortable capture defend terrain'.split():
  gate(a==b and c['steps']==0,'protected trajectory, events or pose')
  if mode=='defend':gate(any(s['type']==role and s.get('tacticalMode')=='defend' for s in json.loads(b[start]['auth'])[3]['squads']),'defense not assigned')
 else:
  gate(c['steps']==1 and b[start]['active'],'fresh order')
  if mode in ('close','reclick','panel'):
   gate(c['pf']==0 and c['travel']<=1.02,'bounded path')
   gate(all(t['d']>=u['d']-1e-8 for t,u in zip(b[start:],b[start-1:])),'direction')
   gate(abs(c['end']-(1.27 if role=='vanguard' else 1.72))<1e-5,'band')
   gate([t['ledger'] for t in a]==[t['ledger'] for t in b],'combat events')
   gate(c['cues']==item['A']['cues'] and c['hits']==c['actions'],'cue or hit')
  if mode in ('close','reclick'):
   gate(all(t['face']==0 and all(math.cos(m['heading'])>0 for m in t['m']) for t in b[start:]),'back-facing')
   gate(all(t['speed']<=1.05001 and t['pos'][0]==b[start]['pos'][0] for t in b[start:]),'speed or side')
   gate(all(t.get('target')==t['mark'] for t in b[start:] if 'cue' in t),'cue identity')
   gate(all(dist(t['pos'],u['pos'])<=1.05001*(t['t']-u['t']) for t,u in zip(b[start:],b[start-1:])),'travel budget')
   if mode=='close':reference=b
   else:
    # Different fixture resets can consume different cosmetic RNG draws
    # before tick zero. Compare all state, events and pose after that seed.
    def replay(t):
     return dict(t,auth=t['auth'].split(',',1)[1])
    gate(all(replay(t)==replay(u) for t,u in zip(b,reference)),'repeat click changed state')
  if mode in 'hold shift lost replace break intrude'.split():
   gate(b[89]['active'] and not any(t['active'] for t in b[90:]),'interrupt')
   if mode in ('hold','shift','lost','intrude'):gate(all(t['pos']==b[89]['pos'] for t in b[90:]),'drift')
   if mode=='replace':gate(b[90]['mark']!=b[89]['mark'] and b[90]['route'],'replacement')
   if mode=='break':gate(b[90]['route'] and 'mark' not in b[90],'withdrawal')
  if mode=='fight':
   gate(c['incoming']>0 and c['pf']<=1,'retaliation')
  for k,v in dict(peer=.19,weapon=.07,lowered=.15,boot=.05).items():gate(c[k]>v,k)
  gate(c['plant']<1e-6 and c['step']<=.16,'plant or peak')
  gate(.06098<=c['minY']<=c['maxY']<=.0831,'boot height')
  gate(not any(m['ground'] for t in b[start:] for m in t['m']),'terrain')
 if mode=='close':
  with gzip.open(out/(key+'.json.gz'),'wt') as f:
   json.dump([[{k:v for k,v in r.items() if k!='auth'} for r in rows] for rows in (a,b)],f,separators=(',',':'))
print('pairs',len(results),'exact',sum(r['exact'] for r in results),'errors',errors)
print('inputs',*[hashlib.sha256(f.read_bytes()).hexdigest() for f in inputs])
assert not errors and len(results)==len(list(cases()))
