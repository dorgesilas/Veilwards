"""Opt-in Training Solo frontage trial on the MOV-02 C08 chain."""
import argparse
import hashlib
from pathlib import Path

from build_miniature_arrival import LAB, ROOT, arrival, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C09_A01_Adaptive_Visual_Fighters_Solo.html'


def frontage(three):
    html = arrival(three).decode()
    html = one_replace(html, '"buildId":"MOV-02-C08"', '"buildId":"P-VIS-03-P02-C09-A01"')
    html = one_replace(html, 'MOV-02 · Continuous Arrival (C08 playtest)',
                       'P-VIS-03-P02-C09-A01 · Adaptive Visual Fighters')
    hook = ' if(profile===occupationProfiles.healer){dx*=.45;dz*=.45;}'
    html = one_replace(html, hook, (LAB/'frontage/support.part').read_text() + hook)
    # A retained standing point is the visible origin until walkAnchors releases it.
    html = one_replace(html, '   const x=target.x-s.x-m.off.x,z=target.z-s.z-m.off.z;',
                       '''   const retained=fresh&&m.anchored&&s.regimentHalf===0&&momentumEligible(s);
   const x=target.x-s.x-(retained?m.anchorX:m.off.x);
   const z=target.z-s.z-(retained?m.anchorZ:m.off.z);''')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = frontage(parser.parse_args().three)
    dest = ROOT/'dist'/NAME
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(data)
    print(dest, len(data), hashlib.sha256(data).hexdigest())
