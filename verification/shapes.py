from pathlib import Path
import json
lab=Path("src/experiments/infantry")
load=lambda f:json.loads((lab/f).read_text())
body=load("c02/soldier.json")['parts'][0]['records']
hats=load("p02/equipment.json")['helmets']
edits=load("p03/round.json")
def report(name,recs):
 xyz=list(zip(*recs))[:3]
 print(name,len(recs),len(set(zip(*xyz))),[round(max(v)-min(v),6) for v in xyz],round(max(xyz[1])+.5,6),round(max(xyz[2]),6))
for key in ['accepted','round']:
 print(key)
 if key=='round':
  for i,*v in edits['head']:
   assert body[i][9]==2 and body[i][1]>.21
   body[i][:6]=v
 head=[r for r in body if r[9]==2]
 report('head',head)
 report('neck seam',[v for v in head if v[1]<=.21])
 for k,v in hats.items():
  points=edits[k] if key=='round' else v['records']
  report(k,points)
  if k=='nasal':
   crown=[points[i] for i in set(v['indices'][:300])]
   guard=[points[i] for i in set(v['indices'][300:])]
   report('crown',crown)
   print('front clearance',round(min(p[2] for p in guard)-max(p[2] for p in head),7))
