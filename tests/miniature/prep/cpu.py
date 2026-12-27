"""Repeat independent of GL readback. Reuse the identical fixtures and viewer timers."""
from capture import *
from statistics import median,quantiles
exec((here/'profile.py').read_text().split('with browser() as browser6:')[0])
with browser() as br:
    pages=[lab.open_page(src,(320,240),script=bench) for src in (A,B)]
    result={}
    for key in ['reverse','idle','fight','traffic']:
        sets=result[key]=[[],[]]
        for i in [0,1,1,0,1,0]:
            frames=pages[i][1]('Array.from({length:4},()=>job("'+key+'",16,false)).flat().map(v=>v.slice(0,2))')
            sets[i].extend(frames)
        for i,frames in enumerate(sets):
            print(key,i,len(frames),[(round(median(x),3),round(quantiles(x,n=20,method='inclusive')[18],3),round(sum(x)/len(x),3)) for x in zip(*frames)],flush=True)
        (out/'cpu.json').write_text(json.dumps(result))
    for p,_ in pages:p.close()
