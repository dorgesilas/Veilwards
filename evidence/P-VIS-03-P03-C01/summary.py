import json,collections
from pathlib import Path
rows=[json.loads(line) for line in Path('dist/archer.jsonl').read_text().splitlines()]
assert len(rows)==39
total=collections.Counter()
for clock,mode,c in rows:
 misses={'early':5,'late':2,'pair':5,'trio':5,'switch':5,'loss':2}.get(mode,0)
 assert c['missing']==misses and c['parity'] and not c['duplicate'],mode
 assert c['err']<.00001 and c['peak']<1.35 and not c['ground']
 for t,n,enemy in c['cues']:
  emitted=[r for r in c['releases'] if r[0]==t]
  total['cues']+=1
  total['eligible']+=n
  total['released']+=len(emitted)
  if len(emitted)==n:
   total['uninterrupted']+=1
   total['all_members']+=n
   assert len({r[2] for r in emitted})>1
  else:total[mode]+=n-len(emitted)
print(total)
