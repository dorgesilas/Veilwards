from measure import read
import math,json
for k in ['straight','uneven']:
 a=read('final-c02-legacy',k)
 for level in (['legacy','default','contrast','equal'] if k=='straight' else ['legacy','default']):
  b=read('final-c03-'+level,k)
  assert len(a)==len(b)
  old=read('c03-'+level,k)
  for x,y,z in zip(a,b,old):
   assert x['state']==y['state']==z['state']
   for m,n,t in zip(x['leaders'],y['leaders'],z['leaders']):
    assert m['fabric']==n['fabric']
    for key in ['root','anchor','marks','phase','gait','lunge','swing','off','hop']:
     assert n[key]==t[key],(key,k,level,y['i'])
    for key in ('phase','gait','heading','id','hop','lunge','feet','torso'):assert n['neighbor'][key]==t['neighbor'][key]
    assert n['fabric'][1:]==t['fabric'][1:]
  print(k,level,len(b),'matched state and cloth vs C02, motion vs earlier C03')
  if k=='uneven' and level=='legacy':
   for tag,rows in [('C02',a),('C03',b)]:
    for prev,cur in zip(rows,rows[1:]):
     if not 114<=cur['i']<=142:continue
     vals=[(max(math.dist(m['marks'][i],n['marks'][i])for i in ['left','right']),n['role'],math.dist(m['root'],n['root']),math.dist(m['marks']['banner'],n['marks']['banner']),n['gait'])for m,n in zip(prev['leaders'],cur['leaders'])]
     print(tag,cur['i'],round(cur['dt']*1000,1),max(vals))
