import numpy as np,json
d=json.load(open('../p03/base.json'))
for name,rows in [('idle',d['lineup'][:6]),('march',d['lineup'][6:40]),('turn',d['lineup'][40:73]),('regroup',d['lineup'][73:]),('dense',d['army']),('fight',d['battle'])]:
 print(name,'     same     leader   adjacent  adj<.30  all<.3  own<.3')
 for k in [0,.16,.2,.21,.24]:
  values=[[],[],[]]
  for frame in rows:
   a=np.asarray(frame['units'])
   off=a[:,4:6]
   length=np.linalg.norm(off,axis=1)
   f=np.where(a[:,1]>0,1-np.minimum(k,.115/np.maximum(.001,length)),1)
   xy=a[:,2:4]+off*f[:,None]+a[:,8:9]*a[:,9:11]
   i,j=np.triu_indices(len(a),1)
   distance=np.linalg.norm(xy[i]-xy[j],axis=1)
   same=a[i,0]==a[j,0];leader=(a[i,1]==0)|(a[j,1]==0)
   for v,mask in zip(values,[same&~leader,same&leader,~same]):v.extend(distance[mask])
  print(k,*[round(min(v),4)for v in values],sum(x<.3 for x in values[2]),sum(x<.3 for v in values for x in v),sum(x<.3 for v in values[:2]for x in v))
