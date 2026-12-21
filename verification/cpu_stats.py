import statistics as st,json
d=json.load(open('log/cpu.json'))
assert len(d['rows'])==200 and not d['errors'] and d['hashes']==json.load(open('log/desktop.json'))['hashes']
for k in ('mix','soldiers'):
 for phase in ('combat','motion'):
  for build in (0,1):
   rows=[r['pair'][build]for r in d['rows']if r['kind']==k and r['phase']==phase]
   assert len(rows)==40
   print(k,phase,build,'cloth',sorted(set(x['flags'] for x in rows)),'moving',max(x['moving']for x in rows))
   for item in ['elapsed','pieces','control']:
    a=[q[item] for q in rows]
    print(item,'median/p90',round(st.median(a),3),round(sorted(a)[35],3))
