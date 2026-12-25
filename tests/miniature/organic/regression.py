"""Execute the prior browser suite unchanged except for the candidate and output paths."""
from pathlib import Path
src=Path('tests/miniature/parity/review.py').read_text()
for a,b in [('evidence/P-VIS-03-P02-C02','evidence/P-VIS-03-P02-C03'),('*Animation_Parity*','*Organic_Formation*')]:
    assert src.count(a)==1
    src=src.replace(a,b)
exec(compile(src,'C03-review','exec'))
