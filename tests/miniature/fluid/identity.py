import hashlib,subprocess
from pathlib import Path
def git(*args):return subprocess.check_output(['git',*args]).decode().strip()
audit='4ea2bca3ffb0e0ebd7f404a2dadba7d3a309d7ae'
code='929fd25099f345e95c876b9600ace9f7073390e3'
artifact='ac84b696f474fecd2f8d737761a449d8abc4fea0'
assert git('rev-parse',code+'^')==audit and git('rev-parse',artifact+'^')==code
for rev in ['599dfb95df4176e5a1529eaa05e3831b18d1af09','a003db759a10b2cf6a07015bd6d6ea122701a697',audit,code,artifact,'HEAD']:
    src,engine,infantry=git('rev-parse',*[rev+':'+d for d in ['src','src/engine','src/experiments/infantry']]).splitlines()
    print(rev,src,engine,infantry)
    assert engine=='637ba67b4e661681a80891a4956c9a92c4e7f53a'
    assert infantry=='4c5b19ca58414ba68aa473d036081b85669ccad7'
    if rev in (code,artifact,'HEAD'):assert src=='50cd75e4636a33f0260a3cc9613a41e2c4af79ab'
    if rev==audit:assert src=='92c9d78b777f73eb5e015424331eaf528b52601f'
for name in git('diff','--name-only',audit,'HEAD').splitlines():
    assert name in ['src/experiments/miniature/fluid/formation.part','tools/build_miniature_fluid.py'] or name.startswith(('artifacts/P-VIS-03-P02-C04/','tests/miniature/fluid/','evidence/P-VIS-03-P02-C04/')),name
p=next(Path('artifacts/P-VIS-03-P02-C04').glob('*.html'))
assert git('diff','--name-only',code,artifact)==str(p)
raw=p.read_bytes()
assert raw==(Path('dist')/p.name).read_bytes()
assert b'const PROTOCOL=438;' in raw and b'packet.wireVersion!==10' in raw
assert ('"commit":"'+code+'","dirty":false').encode() in raw
print(p,len(raw),hashlib.sha256(raw).hexdigest(),'Protocol 438 / Wire v10')
