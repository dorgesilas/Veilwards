from pathlib import Path
exec(Path('evidence/P-VIS-03-P02-C03/verify.py').read_text().split('def stats')[0])
for f in sorted(Path('dist/pre').glob('*.gz')):
 for name,rows in zip(['C08','A03'],json.load(gzip.open(f))):
  hits=[]
  for r in rows:
   for m,p in permutations(r['members'],2):
    d=shaft(m,p,'lancer' in f.name)
    if d<.07:hits.append((round(r['t'],3),m['id'],p['id'],round(d,6)))
  if hits:print(f.stem,name,len(hits),min(hits,key=lambda x:x[3]),hits[:4],hits[-1])
