import numpy as np,json
from scipy.spatial import ConvexHull
A,B=map(np.array,json.load(open('log/c01-geo.json')))
H=ConvexHull(A[A[:,3]==6,:3]).equations
def matrix(x):return np.array(x).reshape(-1,4,4).transpose(0,2,1)
def measure(s,a):
 t=np.linalg.inv(s)@a
 p=A[:,:3]@t[:,:3,:3].transpose(0,2,1)+t[:,None,:3,3]
 g=p[:,A[:,3]==6];w=p[:,A[:,3]!=6];n=np.array([0,1,-.4])
 return np.stack([g[:,:,1].min(1)+.066,.099-g[:,:,1].max(1),(w@n).min(1)-(B[60:144]@n).max(),.099-w[:,:,1].max(1),-(np.linalg.inv(t)@[0,.0165,0,1]@H.T).max(1),(g[:,:,2]-(.042-.007*(g[:,:,1]+.066)/.165)).max(1)],axis=1)
def rows(tag,scene):
 for l in open('log/'+tag+'-'+scene+'.jsonl'):
  row=json.loads(l)
  if scene=='reg':
   for m in row[3]:
    if m['type']=='vanguard':yield 'reg',m['props'][0][2],m['arm'],m['heading']
  else:
   for m in row[4]:
    if m[2]=='vanguard':yield 'bran' if m[1]==None else 'ordinary',m[16][0][2],m[-1],m[6]
def load(tag):
 data={k:[] for k in ['bran','ordinary','reg']}
 for scene in ['battle','walk','shortwalk','uneven','high','reg']:
  for k,s,a,h in rows(tag,scene): data[k].append((s,a,h))
 for k,v in data.items():
  s,a,h=zip(*v)
  yield k,matrix(s),matrix(a),np.stack([np.sin(h),np.zeros(len(v)),np.cos(h)],1)
if __name__=='__main__':
 for k,s,a,f in load('c01'):
  for dz in [0,.012,.02,.026,.028,.029,.032]:
   q=s.copy()
   q[:,:3,3]+=f*dz*np.linalg.norm(s[:,:3,0],axis=1)[:,None]-s[:,:3,1]*(.025 if dz and k!='bran' else 0)
   m=measure(q,a)
   print(k,len(s),dz,m.min(0).round(5),'max front excess',m[:,5].max().round(5))
