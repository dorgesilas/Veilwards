"""Replay the first jog with pointer input, independently of the event witnesses."""
from common import *
with browser():
    for touch,size in [(False,(960,640)),(True,(390,844))]:
        page,js=lab.open_page(html,size,touch,script=lab.candidate_probe)
        for role,x in [('vanguard',7),('lancer',10)]:
            rows=json.load(gzip.open(out/f'{role}-jog.json.gz'))
            js(f"chosenRole='{role}';resetMiniatures();checkedFrame()")
            js(f"""$('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
             trainingPlacementArmed=true;trainingSpawnAt({x},8);trainingPlacementArmed=false;
             $('trainingFaction').value='ally';checkedFrame()""")
            elapsed=0
            for dx,n in [(0,65),(1,15),(0,7),(-1,17),(0,14),(1,15)]:
                p=js(f'''(()=>{{
                    const c=project({x+dx},.1,7);
                    for(let d=0;d<40;d++)for(let u=-d;u<=d;u++)for(let v=-d;v<=d;v++){{
                        if(Math.max(Math.abs(u),Math.abs(v))!==d)continue;
                        const p={{x:Math.round(c.x)+u,y:Math.round(c.y)+v}};
                        const a=pickTile(p);
                        if(a?.x==={x+dx}&&a.z===7&&!findEnemy(p))return [p.x,p.y,findEnemy(c)?.id];
                    }}
                }})()''')
                assert p,(x,dx)
                print('ground pick',p,flush=True)
                (page.touchscreen.tap if touch else page.mouse.click)(*p[:2])
                cmd=elapsed+1;elapsed+=n
                res=js(f'tick({n});checkedFrame()')
                assert res['state'][1][-1]==int(x==10)
                r=rows[elapsed]
                item=res['state'][2+int(x==10)]
                assert item[2:5]==r['root'][:3] and item[8]==r['root'][7],(item,r['root'])
                observed=js('Array.from(individualVisuals.get(liveRole(chosenRole).id).members.values(),m=>[m.off.x,m.off.z,m.heading,m.gesture.swing,m.stationSlot])')
                assert observed==[[*m['off'],m['heading'],m['swing'],m['slot']] for m in r['members']]
                print('touch' if touch else 'mouse',role,cmd,cmd*.04,'to',x+dx,7,'sample',elapsed,item[2:5],item[8],observed[1],flush=True)
            js("resetMiniatures();checkedFrame()")
            assert js("miniatureHistory.size===10&&occupationAttacks.size===0&&state.enemies.length===0")
        page.close()
