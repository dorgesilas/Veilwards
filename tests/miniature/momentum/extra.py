from trial import *
from statistics import mean
code=seed+base.script()+Path(__file__).with_suffix('.js').read_text()
with browser():
    pages=[lab.open_page(src,(640,360),script=code) for src in (old,new)]
    for clock,times in clocks.items():
        times=times if len(times)>1 else times*2
        pair=[js('exclusions('+json.dumps(times)+')') for _,js in pages]
        assert pair[0]==pair[1]
        print('excluded parity',clock,len(pair[0]),flush=True)
        for name in 'cost queue attackMove defend manual passage block duel mixed crowd'.split():
            pair=[json.loads(js('JSON.stringify(scenario(...'+json.dumps([name,times])+'))')) for _,js in pages]
            for i,r in enumerate(pair):
                rows=r['rows']
                stages=set(x[1][0][5] for x in rows)
                print(clock,name,i,r['stats'],stages,[(u[:2],u[4],u[10:12]) for u in rows[-1][1]],flush=True)
            with gzip.GzipFile(out/(clock+'-'+name+'.json.gz'),'wb',mtime=0) as f:f.write(json.dumps(pair,separators=(',',':')).encode())
    for p,_ in pages:p.close()
