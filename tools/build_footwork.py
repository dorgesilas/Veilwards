"""Isolated P04-C04 viewer. Preserve the C03 action and station planners."""
from build_compact_poses import compact, build, LAB, one_replace

NAME = 'Veilwards_P-VIS-03-P04-C04_Cinematic_Footwork_Solo.html'


def footwork(html):
    def insert(marker, code):
        nonlocal html
        html = one_replace(html, marker, code + marker)

    insert('const interruptedAt=new WeakMap();', (LAB/'footwork/station.part').read_text())
    insert('  if(steadyWarband)group.warbandRecovery=warbandRecovering;',
           '  combatFootwork(s,group,t,dt,dx,dz,moving,formationChanged||slotsChanged,enemyCells);\n')
    insert('  if(accepted&&action.type!==\'attack\')interruptedAt.set(unit,state.time);',
           '  if(accepted)observeFootOrder(unit,action);\n')
    insert(' if(bowFlights.length===flightPool.length){\n  let n=0;', ' b.released=b.shot;\n')
    # Pass the chosen station into the original stride/ground path once.
    insert(' const dt=Math.max(0,t-p.t),dx=gx-p.gx,dz=gz-p.gz;',
           ' if(m.foot?.placed){gx=s.x+m.foot.x;gz=s.z+m.foot.z}\n')
    html = one_replace(html, 'if(m.anchored&&(m.support||', 'if(!m.foot?.placed&&m.anchored&&(m.support||')
    for axis in 'XZ':
        html = html.replace(f'(peer.anchored?peer.anchor{axis}:peer.off.{axis.lower()})', f'foot{axis}(peer)')
        html = one_replace(html, f'target.{axis.lower()}-s.{axis.lower()}-(m.anchored?m.anchor{axis}:m.off.{axis.lower()})',
                           f'target.{axis.lower()}-s.{axis.lower()}-foot{axis}(m)')
    html = one_replace(html, 'if(!m.support&&!bow&&!beat)aim=strikeBearing(s,m,target);',
                       '''if(!m.support&&!bow&&!beat)aim=m.foot?.placed?
    aim+(s.type==='lancer'?.028:-.30)+(m.cueAngle||0):strikeBearing(s,m,target);''')
    return html


def cinematic(three):
    html = footwork(compact(three).decode())
    html = one_replace(html, 'P04 C03 · Compact captain poses', 'P04 C04 · Cinematic footwork')
    return one_replace(html, '"buildId":"P-VIS-03-P04-C03"', '"buildId":"P-VIS-03-P04-C04"').encode()


if __name__ == '__main__':
    build(cinematic, NAME)
