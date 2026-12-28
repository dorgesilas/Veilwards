"""Same C05/C06 jobs as C07. Include the quiet edge in the rendered arrival sample."""
import replay08 as test
from cost import *
import inspect, csv
dst=test.dst
builds=[5,6,8]
returned=source
def source(n):
    return test.b if n==8 else test.a if n==6 else returned(5)
exec(inspect.getsource(profile).replace('[5,6,7]','builds')
    .replace("'observeArrival','settleMiniature','applySettlePose'","'keepFormation','walkAnchors','placeAnchor'")
    .replace("dst/f'heap-{i+5}", "test.work/f'heap-{builds[i]}")
    .replace('n=8 if gpu',"n=(40 if job=='arrival' else 10) if gpu"))
def gc_trace():
    code=Path('tests/miniature/recovery/collect_gc.py').read_text()
    exec(code.replace('from cost import *','').replace('(5,6,7)','builds'),globals())

def pace():
    # Native browser scheduling. Two passes per build, after identical job setup.
    loop='\n for(let i=0;i<n;i++){'
    assert bench.count(loop)==1
    timing=bench.replace('function job(', 'async function job(').replace(
        loop,'''let last;
 for(let i=-4;i<n;i++){
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const now=performance.now(),wall=now-last;last=now;''').replace(
        'frames.push([viewer,total,calls','if(i>=0)frames.push([wall,viewer,total,calls').replace(
        'if(submit){render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);}else tick();','render();')
    with browser(), (dst/'pace.csv').open('w') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow('build job pass frame wall viewer update_render calls triangles geometries textures figures routeA routeB'.split())
        for i,n in enumerate(builds+builds[::-1]):
            page,js=lab.open_page(source(n),(320,240),script=timing)
            for job in jobs:
                rows=js(f"job('{job}',{36 if job=='arrival' else 14},false)")
                print(n,job,quant(rows)[0],flush=True)
                for k,row in enumerate(rows):w.writerow([n,job,i//3+1,k,*[round(x,5) for x in row]])
            page.close()
if __name__=='__main__':
    for mode in sys.argv[1:]:
        if mode=='pace':pace()
        elif mode=='gc':gc_trace()
        else:profile(mode)
