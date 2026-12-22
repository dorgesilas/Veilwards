import json,statistics as st
for mode in ['desktop','mobile']:
 d=json.load(open('log/'+mode+'.json'))
 assert not d['errors'] and len(d['rows'])==18
 print(mode,d['hashes'])
 for r in d['rows']:
  a,b=r['pair']
  assert a['state']==b['state'] and a['banners']==b['banners']
  if r['kind']=='soldiers':
   for name in ['calls','batches','triangles','materials','geometryBytes','instances','capacity']:
    assert a[name]==b[name],(mode,r['i'],name,a[name],b[name])
 fields='calls shadowCalls triangles shadowTriangles batches materials geometryBytes capacity imported instances moving swings submit synchronized'.split()
 print(*fields)
 for kind in ['mix','soldiers']:
  for phase in ['combat','motion']:
   for j in [0,1]:
    q=[r['pair'][j]for r in d['rows'] if r['kind']==kind and r['phase']==phase]
    assert len(q)==3
    print(kind,phase,['C01','C02'][j],q[0]['frameSize'],*[round(st.median(x[k]for x in q),2) for k in fields])
