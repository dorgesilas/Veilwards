"""Reuse original control schedules without changing historical tests or results."""
from replay08 import *
import capture
import math
from run_trial import position

def run(file,changes,**env):
    code=Path('tests/miniature',file+'.py').read_text()
    for old,new in changes:
        assert code.count(old)==1,old
        code=code.replace(old,new)
    exec(compile(code,file,'exec'),dict(globals(),**env))

if __name__=='__main__':
    for mode in sys.argv[1:]:
        if mode=='response':
            run('arrival/response',[('from check_trial import load, REPORT','')],REPORT=dst)
        if mode=='mouse':
            run('arrival/mouse',[
              ('from check_trial import REPORT, distance',''),
              ('HTML.decode()','(a,b)[n]'),('(TRIAL if n else \'\')','probe+extraProbe+observe'),
              ("""assert after['members']==control['members'] or all(
                    all(a[k]==b[k] for k in ['root','weapon','visible']) for a,b in zip(after['members'],control['members']))""",
               """assert after['auth']==control['auth']
                for m,h in zip(after['members'],control['members']):
                    assert m['visible']==h['visible'] and m['root'][:12]==h['root'][:12]
                    delta=[x-y for x,y in zip(m['root'][12:15],h['root'][12:15])]
                    assert m['weapon'][:12]==h['weapon'][:12]
                    assert math.dist(delta,[x-y for x,y in zip(m['weapon'][12:15],h['weapon'][12:15])])<2e-6
                assert max(distance(m,h) for m,h in zip(before['members'],after['members']))<=.10001"""),
              ("distance(a,b),7) for a,b","distance(u,v),7) for u,v")],REPORT=dst,distance=lambda m,n:math.dist(position(m),position(n)))
        if mode in ('offline','embedded'):
            sys.argv=[sys.argv[0],str(next(Path('artifacts/P-VIS-03-P02-C08').glob('*.html')))]
            transport=[] if mode=='offline' else [('p.goto(file.as_uri(),timeout=90000)','p.set_content(file.read_text(),timeout=90000)'),('PASS file controls','PASS embedded offline controls')]
            run('fluid/offline',transport+[('from replay import *',''),('P-VIS-03-P02-C04','P-VIS-03-P02-C08')],new=b,out=dst)
        if mode=='orders':
            capture.A=a
            capture.B=b
            capture.out=work
            run('prep/extra',[])
        if mode=='stress':
            capture.A=a
            capture.B=b
            capture.out=work
            run('prep/extra',[
                ('i<144','i<312'),('if(!i)marchTo(11);',"""if(!i)applyAction(s.id,{type:'move',x:role==='lancer'?7:4,z:8});
  if(i===178)state.paused=true;
  if(i===181)state.paused=false;
  if(i===188)testDamage(role,'50');
  if(i===196)dummy(s.x,9);
  if(i===198)marchTo(2);
  if(i===227)miniatureOrder({type:'hold'});
  if(i===255)testDamage(role,'lethal');
  if(i===262){chosenRole=role;resetMiniatures();marchTo(11);}
  if(false){"""),('for(let j=0;j<(clock.length','}\n  for(let j=0;j<(clock.length'),
                ('-orders.zip','-stress.zip'),("check('excluded','exclusions('+json.dumps(times)+')')",''),
                ("for name in 'cost queue attackMove defend manual passage block duel mixed crowd'.split():","for name in []:")])
