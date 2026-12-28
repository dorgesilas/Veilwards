"""Run from repository root. Load the pinned A09 harness and extend only the test page."""
from pathlib import Path
import sys, gzip, json, base64, math
here=Path(__file__).parent
old=here.with_name('P-VIS-03-P02-C09-A09')
sys.path.insert(0,str(old))
import check
from check import sync_playwright, launch, metrics, clocks
original=check.hook
def viewer(browser,tag,fresh=True,extra=''):
    hook=original.replace('id:m.id,root:m.root','''id:m.id,root:m.root,goal:m.goal,heading:m.heading,contact:h.contact?.id,
    requested:p.testWant,clamp:p.bladeOpen,blocked:p.testPeer,ready:h.readyLock?.id,
    held:h.guardTarget?.id,home:m.home,anchor:h.anchored?[h.anchorX,h.anchorZ]:m.off''')
    if fresh:
        a=hook.index(' const drill=')
        b=hook.index('  miniatureStep(dt);',a)
        hook=hook[:a].replace('resetMiniatures(false,true)','resetMiniatures()')+(here/'stations.js').read_text()+hook[b:]
    check.hook=hook
    class Debug:
        def read_text(self):
            data=next(Path('dist').glob('*'+tag+'*html')).read_text()
            # Instrument only the in-memory Chromium page. No HTML is written.
            return (data.replace('if(spear)settleShaft(s,m,p,t,safe);','p.testWant=p.guard;p.testPeer=null;if(spear)settleShaft(s,m,p,t,safe);')
                    .replace('swordPose(p,reach);','swordPose(p,reach);p.testWant=miniKey[3];')
                    .replace('if(!bladeRoom(x,y,u,v,.125))return false;', 'if(!bladeRoom(x,y,u,v,.125)){p.testPeer=peer.slot;return false;}')
                    .replace('v-h.v),.09))return false;', 'v-h.v),.09)){p.testPeer=peer.slot;return false;}')
                    .replace('open=Math.max(0,open-.1);','p.testPeer=peer.slot;open=Math.max(0,open-.1);')
                    .replace('<.158**2)return false;', '<.158**2){p.testPeer=peer.slot;return false;}'))
    return check.page(browser,Debug(),extra)
def trial(p,role,mode,n,clock='40'):
    return json.loads(gzip.decompress(base64.b64decode(p.evaluate('runTrial',[role,mode,n,clocks[clock]]))))
def run(tag,clock):
    out=Path('dist')/tag
    out.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b=launch(pw)
        p=viewer(b,tag)
        for role in ('vanguard','lancer'):
            for mode,n in [('left',490),('right',490),('single',245),('tie',170)]:
                key=f'{clock}-{mode}-{role}'
                digest,rows=trial(p,role,mode,n,clock)
                with gzip.open(out/(key+'.gz'),'wt',compresslevel=1) as f:json.dump([digest,rows],f,separators=(',',':'))
                print(key,[(round(r['t'],2),r.get('target')) for r in rows if r['ledger']],metrics(rows,role=='lancer'),flush=True)
        b.close()
if __name__=='__main__':run(*sys.argv[1:])
