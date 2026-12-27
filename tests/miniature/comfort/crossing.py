"""Full canonical and swept replays for the two failing prototype spear transitions."""
import replay08 as r
import check08 as check
from replay08 import *
import csv,shutil
drills={'lancer-nw'+str(d):cases['lancer-rest45'][:1]+[(base.go(7,8),193),
    ('dummy(6,7)',d),(base.go(10,11),22)] for d in [2,3]}
r.trials=check.trials=lambda:drills
check.work=r.work=work/'crossing'
r.work.mkdir(exist_ok=True)
capture('20',[])
check.run('20',False)
for key in drills:
    x,y=load('20',key)
    for i in range(386,398):
        pair=[view.shaft(q[i]['members'][0],q[i]['members'][3],True) for q in (x,y)]
        print(key,i-386,'C06 and C08 slot 0 to slot 3',*pair)
for row in csv.DictReader((r.work/'20-summary.csv').open()):
    assert float(row['weapon'])>.07 and float(row['lowered'])>.15
    assert float(row['strikeGap'])==float(row['badFoot'])==0
    assert float(row['peer'])>.19 and float(row['boot'])>.05
shutil.copy(r.work/'20-summary.csv',dst/'crossing.csv')
