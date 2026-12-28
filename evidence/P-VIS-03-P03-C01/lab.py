from pathlib import Path
import sys,json,hashlib
from playwright.sync_api import sync_playwright
here=Path(__file__).parent
def launch(pw):
 return pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
def page(b,ref=False,extra='',rigid=False):
 p=b.new_page(viewport={'width':800,'height':600})
 p.on('pageerror',lambda e:print(e,flush=True))
 src=next(Path('dist').glob('*'+('A10' if ref else 'P03-C01_Archer')+'*html')).read_text()
 if ref:
  src=src.replace('lancer:10};','lancer:10,archer:4};').replace("spawnMiniature('lancer');","spawnMiniature('lancer');if(!legacy)spawnMiniature('archer');").replace('  submitMiniature(s,i,individual','  if(s.type!=="archer")submitMiniature(s,i,individual')
  src=src.replace('>Spearman</button>', '>Spearman</button><button>Archer</button>').replace('controls[11]', 'controls[12]')
 if rigid:src=src.replace('const bend=p.pull','const bend=0')
 hook=(here/'lab.js').read_text()+extra
 p.route('**/*',lambda r:r.fulfill(body=src.replace('scheduleFrame();\n})();',hook+'\n})();'),content_type='text/html') if r.request.url=='http://localhost/' else r.abort())
 p.goto('http://localhost/')
 p.wait_for_function("typeof boot==='function'",timeout=12000)
 return p
if __name__=='__main__':
 with sync_playwright() as pw:
  p=page(launch(pw),True)
  print(p.evaluate("run","""(()=>{boot();attackDummy(state.enemies[0]);let a=[],arrows=new Set(),draw=0;for(let i=0;i<300;i++){tick(.04);let g=individualVisuals.get(unit.id);for(let m of g.members.values()){if(m.arrow)arrows.add(m.arrow);draw=Math.max(draw,m.gesture.draw)}let c=occupationAttacks.get(unit.id)?.main;if(c&&c.at===state.time)a.push([c.at,c.kind,c.interval]);}return [unit.range,unit.soldiers,a,arrows.size,draw,!!individualVisuals.get(unit.id).banner]})()"""))
