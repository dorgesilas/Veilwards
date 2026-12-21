from pathlib import Path
s=Path('tools/captain_probe.cjs').read_text()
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
Path('../p7lab/cpu.cjs').write_text(s)
