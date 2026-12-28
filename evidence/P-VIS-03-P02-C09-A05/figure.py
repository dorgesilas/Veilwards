"""Plot untouched RTS crops and annotations from the sampled slot projections."""
import json,gzip
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
here=Path(__file__).parent
work=Path('dist/a05')
fig,axes=plt.subplots(2,2,figsize=(12,7.7),facecolor='#101c26')
fig.subplots_adjust(top=.85,bottom=.07,left=.03,right=.97,hspace=.28,wspace=.08)
fig.text(.03,.934,'Who swings on the second hit?',color='white',fontsize=21,weight='bold')
fig.text(.03,.89,'M01   /   Default RTS camera   /   320 ms after the cue   /   Gold marks the two armed slots',color='#bfd4df',fontsize=12)
for pair,role,label in zip(axes,['vanguard','lancer'],['Vanguard','Spearman']):
 for ax,mode,name in zip(pair,['direct','close'],['Direct Attack','Move then Attack at 3.40 s']):
  key=role+'-'+mode
  d=json.load(gzip.open(here/(key+'.gz')))
  shot,=d['screens'];row=d['rows'][shot['i']]
  ax.imshow(plt.imread(work/(key+'.png')),interpolation='nearest')
  ax.set_xlim(64,296);ax.set_ylim(161,34);ax.axis('off')
  ax.set_title(f"{label}   ·   {name}   /   {row['t']:.2f} s",color='white',fontsize=12,loc='left')
  for j,(pos,xy) in enumerate(zip(shot['points'],[(179,51),(124,65),(231,65),(116,128),(233,128)])):
   color='#ffcf6c' if j>=3 else '#dbecf7'
   ax.annotate(str(j),pos,xytext=xy,ha='center',va='center',fontsize=11,weight='bold',color='#101c26',
    bbox=dict(boxstyle='circle,pad=.28',fc=color,ec='none'),arrowprops=dict(arrowstyle='-',color=color,lw=1.2,shrinkB=3))
fig.text(.03,.021,'Slot 0 can lower a spear without striking. The close Spearman frame falls just after the reissue. Its cue came at 3.12 s.',color='#bfd4df',fontsize=11)
fig.savefig(here/'slots.png',dpi=125)
