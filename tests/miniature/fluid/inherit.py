"""C04 adapters. Refuse changed anchors and leave all reference files intact."""
from replay import *

def run(path, changes):
    src=Path(path).read_text()
    for a,b in changes:
        assert src.count(a)==1,a
        src=src.replace(a,b)
    exec(compile(src,path,'exec'),{})

if __name__=='__main__':
    task=sys.argv.pop(1)
    if task=='browser':
        run('tests/miniature/parity/review.py',[
            ('evidence/P-VIS-03-P02-C02',str(out)),
            ('*Animation_Parity*','*C04_Fluid_Formation*')])
    elif task=='manual':
        run('tests/miniature/audit/manual.py',[
            ('from common import *','from replay import *\nhtml=new\nout=out/"40"')])
    elif task in ('performance','controller'):
        perf=task=='performance'
        path='tests/miniature/organic/performance.py' if perf else 'evidence/P-VIS-03-P02-C03/controller.py'
        changes=[('from run import lab,old,current,OUT,sync_playwright' if perf else
                  'from run import old,current,OUT,lab,sync_playwright',
                  'from replay import lab,old,new,out as OUT\nfrom playwright.sync_api import sync_playwright\ndef current(): return new')]
        if not perf:changes.append(("40 if build=='after' else 0","40"))
        run(path,changes)
    else:raise ValueError(task)
