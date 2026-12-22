from pathlib import Path
s=Path('tools/captain_probe.cjs').read_text().replace('../p6c5-delivery/Veilwards_P-VIS-02-P06-C05_Solo.html','../compat-delivery/Veilwards_P-VIS-02-P07-P01-C01_Solo.html').replace('42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f','fcf4263856ff0a3d81c061e3c0d1a1a56e0a343a809c273f73c3a97cb2368bfd')
s=s.replace("['copies','trio','mix']","['mix','soldiers']").replace("i<(kind==='mix'?10:2)","i<9").replace("if(i===6)","if(i===5)").replace("i===6?14","i===5?14")
s=s.replace("i===0||i===1&&kind==='mix'?'warm':i>=6?'motion':kind==='mix'?'combat':kind","i<2||i===5?'warm':i>5?'motion':'combat'")
Path('../parlab/pair.cjs').write_text(s)
from pathlib import Path
s=Path('../parlab/pair.cjs').read_text()
s=s.replace("window.run={load,", """window.run={cpu:(n)=>{
  seed();lab.advance(n);window.fast=true;
  const t=clock();render();const elapsed=clock()-t;
  const cloth=[...bannerCloths].filter(([,b])=>b.frame===bannerFrame).map(([id,{cloth:c}])=>{
   c.updateMatrix();return [id,c.matrix.elements,...c.geometry.attributes.position.array];
  });
  return {elapsed,pieces:window.pieceMs,control:infantryCpu,state:lab.snapshot(),cloth,moving:state.squads.filter(s=>s.moveVelocity>.09).length};
 },load,""")
s=s.replace(" return s;\n}",""" return s.replace(' for(const p of pieces){p.type', ' const pieceStart=clock();for(const p of pieces){p.type')
 .replace(' if(state?.pointControl&&typeof drawPointControlDormantEnemies', ' window.pieceMs=clock()-pieceStart;if(state?.pointControl&&typeof drawPointControlDormantEnemies');
}""")
s=s.replace('  // Further review modes',"""  if(mode==='cpu'){
   for(const kind of ['mix','soldiers']){
    await both('load',kind);
    if(kind==='mix')await both('cmd','fight');
    for(let i=0;i<100;i++){
     if(i===50){await both('cmd','clear');await both('cmd','move')}
     const pair=[];
     for(const j of i%2?[1,0]:[0,1])pair[j]=await pages[j].evaluate(n=>run.cpu(n),i===0||i===50?12:2);
     assert.equal(hash(pair[0].state),hash(pair[1].state));
     assert.deepEqual(pair[0].cloth,pair[1].cloth);
     for(const q of pair){q.state=hash(q.state);q.flags=q.cloth.length;delete q.cloth}
     data.rows.push({kind,i,phase:i%50<10?'warm':i<50?'combat':'motion',pair});
    }
    save();console.log(kind,data.rows.length);
   }
  }""")
Path('../parlab/cpu.cjs').write_text(s)
