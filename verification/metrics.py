import json,math,csv,statistics,glob
from measure import read
def dist(a,b,key,unit='marks'):return math.dist(a[unit][key],b[unit][key])
def rel(a,b,key):return math.dist(*[[x-y for x,y in zip(m['marks'][key],m['root'])]for m in [a,b]])
for mask in range(4):
 q=read('c02','swap'+str(mask))
 a,b=[r['leaders'][2]for r in q[119:121]]
 print('exchange',mask,b['geometry'],b['gait'],b['neighbor']['gait'],dist(a,b,'right'),dist(a,b,'root'))
peak=list(csv.DictReader(open('log/peaks.csv')))
for kind in ('straight','hz30','uneven','short','long','diagonal','slope','repeat','interrupt'):
 for tag in ('c02','c03-legacy'):
  sub=[x for x in peak if x['case']==kind and x['version']==tag]
  if not sub:continue
  print(kind,tag,end=' ')
  for marker in (['left','right'],['root'],['torso'],['peerLeft','peerRight'],['banner']):
   s=[x for x in sub if x['marker'] in marker and x['window']=='full']
   a=max(s,key=lambda r:float(r['peak']));print('%s %.5f %s %s %.2fpx'%(marker[0],float(a['peak']),a['role'],a['peakTick'],max(float(x['peakPixels'])for x in s)),end=' ')
  print()
rows=[]
for tag in ('c02','c03-legacy','c03-default','c03-contrast','c03-equal'):
 d=read(tag,'straight')
 for j in range(5):
  q=[r['leaders'][j]for r in d]
  end=next(i for i in range(1,len(q))if q[i-1]['route']and not q[i]['route'])
  stop=next(i for i in range(end,len(q))if q[i]['gait']==0)
  settled=next(i for i in range(end,len(q))if q[i]['off']==[0,0])
  res=[]
  for i in range(115,len(q)):
   a,b=q[i-1:i+1]
   r=dict(tag=tag,tick=i,role=b['role'],route=b['route'],off=b['off'][1],gait=b['gait'],peerGait=b['neighbor']['gait'],phase=b['phase'],phaseStep=math.remainder(b['phase']-a['phase'],math.tau),bannerRelative=rel(a,b,'banner'),peerRelative=rel(a,b,'peer'))
   for k in ('root','torso','head','left','right','grip','tip','peer','peerLeft','peerRight','banner'):
    r[k]=dist(a,b,k);r[k+'Px']=dist(a,b,k,'pixels')
   rows.append(r)
   if i>=end:res.append(r)
  print(tag,q[0]['role'],end,stop,settled,*[round(max(max(r[k]for k in names.split())for r in res),6) for names in ['left right','leftPx rightPx','torso','bannerRelative','peerRelative','tip']], 'idle',max(r['root'] for r in res[-5:]))
with open('log/trace.csv','w')as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
for level in ('default','contrast','equal'):
 count=0
 for path in glob.glob('log/c03-'+level+'-*.json'):
  mismatched=[]
  a=json.load(open(path))['rows']
  b=read('c03-legacy',path.split('-')[-1].split('.')[0]);assert len(b)>=len(a)
  for x,y in zip(a,b):
   assert x['i']==y['i'] and x['state']==y['state']
   for l,m in zip(x['leaders'],y['leaders']):
    if l['fabric']!=m['fabric']:mismatched.append(x['i'])
    assert l['marks']['banner']==m['marks']['banner']
    for k in ['root','route','anchor','off','phase','gait','lunge','hop','heading','swing','geometry','ground']:
     assert l[k]==m[k],(path,x['i'],k)
  count+=len(a)
  print(path,'cloth differences',len(mismatched),min(mismatched,default=None),max(mismatched,default=None))
 print(level,count,'exact')
