// Local tile coordinates. Each emitted face carries a pigment slot, never a texture.
const T=require('three')
const roles=[
 ['tent-small','Expedition tent','Shelter', [1.02,1.12]],
 ['tent-large','Command tent','Shelter',[1.55,1.45]],
 ['campfire','Campfire','Camp'],['bedroll','Bedroll','Camp'],['cooking-pot','Cooking pot','Camp'],['bench','Field bench','Camp'],
 ['crate','Supply crate','Supplies'],['barrel','Barrel','Supplies'],['sack','Grain sack','Supplies'],['cart','Handcart','Supplies'],
 ['weapon-rack','Weapon rack','Perimeter'],['fence-light','Light fence','Perimeter',[1.2,.11]],
 ['barricade','Barricade','Perimeter',[1.16,.46]],['stakes','Stake line','Perimeter',[1,.14]],
 ['guard-shelter','Guard shelter','Shelter',[.86,.76]],['banner','Camp banner','Signals',null,true],
 ['capture-standard','Capture standard','Signals',null,true],['medical-station','Medical station','Signals',null,true],
 ['extraction-beacon','Extraction beacon','Signals',null,true],['treasure-chest','Treasure chest','Supplies',null,true]
]
const pigments=['stone','cap','base','plaster','beam','oak','roof','ridge','shade','brass','slate','linen','canvas','accent','iron','amber','gold','cord','night','aid','signal','wood','coal','smoke']
const additions=['f2e2b9','d9b77e','b55138','454344','eb6826','ffca51','967143','292a28','a23930','88ebe1','ba8b55','503127','abaaa0']
function recipe(id,q){
 const pos=[],ink=[],fx=[]
 const sides=[-1,1], n=[8,12,16][q],tau=2*Math.PI
 const v=a=>new T.Vector3(...a)
 function tri(a,b,c,p,f=0){pos.push(...a,...b,...c);ink.push(p);fx.push(f)}
 function emit(g,p,at,rot=[0,0,0],f=0){
  const a=g.index?g.toNonIndexed():g, vertices=a.attributes.position
  const e=rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot))
  const xyz=i=>new T.Vector3().fromBufferAttribute(vertices,i).applyQuaternion(e).add(v(at)).toArray()
  for(let i=0;i<vertices.count;i+=3)tri(xyz(i),xyz(i+1),xyz(i+2),p,f)
 }
 const box=(x,y,z,w,h,d,p,rot,f)=>emit(new T.BoxGeometry(w,h,d),p,[x,y,z],rot,f)
 function round(x,y,z,r,h,p,top=r,count=n,rot,f){
  emit(new T.CylinderGeometry(top,r,h,count),p,[x,y,z],rot,f)
 }
 function bar(a,b,w,p,d=w,circular=false){
  const mid=v(a).lerp(v(b),.5),axis=v(b).sub(v(a)),len=axis.length()
  const rot=new T.Quaternion().setFromUnitVectors(v([0,1,0]),axis.normalize())
  emit(circular?new T.CylinderGeometry(w/2,w/2,len,6):new T.BoxGeometry(w,len,d),p,mid.toArray(),rot)
 }
 // Extruded front profile. Opposite faces share the outline.
 function panel(points,z,d,p,f=0){
  const s=new T.Shape(points.map(a=>new T.Vector2(...a)))
  emit(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),p,[0,0,z-d/2],undefined,f)
 }
 function rim(x,y,z,r,t,p,rot=[0,0,0],segments=n){
  emit(new T.TorusGeometry(r,t,4,segments),p,[x,y,z],rot)
 }
 const cross=(x,y,z,s,p)=>{box(x,y,z,s,s*.32,.014,p);box(x,y,z,s*.32,s,.015,p)}
 const diamond=(x,y,z,s,p,f)=>box(x,y,z,s,s,.01,p,[0,0,Math.PI/4],f)
 const post=(x,z,h,w=.06)=>box(x,h/2,z,w,h,w,4)
 const tent=(big,guard)=>{
  const w=big?.81:guard?.47:.55, d=big?.78:guard?.4:.6, y=big?.58:guard?.56:.085,h=big?1.14:guard?.84:.79
  const corner=w*.91
  if(!guard){
   panel([[-corner,0],[corner,0],[corner,y],[0,h],[-corner,y]],0,d*1.91,12)
   const a=big?.27:.225,b=big?.77:.54
   panel([[-a,0],[a,0],[0,b]],.962*d,.018,18)
   for(const s of sides){
    panel([[0,b],[s*a,0],[s*(a+.12),.078]],.976*d,.02,11)
    bar([s*(a+.08),.065,d*.994],[0,b,d*.994],.017,17)
   }
  }
  for(const s of sides){
   for(const t of sides){
    post(s*corner,t*d*.93,y+.045)
    if(!guard){
     const x=s*(w+.166),z=t*d*.89
     post(x,z,.119,.035)
     bar([s*w*.7,y+(h-y)*.31,z],[x,.084,z],.012,17,.012,true)
     if(q)box(x,.099,z,.038,.018,.038,9)
    }
   }
   bar([0,h,0],[s*w,y,0],.045,11,2*d)
   // Strap bands run across both roof slopes.
   for(const t of sides){
    const z=t*d*.91
    bar([0,h+.014,z],[s*w,y+.014,z],.053,guard?4:13,.084)
    if(q)bar([0,h+.015,z*.902],[s*w,y+.015,z*.902],.05,17,.017)
    if(q===2)bar([0,h+.009,z*.41],[s*w,y+.009,z*.41],.037,12,.025)
   }
   box(s*w,y-.015,0,.041,.062,d*2.03,guard?4:13)
   if(big||guard){
    box(s*corner,y-.042,0,.065,.079,1.96*d,4)
    box(0,y-.03,s*d*.93,corner*2,.064,.05,4)
   }
   if(guard){
    box(s*corner,.205,0,.045,.074,d*1.92,5)
    box(0,.155,-.93*d,corner*2,.26,.04,5)
    bar([s*corner,y-.21,d*.93],[s*(corner-.19),y,d*.93],.04,5)
   }
   round(0,h+.042,s*d*.96,.027,.122,5,.025,8)
   round(0,h+.113,s*d*.96,.04,.05,9,.008,6)
  }
  box(0,h+.022,0,.062,.06,2*d+.112,4)
  if(!guard){
   const b=big?.77:.54
   diamond(0,b+.092,d*.982,.099,13)
   diamond(0,b+.092,d*.995,.043,16)
   if(big)for(const s of sides){
    box(.50*s,.286,d*.965,.165,.369,.019,13)
    diamond(.50*s,.32,d*.985,.087,11)
    if(q)for(let i=-1;i<=1;i++)box(corner*s,.32,i*.37,.024,.23,.245,4)
   }
  }
 }
 switch(id){
 case 'tent-small':case 'tent-large':case 'guard-shelter':tent(id==='tent-large',id==='guard-shelter');break
 case 'campfire':
  round(0,.024,0,.23,.048,22)
  for(let i=0;i<9;i++){
   const a=tau*i/9
   round(.214*Math.cos(a),.046,.214*Math.sin(a),.072,.092, i%2?0:2,.052,q?7:5)
  }
  for(const s of sides){
   bar([-.156,.08,s*.116],[.156,.11,s*.072],.066,4,.06,true)
   bar([s*.086,.126,-.15],[s*.07,.137,.15],.059,5,.06,true)
  }
  for(const s of [-1,0,1]){
   round(.071*s,.208,0,.084,s?.182:.3,15,.008,6,[.13*s,0,-s*.23],2)
   round(.052*s,.186,.052,.052,s?.135:.216,16,.005,5,undefined,2)
  }break
 case 'bedroll':
  box(0,.048,0,.312,.096,.66,3)
  box(0,.092,.045,.32,.048,.565,10)
  round(0,.131,-.261,.086,.352,12,.086,n,[0,0,Math.PI/2])
  for(const s of sides){
   round(.108*s,.131,-.261,.09,.027,4,.09,n,[0,0,Math.PI/2])
   if(q)box(0,.117,.25+s*.03,.318,.006,.019,11)
  }break
 case 'cooking-pot':
  for(let i=0;i<3;i++)post(Math.sin(i*tau/3)*.096,Math.cos(i*tau/3)*.096,.071,.032)
  round(0,.092,0,.104,.108,14,.153);round(0,.177,0,.153,.062,8,.139)
  round(0,.208,0,.157,.028,14);round(0,.224,0,.126,.008,6)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/8,pt=t=>[.157*Math.cos(t),.174+.199*Math.sin(t),0]
   bar(pt(a),pt(a+Math.PI/8),.018,14)
  }
  if(q)for(const s of sides)round(s*.15,.17,0,.026,.031,9)
  break
 case 'bench':
  for(const s of sides){
   box(.292*s,.109,0,.09,.218,.195,4)
   box(0,.234,.057*s,.85,.055,.109,21)
  }
  if(q)box(0,.104,0,.585,.044,.04,5)
  break
 case 'crate':
  box(0,.17,0,.38,.32,.38,5)
  for(const s of sides){
   for(const t of sides){
    box(s*.18,.17,t*.18,.04,.34,.04,21)
    box(0,.17+s*.148,t*.18,.326,.044,.04,21)
    box(t*.18,.17+s*.148,0,.04,.044,.32,21)
    if(q)box(t*.197,.17+s*.09,0,.006,.009,.304,4)
   }
   bar([-.147,.045,s*.194],[.147,.295,s*.194],.035,21,.012)
   if(q)box(.069*s,.332,0,.009,.006,.31,4)
  }
  if(q===2)for(const s of sides)for(const t of sides)box(s*.178,.17+t*.141,.198,.016,.016,.004,14)
  break
 case 'barrel':
  round(0,.106,0,.136,.212,5,.174)
  round(0,.318,0,.174,.212,21,.136)
  for(const y of [.039,.385,...(q?[.175,.25]:[])]){
   const r=.147+Math.min(y,.424-y)*.173
   round(0,y,0,r,.031,14)
  }
  round(0,.422,0,.118,.005,5)
  if(q===2)for(let i=0;i<n;i+=2){
   const a=tau*i/n,pt=(r,h)=>[r*Math.cos(a),h,r*Math.sin(a)]
   for(const y of [.01,.414])bar(pt(.138,y),pt(.175,.212),.008,4)
  }break
 case 'sack':
  round(0,.072,0,.114,.144,12,.16)
  round(0,.209,0,.16,.13,12,.059)
  round(0,.279,0,.068,.029,4,.057)
  round(0,.316,0,.05,.056,11,.096,7,[0,0,.14])
  if(q)diamond(0,.156,.158,.061,17)
  break
 case 'cart':
  box(0,.19,0,.416,.066,.582,4)
  for(const s of sides){
   box(.194*s,.285,0,.037,.175,.59,21)
   box(0,.285,s*.276,.369,.175,.039,5)
   bar([s*.14,.161,0],[s*.14,.274,.653],.042,4)
   post(s*.142,.255,.193,.039)
   rim(s*.254,.176,0,.154,.022,4,[0,Math.PI/2,0])
   round(s*.251,.176,0,.041,.121,9,.041,8,[0,0,Math.PI/2])
   for(let i=0;i<(q?4:2);i++)box(s*.255,.176,0,.024,.307,.023,21,[i*Math.PI/4,0,0])
   if(q)for(const t of sides)box(s*.215,.29,.26*t,.032,.205,.034,4)
  }break
 case 'weapon-rack':
  for(const s of sides){
   box(.34*s,.026,0,.079,.052,.32,4)
   box(.34*s,.267,0,.06,.46,.07,5)
  }
  for(const y of [.104,.385])box(0,y,0,.78,.074,.067,4)
  for(const s of [-1,0,1]){
   const x=s*.204
   bar([x-.044,.058,.076],[x+.028,.544,.076],.039,21)
   diamond(x+.024,.511,.076,.09,10)
   round(x,.252,.1,.113,.04,s?13:10,.109,n,[Math.PI/2,0,0])
   if(q)diamond(x,.252,.127,.063,9)
  }break
 case 'fence-light':
  for(const s of sides){post(s*.514,0,.468,.083)
   for(const y of [.143,.337])if(q)box(s*.514,y,.091,.023,.023,.015,14)}
  for(const y of [.143,.337])box(0,y,.058,1.2,.073,.045,5)
  break
 case 'barricade':
  for(const s of sides){
   for(const t of sides)bar([s*.405,.021,t*.218],[s*.405,.542,-t*.177],.086,4)
   box(0,.263+s*.076,.112-s*.047,1.154,.142,.06,s===1?21:5)
   if(q)box(s*.403,.298,0,.118,.078,.168,14)
  }break
 case 'stakes':
  for(let i=-2;i<=2;i++){
   const y=.39+.051*(i%2)
   round(.2*i,y/2,0,.071,y,5,.062,6)
   round(.2*i,y+.075,0,.062,.15,21,.004,6)
  }
  box(0,.187,-.066,1,.078,.048,4)
  if(q)box(0,.231,-.064,.98,.024,.048,17)
  break
 case 'banner':case 'capture-standard':{
  const flag=id==='capture-standard'
  round(0,.037,0,flag?.209:.125,.074,2,flag?.171:.09)
  round(0,.56,0,.024,1.12,4,.021,8)
  round(0,1.122,0,.057,.121,9,.004,6)
  if(flag){
   panel([[0,1.048],[.59,1.048],[.492,.868],[.59,.702],[0,.702]],.021,.02,13,1)
   diamond(.249,.873,.037,.177,11,1)
   diamond(.249,.873,.047,.091,13,1)
   if(q)box(.068,.875,.035,.037,.34,.01,16,undefined,1)
  }else{
   box(0,1.013,0,.498,.036,.045,9)
   panel([[-.196,1.01],[.196,1.01],[.196,.589],[0,.407],[-.196,.589]],.04,.02,13,3)
   diamond(0,.757,.057,.184,16,3)
   diamond(0,.757,.066,.107,13,3)
   if(q)for(const s of sides)box(s*.167,.8,.055,.024,.409,.01,11,undefined,3)
  }break}
 case 'medical-station':
  post(0,-.123,.858,.055)
  box(0,.666,-.122,.402,.4,.072,4)
  for(const s of sides){box(0,.666,-.122+s*.039,.364,.364,.016,11);cross(0,.666,-.122+s*.054,.277,19)}
  box(0,.121,.048,.46,.242,.293,3)
  box(0,.246,.048,.493,.054,.308,11)
  for(const s of sides)box(.163*s,.136,.048,.034,.276,.322,4)
  cross(0,.127,.201,.158,19)
  if(q)for(const s of sides)round(.086*s,.309,.04,.045,.14,11,.045,10,[0,0,Math.PI/2])
  break
 case 'extraction-beacon':
  round(0,.047,0,.236,.094,2,.221)
  round(0,.149,0,.174,.11,9,.141)
  round(0,.464,0,.111,.54,10,.073,6)
  round(0,.734,0,.098,.111,9,.186,6)
  for(const s of sides)bar([s*.074,.708,0],[s*.229,1.09,0],.052,9)
  round(0,.927,0,.011,.25,20,.129,5)
  round(0,1.177,0,.129,.25,20,.005,5)
  if(q)for(const y of [.25,.629])round(0,y,0,.125,.047,9,.123,6)
  break
 case 'treasure-chest':
  box(0,.112,0,.483,.224,.287,6)
  round(0,.213,0,.149,.483,5,.149,n,[0,0,Math.PI/2])
  for(const s of sides){
   box(s*.162,.108,0,.049,.216,.314,9)
   round(s*.162,.213,0,.16,.049,16,.16,n,[0,0,Math.PI/2])
  }
  box(0,.211,0,.499,.033,.312,9)
  box(0,.185,.164,.094,.098,.027,16)
  if(q)diamond(0,.186,.182,.039,18)
  break
 default:throw Error(id)
 }
 // Seat the lowest vertex, including the corners of angled timbers.
 let min=Infinity
 for(let i=1;i<pos.length;i+=3)min=Math.min(min,pos[i])
 for(let i=1;i<pos.length;i+=3)pos[i]-=min
 return {pos:pos.map(Math.fround),ink,fx}
}
module.exports={roles,recipe,pigments,additions}
