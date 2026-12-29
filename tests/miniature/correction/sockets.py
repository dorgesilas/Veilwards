"""C08 performance assertions, querying the current two on-shaft sockets."""
from pathlib import Path
s = Path('tests/miniature/captains/performance.js').read_text()
old = '''  seam(hand,pt(miniSleeves,spear?-3:-1,1));
  if(spear)seam(pt(batch,-1,.145),pt(miniSleeves,-1,1));'''
new = '''  const socketOffset=-.58*Math.max(0,.086+(p.handZ-.086)*p.open-.090);
  seam(spear?pt(batch,-1,socketOffset):hand,pt(miniSleeves,spear?-3:-1,1));
  if(spear)seam(pt(batch,-1,socketOffset+.060),pt(miniSleeves,-1,1));'''
assert s.count(old)==1
Path('dist/sockets.js').write_text(s.replace(old,new))
