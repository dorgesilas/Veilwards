"""Replay both versions into the same audit camera, checking every sampled body."""
from check import *
import tempfile
script=Path('tests/miniature/audit/frames.py').read_text().split('with browser()')[0]
script=script.replace('from common import *','').replace('gzip.open(out/', 'gzip.open(traceDir/')
script=script.replace('C03   {key}', '{version}   {key}').replace("out/f'{key}-", "out/f'{version}-{key}-")
exec(script)
series={
 'jog':[1,47,54,61,*range(65,135,4),145,170,212,248,303,392],
 'march45':[1,20,27,*range(28,40),43,56,79,100,125,145,155,165,210],
 'reverse':[1,25,37,*range(38,56),78,126,180],
 'pocket':[1,55,72,81,91,98,108,117,124,132,144,160,180,215,245,270,298,325,356,369,395,425,490,560],
 'late':[1,40,55,65,70,78,80,82,85,89,91,94,96,98,101,105,109,115,125,150,185,200,218,239],
 'inside':list(range(415,427)), 'feint':list(range(225,237))
}
with browser(),tempfile.TemporaryDirectory() as tmp:
    for version,traceDir,html in [('C04',out,source),('C03',audit.out,audit.html)]:
        page,js=lab.open_page(html,(720,540),script=base.script())
        for name in sys.argv[1:] or series:
            for role in ['vanguard','lancer']:
                if (name,role) in [('inside','lancer'),('feint','vanguard')]:continue
                for view in ['RTS','detail']:
                    print(version,end=' ')
                    capture(page,js,role+'-'+name,view,Path(tmp))
        page.close()
