 const left=mode==='left',single=mode==='single',tie=mode==='tie';
 const move=(x,z)=>miniatureOrder({type:'move',x,z});
 const hit=j=>attackDummy(state.enemies[j]);
 if(state.enemies.length!==6)throw Error('reset');
 if(single)hit(0);
 else move(tie?9:left?8:10,9);
 window.stepTrial=(i,dt)=>{
  if(!single&&!tie){
   if(i===95)move(9,10);
   if(i===143)hit(left?1:2);
   if(i===178)hit(left?2:1);
   if(i===266)move(14,10);
   if(i===376)hit(3);
   if(i===416)hit(left?4:5);
  }
