from pathlib import Path
s=Path('tools/arrival.cjs').read_text()
s=s.replace('if(photos&&i>=photos[0])','if(photos&&i>=photos[0]&&(i%2===0||i>=117&&i<=127))').replace("photos?{rts:123,over:123}","photos?{rts:144}").replace("photos?[118,kind==='over']","photos?[104,kind==='over']").replace("(118+rows.length)","Array.from({length:41},(_,x)=>104+x).filter(x=>x%2===0||x>=117&&x<=127)[rows.length]")
s=s.replace("if(scenario==='lineup'){","if(photos||wide){").replace('assert.deepEqual(errors,[]);return;', 'assert.deepEqual(errors,[]);if(wide)return;').replace('{width:920,height:480}', '{width:850,height:460}')
s=s.replace('const r=run.sample(n);','const r=run.sample(n);').replace("if(!d||!d.parts)return null;","if(!d||!d.parts)return null;")
Path('../parlab/films.cjs').write_text(s)
