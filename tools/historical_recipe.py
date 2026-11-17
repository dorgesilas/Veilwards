"""Execute exact historical renderers in isolated original dependency contexts."""
import json
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path
from m1_core import ROOT, canonical, load, require, sha


def preserved_context(profile):
    c = load(ROOT / 'compat/promotion_recipe_context.json')
    if profile['id'] not in c['profiles']:
        return None
    encoded = (json.dumps(profile, indent=2, sort_keys=True)+'\n').encode()
    require(sha(encoded) == c['profiles'][profile['id']], 'E_RECIPE_PROFILE', profile['id'])
    folder = ROOT / 'compat/contexts' / c['recipe_id']
    actual = {p.relative_to(folder).as_posix(): sha(p.read_bytes()) for p in folder.rglob('*') if p.is_file()}
    require(not any(p.is_symlink() for p in folder.rglob('*')) and actual == c['context_files'],
            'E_RECIPE_HASH', 'historical dependency context changed')
    require(all(actual.get(n) == h for n,h in c['recipe_files'].items()) and
            sha(canonical(c['recipe_files'])) == c['recipe_id'], 'E_RECIPE_HASH', 'historical recipe identity')
    return c['recipe_id'], folder


def render_isolated(folder, key, profile, source, staged):
    # -I ignores PYTHONPATH/user site. Only original tools are added to sys.path.
    runner = '''import sys,json,zipfile
from pathlib import Path
sys.path.insert(0,sys.argv[1])
import m1_core
r=json.loads(Path(sys.argv[2]).read_text())
data=m1_core.render(r['key'],r['profile'],Path(r['source']),staged=r['staged'])
with zipfile.ZipFile(sys.argv[3],'w') as z:
 for name,content in data.items():z.writestr(name,content)
'''
    with tempfile.TemporaryDirectory(prefix='veilwards-historical-render-') as temp:
        top=Path(temp); context=top/'context'
        shutil.copytree(folder,context)
        request=top/'request.json'; output=top/'render.zip'
        request.write_text(json.dumps({'key':key,'profile':profile,'source':str(source.resolve()),'staged':staged}))
        p=subprocess.run([sys.executable,'-I','-B','-c',runner,str(context/'tools'),str(request),str(output)],
                         cwd=context,capture_output=True,text=True,timeout=120)
        require(p.returncode == 0, 'E_HISTORICAL_RENDER', p.stderr[-3000:])
        with zipfile.ZipFile(output) as z:
            return {n:z.read(n) for n in z.namelist()}
