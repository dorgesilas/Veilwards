import math,json,csv
def get(tag,k):return json.load(open('log/'+tag+'-'+k+'.json'))
def dist(a,b):return math.dist(a['pole'][:3],b['pole'][:3])
count=0
with open('log/arrival.csv','w') as out:
 w=csv.writer(out);w.writerow('case version tick dt role route anchor root local home goal ground poleXYZ_heading_ground_base_tip_width_depth clothMatrix travel'.split())
 for case in ['straight','hz30','uneven','repeat','interrupt','reg']:
  a,b=[get(tag,case)for tag in ['c03','van']]
  assert len(a)==len(b)
  for u,v in zip(a,b):
   assert u['state']==v['state']
   count+=1
   if 'models'in u:
    for m,n in zip(u['models'],v['models']):
     assert m.get('props')==n.get('props')
     for j,(p,q)in enumerate(zip(m['parts'],n['parts'])):
      assert p['matrix']==q['matrix']
      assert (p['hash']!=q['hash'])==(j==0 and m.get('profile')=='standard' and m['type']=='vanguard')
   if case=='reg':
    assert u['leaders']==v['leaders'] and u['leaders'][0]['pole']
    continue
   for l,r in zip(u['leaders'],v['leaders']):
    for k in ['anchor','root','gait','phase','swing','off','heading','hop','lunge','feet','neighbor','weapon','route']:
     assert l[k]==r[k],(case,u['i'],k)
    assert l['fabric'][1:]==r['fabric'][1:]
    assert l['pole'][3]==r['pole'][3]
    for k in ['goalX','goalZ','home']:assert l['banner'][k]==r['banner'][k]
  if case=='reg':print(case,len(a),'exact');continue
  for j in range(5):
   for tag,data in [('C03',a),('P02',b)]:
    ls=[q['leaders'][j]for q in data]
    for i in range(1,len(ls)):
     l=ls[i];f=l['banner'];delta=dist(ls[i-1],l)
     w.writerow([case,tag,data[i]['i'],data[i]['dt'],l['role'],l['route'],l['anchor'],l['root'],[f['x'],f['z']],f['home'],[f['goalX'],f['goalZ']],l['ground'],l['pole'],l['fabric'][0],delta])
     if ls[i-1]['route'] and not l['route']:
      end=next((q['i'] for q in data[i:]if math.dist(q['leaders'][j]['pole'][:3],a[data.index(q)]['leaders'][j]['pole'][:3])<1e-8),None) if tag=='P02' else '-'
      print(case,l['role'],tag,data[i]['i'],round(delta,6),end)
   assert dist(a[-1]['leaders'][j],b[-1]['leaders'][j])<1e-7
print('matched',count)
