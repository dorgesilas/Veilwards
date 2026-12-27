"""Repeat the reset-inclusive CPU workload after warmup. Do not assume zero V8 allocation."""
from capture import *
exec((here/'profile.py').read_text().split('with browser() as browser6:')[0])
with browser() as br:
    for tag,src in zip('AB',[A,B]):
        p,js=lab.open_page(src,(320,240),script=bench)
        c=p.context.new_cdp_session(p)
        workload="for(let i=0;i<6;i++)job('reverse',20,false);true"
        for _ in range(4):js(workload)
        for key in ['reverse','idle']:
            c.send('HeapProfiler.startSampling',dict(samplingInterval=256,includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
            js(workload.replace('reverse',key))
            profile=c.send('HeapProfiler.stopSampling')['profile']
            def samples(node):
                yield node['callFrame']['functionName'],node['selfSize']
                for child in node['children']:yield from samples(child)
            rows=list(samples(profile['head']))
            print(tag,key,'bytes',sum(n for _,n in rows),[(k,n) for k,n in rows if k in ('observePlant','turningStep','pivotRoom')],flush=True)
            (out/(tag+'-'+key+'-warm.json.gz')).write_bytes(gzip.compress(json.dumps(profile).encode(),mtime=0))
        p.close()
