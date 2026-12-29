"""Re-use the accepted roster grid and run allocation accounting separately."""
from pathlib import Path
import os, re, subprocess, json

dest=Path('evidence/P-VIS-03-P03-C10')
host=Path('tests/miniature/healer')
recipe=Path('tests/miniature/captains/stress.py').read_text()
exec(recipe[:recipe.index("with (d/'stress.jsonl')")])
args=[host/'host.mjs',None,host/'raster.js','dist/stress8.js']
# Report occupied slots outside the timed block. Every roster is complete.
p=p.replace('cpu:q(cpu)',"""instances:[miniSleeves,palms,...(typeof wrists==='undefined'?[]:[wrists])].map(
 b=>[b.count,b.instanceMatrix.count,(b.geometry.index?.count||b.geometry.attributes.position.count)/3]),cpu:q(cpu)""")
Path(args[-1]).write_text(p)
env=dict(os.environ,KIND='bands')
with (dest/'stress.jsonl').open('w') as out:
    for tag in ['P03-C09','P03-C10','P03-C10','P03-C09']:
        args[1]=tag
        subprocess.run(['node','--expose-gc',*args],env=env,stdout=out,check=True)
rows=list(map(json.loads,(dest/'stress.jsonl').read_text().splitlines()))
assert len(rows)==12
for r in rows:
    assert r['bodies']==r['visible']==200 and not any([r['paths'],r['stats']['drops'],r['stats']['bowDrops']])
    assert all(used<=capacity for used,capacity,tri in r['instances'])
# GC delimiters isolate 195 steps including warmup, scripting and CPU raster.
src=Path(args[-1]).read_text()
src=src.replace('global.gc();heap.push','global.gc();fs.writeSync(1,"MARK "+mode+"\\n");heap.push')
args[-1]='dist/alloc10.js'
Path(args[-1]).write_text(src)
with (dest/'alloc.jsonl').open('w') as out:
    for tag in ['P03-C09','P03-C10']:
        args[1]=tag
        log=subprocess.check_output(['node','--expose-gc','--trace-gc-nvp',*args],env=env,text=True)
        for mode in ['idle','motion','fire']:
            _,data,_=log.split('MARK '+mode+'\n')
            sizes=list(map(int,re.findall(r' allocated=(\d+)',data)))
            assert sizes
            print(json.dumps(dict(tag=tag,mode=mode,allocatedBytes=sum(sizes),collections=len(sizes))),file=out)
