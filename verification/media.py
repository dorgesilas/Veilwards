from pathlib import Path
import subprocess as sp,os,json
os.environ['XDG_CACHE_HOME']=str(Path('../cache').resolve())
d=Path('../steady-delivery')
data=json.load(open('motion/stability.json'))
rows=data['frames']
start=next(f['index'] for f in rows if 0<f['after']['gait']<1)
print('onset',start)
font='DejaVu-Sans'
def label(txt,w,h,sz,color):
 return ['(','-background','#10232e','-font',font,'-fill',color,'-pointsize',str(sz),'-gravity','center','-size',f'{w}x{h}','label:'+txt,')']
cmd=['convert','-background','#10232e']
for v,title,color in [('before','P02 C02    /    Reviewed carry','#ffe3be'),('after','P02 C03    /    Stable front rest','#7ae6d9')]:
 cmd+=label(title,1225,62,28,color)+['(']
 for i,name in [('005','Idle'),(start,'Starting'),('023','March'),('052','Stopped')]:
  cmd+=['(','(','motion/'+v+i+'.png','-gravity','northwest','-crop','302x278+86+34','+repage',')']+label(name,302,43,21,'#e9f4ff')+['-append',')']
 cmd+=['+smush','5',')']
sp.run(cmd+['-append','-bordercolor','#10232e','-border','12x6',str(d/'Vanguard-P02-C03.png')],check=True)
sp.run(['convert',str(d/'Vanguard-P02-C03.png'),'-resize','820x','sheet.jpg'],check=True)
