"""Check a target appearing via actual playground controls, without injected enemies."""
from run_trial import HTML, base, browser, lab, seed, TRIAL
from check_trial import REPORT, distance
import json
with browser():
    result=[]
    for role,x in [('vanguard',9),('lancer',8)]:
        for n in range(2):
            page,js=lab.open_page(HTML.decode(),(800,600),script=seed+base.script()+(TRIAL if n else '')+"""
function advance(n){
 let r;
 for(let i=0;i<n;i++) {miniatureStep(.04);r=trace('')}
 return r;
}
""")
            js("rng=51;resetMiniatures();Object.assign(cameraRig,{span:16.6,yaw:.15});render()")
            page.get_by_role('button',name='Vanguard' if role=='vanguard' else 'Spearman',exact=True).last.click()
            pos=js(f'project({x},terrain({x},7)+.025,7)')
            page.mouse.click(pos['x'],pos['y'])
            before=js('advance(210)')
            assert before['root'][:2]==[x,7],before['root']
            page.get_by_role('button',name='Targets',exact=True).last.click()
            after=js('advance(1)')
            assert after['target'] is not None
            if n:
                assert after['members']==control['members'] or all(
                    all(a[k]==b[k] for k in ['root','weapon','visible']) for a,b in zip(after['members'],control['members']))
            else:control=after
            result.append(dict(role=role,trial=n,destination=[x,7],target=after['target'],
                steps=[round(distance(a,b),7) for a,b in zip(before['members'],after['members'])]))
            print(result[-1],flush=True)
            page.close()
    (REPORT/'mouse.json').write_text(json.dumps(result,indent=2)+'\n')
