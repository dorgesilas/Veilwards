"""Stage the pinned A07 fixtures and run the scoped A08 comparison."""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

DIST = Path('dist')
HARNESS = DIST/'a08-harness'
A07_REPORT = 'b136e75249eedac301de33f6c6aac45da649fe15'
REFERENCES = {
    '088702a769d30298ce3e6ae09c0c484bd36a724e':
        'P-VIS-03-P02-C09-A07/Veilwards_P-VIS-03-P02-C09-A07_Melee_Presentation_Recovery_Solo.html',
    '54252f1715188278785e08860c76366df0ff9d88':
        'P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html',
}


def pinned(path):
    return subprocess.check_output(
        ['git', 'show', f'{A07_REPORT}:evidence/P-VIS-03-P02-C09-A07/{path}'], text=True
    )


def replace(text, before, after):
    assert text.count(before) == 1, before
    return text.replace(before, after, 1)


def stage():
    HARNESS.mkdir(exist_ok=True, parents=True)
    for revision, path in REFERENCES.items():
        (DIST/Path(path).name).write_bytes(
            subprocess.check_output(['git', 'show', f'{revision}:artifacts/{path}'])
        )

    check = pinned('check.py').replace('A=next', 'M01=next').replace('sha256(A.read_bytes())', 'sha256(M01.read_bytes())')
    check = replace(check, 'def launch(pw):', '''A=next(Path('dist').glob('*A07*html'))
assert hashlib.sha256(A.read_bytes()).hexdigest()=='95120d41332a8e64ac32e679047e65935dafed3e263d6bb323214d1570deec17'
def launch(pw):''')
    check = check.replace("tag in ('CP2','A07')", "tag in ('CP2','A07','A08')")
    check = replace(check, "next(Path('dist').glob('*Adaptive*html'))", 'M01')
    check = replace(check, "json.dumps(pair[:2]", "json.dumps(pair")
    (HARNESS/'check.py').write_text(check)

    watch = pinned('watch.js')
    watch = replace(watch, 'Math.random=', '''let cueAllocation;
if(typeof cueMemberReason==='function'){
 const assign=assignResponses;
 assignResponses=(s,g,cue,t,cells)=>{
  const fresh=cue&&g.responseSeen!==cue&&g.consumed===cue;
  if(fresh){
   const e=cue.target,radius=s.type==='lancer'?3:2;
   cueAllocation={unit:s.id,t:cue.at,slots:Array.from(g.members.values(),m=>({
    id:m.slot,nearby:cueMemberDistance2(s,m,e)<=radius*radius,
    reason:validResponseTarget(e,cells)?cueMemberReason(s,g,m,e):'invalid',
   }))};
  }
  assign(s,g,cue,t,cells);
  if(fresh)for(const slot of cueAllocation.slots){
   const m=g.members.get(slot.id);
   slot.reserved=m.response===cue;
   slot.exclusion=m.choice;
  }
 };
}
Math.random=''')
    watch = replace(watch, 'rng=51;chosenRole=role;', 'rng=51;cueAllocation=null;chosenRole=role;')
    watch = replace(watch, 'reason:h.choice,delay:', '''preparedBlocked:h.preparedBlocked,
    interruptedDraw:!!h.responseStart&&p.guard>0&&p.guard<.999,
    reason:h.choice,delay:''')
    watch = replace(watch, 'enemies:state.enemies.map',
                    "allocation:cueAllocation?.unit===s.id&&cueAllocation.t===r.t?cueAllocation:null,\n   enemies:state.enemies.map")
    (HARNESS/'watch.js').write_text(watch)

    film = replace(pinned('film.py'), "'A    M01'", "'A    A07'")
    (HARNESS/'film.py').write_text(film)
    (HARNESS/'cost.py').write_text(pinned('cost.py'))
    (HARNESS/'smoke.py').write_text(replace(pinned('smoke.py'), '*A07*html', '*A08*html'))
    shutil.copy(Path(__file__).with_name('poses.py'), HARNESS/'poses.py')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('check', choices=['stage', 'check', 'film', 'cost', 'smoke', 'poses'])
    parser.add_argument('film_id', nargs='?', choices=['1', '2', '3'])
    args = parser.parse_args()
    stage()
    if args.check != 'stage':
        cmd = [sys.executable, '-B', str(HARNESS/(args.check+'.py')), 'A08']
        if args.film_id:
            cmd.append(args.film_id)
        subprocess.run(cmd, check=True)
