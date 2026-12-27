"""Compare the two playables and historical C04 traces from the pinned review."""
import re, hashlib, difflib, subprocess
from trial import *

def git(*args):
    return subprocess.check_output(['git',*args])
review='8b54fe21f86834b1655090ca82bbe713039f64aa'
a='5525ad1a73d0375b47d0ee70cceb6608d78fabaa'
b='e88f03cbe05199eb09282ac14ea72283eb34e203'
for rev in (a,b):
    print(git('show','-s','--format=%H %P %T',rev).decode().strip())
    print(git('rev-parse',rev+':src',rev+':src/engine',rev+':src/experiments/miniature/fluid').decode().strip())
assert git('rev-parse',b+'^').decode().strip()==a
assert git('rev-list','--left-right','--count',a+'...'+review).split()==[b'0',b'4']
paths=git('diff','--name-only',a,review).splitlines()
assert len(paths)==72 and all(p.startswith((b'RETURN/',b'evidence/',b'artifacts/')) for p in paths)
for data,rev,artifact,code in ((old,a,'069d77e3151d540d9a7bcfc0d0cc7e320316eedc','04'),(new,b,'113ac81bc08732d2c976f3a430304a48ff0ea20a','05')):
    path=git('ls-tree','-r','--name-only',artifact,'artifacts/P-VIS-03-P02-C'+code).decode().strip()
    assert git('show',artifact+':'+path)==data.encode()
    meta=json.loads(re.search('const BENCHMARK_BUILD=(.*?);',data).group(1))
    assert meta['commit']==rev and not meta['dirty'] and meta['runtimeTree']==git('rev-parse',rev+':src').decode().strip()
    print(meta,len(data.encode()),hashlib.sha256(data.encode()).hexdigest())
left,right=old.splitlines(),new.splitlines()
for tag,i,j,k,l in difflib.SequenceMatcher(None,left,right).get_opcodes():
    if tag=='equal':continue
    print(tag,i+1,j,k+1,l)
    assert i in (0,1282) or 3475<=i<3530
for clock in clocks:
    total=0
    for key in replay.cases:
        path=key+'.json.gz'
        prev=gzip.open(Path(sys.argv[1])/clock/path).read()
        replayed=gzip.open(raw/clock/(key+'-old.json.gz')).read()
        pattern=rb'"root":(\[[^\]]+\]),"travel"'
        roots=re.findall(pattern,prev)
        assert roots and roots==re.findall(pattern,replayed),key
        total+=len(roots)
    print(clock,'historical C04 squad roots',total,flush=True)
