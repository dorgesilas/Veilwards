"""Crop actual 1:1 rendered frames. Row labels include simulation ticks and time."""
from run import lab,old,current,OUT,sync_playwright,cases,script
import subprocess,tempfile,json,sys
from pathlib import Path

shots={
 'vanguard-late':('Retreat t69 / hit t89',7,6.8,[68,88,89,92,95,97,101,104,111,123]),
 'lancer-late':('Retreat t60 / hit t78',10,6.8,[59,77,78,81,84,86,90,94,100,113]),
 'lancer-pass':('Pass t1 / hit t84',10.35,8.45,[71,78,84,87,90,92,96,99,103,109]),
 'vanguard-reverse':('Reverse t39',7,6.4,[38,39,41,43,45,47,49,51,54,60]),
 'lancer-quarter':('Turn left t101',9.8,7,[100,101,102,103,104,105,107,109,112,118]),
 'vanguard-oblique':('Reissue t31,37,43',7,6,[30,32,35,37,40,43,46,49,53,57])}
def capture(html,version,folder):
    page,js=lab.open_page(html,(960,720),script=script())
    for key,(title,x,z,ticks) in shots.items():
        if sys.argv[1:] and key not in sys.argv[1:]:continue
        for kind,span,w,h in [('RTS',16.6,214,190),('detail',4.8,406,356)]:
            frames=[]
            for tick in ticks:
                left=tick+1
                steps=[]
                for cmd,n in cases[key]:
                    steps.append([cmd,min(left,n)])
                    left-=n
                    if left<=0:break
                js('runSteps('+json.dumps(steps)+');Object.assign(cameraRig,'+json.dumps(dict(x=x-9,z=z-6.82,yaw=-.87,span=span))+');render()')
                path=str(folder/f'{version}-{key}-{kind}-{tick}.png')
                page.screenshot(path=path,clip=dict(x=480-w//2,y=360-h//2,width=w,height=h))
                frames+=['-label',f'{version}    {tick}    {tick*.04:.2f}s',path]
            row=str(folder/f'{version}-{key}-{kind}.png')
            subprocess.run(['montage','-background','#192331','-fill','white','-font','DejaVu-Sans','-pointsize','15',*frames,'-tile','10x1','-geometry','+2+5',row],check=True)
            if version=='C03':
                subprocess.run(['montage','-background','#192331','-fill','white','-font','DejaVu-Sans','-pointsize','21','-title',f'{key}   /   {title}   /   {kind}   /   tick = 40 ms',str(folder/f'C02-{key}-{kind}.png'),row,'-tile','1x2','-geometry','+2+3',str(OUT/f'{key}-{kind}.png')],check=True)
            print(version,key,kind,flush=True)
    page.close()
with sync_playwright() as pw,tempfile.TemporaryDirectory() as temp:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for version,html in [('C02',old),('C03',current())]:
        capture(html,version,Path(temp))
    assert not lab.errors,lab.errors
    lab.browser.close()
