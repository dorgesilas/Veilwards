from replay import *
for mode,frame,j,k in [('row',126,4,0),('switch',87,3,4)]:
    for tag,rows in zip(['A09','A10'],json.load(gzip.open('dist/A10/40-'+mode+'-vanguard.gz'))):
        a,b=rows[1][frame:frame+2]
        def sample(i,t):
            return {n:[x+t*(y-x) for x,y in zip(a['members'][i][n],b['members'][i][n])] for n in ('root','weapon')}
        print(mode,tag,round(a['t']+.02,3),j,k,[round(check.view.shaft(sample(j,t),sample(k,t),False),6) for t in [0,.25,.5,.75,1]])
for mode in ['left','right']:
    for role in ['vanguard','lancer']:
        key=f'40-{mode}-{role}'
        for tag in ['A09','A10']:
            rows=json.load(gzip.open(f'dist/{tag}/{key}.gz'))[1]
            for i,r in enumerate(rows[:178]):
                if i not in (125,145) and not r['ledger']:continue
                print(key,tag,round(r['t'],3),'cue' if r['ledger'] else 'sample',[(m['id'],m.get('lock'),'A' if m['started'] else 'P' if m.get('at') else 'F',*[round(math.dist(m['root'][12:15:2],p[1:]),3) for p in r['enemies'][1:3]],round(m['heading'],3)) for m in r['members']])
