"""Diagnostic only. Print the exact original 10 ms timing boundaries."""
from replay import *
import poses
script=poses.SCRIPT.replace('band.push({d,', '''const h=miniatureHistory.get(s.id*8+m.id);
  band.push({d,requested:h.requestDraw,until:h.crowdedUntil,blocked:m.preparedBlocked,hold:h.shaftHold,''')
with sync_playwright() as pw:
    browser=launch(pw)
    for tag in ['A09','A10']:
        p=check.page(browser,next(Path('dist').glob('*'+tag+'*html')),script)
        for role in ['vanguard','lancer']:
            bands=p.evaluate('prepareBands',role)
            ready=next(r for r in bands[1] if r['draw']==1)
            carry=next(r for r in bands[5] if r['draw']==0)
            print(tag,role,'entry',ready['t']-ready['turn'],'exit',carry['t']-carry['turn'],'pitch cosine',ready['weapon'][5],'grip',poses.grip(ready),'ends',[r[-1]['draw'] for r in bands])
            if role=='lancer':
                for r in bands[1][::5]:
                    print({k:round(v,5) if type(v) is float else v for k,v in r.items() if k not in ['root','weapon']})
        p.close()
