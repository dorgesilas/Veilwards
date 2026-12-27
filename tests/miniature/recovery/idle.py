from film import *
with browser():
 sheet=Image.new('RGB',(1048,4*214+36),'#132134')
 draw=ImageDraw.Draw(sheet)
 for k,n in enumerate([6,7]):
  page,js=lab.open_page(source(n),(640,480),script=seed+base.script()+film)
  for roleIndex,role in enumerate(['vanguard','lancer']):
   key=role+'-long'
   rows=json.load(gzip.open(Path('dist/sealed/40')/(key+('B' if n==6 else 'C')+'.gz')))
   steps=cases[role+'-rest45']
   for j,frame in enumerate([175,250,500,1000]):
    part=steps[:1]+[(steps[1][0],frame)]
    r=rows[frame]
    root,body,pic=js('still(...'+json.dumps([part,r['root'],5])+')')
    assert root==r['root'] and body==[m['root'] for m in r['members']]
    x=j*262;y=32+(2*roleIndex+k)*214
    sheet.paste(Image.open(io.BytesIO(base64.b64decode(pic))),(x,y))
    draw.text((x+7,y+6),f'C0{n}    {role}')
    draw.text((x+7,7),f'{frame*.04:.0f} s from order')
  page.close()
 sheet.save(dst/'idle.jpg',quality=95,subsampling=0)
