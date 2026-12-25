"""Recheck identities, coverage and unaltered historical controls."""
from analysis import *
import subprocess
def git(*args):return subprocess.check_output(['git',*args]).decode().strip()
ids=['5d4ac5e2173ba2e5ab71c28df6055b56a4e0fb9f','a003db759a10b2cf6a07015bd6d6ea122701a697','01222dc03c1c30601b71b42be39ecf185eee6054','1478fc74f21a8fc87406562c5ba70bb67c43c2c1','599dfb95df4176e5a1529eaa05e3831b18d1af09']
for rev in ids:
    src,eng,inf=git('rev-parse',*[rev+':'+p for p in ['src','src/engine','src/experiments/infantry']]).splitlines()
    if rev!=ids[-1]:assert src=='92c9d78b777f73eb5e015424331eaf528b52601f'
    assert eng=='637ba67b4e661681a80891a4956c9a92c4e7f53a' and inf=='4c5b19ca58414ba68aa473d036081b85669ccad7'
    print(rev,src,eng,inf,flush=True)
assert not git('diff','--name-only',ids[0],'--','src','tools','artifacts','build.py','evidence/P-VIS-03-P02-C03','tests/miniature/organic')
assert 'const PROTOCOL=438;' in html and 'packet.wireVersion!==10' in html
print('bytes',len(html.encode()),hashlib.sha256(html.encode()).hexdigest())
for name,expected in [('overview','fc7e83c04be74c75d4326b5eabf1ebba2bd6a4ab51985d3861ec3eeb0615ee95'),('contact-33-40','b907247602add4fcc3314fc7beb4069b713a6a6506f34e257b1a05971fa29668')]:
    raw=subprocess.check_output(['git','show','009f9f2640a4439b5be895f7f0c3eff38590b9bc:scrolls/P-VIS-03/P02-C04/reference/'+name+'.jpg'])
    assert hashlib.sha256(raw).hexdigest()==expected
    print(name,expected)
old=json.load(gzip.open('evidence/P-VIS-03-P02-C03/after.json.gz'))
total=duplicate=0
for key,controls in cases.items():
    rows=load(key);total+=len(rows)
    assert len(rows)==sum(n for c,n in controls)
    assert rows[0]['t']==0 and all(abs(r['t']-i*.04)<1e-9 for i,r in enumerate(rows))
    assert not rows[-1]['travel']
    assert all(not m['ground'] and dist(pos(m),r['root'][:2])<=1.45 for r in rows for m in r['members'])
    assert all(dist(m['off'],m['home'])<1e-6 and not m['visible'][4] for m in rows[-1]['members'])
    if key in old and controls==base.cases[key]:
        assert old[key]==[{k:v for k,v in r.items() if k!='audit'} for r in rows],key
        duplicate+=1
print('cases, ticks, exact historical replays',len(cases),total,duplicate)
