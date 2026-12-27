"""Repeat critical cases with invincible dummies, independent of earlier attack-move fixtures."""
import replay08 as r
import check08 as check
from replay08 import *
def run():
    schedules={k:steps for k,steps in trials().items() if k.split('-')[1] in
               ('peel','breakaway','contact90','loss90','after','mixed','peelAttack','fightTail')}
    r.trials=check.trials=lambda:schedules
    r.work=check.work=work/'defaults'
    r.work.mkdir(exist_ok=True)
    for c in clocks:
        if c not in sys.argv[1:]:
            capture(c,[])
            check.run(c,False)
        import csv,shutil
        sums=r.work/(c+'-summary.csv')
        for q in csv.DictReader(sums.open()):
            assert not any(float(q[k]) for k in ('strikeGap','drift','moveB','badFoot')),q
            assert float(q['peakB'])<=.16 and float(q['own'])>=.19 and float(q['lowered'])>.15,q
            if float(q['weapon'])<=.07:
                baseline,candidate=load(c,q['key'])
                found=0
                for tick,(x,y) in enumerate(zip(baseline,candidate)):
                    for j,m in enumerate(y['members']):
                        for k,n in enumerate(y['members']):
                            if k==j:continue
                            gap=view.shaft(m,n,q['key'].startswith('lancer'))
                            if gap<=.07:
                                print('below threshold',c,q['key'],tick,j,k,gap,flush=True)
                                assert m['weapon']==x['members'][j]['weapon'] and n['root']==x['members'][k]['root']
                                found+=1
                assert found,q
        shutil.copy(sums,dst/('invincible-'+c+'.csv'))
if __name__=='__main__':run()
