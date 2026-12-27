"""Opt in only the dedicated Training comparison HTML."""
from pathlib import Path
import argparse
import hashlib
from build_miniature_momentum import LAB, ROOT, momentum, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C06_Staggered_Turning_Preparation_Solo.html'


def preparation(three):
    html = momentum(three).decode()
    html = one_replace(html, '"buildId":"P-VIS-03-P02-C05"', '"buildId":"P-VIS-03-P02-C06"')
    html = one_replace(html, 'P-VIS-03-P02-C05 · Mid-Weight Momentum',
                       'P-VIS-03-P02-C06 · Staggered Turning Preparation')
    hook = 'function sampleMiniature('
    html = one_replace(html, hook, (LAB/'preparation/pivot.part').read_text() + '\n' + hook)
    hook = "if(dt&&s.type==='vanguard')fluidBlades(group);"
    html = one_replace(html, hook, hook + '''
   if(dt&&momentumEligible(s))observePlant(s,group,t,dt,dx,dz,slotsChanged);''')
    hook = 'p.t=t;p.aim=aim;p.swing=swing;p.ready=memberReady;'
    html = one_replace(html, hook, hook + '''
 if(momentumEligible(s))turningStep(s,m,p,t,dt);''')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = preparation(parser.parse_args().three)
    dest = ROOT/'dist'/NAME
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(data)
    print(dest, len(data), hashlib.sha256(data).hexdigest())
