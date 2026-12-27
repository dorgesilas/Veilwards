from observe import *
def collect(clock):
 folder=Path('dist/sealed')/clock
 folder.mkdir(exist_ok=True,parents=True)
 with browser():
  p,js=lab.open_page(source(7),(640,480),script=seed+replay.script(clock)+extra+probe)
  for key,steps in cases.items():
   enc=js('rng=51;pack(runSteps('+json.dumps(steps)+'))')
   (folder/(key+'C.gz')).write_bytes(base64.b64decode(enc))
   print(clock,key,flush=True)
  p.close()
if __name__=='__main__':
 for c in sys.argv[1:] or clocks:collect(c)
