"""Assemble the isolated VIS-18 correction using P02's unchanged lab."""
import argparse
import hashlib
from pathlib import Path

from build_miniature import LAB, ROOT, miniature, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C01_Slim_Miniatures_Solo.html'


def slim(three):
    html = miniature(three).decode()
    for part in ('model.part', 'motion.part'):
        html = one_replace(html, (LAB / part).read_text(), (LAB / 'slim' / part).read_text())
    html = one_replace(html, '"buildId":"P-VIS-03-P02"', '"buildId":"P-VIS-03-P02-C01"')
    return one_replace(html, 'P-VIS-03-P02 · Miniature Anatomy',
                       'P-VIS-03-P02-C01 · Slim Miniatures').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = slim(parser.parse_args().three)
    output = ROOT / 'dist' / NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
