"""Contact, step and target diagnostics for the two pinned Solo builds."""
import json,gzip,math
for build in ['before','after']:
    d=json.load(gzip.open(build+'.json.gz'))
    for k,rs in d.items():
        if not k.endswith(('quarter','oblique','right','late','reverse','pass','repeat','ridge','early')) and k not in ['kill','switch','near','choke']:continue
        print(build,k,'commands', [i for i,r in enumerate(rs) if r['cmd']], 'remaps',[i for i,r in enumerate(rs) if r['remaps']])
        print('target changes',[(i,r['target']) for i,r in enumerate(rs) if r['target']!=rs[i-1]['target']],'peak heights',max(r['flag'][1] for r in rs),'arrival',[i for i,r in enumerate(rs) if rs[i-1]['travel'] and not r['travel']])
        if k.endswith(('quarter','oblique','right','late','reverse')):
            i=next(i for i,r in enumerate(rs) if i>1 and r['cmd'])
            print('translation onsets above .002 relative to moving center', [next((q for q in range(i,i+30) if math.dist(rs[q]['members'][j]['off'],rs[i-1]['members'][j]['off'])>.002),None) for j in range(5)])
        if k.endswith('late'):
            i=89 if k.startswith('vanguard') else 78
            for q in [i,i+8,i+12,i+20,i+32]:
                r=rs[q]
                print('tick',q,'xz',r['root'][:2],'v',round(r['root'][6],3),'id slot x z yaw ready swing speed')
                for m in r['members']:
                    print(m['id'],m['slot'],*[round(a,3) for a in [*m['root'][12:15:2],m['heading'],m['visible'][5],m['swing'],m['phaseSpeed']]])
    for k in ['vanguard-early','lancer-early']:
        seq=d[k]
        print(k,'during departure',[(i,[m['id'] for m in r['members'] if m['committed']]) for i,r in enumerate(seq) if any(m['committed'] for m in r['members'])])
    if build=='after':
        for i in [94,95,96]:
            ws=[r['members'][0]['weapon'] for r in d['vanguard-late'][i-1:i+2]]
            def dot(k):
                return sum(ws[1][k+j]*(ws[2][12+j]-ws[0][12+j]+.306*(ws[2][4+j]-ws[0][4+j])) for j in range(3))
            print('world edge',i,abs(dot(0))/math.hypot(dot(0),dot(8)))
