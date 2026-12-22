import json,math,statistics
a=json.load(open('log/parity.json'))
assert not a['errors']
q=[m for row in a['scales']for s in row['sweep']for m in s['models']]
print('samples',len(q),'classes',sorted(set(m['type'] for m in q)),'grip',max(m['error']for m in q),'sole',max(abs(min(m['parts'][j]['low']for j in (1,3))-m['turnHop'])for m in q),'low',min(p['low'] for m in q for p in m['props']))
print('anim',len(json.load(open('log/animation.log'))['checks']))
for kind in ['slope','pursuit','interrupt']:
 r=json.load(open('log/c03-legacy-'+kind+'.json'))['rows']
 a=[l for x in r for l in x['leaders']]
 print(kind,'ground',min(l['ground']for l in a),max(l['ground']for l in a),'hop',max(l['hop']for l in a),'lunge',max(l['lunge']for l in a),'swing',max(l['swing']for l in a))
for tag in ['c02','c03']:
 r=json.load(open('log/live-'+tag+'.json'))
 end=next(i for i,row in enumerate(r)if not row['route'])
 print(tag,len(r),end,statistics.median(x['frameDelta']for x in r),r[end]['gait'],r[-1]['gait'],r[-1]['off'])
 if tag=='c03':
  for i in range(end-1,len(r)):
   print(i,r[i]['sim'],r[i]['off'],r[i]['gait'],*[round(math.dist(r[i][k],r[i-1][k]),6) for k in ['station','flag','cloth']])
