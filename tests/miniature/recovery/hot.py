"""Separate hot pivot and already-planted idle probes."""
from cost import *
with browser():
 for n in (5,6,7):
  script=bench.replace('for(let i=0;i<n;i++){','''window.restTicks=count=>{
   for(let j=0;j<count;j++){miniatureStep(.04);tick()}
  };
  for(let i=0;i<n;i++){''')
  p,js=lab.open_page(source(n),(320,240),script=script)
  js("job('idle',1,false);restTicks(500);true")
  c=p.context.new_cdp_session(p)
  c.send('HeapProfiler.startSampling',dict(samplingInterval=512,includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
  js('restTicks(500);true')
  profile=c.send('HeapProfiler.stopSampling')['profile']
  def samples(node):
   yield node['callFrame']['functionName'],node['selfSize']
   for child in node['children']:yield from samples(child)
  sizes=Counter()
  for name,v in samples(profile['head']):sizes[name]+=v
  print(n,'500 idle ticks',sum(sizes.values()),{k:sizes[k] for k in ['observePlant','turningStep','pivotRoom','observeArrival','settleMiniature','applySettlePose']},flush=True)
  (dst/f'planted-{n}.json.gz').write_bytes(gzip.compress(json.dumps(profile).encode(),mtime=0))
  p.close()
# Original 20,000 evaluations of one active C06 pose, no reset in sample.
import capture
capture.B=source(6)
capture.out=dst
exec(compile((here/'steady.py').read_text(),str(here/'steady.py'),'exec'),{})
