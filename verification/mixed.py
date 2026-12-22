from pathlib import Path
s=Path('tools/captain_probe.cjs').read_text()
s=s.replace("spawn('regiment:knight',6,5);spawn('regiment:lancer',10,5)","spawn('regiment:vanguard',5,3);spawn('regiment:lancer',9,3);spawn('regiment:archer',13,3)")
s=s.replace("['check','quick','parity']","['check','quick','parity','mixed']")
s=s.replace("  if(mode==='parity'){","""  if(mode==='mixed'){
   const compare=m=>m.filter(d=>d.archetype==='regiment').map(d=>[d.squadId,d.slot,d.type,d.heading,d.motion,d.parts.map(x=>[x.hash,x.matrix]),d.props]);
   for(let cycle=1;cycle<=2;cycle++){
    await both('load','mix');
    for(const [act,n]of [['idle',2],['fight',12],['clear',3],['move',12],['march',9],['stop',6]]){
     await both('cmd',act);
     const [a,c]=await both('sample',n);
     assert.equal(hash(a.state),hash(c.state));
     const frozen=compare(a.models);assert.equal(frozen.length,30);assert.deepEqual(frozen,compare(c.models));
     const ids=new Set(),parts=new Set();
     for(const m of c.models.filter(m=>m.archetype==='regiment'||m.archetype==='hero')){
      assert(m.parts.length===5&&m.props.length>0);ids.add(m.squadId+'/'+m.slot);
      for(const p of m.parts)parts.add(p.mesh+'/'+p.slot);
     }
     const models=c.models.filter(m=>m.archetype==='regiment'||m.archetype==='hero');
     assert.equal(ids.size,models.length);assert.equal(parts.size,5*models.length);
     const archers=models.filter(m=>m.type==='archer'&&m.archetype==='hero'&&m.slot!==null);
     assert.equal(archers.length,4);assert(archers.every(m=>m.parts[0].hash===-2089541573&&m.props.length===2));
     const row={cycle,act,n,models:ids.size,uniqueSections:parts.size,state:hash(a.state),regiments:hash(JSON.stringify(frozen)),archers:archers.length};
     data.rows.push(row);save();console.log(cycle,act,row.models,parts.size,archers.length);
    }
   }
  }
  if(mode==='parity'){""")
Path('../parlab/mixed.cjs').write_text(s)
