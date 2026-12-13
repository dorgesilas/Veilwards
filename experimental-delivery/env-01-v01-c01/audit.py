from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parent
def load(key):return json.loads((root/(key+'.json')).read_text())
sha=hashlib.sha256(next(root.glob('*Solo.html')).read_bytes()).hexdigest()
assert sha=='7da8c876ef90bf42609f3592be888325af926983e94a8ee4b05ba08dfc11ab9a'
base='f10a09e56b858269a2adcc451955252ce8831cf9efb756ca7686e29b9503c56b'
for n in 'profile ticks base-profile base-ticks recheck base-recheck base-repeat reverse controls live survey move edits legacy turn views'.split():
 q=load(n)
 assert q['sha']==(base if n.startswith('base') else sha) and not q['errors'] and not q['network'],n
assert load('profile')['meta']['build']==dict(commit='7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca',runtimeTree='352a7fa710d4225786ff5ef04516e84e41dc37a3',buildId='ENV-01-V01-C01',dirty=False)
orig=load('base-profile')
for id,r in load('survey')['rows'].items():
 grid=''.join(r['grid'])
 assert len(grid)==1375 and grid.count('.')==r['open'] and grid.count('!')+r['open']==r['eligible']
 assert .5<=r['open']/1375<=.7
 m=load('move')['rows'][id]
 assert m['movement']['reached']==24 and m['attack']['hits'][0]>0 and m['movement']['maxStall']<.5
 assert all(len(frame)==24 for frame in load(id+'-march'))
 cycles=[c for c in load('controls')['cycles'] if c['id']==id]
 assert len(cycles)==3 and all(len({c[k] for c in cycles})==1 for k in ['geometry','catalog','grid'])
 assert cycles[1]['resources']==cycles[2]['resources']
 assert all(a['connected']==r['open'] for a in cycles[0]['controls'])
 assert {s['mode'] for s in load('views')['shots'] if s['id']==id}=={'play','landmark','return','top'}
 for q,b in zip([q for q in load('profile')['rows'] if q['id']==id],orig['rows'],strict=True):
  for k in ('mode','count','camera'): assert q[k]==b[k],k
  assert q['nature']=={**b['nature'],'palette':dict(W01='summer',W02='summer',W03='spring',W04='dusk')[id]}
  assert q['architecture']['level']==b['architecture']['level'] and not q['architecture']['cast']
 assert load('profile')['init'][id]['textureBytes']==orig['init']['wild']['textureBytes']
 print(id,r['open'],'reachable',m['movement']['reached'],'arrivals',m['roots'],'ground roots sampled')
assert all(t['range']==0 and t['reds'][0]>0 for t in load('turn')['runs'])
assert load('edits')['transaction']['arrival']==[15,4]
assert set(load('legacy')['report'])=={'beach','front'}
print('All cross-checks passed')
