from pathlib import Path
s=Path('tools/captain_probe.cjs').read_text().replace("if(mode==='photos')","if(mode==='wide')").replace('[-1,...close,-2]','[-1,-2]').replace('p.evaluate(i=>{','p.evaluate(([i,kind])=>{').replace('if(i===-2)lab.camera(9,6.65,6.4);',"lab.camera(9,i===-2?6.65:6.25,kind==='trio'?5.2:9.7);").replace('},i)));','},[i,kind])));')
Path('../p7lab/wide.cjs').write_text(s)
