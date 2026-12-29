"""Matched C01 grid plus the six static display slots. Run in archive."""
from pathlib import Path
import os, json, re, subprocess
D=Path('evidence/P-VIS-03-P04-C02')
source=Path('tests/miniature/articulation/cost.py').read_text()
exec(source[:source.index('Path(args[-1]).write_text')])
p=p.replace(' boot();',""" boot();
 const preview=process.env.PREVIEW==='1';
 if(typeof mountedParts!=='undefined'){reviewVisible=preview;refreshReview()}""")
p=p.replace('  if(bodies!==200',"""  if(preview){
    const mounts=mountedParts.get('barrel');
    if(mounts.count!==6)throw Error('mounts');
    for(let j=0;j<6;j++){
     const m=new THREE.Matrix4();mounts.getMatrixAt(j,m);
     const c=new THREE.Vector3().setFromMatrixPosition(m).project(camera);
     if(Math.max(Math.abs(c.x),Math.abs(c.y),Math.abs(c.z))>1)throw Error('mount outside');
    }
   }
   if(bodies!==200""").replace('kind,mode,bodies','kind,mode,mounts:preview?6:0,bodies')
p=p.replace('global.gc();heap.push','global.gc();fs.writeSync(1,"MARK "+mode+"\\n");heap.push',1)
Path('dist/grid.js').write_text(p)
plan=[('P04-C01',0),('P04-C02',0),('P04-C01',1),('P04-C02',1)]
with (D/'stress.jsonl').open('w') as out:
 for gc in [False,True]:
  for tag,preview in (plan if gc else plan+plan[::-1]):
   cmd=['node','--expose-gc']+(['--trace-gc-nvp'] if gc else [])+[args[0],tag,args[2],'dist/grid.js']
   log=subprocess.check_output(cmd,env=dict(os.environ,KIND='bands',PREVIEW=str(preview)),text=True)
   for mode in ['idle','motion','fire']:
    data=log.split('MARK '+mode+'\n')[1].split('MARK ')[0]
    r=json.loads(next(line for line in data.splitlines() if line.startswith('{"tag"')))
    assert r['visible']==r['bodies']==200 and not (r['paths'] or r['stats']['drops'] or r['stats']['bowDrops'])
    assert all(n<=cap for n,cap,t in r['instances'])
    if gc:
     total=sum(map(int,re.findall(r' allocated=(\d+)',data)))
     assert total
     r=dict(tag=tag,mode=mode,mounts=6*preview,allocated=total)
    print(json.dumps(r),file=out,flush=True)
