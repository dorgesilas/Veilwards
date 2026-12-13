"""Cross-check prior captures and logs against the candidate hashes. Requires Pillow and numpy."""
import hashlib,json,pathlib
import numpy as np
from PIL import Image
root=pathlib.Path(__file__).resolve().parent
def read(n):return json.loads((root/(n+'.json')).read_text())
sha=hashlib.sha256(next(root.glob('*Solo.html')).read_bytes()).hexdigest()
old='82e538d686a7646fa281e2c6c94c1378360bee74060bf43b5eeed0e48ea98e57'
assert sha=='f10a09e56b858269a2adcc451955252ce8831cf9efb756ca7686e29b9503c56b'
for n in 'c01-materials c02-materials before rotation-c01 c01-profile c01-cost c01-ticks scenes rotate passage edits shadows verify stability live clearance c02-profile c02-cost c02-ticks'.split():
 q=read(n)
 assert q['sha']==(old if 'c01' in n or n=='before' else sha) and not q['network'] and not q['errors'], n
p=read('planes')
assert len(p)==48 and all(a and not b for a,b in p.values())
for n,levels,delta in [('rotation-c01',['medium'],45),('rotate',['medium','low','high'],0)]:
 runs=read(n)['runs']
 assert len(runs)==4*len(levels)
 assert {(r['level'],r['span'],r['cast']) for r in runs}=={(a,b,c) for a in levels for b in [7.3,11] for c in [True,False]}
 for r in runs:
  x=np.array(r['sequence'])
  assert x.shape==(360//r['step']+1,8) and np.all(np.ptp(x,axis=0)==delta)
 print(n,len(runs),'turns',sum(r['frames'] for r in runs),'frames','red channel range',delta)
a,b=read('before'),read('scenes')
for id,v in b['surfaces'].items():
 assert (v==a['surfaces'][id])==(id!='beach')
 assert max(v['width'],v['height'])<=2304
for name in ['shore','transition','tower','shadow']:
 def capture(tag):
  return np.array(Image.open(root/'views'/(tag+'-'+name+'.png')).convert('RGB'),dtype=int)[80:-80]
 assert a['data']['c01-'+name]['camera']==b['data']['c02-'+name]['camera']
 diff=np.abs(capture('c01')-capture('c02')).max(axis=2)
 print(name,'changed pixels excluding UI',np.count_nonzero(diff),'of',diff.size)
 if name in ('tower','shadow'):assert np.mean(diff>0)<.05
for id,row in read('verify')['report'].items():
 q=read('passage')['checks'][id]
 assert q['reachable']==row['survey']['connected']==row['survey']['open']
 assert row['combat']['ticks']==6000
 print(id,'nodes',q['reachable'],'pockets',len(q['pockets']),'last combat sample',row['combat']['samples'][-1])
p=read('passage')
assert p['congestion']['reached']==24 and p['congestion']['passed']==21 and p['attack']['through'] and p['attack']['hits'][0]>0
assert len(read('stability')['switches'])==18
assert sum(len(r['edits']) for r in read('edits')['results'])==60
assert read('edits')['transaction']['arrival']==[15,4]
for x,y in zip(read('c01-profile')['rows'],read('c02-profile')['rows']):
 for k in ['id','mode','count','camera','nature','architecture','textures','shadow']:assert x[k]==y[k],(k,x[k],y[k])
 # One extra active cliff fade on Wilderness march. Verify exactly that delta.
 assert y['materials']-x['materials']==int(x['mode']=='march' and x['id']=='wild')
m,n=[read(id+'-materials')['counts'] for id in ['c01','c02']]
assert n['land']['total']==m['land']['total']+1
assert len(n['land']['transparent'])==len(m['land']['transparent'])+1
assert m['architecture']==n['architecture'] and m['nature']==n['nature']
print('All evidence cross-checks passed.')
