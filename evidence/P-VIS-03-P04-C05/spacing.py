from pathlib import Path
import gzip,math,json,collections
d=Path(__file__).parent
def read(tag):return map(json.loads,gzip.open(d/(tag+'.gz')))
for a,b in [('P04-C04','P04-C05'),('mixed7','mixed8')]:
 for long in ['-','-long-']:
  keys=collections.Counter()
  gaps={};cases={};reversals=collections.Counter();pending={}
  for u,v in zip(read(a+long+'ref'),read(b+long+'on'),strict=True):
   assert u[:5]==v[:5]
   role,n,c,i,t,rows,log=v
   if not i:prev={}
   for p,q in zip(rows,u[5],strict=True):
    j=p[0]
    if j in prev:
     x,y,dx,dy=prev[j]
     s=math.remainder(p[4]-x[4],math.tau)
     r=math.remainder(q[4]-y[4],math.tau)
     if s*dx<0 and min(abs(s),abs(dx))>.025 and not (r*dy<0 and min(abs(r),abs(dy))>.025):
      reversals[p[6],bool(x[12] or p[12])]+=1
    else:s=r=0
    prev[j]=p,q,s,r
    if not p[13]:continue
    for other,base in zip(rows,u[5],strict=True):
     if p==other:continue
     gap=math.dist(p[1:3],other[1:3])
     prior=math.dist(q[1:3],base[1:3])
     if gap<.28 and gap+.00001<prior:keys['new under .28']+=1
     if gap<gaps.get(role,9):
      gaps[role]=gap;cases[role]=(n,c,i,j,other[0],round(gap,6),round(prior,6))
   for l in log:
    k=role,n,c,l[1]
    if l[0]=='roll' and l[3]=='start':pending[k]=i,t,l[6]
    if l[0]=='end':pending.pop(k)
  print(b+long+'on','minima (drill, clock, frame, slots, C05, same C04 pair)',cases)
  print('additional opposite turns (phase, adjacent to active travel)',dict(reversals))
  print('unfinished at cutoff',pending)
  print('new smaller than C04 below .28',keys['new under .28'])
  assert not keys
