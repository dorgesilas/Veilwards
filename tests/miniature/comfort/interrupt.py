"""Short-window sweeps for simultaneous contact and a contradictory order."""
from replay08 import *
from math import dist
from itertools import product
import csv
def run(clock):
    with browser():
        for n,src in enumerate([a,b]):
            if n==0 and os.environ.get("C08_REUSE_A")=="1":continue
            print(clock,n,hashlib.sha256(src.encode()).hexdigest(),flush=True)
            p,js=lab.open_page(src,(480,360),script=seed+replay.script(clock)+extra+probe+extraProbe+observe+"""
const snapshot=trace;
let quick=false;
trace=cmd=>{
 if(!quick)return snapshot(cmd);
 beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();
 prepareIndividualVisuals(state.time);
 for(const unit of state.squads)drawSquad(unit,state.time);
 return {travel:false,members:[]};
};
async function focus(steps){
 rng=51;
 const prefix=steps.slice(0,2);
 quick=true;runSteps(prefix);quick=false;
 const rows=runSteps([['',1],...steps.slice(2)]);
 return pack(rows.map(r=>r.members.map(m=>({id:m.id,root:m.root,weapon:m.weapon,
  lock:m.committed,gait:m.pose[0],feet:m.boots,ready:m.visible[5],swing:m.swing,anchor:m.anchor,off:m.off}))));
}""")
            with (work/f'interrupt{clock}{n}.csv').open('w') as f:
                w=csv.writer(f,lineterminator='\n')
                w.writerow('role x z tick own weapon lowered strongTipGap worstFrame pair movingPlant positiveSwingShift reachShift largestStep'.split())
                for (role,x), (u,v),delay in product([('vanguard',7),('lancer',10)],
                    [(0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,1),(1,-1),(-1,-1)],range(1,7)):
                    z=8
                    steps=cases[role+'-rest45'][:1]+[(base.go(x-3,z),193),(f'dummy({x-3+u},{z+v})',delay),
                         (base.go(x-3-3*u,z-3*v),22)]
                    rows=json.loads(gzip.decompress(base64.b64decode(js('focus('+json.dumps(steps)+')'))))
                    own=weapon=lowered=10
                    strong=plant=shift=peak=step=0
                    spear=role=='lancer'
                    for i,r in enumerate(rows):
                        for j,m in enumerate(r):
                            gap=dist(m['anchor'][:2],m['off']) if m['anchor'] else 0
                            if m['lock'] and m['gait']==0:plant=max(plant,gap)
                            if m['swing']>0:shift=max(shift,gap)
                            if i:step=max(step,dist(view.pos(m),view.pos(rows[i-1][j])))
                            for other in r:
                                if m is other:continue
                                own=min(own,dist(view.pos(m),view.pos(other)))
                                d=view.shaft(m,other,spear)
                                if d<weapon:weapon=d;tick=i;pair=str(m['id'])+'-'+str(other['id'])
                                if spear and m['ready']>.99:lowered=min(lowered,d)
                            if m['swing']>.8 and (not spear or m['ready']>.95):
                                peak=max(peak,gap)
                                wpn=m['weapon']
                                tip=[wpn[k+12]+(.54 if spear else .306)*wpn[k+4] for k in (0,2)]
                                strong=max(strong,dist(tip,[x-3+u,z+v]))
                    w.writerow([role,u,v,delay,own,weapon,lowered,strong,tick,pair,plant,shift,peak,step])
                    f.flush()
                print(clock,n,flush=True)
            p.close()
if __name__=='__main__':run(sys.argv[1])
