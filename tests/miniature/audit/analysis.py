"""Read only captured C03 observations. All distances are in tiles."""
from common import *
import csv,math,itertools,statistics
from math import sin,cos,atan2,dist,hypot,degrees

def load(key):return json.load(gzip.open(out/(key+'.json.gz')))
def pos(m):return m['root'][12:15:2]
def yaw(m):return atan2(m['root'][8],m['root'][10])
def pair(a,b):return [x+y for x,y in zip(a,b)]
def sub(a,b):return [x-y for x,y in zip(a,b)]
def wrap(a):return atan2(sin(a),cos(a))
def norm(v):return hypot(*v)
def fmt(v):return round(v,5) if isinstance(v,float) else v
def point(r,j):return r['members'][j]
def which(r):return ''.join(str(m['id']) for m in r['members'] if m.get('facing'))
def step(r,j):return r['audit']['step'][str(j)]
def yieldstep(r,j):return dist(point(r,j)['off'],step(r,j)['beforeYield'])
def distances(r):
    return min(dist(pos(m),pos(n)) for m,n in itertools.combinations(r['members'],2))
def baseline(rows):
    for i,r in enumerate(rows):
        if i==0:continue
        for j,m in enumerate(r['members']):
            p=point(rows[i-1],j)
            base=sub(m['visible'][:2],p['visible'][:2])
            root=sub(r['root'][:2],rows[i-1]['root'][:2])
            assert dist(sub(base,root),sub(m['off'],p['off']))<1e-6
            assert abs(wrap(m['visible'][2]-yaw(m)))<1e-6
            assert dist(m['visible'][:2],pos(m))<=.08201
            assert abs(m['visible'][4])<=.05401
            assert m['id']==j
        assert sorted(m['slot'] for m in r['members'])==list(range(len(r['members'])))
def write(w,*values):w.writerow([fmt(q) for q in values])

def trace(key,rows,motion,ev,summary):
    hits=live=moving=strong=0
    missing=[];spacing=other=10;leash=jump=blocked=0
    baseline(rows)
    for i,r in enumerate(rows):
        p=rows[max(0,i-1)]
        q=r['audit'];root=r['root'][:2];dr=sub(root,p['root'][:2])
        en=r['sim'][-1]
        target=next((e for e in en if e[0]==r['target']),en[0] if en else None)
        if r['hit']:
            h=r['hit'][0]
            hits+=1
            assert r['observed'][1]==h[2]
            if h[2] in r['eligible']:
                live+=1;moving+=norm(dr)>1e-7
                peaks=[m for t in rows[i:i+24] for m in t['members'] if m.get('cue') and m['cue'][0]==r['t']
                       and m['cue'][3]==h[2] and m['swing']>.8 and (key.startswith('vanguard') or m['visible'][5]>.95)]
                if peaks:strong+=1
                else:missing.append(i)
        spacing=min(spacing,distances(r))
        changed=which(p)!=which(r)
        if r['cmd'] or q.get('plan') or changed or q.get('rank') or r['hit'] or any(m['committed']!=point(p,j)['committed'] for j,m in enumerate(r['members'])):
            write(ev,key,i,r['t'],r['cmd'],*root,*dr,r['root'][5],r['target'],r['eligible'],r['hit'][0][0] if r['hit'] else '',
                  q.get('plan',False),'+'.join(q['causes']),q['reassign'],''.join(str(m['slot']) for m in r['members']),
                  q.get('rank'),which(r),''.join(str(m['id']) for m in r['members'] if m['committed']),distances(r))
        for j,m in enumerate(r['members']):
            prev=point(p,j);s=step(r,j);w=pos(m);wp=pos(prev);dw=sub(w,wp)
            da=sub(m['off'],prev['off']);reach=sub(sub(dw,dr),da)
            home=pair(root,m['home']);goal=pair(root,s['offset']);contact=pair(root,m['goal'])
            localEnemy=dist(w,target[1:3]) if target else ''
            gap=min(dist(w,pos(n)) for n in r['members'] if n!=m)
            leash=max(leash,dist(w,root));jump=max(jump,norm(dw));blocked+=int(m['ground'])
            other=min(other,*(dist(w,peer) for peer in r['peer']))
            write(motion,key,i,j,*wp,*w,yaw(prev),yaw(m),*dr,*da,*reach,da[0]*25,da[1]*25,*home,*contact,*goal,dist(w,goal),dist(w,home),localEnemy,
                  target[0] if target else '',s.get('aim'),s['rank'],m['slot'],s['velocity'],m['phase'],m['visible'][3],m['swing'],m['committed'],
                  m.get('active'),yieldstep(r,j),j in q['terrain'],j in q['rejected'],gap,dist(w,root),m['ground'])
    write(summary,key,len(rows),hits,live,moving,strong,' '.join(map(str,missing)),sum(bool(r['audit'].get('plan')) for r in rows),
        sum(r['audit']['reassign'] for r in rows),sum(which(a)!=which(b) for a,b in zip(rows,rows[1:])),spacing,other,leash,jump,blocked,
        sum(len(r['audit']['terrain']) for r in rows),sum(len(r['audit']['rejected']) for r in rows),max(dist(m['off'],m['home']) for m in rows[-1]['members']))

def pivot(key,rows,start,end,tw):
    first=rows[start-1]
    # Best common 2D rotation around the authoritative center, no scaling or translation.
    def offsets(r):return [sub(pos(m),r['root'][:2]) for m in r['members']]
    a=offsets(first);same=ident=0;on=[None]*5;done=[None]*5
    metrics=[]
    for i in range(start,end+1):
        r=rows[i];b=offsets(r)
        phi=atan2(sum(z*u-x*v for (x,z),(u,v) in zip(a,b)),sum(x*u+z*v for (x,z),(u,v) in zip(a,b)))
        err=sum(dist([cos(phi)*x+sin(phi)*z,cos(phi)*z-sin(phi)*x],p)**2 for (x,z),p in zip(a,b))
        move=sum(dist(x,y)**2 for x,y in zip(a,b))
        fit=1-err/move if move>1e-8 else 0
        angles=[yaw(m) for m in r['members']]
        d=[wrap(v-yaw(m)) for v,m in zip(angles,rows[i-1]['members'])]
        for j,v in enumerate(d):
            if abs(v)>.01:on[j]=on[j] or i;done[j]=i
        same+=min(d)>.01 or max(d)<-.01
        ident+=max(d)-min(d)<1e-5 and abs(d[0])>.005
        concentration=hypot(sum(cos(v) for v in angles),sum(sin(v) for v in angles))/5
        root=degrees(wrap(r['root'][2]-first['root'][2]))
        travel=dist(first['root'][:2],r['root'][:2])
        write(tw,key,i,root,r['root'][4],travel,degrees(phi),math.sqrt(err/5),math.sqrt(move/5),fit,concentration,*map(degrees,angles))
        metrics.append((travel,root,degrees(phi),math.sqrt(err/5),math.sqrt(move/5),fit,concentration))
    fixed=[(i+start,m) for i,m in enumerate(metrics) if m[0]<1e-6]
    last=fixed[-1] if fixed else (None,metrics[-1])
    print(key,'through',end,'last fixed' if fixed else 'no pause, end sample',last[0] if fixed else end,*[round(x,3) for x in last[1]],'yaw onset/last',on,done,'same/ident',same,ident)

def excursion(key,rows,l,h,j,tracefile):
    # In the starting lane +z is towards the target. Remove root and reach.
    runs=[]
    for i in range(l+1,h+1):
        p,r=rows[i-1],rows[i];m=point(r,j)
        dv=m['off'][1]-point(p,j)['off'][1]
        if abs(dv)<.004:continue
        if not runs or runs[-1][2]*dv<0:runs.append([i,i,dv])
        else:runs[-1][1]=i;runs[-1][2]+=dv
    legs=[v for v in runs if abs(v[2])>=.10]
    reversals=0
    for k,(a,b,v) in enumerate(legs):
        seq=rows[a:b+1]
        flips=[i for i in range(max(l+1,a-5),a+1) if point(rows[i],j).get('facing')!=point(rows[i-1],j).get('facing')]
        rev=k>0 and v*legs[k-1][2]<0 and a-legs[k-1][1]<=12
        reversals+=rev
        write(tracefile,key,j,a,b,v,rev,' '.join(map(str,flips)),rows[b]['root'][1]-rows[a-1]['root'][1],
            max(dist(pos(point(r,j)),point(r,j)['visible'][:2]) for r in seq),
            sum(point(r,j)['committed'] for r in seq),sum(yieldstep(r,j) for r in seq),
            sum(r['audit']['reassign'] for r in seq),sum(r['audit'].get('plan',False) for r in seq))
    if j==1:print(key,l,h,'root z extent',round(max(r['root'][1] for r in rows[l:h+1])-min(r['root'][1] for r in rows[l:h+1]),4),
                  'id1',reversals,'legs',[(a,b,round(v,3)) for a,b,v in legs])

if __name__=='__main__':
    from contextlib import ExitStack
    with ExitStack() as stack:
        def table(name,header):
            f=stack.enter_context(gzip.open(out/name,'wt',compresslevel=3) if name.endswith('.gz') else (out/name).open('w'))
            w=csv.writer(f,lineterminator='\n');w.writerow(header.split());return w
        motion=table('motion.csv.gz','case tick id prevX prevZ X Z prevYaw yaw rootDX rootDZ localDX localDZ reachDX reachDZ localVX localVZ homeX homeZ contactPlanX contactPlanZ goalX goalZ toGoal toHome toEnemy enemyMeasured aim spearRank slot speedState phase beat swing hold active yieldDistance terrainFallback stepRejected pairMin leash blocked')
        ev=table('events.csv','case tick t cmd x z dx dz route target eligible hit plan predicates assign slots rankCheck contacts held minGap')
        summary=table('cases.csv','case samples hits surviving translated strong missingTicks plans assignments changes minPair other leash maxStep blocked fallback rejected finalOff')
        tw=table('turns.csv','case tick rootDegrees progress rootDistance fitDegrees rmsResidual rmsTravel explained concentration yaw0 yaw1 yaw2 yaw3 yaw4')
        legs=table('legs.csv','case id first last localDZ reversal recentContactTicks rootDZ maxReach heldTicks yieldSum assignments plans')
        for key in cases:
            rows=load(key)
            trace(key,rows,motion,ev,summary)
            name=key.split('-')[1]
            if name in ('rest45','march45','quarter','reverse','rest180','combat','rapid','right','oblique','shallow','small','march90'):
                start=1 if name.startswith('rest') else next(i for i,r in enumerate(rows) if i>1 and r['cmd'])
                pivot(key,rows,start,start+19,tw)
            window={'jog':(51,134),'combat':(51,136),'edge':(51,326),'pocket':(51,369),'inside':(51,387),'repeat':(51,218)}
            if name in window:
                for j in range(5):excursion(key,rows,*window[name],j,legs)
