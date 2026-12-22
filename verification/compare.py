from measure import read
from pathlib import Path
import json,math
out=Path('../found-delivery')
def series(kind):
 rows=[]
 for version in ['c02','c03']:
  d=read('final-'+version+'-legacy',kind)
  side=[]
  for x,y in zip(d,d[1:]):
   t=y['i']
   if t<115 or t>(133 if kind=='straight' else 141):continue
   if kind=='uneven' and not (Path('views')/f'skip-{version}-{t}.png').exists():continue
   a,b=x['leaders'],y['leaders']
   def shift(i,m):return math.dist(a[i]['marks'][m],b[i]['marks'][m])
   sole=lambda i:max(shift(i,'left'),shift(i,'right'))
   j=2 if kind=='straight' else max(range(5),key=sole)
   side.append([t,round(y['dt']*60),['Bran','Kael','Wren','Knight study','Mira'][j],round(b[j]['gait'],2),round(b[j]['neighbor']['gait'],2),*[round(v,5)for v in (shift(j,'root'),sole(j),shift(j,'banner'))]])
  rows.append(side)
 assert [r[0]for r in rows[0]]==[r[0]for r in rows[1]] and len(rows[1])>=9
 return rows
data={'straight':series('straight'),'uneven':series('uneven')}
(out/'compare.html').write_text(Path('template.html').read_text().replace('FRAME_DATA',json.dumps(data)))
print([x[0]for x in data['uneven'][0]])
