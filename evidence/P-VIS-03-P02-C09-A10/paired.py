"""Extend A09's identical input suite using its original recorded M01/A08 controls."""
from replay import *
tag='A10'
out=Path('dist')/tag
out.mkdir(exist_ok=True)
print('build',check.hashlib.sha256(next(Path('dist').glob('*A10*html')).read_bytes()).hexdigest())
with sync_playwright() as pw:
    b=launch(pw)
    p=viewer(b,tag,False)
    for line in Path('dist/check9.log').read_text().splitlines()[1:]:
        key=line.split()[0]
        clock,mode,role=key.split('-')
        name=key+'.gz'
        reference,before,control=json.load(gzip.open(Path('dist/A09')/name))
        n=len(before[1])//len(clocks[clock][0])
        result=trial(p,role,mode,n,clock)
        with gzip.open(out/name,'wt',compresslevel=1) as f:
            json.dump([before,result,control],f,separators=(',',':'))
        parity=reference[0]==before[0]==result[0]==control[0] and all(
           all(r[k]==q[k]==z[k] for k in ('root','ledger','paths','step'))
           for r,q,z in zip(before[1],result[1],control[1]))
        m=metrics(result[1],role=='lancer')
        fails=[k for k,t in dict(peer=.19,weapon=.07,lowered=.15,boot=.05).items() if m[k]<=t]
        if m['ground'] or m['step']>.16 or m['plant']>.000001:fails.append('motion')
        print(key,parity,fails,m,flush=True)
