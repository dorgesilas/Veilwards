import json
import matplotlib.pyplot as plt
from matplotlib.ticker import MultipleLocator
r=json.load(open('motion/stability.json'))['frames'][:54]
t=[i/12 for i in range(len(r))]
ink='#162f40'
plt.rcParams.update({'font.size':12,'text.color':ink,'xtick.color':ink,'ytick.color':ink,'axes.labelcolor':ink,'axes.spines.top':False,'axes.spines.right':False,'axes.spines.left':False,'axes.spines.bottom':False})
fig,axes=plt.subplots(2,1,figsize=(11,5.8),sharex=True)
fig.subplots_adjust(top=.78,bottom=.14,left=.113,right=.96,hspace=.42)
fig.text(.06,.913,'Vanguard lateral position throughout a live march',fontsize=20,weight='bold')
fig.text(.06,.845,'114% scale    /    Soldier-local X in world units    /    12 matched samples per second',fontsize=12)
for ax,key,label in zip(axes,['tip','grip'],['Blade tip','Grip']):
 ax.grid(axis='y',color='#d7e2ea',lw=.8)
 ax.axvspan(10/12,39/12,color='#f1f5f8',zorder=-1)
 for variant,col,name in [('before','#b34f20','C02'),('after','#007e7b','C03')]:
  a=[s[variant][key][0] for s in r]
  ax.plot(t,a,color=col,label=name,lw=2.8,zorder=3)
 ax.set_xlim(0,t[-1])
 ax.set_title(label,loc='left',weight='bold',fontsize=12)
 ax.margins(y=.21)
 ax.tick_params(axis='both',length=0,pad=7)
 ax.yaxis.set_major_locator(MultipleLocator(.05 if key=='tip' else .01))
axes[0].legend(frameon=False,ncol=2,bbox_to_anchor=(1.0,1.37),loc='upper right')
axes[1].set_xlabel('Elapsed seconds',labelpad=9)
fig.savefig('../steady-delivery/views/trace.png',dpi=135)
