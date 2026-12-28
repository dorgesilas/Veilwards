from lab import *
import math,gzip
clocks=[[[40]],[[20,20]],[[9,31],[27,13],[16,24],[33,7]]]
with sync_playwright() as pw:
 b=launch(pw)
 for ref in ([True] if len(sys.argv)>1 else [False]):
  p=page(b,ref,(here/'drill.js').read_text())
  for mode in ('march','flank','crowd','ridge','close'):
   for role in ('archer','vanguard','lancer'):
    for n,clock in enumerate(clocks):
     key=f'{mode}-{role}-{n}'
     data=p.evaluate('drill',[mode,role,clock])
     if not ref:
      old=json.load(gzip.open('dist/pre'+key+'.gz'))
      assert data[:2]==old[:2] and (role=='archer' or data==old),key
     with gzip.open('dist/'+('pre' if ref else 'post')+key+'.gz','wt') as f:json.dump(data,f)
     rows=data[2]
     def off(r,j):return (r[j][0]-r[1],r[j][1]-r[2])
     d=max(math.dist(off(a,j),off(r,j)) for r in rows for a in rows[:1] for j in range(4,9))
     step=max(math.dist(a[j][:2],r[j][:2]) for a,r in zip(rows,rows[1:]) for j in range(4,9))
     near=min(math.dist(r[j][:2],r[k][:2]) for r in rows for j in range(4,9) for k in range(4,j))
     print(key,*map(lambda x:round(x,5),[d,step,near,max(math.hypot(*off(r,j)) for r in rows for j in range(4,9)),max(math.dist(off(rows[-1],j),off(r,j)) for r in rows[-30:] for j in range(4,9))]),sum(m[7] for r in rows for m in r[4:]),data[1],flush=True)
