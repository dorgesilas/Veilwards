"""200-infantry idle/motion/fire/crowd/maximum benchmark comparing P04-C05 vs P04-C06 with 0 and 6 static mounted pairs."""
from pathlib import Path
import json, os, re, subprocess

D = Path('evidence/P-VIS-03-P04-C06')
D.mkdir(exist_ok=True, parents=True)
source = Path('tests/miniature/articulation/cost.py').read_text()
exec(source[:source.index('Path(args[-1]).write_text')])
p = p.replace(' boot();', """ boot();
 const preview=process.env.PREVIEW==='1';
 if(typeof mountedParts!=='undefined'){reviewVisible=preview;refreshReview()}""")
p = p.replace('  if(bodies!==200', """  if(preview){
    const mounts=mountedParts.get('barrel');
    if(mounts.count!==6)throw Error('mounts');
    for(let j=0;j<6;j++){
     const m=new THREE.Matrix4();mounts.getMatrixAt(j,m);
     const c=new THREE.Vector3().setFromMatrixPosition(m).project(camera);
     if(Math.max(Math.abs(c.x),Math.abs(c.y),Math.abs(c.z))>1)throw Error('mount outside');
    }
   }
   if(bodies!==200""").replace('kind,mode,bodies', 'kind,mode,mounts:preview?6:0,bodies')
p = p.replace('global.gc();heap.push', 'global.gc();fs.writeSync(1,"MARK "+mode+"\\n");heap.push', 1)
p = p.replace("['idle','motion','fire']", "['idle','motion','fire','crowd']")
p = p.replace("if(mode==='fire')", "if(mode==='fire'||mode==='crowd')")
p = p.replace("(mode==='fire'||mode==='mixed')", "(mode==='fire'||mode==='crowd'||mode==='mixed')")
p = p.replace("if(mode==='crowd'&&i%40===20)", "if(false)")
p = p.replace('let arrows=0', 'let steps=0,arrows=0')
p = p.replace('if(i%25===10)', """if(i%5===0)for(const g of individualVisuals.values())for(const m of g.members.values())if(m.foot?.active||m.foot?.paused)steps++;
  if(i%25===10)""").replace('kind,mode,mounts:', 'kind,mode,steps,mounts:')
p = p.replace("mode==='crowd'", "(mode==='crowd'||mode==='maximum')").replace("'fire','crowd']", "'fire','crowd','maximum']")
p = p.replace(' boot();', " boot();if(mode==='maximum'&&typeof tuning!=='undefined'){if('duration' in tuning)Object.assign(tuning,{chance:100,duration:240,min:25,max:25});else Object.assign(tuning,{chance:100,speed:10,min:40,max:50});}")
Path('dist/grid9.js').write_text(p)

plan = [('P04-C05', 0), ('P04-C06', 0), ('P04-C05', 1), ('P04-C06', 1)]
with (D / 'stress.jsonl').open('w') as out:
    for gc in [False, True]:
        for tag, preview in (plan if gc else plan + plan[::-1]):
            cmd = ['node', '--expose-gc'] + (['--trace-gc-nvp'] if gc else []) + [args[0], tag, args[2], 'dist/grid9.js']
            log = subprocess.check_output(cmd, env=dict(os.environ, KIND='bands', PREVIEW=str(preview)), text=True)
            for mode in ['idle', 'motion', 'fire', 'crowd', 'maximum']:
                data = log.split('MARK ' + mode + '\n')[1].split('MARK ')[0]
                r = json.loads(next(line for line in data.splitlines() if line.startswith('{"tag"')))
                assert r['visible'] == r['bodies'] == 200 and not (r['paths'] or r['stats']['drops'] or r['stats']['bowDrops'])
                assert all(n <= cap for n, cap, t in r['instances'])
                if gc:
                    total = sum(map(int, re.findall(r' allocated=(\d+)', data)))
                    assert total
                    r = dict(tag=tag, mode=mode, mounts=6 * preview, allocated=total)
                print(json.dumps(r), file=out, flush=True)
print('COST BENCHMARK COMPLETE')
