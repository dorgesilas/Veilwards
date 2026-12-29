"""Extend C04's checks across clock rates, recording the original unrounded gates."""
from pathlib import Path
import subprocess
p=Path('tests/miniature/ranged/boundary.js').read_text()
p=p.replace('d<=s.range','d<=limit').replace('if(ok!==','const limit=typeof visualRange==="function"?visualRange(s):s.range; if(ok!==').replace('d,s.range,ok','d,limit,ok')
p=p.replace("'boundary','in'", "'boundary','eighty','in'").replace("s.range-(scenario", "scenario==='eighty'?s.range*.8:s.range-(scenario")
p=p.replace('evidence/P-VIS-03-P03-C04/', 'evidence/P-VIS-03-P03-C05/').replace("tag+'.json'","tag+clock[0]+'.json'").replace("tag+'-boundary.json'","tag+clock[0]+'-boundary.json'")
p=p.replace('i<115','ms<4600').replace('let i=0;ms<4600;i++','let i=0,ms=0;ms<4600;i++').replace("  if(scenario==='moving'", "  const delta=clock[i%clock.length];ms+=delta;\n  if(scenario==='moving'").replace('tick(.04)','tick(delta/1000)').replace('time+=.04','time+=delta/1000')
for clock in [[40],[20],[9,31,27,13,16,24,33,7]]:
    Path('dist/range.js').write_text(f'const clock={clock};\n'+p)
    for tag in ['P03-C04','focused5']:
        subprocess.run(['node','tests/miniature/healer/host.mjs',tag,'dist/range.js'],check=True)
    a,b=[Path(f'dist/{tag}{clock[0]}-boundary.json').read_bytes() for tag in ['P03-C04','focused5']]
    assert a==b
