"""Opt-in C08 Training Solo. Build directly from C06 preparation."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_preparation import LAB, ROOT, preparation, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C08_Comfortable_Imperfect_Arrival_Solo.html'


def arrival(three):
    html = preparation(three).decode()
    html = one_replace(html, '"buildId":"P-VIS-03-P02-C06"', '"buildId":"P-VIS-03-P02-C08"')
    html = one_replace(html, 'P-VIS-03-P02-C06 · Staggered Turning Preparation',
                       'P-VIS-03-P02-C08 · Comfortable Imperfect Arrival')
    hook = 'function sampleMiniature('
    html = one_replace(html, hook, (LAB/'arrival/stand.part').read_text() + '\n' + hook)
    hook = 'const restore=organic&&fluidRest(group,t,moving,target,dx,dz);'
    html = one_replace(html, hook, hook + '''
  if(restore&&dt&&!slotsChanged&&!formationChanged&&momentumEligible(s))
   keepFormation(s,group,t);''')
    hook = 'if(dt&&momentumEligible(s))observePlant(s,group,t,dt,dx,dz,slotsChanged);'
    html = one_replace(html, hook, hook + '''
   if(dt&&group.anchored&&momentumEligible(s))walkAnchors(s,group,dt,dx,dz);''')
    hook = 'if(momentumEligible(s))turningStep(s,m,p,t,dt);'
    html = one_replace(html, hook, hook + '''
 if(m.anchored&&momentumEligible(s))placeAnchor(s,m,p);''')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = arrival(parser.parse_args().three)
    dest = ROOT/'dist'/NAME
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(data)
    print(dest, len(data), hashlib.sha256(data).hexdigest())
