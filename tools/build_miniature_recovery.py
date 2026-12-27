"""Opt-in Training Solo C07. No changes to the C06 builder."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_preparation import LAB, ROOT, preparation, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C07_Soft_Formation_Recovery_Solo.html'


def recovery(three):
    html = preparation(three).decode()
    html = one_replace(html, '"buildId":"P-VIS-03-P02-C06"', '"buildId":"P-VIS-03-P02-C07"')
    html = one_replace(html, 'P-VIS-03-P02-C06 · Staggered Turning Preparation',
                       'P-VIS-03-P02-C07 · Soft Formation Recovery')
    hook = 'function sampleMiniature('
    html = one_replace(html, hook, (LAB/'recovery/settle.part').read_text() + '\n' + hook)
    hook = 'if(dt&&momentumEligible(s))observePlant(s,group,t,dt,dx,dz,slotsChanged);'
    html = one_replace(html, hook, '''if(dt&&momentumEligible(s)){
    observePlant(s,group,t,dt,dx,dz,slotsChanged);
    observeArrival(s,group,t,arrived,arrivalStep2,slotsChanged);
   }''')
    hook = 'if(momentumEligible(s))turningStep(s,m,p,t,dt);'
    html = one_replace(html, hook, '''if(momentumEligible(s)){
  turningStep(s,m,p,t,dt);
  settleMiniature(s,individualVisuals.get(s.id),m,p,t,dt);
 }''')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = recovery(parser.parse_args().three)
    dest = ROOT/'dist'/NAME
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(data)
    print(dest, len(data), hashlib.sha256(data).hexdigest())
