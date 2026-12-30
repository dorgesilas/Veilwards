import math,json,collections,sys
for tag,ref in [('mixed7on','mixed5ref'),('P04-C04on','P04-C03ref')]:
 a=[];prev={};h=collections.Counter();new=[]
 for (role,n,c,i,t,p,l),u in zip(map(json.loads,open('dist/'+tag+'-visual')),map(json.loads,open('dist/'+ref+'-visual'))):
  if not i:prev={}
  for x,y in zip(p,u[5]):
   j=x[0]
   for v,w in zip(p,u[5]):
    if x[13] and x!=v and math.dist(v[1:3],x[1:3])<.28:
     a.append((round(math.dist(v[1:3],x[1:3]),4),role,n,c,i,j,v[0],x[6],x[12],x[15],v[6],round(math.dist(w[1:3],y[1:3]),3)))
   if j in prev:
    b,d,bd,dd=prev[j];db=math.remainder(x[4]-b[4],math.tau);dc=math.remainder(y[4]-d[4],math.tau)
    rev=lambda x,y:x*y<0 and min(abs(x),abs(y))>.025
    if rev(bd,db) and not rev(dd,dc):
     h[x[6]]+=1
     new.append((role,n,c,i,j,b[6],x[6],round(bd,3),round(db,3),x[9],x[12],x[13]))
   else:db=dc=0
   prev[j]=x,y,db,dc
 print(tag,len(a),sorted(a)[:2],h)
 print(new[:14])
