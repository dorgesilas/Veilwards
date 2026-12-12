// Scene plans contain no game units or navigation data. Rotations are degrees.
function fieldPlans(){
 const sizes={
  wall:{length:['Sections',1,5],rise:['Extra courses',0,2]},
  tower:{floors:['Floors',0,3]},
  gate:{wide:['Clear span',0,1]},
  home:{bays:['Length · bays',2,4],wide:['Width',0,1]},
  bridge:{length:['Deck sections',1,5]},
  ruin:{}
 };
 const wall=(label,x,z,angle,length,kind='intact',scale=.82,rise=0)=>({label,x,z,angle,type:'wall',kind,scale,length,rise});
 const tower=(label,x,z,floors,kind='watch',scale=.79,angle=0)=>({label,x,z,angle,type:'tower',kind,scale,floors});
 const gate=(label,x,z,angle,kind,scale=.8,wide=1)=>({label,x,z,angle,type:'gate',kind,scale,wide});
 const home=(label,x,z,angle,bays,wide,kind='cottage',scale=.82)=>({label,x,z,angle,type:'home',kind,scale,bays,wide});
 const bridge=(label,x,z,angle,length,kind='timber',scale=.84)=>({label,x,z,angle,type:'bridge',kind,scale,length});
 const ruin=(label,x,z,angle,kind='shell',scale=.84)=>({label,x,z,angle,type:'ruin',kind,scale});
 const layouts={
  outpost:[
   {...gate('West gate',4.02,9.47,90,'fortified',.81),wings:true},
   tower('Watchtower',4.02,7.37,1,'watch',.78,90),
   tower('Stone keep',4.02,11.57,1,'fortified',.78,90),
   {...wall('North curtain',4.02,7.37,180,4,'return',.76),bend:1},
   wall('South curtain',4.02,11.57,180,4,'return',.76),
   home('Storehouse',1.98,8.54,0,3,0,'store',.74),
   bridge('East causeway',19.26,7.39,-6,3,'stone',.82)
  ],
  village:[
   home('Mill cottage',2.05,8.1,5,3,1,'cottage',.85),
   home('Longhouse',2.54,11.27,176,4,1,'store',.86),
   home('Hill shed',1.18,1.7,18,2,0,'shed',.68),
   home('East cottage',18.7,5.6,-9,2,1,'cottage',.81),
   home('Timber store',20.4,9.34,162,3,0,'store',.91),
   home('Roadside shed',17.41,9.37,206,2,0,'shed',.74),
   gate('Old arch',4.34,9.6,-90,'simple',.83),
   bridge('Footbridge',1.59,9.4,7,1,'timber',.62)
  ],
  ruins:[
   gate('Fallen entry',3.91,9.62,-90,'broken',.96),
   wall('Breached west wall',4.1,11.54,176,4,'broken'),
   ruin('Hall remains',2.04,7.74,9),
   ruin('Fallen stone',1.18,10.68,48,'fall'),
   ruin('Old foundations',19.5,5.36,-8,'shell',1.02),
   wall('Lost garden',20.98,10.3,194,4,'broken',.85),
   ruin('Pillar group',17.86,9.26,14,'pillars'),
   bridge('Old crossing',19.17,7.34,-7,2,'stone')
  ],
  gallery:[
   wall('Long wall',.24,7.05,0,4,'corner',.83),
   wall('Short wall',.24,11.54,0,2,'intact',.82,1),
   tower('High watch',1.12,9.33,3,'watch',.8),
   tower('Low tower',3.54,9.53,0,'fortified',.79),
   home('Long house',19.47,5.25,0,4,1,'store',.85),
   home('Small cottage',20.45,9.35,180,2,0,'cottage',.76),
   home('Utility shed',17.41,9.45,161,2,0,'shed',.69),
   bridge('Long timber bridge',19.02,7.36,0,5,'timber',.82),
   bridge('Short stone bridge',19.45,11.07,0,2,'stone',.73),
   bridge('Long stone bridge',8,15.95,0,5,'stone',.76),
   bridge('Short timber bridge',2.23,15.92,0,1,'timber',.68),
   gate('Round arch',8.92,13.56,0,'simple',.78,0),
   gate('Gatehouse',14.27,15.52,0,'fortified',.68),
   gate('Ruined entry',16.82,15.57,0,'broken',.74),
   ruin('Ruined hall',20.95,2.12,-15),
   wall('Broken return',7.11,.57,2,3,'broken',.72)
  ]
 };
 // The shared connection datum is the center of the contact plane. Local
 // displacement is composed before applying a single uniform site scale.
 function compose(s){
  const parts=[],emit=(id,x=0,y=0,z=0,turn=0,tone=1)=>parts.push({id,x,y,z,turn,tone});
  const {kind,length:n,wide}=s;
  function section(x,z,turn,broken=false){
   for(let j=0;j<s.rise;j++)emit('course',x,.32*j,z,turn);
   const h=.32*s.rise;
   emit(broken?'breach':'curtain',x,h,z,turn);
   if(!broken)emit('merlons',x,h+.96,z,turn);
  }
  function joint(id,x,z){
   for(let i=0;i<s.rise;i++)emit('plinth',x,i*.32,z);
   emit(id,x,s.rise*.32,z);
  }
  if(s.type==='wall'){
   if(kind!=='return')joint(kind==='broken'?'broken-post':'terminal',0,0);
   for(let i=0;i<n;i++)section(i+.5,0,0,kind==='broken'&&i%2===0);
   if(n>=4&&kind!=='broken')joint('pier',2,0);
   if(kind==='return'||kind==='corner'){
    joint('elbow',n,0);
    const sign=s.bend??-1;
    section(n,sign*.5,90);joint('terminal',n,sign);
   }else if(kind==='broken'){
    joint('broken-post',n,0);emit('fall',.62,0,.35,18);emit('fall',n-.48,0,-.38,124);
   }else joint('terminal',n,0);
  }
  if(s.type==='tower'){
   emit('tower-foot');
   for(let i=0;i<s.floors;i++)emit('tower-floor',0,1.05+.68*i);
   emit(kind==='watch'?'lookout':'stone-crown',0,1.05+.68*s.floors);
  }
  if(s.type==='gate'){
   const w=wide?.995:.77;
   if(kind!=='broken')emit(wide?'wide-arch':'arch');
   for(const side of [-1,1]){
    if(kind==='fortified'){
     emit('gate-flank',side*(w+.075));
     emit('stone-crown',side*(w+.075),1.54,0,0,.96);
     // One wing leaves the gate at each pier, terminating inside a tower
     // shoulder on the outpost plan, even at the narrower opening.
     if(s.wings){
      emit('curtain',side*(w+.77));emit('merlons',side*(w+.77),.96);
      emit('pier',side*2.12);
     }
    }else if(kind==='broken'){
     emit(side>0?'broken-post':'gate-stump',side*w);
     emit('fall',side*(w+.38),0,.19,side*33);
    }
   }
  }
  if(s.type==='home'){
   const size=wide?'large':'small',half=wide?.88:.63,l=s.bays*.4;
   for(let i=0;i<s.bays;i++){
    const x=-l+i*.8+.4;
    emit('bay-'+size,x);emit('roof-'+size,x,1,0,0,kind==='shed'?.77:kind==='store'?.9:1);
    if(i===Math.floor((s.bays-1)/2))emit('door',x,0,half+.012);
    else emit('window',x,.433,half);
    if(kind!=='shed')emit('window',x,.433,-half,180);
   }
   for(const sign of [-1,1]){
    for(let i=0;i<=s.bays;i++)emit('post',-l+.8*i,0,sign*half);
    if(kind!=='shed')emit('window',sign*l,.49,0,sign*90);
    if(kind==='store')emit('window',sign*l,1.03,0,sign*90);
   }
   if(kind!=='shed')emit('flue',l-.337,wide?1.35:1.19,-.204);
  }
  if(s.type==='bridge'){
   const wood=kind==='timber';
   for(let i=0;i<n;i++)emit(wood?'plank':'span',i+.5-n/2);
   for(let i=0;i<=n;i++)emit(wood?'timber-bent':'abutment',i-n/2);
   for(const sign of [-1,1])emit(wood?'timber-end':'stone-end',sign*(n/2+.39),0,0,sign===1?0:180);
  }
  if(s.type==='ruin'){
   if(kind==='shell'){
    for(const x of [-.8,0,.8])emit('footing',x,0,-.8);
    for(const z of [-.4,.4])emit('footing',-1.2,0,z,90);
    emit('footing',1.2,0,-.4,90);emit('footing',-.8,0,.8);
    emit('gate-stump',-1.2,0,-.8);emit('broken-post',1.2,0,-.8);
    emit('breach',.67,0,.8);emit('fall',.92,0,.48,44);
   }
   if(kind==='pillars')for(const x of [-.68,.68])emit('broken-post',x,0,0,x*90);
   emit('fall',-.24,0,.12,11);emit('fall',.42,0,-.19,157);
  }
  return parts;
 }
 return {layouts,sizes,compose,wall,tower,gate,home,bridge,ruin};
}
