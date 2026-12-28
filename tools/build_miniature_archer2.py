"""C02 Training Solo. Restrict all new movement to Archer Alpha."""
from build_miniature_archer import LAB, build, one_replace, archer

NAME='Veilwards_P-VIS-03-P03-C02_Archer_Solo.html'

def corrected(three):
    html=archer(three).decode()
    def change(old,new):
        nonlocal html
        html=one_replace(html,old,new)

    change('"buildId":"P-VIS-03-P03-C01"', '"buildId":"P-VIS-03-P03-C02"')
    change('P03 C01 · Archer','P03 C02 · Archer')
    # Shorten the four links around the grip without changing their sections.
    for length in ('.139','.129'):
        for trig in ('sin','cos'):
            change(length+'*Math.'+trig+'('+('inner' if length=='.139' else 'outer')+')',
                   '.75*'+length+'*Math.'+trig+'('+('inner' if length=='.139' else 'outer')+')')
    change('z-.064-.148*p.pull','z-.048-.111*p.pull')
    change('function prepareBows(', (LAB/'archer2/footing.part').read_text()+'function prepareBows(')
    change('  if(travelling&&!organic){','''  if(bowAlpha(s)){
   bowMarch(s,group,t,dt,dx,dz,heading,turning,enemyCells);
  }else if(travelling&&!organic){''')
    change('  }else if(!travelling)for(const m of group.members.values()){',
           '  }else if(!travelling&&!bowAlpha(s))for(const m of group.members.values()){')
    return html.encode()

if __name__=='__main__':
    build(corrected,NAME)
