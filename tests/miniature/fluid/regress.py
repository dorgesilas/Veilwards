"""Reuse the existing browser checks without changing historical harnesses."""
from pathlib import Path
import sys
import check
from check import out,source,audit,lab,browser,cases,base
task=sys.argv.pop(1)
common='from check import *; html=source'
if task=='review':
    src=Path('tests/miniature/parity/review.py').read_text()
    for a,b in [('evidence/P-VIS-03-P02-C02',str(out)),('*Animation_Parity*','*C04_Fluid*')]:
        assert src.count(a)==1
        src=src.replace(a,b)
elif task in ('manual','live'):
    src=Path('tests/miniature/audit/'+task+'.py').read_text().replace('from common import *',common)
elif task=='performance':
    src=Path('tests/miniature/organic/performance.py').read_text().replace('from run import lab,old,current,OUT,sync_playwright',
        'from check import *; OUT=out; old=audit.html; current=lambda:source; sync_playwright=audit.sync_playwright')
elif task=='controller':
    src=Path('evidence/P-VIS-03-P02-C03/controller.py').read_text().replace('from run import old,current,OUT,lab,sync_playwright',
        'from check import *; OUT=out; old=audit.html; current=lambda:source; sync_playwright=audit.sync_playwright')
    # Both C03 and C04 take the Training-only branch in this workload.
    src=src.replace("40 if build=='after' else 0","40")
else:raise ValueError(task)
exec(compile(src,'fluid-'+task,'exec'))
