import itertools,json,math,collections
for name in ('primary','controls','kit'):
 rows=json.load(open('log/'+name+'.json'))['rows']
 for kind in dict.fromkeys(r['kind'] for r in rows):
  for k in 'ab':
   ds=[]
   for r in rows:
    if r['kind']!=kind:continue
    for a,b in itertools.combinations(r[k]['models'],2):
     if a.get('body') and b.get('body') and a['id']!=b['id']:
      ds.append((math.dist(a['body'][::2],b['body'][::2])/r['scale'],r['phase'],r['tick'],a['id'],a['i'],b['id'],b['i']))
   if ds:print(kind,k,len(ds),[sum(t[0]<x for t in ds)for x in [.1,.14,.16,.18,.2,.22]],min(ds),collections.Counter(t[1]for t in ds if t[0]<.18))
