"""C06 timing controls. Measure actual submissions and distinguish direction from drift."""
import csv
import math
from check_trial import load, REPORT
from run_trial import clocks, position

def times(rows, at, test):
    a=rows[at]
    result=[]
    for j,m in enumerate(a['members']):
        stamp=next(round(1000*(b['t']-a['t'])) for b in rows[at+1:] if test(m,b['members'][j]))
        result.append(stamp)
    return result

def yaw(a,b):
    return abs(math.remainder(b['visible'][2]-a['visible'][2],math.tau))>.01

def ahead(a,b):
    return position(b)[1]-position(a)[1]>.01

def back(a,b):
    x,z=position(a)
    u,v=position(b)
    return (u-x+z-v)/math.sqrt(2)>.01

def measure():
    for clock in clocks:
        for role in ('vanguard','lancer'):
            for case,test in [('forward',ahead),('repeat180',yaw),('return',back),('after',back)]:
                key=f'{role}-{case}'
                a,b=load(clock,key)
                commands=[i-1 for i,q in enumerate(a) if i>1 and q['cmd']]
                for j,i in enumerate(commands):
                    probe=yaw if j else test
                    first=times(a,i,probe)
                    second=times(b,i,probe)
                    assert first==second,(clock,key,i,first,second)
                    if probe==yaw and case=="repeat180":
                        assert len(set(first))>=3 and min(first)==dict(mixed=73).get(clock,80)
                    if probe==ahead:
                        assert set(first)=={80}
                        assert all(position(n)[1]>=position(m)[1]-1e-6 for r in b[i+1:i+10]
                                   for m,n in zip(b[i]['members'],r['members']))
                    yield [clock,key,round(a[i]['t'],4),probe.__name__,*first,*second]

if __name__=='__main__':
    with (REPORT/'response.csv').open('w') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow(['clock','drill','order_s','probe']+[f'{c}{i}_ms' for c in 'AB' for i in range(5)])
        writer.writerows(measure())
