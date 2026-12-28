from lab import *
rows=[json.loads(line) for line in (here/'stress.jsonl').read_text().splitlines()]
assert len(rows)==20
print('| Scene | Order | C01 CPU | C02 CPU | C01 frame | C02 frame | Calls | Triangles | Peak streaks |')
print('|---|---|---|---|---|---|---|---|---|')
for i in range(10):
 a,m,x=rows[i if i<5 else i+10]
 b,n,y=rows[i+5]
 assert a=='C01' and b=='C02' and m==n
 for k in ['calls','tris','wood','cord','bodies','geometry','arrows','shots']:assert x[k]==y[k],k
 fmt=lambda v:'/'.join(f'{t:.1f}' for t in v)
 print('|',m,'|',('AB' if i<5 else 'BA'),'|',' | '.join(fmt(r[k]) for k in ['cpu','frame'] for r in [x,y]),'|',x['calls'][0],'|',x['tris'][0],'|',x['arrows'],'|')
