"""Separate GC probe without allocation profiling or pixel readback."""
from cost import *
allRuns={}
with browser():
 for n in (5,6,7):
  p,js=lab.open_page(source(n),(320,240),script=bench)
  c=p.context.new_cdp_session(p)
  data=allRuns[n]={}
  events=[];done=[]
  c.on('Tracing.dataCollected',lambda item:events.extend(item['value']))
  c.on('Tracing.tracingComplete',lambda _:done.append(True))
  for job in jobs:
   expr=f"for(let i=0;i<4;i++)job('{job}',{72 if job=='arrival' else 20},false);true"
   js(expr)
   events.clear();done.clear()
   c.send('Tracing.start',{'categories':'devtools.timeline,v8','transferMode':'ReportEvents'})
   js(expr)
   c.send('Tracing.end')
   for _ in range(200):
    if done:break
    p.wait_for_timeout(50)
   assert done
   gc=data[job]=[e for e in events if e['name'] in ('MinorGC','MajorGC') and e['ph']=='X']
   print(n,job,len(gc),round(sum(e['dur'] for e in gc)/1000,3),flush=True)
  p.close()
(dst/'gc.json').write_text(json.dumps(allRuns))
