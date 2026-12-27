"""Compare natural pointer orders and quantify the two stops."""
from compare import *

def summarize(rows):
 a=arrival(rows)
 i=a['frame']
 a.update(flagStep=dist(rows[i-1]['flag'][::2],rows[i]['flag'][::2]),
          beforeRest=[],lastStep=[],maxFacing=0)
 for j in range(5):
  m=rows[i]['members'][j]
  for r in rows[i:]:
   assert 'pivot' not in r['members'][j]
   a['maxFacing']=max(a['maxFacing'],abs(view.delta(view.yaw(r['members'][j]),view.yaw(m))))
  d=[dist(view.pos(x['members'][j]),view.pos(y['members'][j])) for x,y in zip(rows[i:],rows[i+1:])]
  a['lastStep'].append(next((v for v in reversed(d) if v>1e-6),0))
  a['beforeRest'].append(sum(d[:12]))
 return a
summary=Counter();swept=Counter(peer=10,weapon=10,boot=10);report={}
for path in sorted(dst.glob('*-6.gz')):
 key=path.name[:-5]
 a,b,c=[json.load(gzip.open(dst/f'{key}-{n}.gz')) for n in (5,6,7)]
 measure(key,a,b,summary,swept)
 measure(key,b,c,summary,swept)
 results=report[key]=[summarize(r) for r in (a,b,c)]
 assert results[0]==results[1]
 assert all(r['outside']==0 and r['remaps']==1 for r in results)
 assert max(results[1]['beforeRest'])<1e-6
 assert min(results[2]['beforeRest'])>.01
 assert max(results[2]['finalError'])<.05601
 assert max(results[2]['lastStep'])<.002
 assert all(r['members']==c[-1]['members'] for r in c[-50:])
 print(key,results[1]['lastStep'],results[2]['lastStep'])
(dst/'mouse.json').write_text(json.dumps(report,indent=1))
