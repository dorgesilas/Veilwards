from pathlib import Path
s=Path('tools/infantry_review.cjs').read_text()
# Same offline fixture, run only the two imported models, in opposite order.
s=s.replace("const variants=['original','c01','c02'];","const variants=['c02','c01'];").replace("path.join(__dirname,'../dist/","path.join(process.cwd(),'dist/")
s=s.replace("   if(o.isInstancedMesh&&o.count){","""   if(o.isInstancedMesh&&o.count){
    if(!window.visibleBatches)window.visibleBatches=[];
    window.visibleBatches.push([o.name,o.count,o.geometry.attributes.position.count]);""")
s=s.replace('  scene.traverseVisible(o=>{','  window.visibleBatches=[];scene.traverseVisible(o=>{').replace('   imported:infantryCount,','   batchList:window.visibleBatches,imported:infantryCount,')
Path('../fig/repeat.cjs').write_text(s)
