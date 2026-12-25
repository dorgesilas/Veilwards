"""Run from root. Reuse the source benchmark but alternate the two pages per workload."""
import sys
from pathlib import Path
sys.path.insert(0,'tests/miniature/organic')
source=Path('tests/miniature/organic/performance.py').read_text()
exec(source.split('with sync_playwright() as pw:')[0])
with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pages={name:lab.open_page(html,(640,360),script=instrument) for name,html in [('after',current()),('before',old)]}
    for page,js in pages.values():
        js("bench(10,'',10,'')")
    for n in [5,10]:
        for i,(name,params) in enumerate(jobs.items()):
            key=f'{n}-{name}'
            pair=data[key]={}
            for build in list(pages)[::1 if (i+n)%2 else -1]:
                page,js=pages[build]
                page.bring_to_front()
                rows=js('bench(...'+json.dumps([n,*params])+')')
                pair[build]=rows
                print(key,build,'medians',*[round(statistics.median(col),3) for col in list(zip(*rows))[:5]],flush=True)
            assert [r[3:5]+r[6:] for r in pair['before']]==[r[3:5]+r[6:] for r in pair['after']]
    assert not lab.errors,lab.errors
    lab.browser.close()
(OUT/'repeat.json').write_text(json.dumps(data,indent=1))
