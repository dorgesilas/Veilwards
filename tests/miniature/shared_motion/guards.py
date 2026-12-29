"""Run the A10 fresh viewer drills. Historical M01 and A08 are unused here."""
from pathlib import Path
import sys,types
old=Path('evidence/P-VIS-03-P02-C09-A09/check.py')
check=sys.modules['check']=types.ModuleType('check')
check.__file__=str(old)
src=old.read_text()
exec(src[:src.index('M01=next')]+src[src.index('def launch('):],vars(check))
p=old.parent.with_name('P-VIS-03-P02-C09-A10')/'replay.py'
exec(compile(p.read_text(),str(p),'exec'),{'__file__':str(p),'__name__':'__main__'})
