from pathlib import Path
s=Path('tools/arrival.cjs').read_text().replace('window.setup=k=>{','window.setup=k=>{window.detail=true;')
s=s.replace('width:560,height:330','width:1110,height:560')
s=s.replace("for(const zoom of ['field','wren'])","for(const zoom of (k==='defaults'||k==='reference'?['field']:['wren']))").replace("zoom==='wren'?1.8:k==='reference'?14:9.7","zoom==='wren'?1.65:k==='reference'?14.5:9.4")
s=s.replace("if(k==='demo'||k==='battle')","if(active&&(k==='demo'||k==='battle'))")
s=s.replace("for(const k of ['defaults','reference','archer','battle'])","for(const k of (tag==='c05'?['defaults','reference','archer']:['defaults','reference','archer','battle']))")
s=s.replace("zoom==='field'?(k==='battle'?20:2):0","k==='battle'?20:2")
Path('../compat/wide.cjs').write_text(s)
