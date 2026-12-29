"""Acquire matched WebGL frames and assemble them with ImageMagick."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,base64,subprocess,json,sys

D=Path('evidence/P-VIS-03-P03-C10')
D.mkdir(exist_ok=True,parents=True)
roles=['vanguard','lancer','archer','healer']
names=['Bran','Kael','Wren','Mira']
stages=['idle','load','contact','recovery','interrupted','motion']
hook=Path(__file__).with_name('view.js').read_text()
images=Path('dist/frames10')
images.mkdir(exist_ok=True)
def acquire(tag):
    src=next(Path('dist').glob('*'+tag+'*html')).read_text()
    marker='scheduleFrame();\n})();'
    assert src.count(marker)==1
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
            args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p=b.new_page(offline=True,viewport=dict(width=640,height=640))
        p.on('pageerror',lambda e:print(e,flush=True))
        p.set_content(src.replace(marker,hook+'\n})();'))
        p.wait_for_function('typeof window.drill==="function"')
        with (D/(tag+'-webgl.jsonl')).open('w') as log:
            for role in roles:
                for stage in stages+['RTS']:
                    for side in ([1] if stage=='RTS' else [-1,1]):
                        size=1280 if stage=='RTS' else 640
                        p.set_viewport_size(dict(width=size,height=size))
                        rec=p.evaluate('a=>drill(...a)',[role,'contact' if stage=='RTS' else stage,side*.78,stage=='RTS'])
                        (images/f'{tag}-{role}-{stage}-{side}.png').write_bytes(base64.b64decode(rec.pop('url').split(',')[1]))
                        print(json.dumps(rec),file=log,flush=True)
                print(tag,role,flush=True)
        b.close()

def sheets():
    for role,name in list(zip(roles,names))+[('RTS','Tactical')]:
        files=[]
        for side in ([1] if role=='RTS' else [-1,1]):
            for tag in ['P03-C09','P03-C10']:
                for stage in (roles if role=='RTS' else stages):
                    r,k=(stage,'RTS') if role=='RTS' else (role,stage)
                    title=names[roles.index(r)] if role=='RTS' else stage.capitalize()
                    if role=='RTS':
                        frame=images/f'{tag}-{r}-{k}-{side}.png'
                        crop=images/('center-'+frame.name)
                        subprocess.run(['convert',frame,'-gravity','center','-crop','410x410+0+0','+repage',crop],check=True)
                    files.extend(['-label',f'{tag[-3:]}   {title}   {("L" if side<0 else "R")}',crop if role=='RTS' else images/f'{tag}-{r}-{k}-{side}.png'])
        subprocess.run(['montage','-background','#10202b','-fill','white','-font','DejaVu-Sans','-pointsize','15',
            *files,'-tile','4x2' if role=='RTS' else '6x4','-geometry','410x410+2+3' if role=='RTS' else '300x300+2+3',
            '-quality','96',D/(name+'.jpg')],check=True)

for tag in sys.argv[1:]:
    if tag=='sheets':sheets()
    else:acquire(tag)
