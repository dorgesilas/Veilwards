"""Guard timing and matrix checks at 10 ms, using the A07 lock drill."""
from pathlib import Path
from math import atan2, cos, hypot, sin
from playwright.sync_api import sync_playwright
from check import launch, page

SCRIPT = """
window.cueBoundary=role=>{
 setup([role,'lock']);
 stepTrial(-1,.01);
 const s=liveRole(role),e=state.enemies[0],g=individualVisuals.get(s.id);
 const m=g.members.values().next().value,radius=role==='lancer'?3:2;
 const x=s.x+(m.anchored?m.anchorX:m.off.x),z=s.z+(m.anchored?m.anchorZ:m.off.z);
 e.x=x;
 e.z=z-radius+.001;
 const inside=cueMemberReason(s,g,m,e);
 e.z=z-radius-.001;
 return [inside,cueMemberReason(s,g,m,e)];
};
window.prepareBands=role=>{
 setup([role,'lock']);
 const radius=role==='lancer'?3:2,s=liveRole(role),e=state.enemies[0],rows=[];
 for(const [d,frames] of [[3.95,60],[radius-.1,80],[radius+.15,60],
     [radius+.31,18],[radius-.1,24],[radius+.31,60],[radius+.15,60],
     [radius-.1,60],[3.95,60]]){
  e.z=s.z-d;
  const band=[];
  for(let i=0;i<frames;i++){
   const r=stepTrial(-1,.01),m=r.members[0],p=miniatureHistory.get(s.id*8+m.id);
   if(r.ledger.length||r.members.some(p=>p.started||p.visible[6]))throw Error('guard action');
   band.push({d,draw:m.draw,lock:m.lock??null,weapon:m.weapon,root:m.root,turn:p.preparedAt,t:r.t});
  }
  rows.push(band);
 }
 return rows;
};
"""


def grip(row):
    yaw = atan2(row['root'][8], row['root'][10])
    dx = row['weapon'][12]-row['root'][12]
    dz = row['weapon'][14]-row['root'][14]
    return dx*sin(yaw)+dz*cos(yaw)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = launch(pw)
        p = page(browser, next(Path('dist').glob('*A09*html')), SCRIPT)
        for role in ('vanguard','lancer'):
            boundary = p.evaluate('cueBoundary', role)
            assert boundary[0]!='distance' and boundary[1]=='distance'
            print(role,'cue radius -/+ .001',boundary,flush=True)
            bands = p.evaluate('prepareBands', role)
            ends = [band[-1] for band in bands]
            assert [ends[i]['draw'] for i in (0,1,2,5,6,7,8)] == [0,1,1,0,0,1,0]
            assert 0 < ends[3]['draw'] < ends[4]['draw'] < 1
            assert [m['lock'] for m in ends] == [None,1,1,1,1,1,1,1,None]
            entry = bands[1]
            exit_band = bands[5]
            first_ready = next(row for row in entry if row['draw']==1)
            first_carry = next(row for row in exit_band if row['draw']==0)
            assert .449 <= first_ready['t']-first_ready['turn'] <= .461
            assert .349 <= first_carry['t']-first_carry['turn'] <= .361
            assert bands[3][0]['draw']==ends[2]['draw'] and bands[4][0]['draw']==ends[3]['draw']
            assert bands[5][0]['draw']==ends[4]['draw']
            ready = ends[1]['weapon']
            print(role, 'draw/exit seconds', round(first_ready['t']-first_ready['turn'],3),
                  round(first_carry['t']-first_carry['turn'],3), 'reversal draw',
                  [round(ends[i]['draw'],3) for i in (3,4)], 'pitch from vertical',
                  round(atan2(hypot(ready[4],ready[6]),ready[5]),3),
                  'forward grip', round(grip(ends[1]),3), flush=True)
            if role=='lancer':
                assert abs(ready[5]) < .15 and grip(ends[1]) < grip(ends[0])-.07
            else:
                assert abs(ready[5]-.324796) < .0001
