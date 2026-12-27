"""World-space sole support and representative detailed paired submissions."""
from check08 import *
from math import sin,cos
def anchor(q,m):
    return [x+y for x,y in zip(q['root'],(m['anchor'] or m['off'])[:2])]
def support(rows,key,w):
    s=Counter()
    def peak(k,d):
        if d>s[k]:s[k]=d
    for i,q in enumerate(rows):
        for j,m in enumerate(q['members']):
            if not i:continue
            prev=rows[i-1]
            old=prev['members'][j]
            step=dist(anchor(q,m),anchor(prev,old))
            peak('baseStep',step)
            if m['committed']:
                s['committed']+=1
                assert dist(m['visible'][:2],old['visible'][:2])<1e-6 and q['t']<m['depart']
                if step>1e-6:
                    s['stepIn']+=1
                    peak('windup',step)
                    if m['pose'][0]==0 or m['swing']>0:s['late']+=1
            if m['anchor'] and m['anchor'][2] and old['anchor'] and old['anchor'][2] and not m['lock'] and not old['lock'] and not m.get('pivot') and not old.get('pivot'):
                if m['visible'][2]==old['visible'][2]:
                    s['settled']+=1
                    peak('idleBoot',max(dist(u,v) for u,v in zip(m['boots'],old['boots'])))
            if 'pivot' in m:
                start,side,weight,cancel,yaw=m['pivot']
                if not cancel and weight==1 and q['t']>=start and abs(m['visible'][2]-yaw)<=1.2:
                    foot=m['boots'][int(side>0)]
                    ref=next(r for r in reversed(rows[:i]) if r['t']<=q['at']+1e-7)
                    x,z=anchor(ref,ref['members'][j])
                    d=dist([x+.031*side*cos(yaw)+.008*sin(yaw),z+.008*cos(yaw)-.031*side*sin(yaw)],foot[::2])
                    s['support']+=1
                    peak('plant',d)
                    if key.endswith('-reverse'):
                        s['open']+=1
                        peak('openDrift',d)
                        peak('sole',abs(foot[1]-.061))
            if w and (q['cmd'] or q['remaps'] or i%2==0 or q['target'] is not None):
                w.writerow([key,i,round(q['t'],5),q['cmd'],q['target'],len(q['hit']),j,m['slot'],int(m['committed']),
                    *[round(x,7) for x in [*q['root'][:2],*m['off'],*m['home'],*anchor(q,m),*m['root'][12:15],
                    *m['boots'][0],*m['boots'][1],*m['weapon'][12:15],*m['visible'][2:],*m['pose']]]])
    return s

fields='baseStep committed stepIn windup late settled idleBoot support plant open openDrift sole'.split()
def run(clock):
    with (dst/f'support-{clock}.csv').open('w') as f,gzip.open(dst/f'poses-{clock}.csv.gz','wt') as g:
        table=csv.writer(f,lineterminator='\n')
        table.writerow(['build','case',*fields])
        detail=csv.writer(g,lineterminator='\n')
        detail.writerow('case tick t cmd target hits member slot committed rootX rootZ offX offZ homeX homeZ stationX stationZ bodyX bodyY bodyZ lX lY lZ rX rY rZ gripX gripY gripZ yaw beat stride ready swing gait left right bounce ground'.split())
        for key in trials():
            if not path(clock,key,1).exists():raise ValueError(key)
            detailKey=key.split('-')[1] in ('after','breakaway','loss90','rest45','peel','contact90','lossLeave')
            for label,rows in zip(('A','B'),load(clock,key)):
                s=support(rows,label+'-'+key if detailKey else key,detail if detailKey else None)
                table.writerow([label,key,*[round(s[k],8) for k in fields]])
    print(clock,'done',flush=True)
if __name__=='__main__':
    for clock in sys.argv[1:]:run(clock)
