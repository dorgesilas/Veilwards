from pathlib import Path
import re,json

def failures(path):
    log=Path(path).read_text().split('✖ failing tests:')[-1]
    cases={}
    for block in log.split('test at tests/')[1:]:
        title=block.splitlines()[1].rsplit(' (',1)[0]
        lines=re.findall(r'^(?:  page\..*|    actual:.*|    expected:.*|.*waiting for locator.*visible.*|      at (?:TestContext|assertMatched).*)$',block,re.M)
        cases[title]=[re.sub(r'.*/tests/', '',line.strip()) for line in lines if 'log: [' not in line]
    return cases

base=failures('C02-legacy.txt')
assert len(base)==8
assert base==failures('C03-legacy.txt')
assert base==failures('original-C03.txt')
print(json.dumps(base,indent=2,ensure_ascii=False))
