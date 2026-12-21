import json,statistics
for mode in ['desktop','mobile']:
 d=json.load(open('log/'+mode+'.json'))
 assert d['hashes']==['f2cfcfec3e1410550fb08e661d378e6b2ea021a5303741baa8b654718bea04aa','42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f']
 for phase in ['fight','move']:
  for i in [0,1]:
   rows=[r['pair'][i]for r in d['rows']if r['phase']==phase]
   frames=[r['frame']for r in rows]
   t=statistics.median(f['synchronized']for f in frames)
   print(mode,phase,i,frames[0]['frameSize'],'median frame, FPS',round(t,1),round(1000/t,3),'ms', [round(f['synchronized'],1)for f in frames])
   print('calls,tris,geometry,materials,instance batches,imported,moving,swings',[[f[k]for k in ['calls','triangles','geometryBytes','materials','batches','imported','moving','swings']]for f in frames])
   print('planner ms/count',sum(r['plan'][0]for r in rows),sum(r['plan'][1]for r in rows),'choices/pairs',sum(len(r['checks'])for r in rows),sum(q['pairs']for r in rows for q in r['checks']))
 for q in d['replays']:
  assert q['count']>0
  print('warm planner',q['count'],round(statistics.median(q['times']),4))
