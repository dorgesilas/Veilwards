import json,statistics,sys
d=json.load(open(sys.argv[1]))
print(d['build'],d['matched'])
for k in ['idle','army','battle']:
 b,a=([d['samples'][k+'-'+side+'-'+str(i)] for i in range(24)] for side in ['before','after'])
 print(k, 'swings',sum(x['swings'] for x in b),'moving',sum(x['moving'] for x in b))
 for key in ['calls','triangles','shadowCalls','shadowTriangles','imported','geometryBytes','infantryBytes','infantryBatches','materials','programs','instances','used','capacity','batches']:
  xs=[x[key] for x in b];ys=[x[key] for x in a]
  print(key,min(xs),max(xs),'delta',max(abs(x-y) for x,y in zip(xs,ys)))
 for field in ['submit','synchronized','controllerMs']:
  print(field,[(round(statistics.median(x[field] for x in group),2),round(sorted(x[field] for x in group)[22],2)) for group in (b,a)])
