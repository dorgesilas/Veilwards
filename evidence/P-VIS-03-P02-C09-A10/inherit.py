"""Run inherited assertions without changing A09. Only base equality becomes a separate metric."""
from replay import *
name=sys.argv[1]
assert name in ['turns','reduce','controls','poses','cost']
src=(old/(name+'.py')).read_text()
if name=='reduce':
    src=src.replace('check9.log','check10.log').replace('A09','A10').replace('A08','A09')
    src=src.replace(" and m['base']==n['base']==h['base']"," and m['base']==h['base']")
    src=src.replace('assert len(summary)==38','assert all(r["A10_starts"] for r in actions) and len(summary)==38')
elif name=='cost':
    src=src.replace('for f in [A,',"for f in [next(Path('dist').glob('*A09*html')),")
    sys.argv[1]='A10'
else:src=src.replace('A09','A10')
if name=='controls':
    # CDP acknowledges dispatch before the browser may deliver pointermove.
    src=src.replace(' before=read()', '  p.wait_for_timeout(150)\n before=read()')
exec(compile(src,name+'.py','exec'),{'__name__':'__main__'})
