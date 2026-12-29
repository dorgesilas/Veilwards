// Auxiliary non-timed pass through the same 200-figure stress sequence.
const oldDraw=drawFlights,print=console.log;
let outstanding=0;
drawFlights=(...args)=>{
 let n=0;
 for(const s of state.squads)for(const m of individualVisuals.get(s.id)?.members.values()||[])
  if(m.bow?.pending)n++;
 outstanding=Math.max(outstanding,n);
 return oldDraw(...args);
};
console.log=line=>{
 const {tag,kind,mode}=JSON.parse(line);
 print(JSON.stringify({tag,kind,mode,outstanding}));outstanding=0;
};
