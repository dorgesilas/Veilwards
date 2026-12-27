"""C05, C06, C07, two displayed Alphas, 40 ms clock, matched C06 job."""
from observe import *
from statistics import median,quantiles
from collections import Counter
exec((here/'profile.py').read_text().split('with browser() as browser6:')[0])
bench=bench.replace("}else if(name!=='idle')","}else if(['arrival','idle'].includes(name)){go(a,4,8);go(b,13,8)}else").replace("name==='traffic'?60:38","name==='traffic'?60:name==='idle'?450:name==='arrival'?96:38")
bench=bench.replace('renderer.info.memory.textures]', 'renderer.info.memory.textures,miniKits.vanguard.body.count+miniKits.lancer.body.count,a.route.length,b.route.length]')
jobs=['steady','arrival','idle','reverse','fight','traffic']
def quant(rows):
 return [[round(median(x),4),round(quantiles(x,n=20,method='inclusive')[18],4)] for x in list(zip(*rows))[:5]]
def profile(mode):
 with browser() as br:
  pages=[lab.open_page(source(n),(320,240),script=bench) for n in [5,6,7]]
  report={'chromium':br.version,'backend':pages[0][1]("renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)")}
  for job in jobs:
   data=report[job]=[[],[],[]]
   for _,js in pages:js(f"job('{job}',20,false);true")
   if mode=='heap':
    for i,(p,js) in enumerate(pages):
     c=p.context.new_cdp_session(p)
     c.send('HeapProfiler.startSampling',dict(samplingInterval=512,includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
     js(f"for(let i=0;i<4;i++)job('{job}',{72 if job=='arrival' else 20},false);true")
     profile=c.send('HeapProfiler.stopSampling')['profile']
     def samples(node):
      yield node['callFrame']['functionName'],node['selfSize']
      for child in node['children']:yield from samples(child)
     sizes=Counter()
     for name,v in samples(profile['head']):sizes[name]+=v
     data[i]=[sum(sizes.values()),{k:sizes[k] for k in ['observePlant','turningStep','pivotRoom','observeArrival','settleMiniature','applySettlePose']}]
     print(job,i,data[i],flush=True)
     (dst/f'heap-{i+5}-{job}.json.gz').write_bytes(gzip.compress(json.dumps(profile).encode(),mtime=0))
     c.detach()
   else:
    gpu=mode=='render'
    for i in ([0,1,2,2,1,0] if gpu else [0,1,2,2,1,0,1,2,0]):
     n=8 if gpu else (80 if job=='arrival' else 16)
     repeats=1 if gpu or job=='arrival' else 4
     frames=pages[i][1](f"Array.from({{length:{repeats}}},()=>job('{job}',{n},{str(gpu).lower()})).flat()")
     data[i]+=frames
     print(job,i,len(frames),quant(frames)[:2],flush=True)
    assert [[r[2:] for r in a] for a in data]==[[r[2:] for r in data[0]]]*3
    print('summary',job,[quant(a) for a in data],flush=True)
   (dst/(mode+'.json')).write_text(json.dumps(report))
  for p,_ in pages:p.close()
if __name__=="__main__":
 for mode in sys.argv[1:]:profile(mode)
