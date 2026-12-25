"""Assemble an isolated offline P07-P03-P01-C01_Mounted_Knight with the pinned renderer used by the visual labs."""
import argparse
from base64 import b64encode
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build as base  # noqa: E402

LAB = ROOT / "src" / "experiments" / "infantry"
BUILD_ID = "P-VIS-02-P07-P03-P01-C01_Mounted_Knight"
ARTIFACT = f"Veilwards_{BUILD_ID}_Solo.html"
THREE_HASHES = {
    "three.core.min.js": "61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de",
    "three.module.min.js": "e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6",
}


def one_replace(source, match, replacement):
    if source.count(match) != 1:
        raise ValueError(f"Expected exactly one insertion point for {match!r}")
    return source.replace(match, replacement, 1)


def offline_three(directory):
    code = {}
    for name, expected in THREE_HASHES.items():
        payload = (directory / name).read_bytes()
        if hashlib.sha256(payload).hexdigest() != expected:
            raise ValueError(f"{name} differs from the pinned Three.js 0.180.0 npm package")
        code[name] = b64encode(payload).decode("ascii")
    return """
const threeScript = text => URL.createObjectURL(new Blob([text], {type:'text/javascript'}));
const threeCore = threeScript(atob('%s'));
const threeModule = threeScript(atob('%s').replaceAll('./three.core.min.js', threeCore));
const THREE = await import(threeModule);
URL.revokeObjectURL(threeModule);
URL.revokeObjectURL(threeCore);
""" % (code["three.core.min.js"], code["three.module.min.js"])

def build(directory):
    base.EXPERIMENTAL_BUILD_ID = BUILD_ID
    html = base.render(ROOT/'src')[ARTIFACT].decode()
    def checked_model(folder):
        model = (folder/'soldier.json').read_bytes()
        manifest = json.loads((folder/'manifest.json').read_bytes())
        if hashlib.sha256(model).hexdigest() != manifest['modelSha256']:
            raise ValueError(f'Unexpected model digest in {folder}')
        return model.decode()
    model = checked_model(LAB)
    figurine = checked_model(LAB/'c02')
    kit = (LAB/'p02/equipment.json').read_bytes()
    manifest = json.loads((LAB/'p02/manifest.json').read_bytes())
    if (hashlib.sha256(kit).hexdigest()!=manifest['kitSha256'] or
            hashlib.sha256(figurine.encode()).hexdigest()!=manifest['baseSha256']):
        raise ValueError('Equipment or base model digest mismatch')
    edits = (LAB/'p03/round.json').read_bytes()
    proof = json.loads((LAB/'p03/manifest.json').read_text())
    if (hashlib.sha256(edits).hexdigest()!=proof['sha256'] or
            proof['base']!=manifest['baseSha256'] or proof['kit']!=manifest['kitSha256']):
        raise ValueError('Roundness patch or input digest mismatch')
    def change(old,new):
        nonlocal html
        html = one_replace(html,old,new)
    change("import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';",
           offline_three(directory))
    change('INT-ACT-I-01-P02 Combined Foundations (Experimental)', BUILD_ID+' · Infantry Lab')
    # Hooks are restricted to this Solo build. The common engine and campaign stay untouched.
    change('function figurePaint(color){', (LAB/'p05/silhouette.part').read_text()+
           (LAB/'p04c01/compact.part').read_text()+(LAB/'p04/refinement.part').read_text()+
           (LAB/'infantry.part').read_text().replace('__SOLDIER_DATA__',model).replace('__FIGURINE_DATA__',figurine).replace('__KIT_DATA__',kit.decode())+
           (LAB/'p03/presentation.part').read_text().replace('__ROUND_DATA__',edits.decode())+
           (LAB/'c02/pose.part').read_text()+ (LAB/'p02/equipped.part').read_text()+
           '\nfunction figurePaint(color){')
    # Only the lab opts in. Reuse the planner's normal fallback, movement and
    # recovery. A finish switch invalidates an active goal even at a fixed target.
    change('function occupationGoal(s,m,profile,target,rear,side,aggression,claimed,hero,nearby){',
           'function occupationGoal(s,m,profile,target,rear,side,aggression,claimed,hero,nearby,cs=1,sn=0){')
    change('occupationGoal(s,m,m.profile,aim,rear,side,aggression,claimed,hero,nearby);',
           'occupationGoal(s,m,m.profile,aim,rear,side,aggression,claimed,hero,nearby,cs,sn);')
    change(' const sideOffset=regiment&&profile.rear?side:lateral;',
           ''' const lanes=regiment&&profile.rear&&!m.isBackup&&useMeleeLanes(s);
 const sideOffset=lanes?meleeLane(lateral):regiment&&profile.rear?side:lateral;''')
    change(' if(profile===occupationProfiles.healer){dx*=.45;dz*=.45;}',
           ''' if(lanes){
  // Diagonal advances can carry a whole lane into the adjacent detachment.
  // Keep the planned endpoint inside the formation before testing clearance.
  const across=(x+dx)*cs-(z+dz)*sn;
  const trim=across-Math.max(-.38,Math.min(.38,across));
  dx-=trim*cs;dz+=trim*sn;
 }
 if(profile===occupationProfiles.healer){dx*=.45;dz*=.45;}''')
    change('  }else if(remap||slotsChanged||settle||changedTarget||group.aggression',
           '''  }else if(remap||slotsChanged||settle||changedTarget||
    target&&lanePlans.has(group)!==useMeleeLanes(s)||group.aggression''')
    change('   if(continuous)group.next=t+.32;',
           '''   if(target&&useMeleeLanes(s))lanePlans.add(group);
   else lanePlans.delete(group);
   if(continuous)group.next=t+.32;''')
    # Retain the existing renderer adjustments. Translate
    # only the final local draw offset and corresponding terrain/occlusion sample.
    change(' const continuousMarch=usesContinuousAnimation()&&occupation?.travelling;',"""
 const centerMember=infantryAnchor(s,occupation);
 const spearBand=s.type==='lancer'&&warbandKit(s.type,s.archetype)&&formationSpears&&
  captainProfile(s)===kaelKit&&occupation?.captainStep;
 const lanceGroup=finalSoldiers&&scaledSoldiers&&infantryChoice==='equipped'&&infantryLab()&&
  (s.archetype==='regiment'||spearBand)&&s.type==='lancer'?occupation:null;
 const ready=lanceGroup?spearReady(lanceGroup,t):0;
 if(spearBand)spearBand.peerCount=0;
 const continuousMarch=usesContinuousAnimation()&&occupation?.travelling;""")
    change('  const dx=individual?.x||0,dz=individual?.z||0,gesture=individual?.gesture;',"""
  const gesture=individual?.gesture;
  const nativeCenter=i===0&&!isArcher&&s.archetype==='regiment'&&finalSoldiers&&scaledSoldiers&&
   infantryEnabled&&infantryLab()&&infantryChoice==='equipped'&&rosterRegiment(type);
  let dx=individual?.x||0,dz=individual?.z||0;
  const archerBound=centerMember&&i!==0&&!isArcher&&s.type==='archer'&&correctedArcherCarry();
  const ranged=archerBound?archerCombatOffset(s,centerMember,off.x+dx,off.z+dz,lunge):null;
  if(centerMember&&i!==0&&!isArcher&&!ranged){
   const ax=centerMember.off.x+(centerMember.x||0),az=centerMember.off.z+(centerMember.z||0);
   const inset=infantryInset(ax,az);
   dx+=insetComponent(ax-off.x-dx)*inset;dz+=insetComponent(az-off.z-dz)*inset;
  }
  const memberReady=lanceGroup&&formationSpears&&!isArcher&&individual?
   memberSpearReady(lanceGroup,individual,i,off.x+dx+vd.x*lunge,off.z+dz+vd.z*lunge,
    individual.heading??body,centerMember,vd,t,ready,s.formation,!!spearBand):ready;""")
    change('   const gx=s.x+off.x+(pose?.x||0),gz=s.z+off.z+(pose?.z||0);',"""
   let gx=s.x+off.x+(pose?.x||0),gz=s.z+off.z+(pose?.z||0);
   const anchor=infantryAnchor(s,occupation);
   const archerBound=anchor&&i!==0&&!pose?.isBackup&&s.type==='archer'&&correctedArcherCarry();
   if(archerBound){
    const member=occupation.members.get(i);
    const ranged=archerCombatOffset(s,anchor,off.x+(pose?.x||0),off.z+(pose?.z||0),member?.lunge||0);
    gx=s.x+ranged.x;gz=s.z+ranged.z;
   }else if(anchor&&i!==0&&!pose?.isBackup){
    const ax=anchor.off.x+(anchor.x||0),az=anchor.off.z+(anchor.z||0);
    const inset=infantryInset(ax,az);
    gx+=insetComponent(s.x+ax-gx)*inset;gz+=insetComponent(s.z+az-gz)*inset;
   }""")
    change('  soldier(x+off.x+dx+vd.x*lunge,', '  soldier(ranged?gx-MAP_CENTER.x:x+off.x+dx+vd.x*lunge,')
    change('Math.round(gz),t),z+off.z+dz+vd.z*lunge,', 'Math.round(gz),t),ranged?gz-(H-1)/2:z+off.z+dz+vd.z*lunge,')
    change("s.archetype==='regiment'&&i===0?1.09:1","s.archetype==='regiment'&&i===0&&!nativeCenter?1.09:1")
    change('strikeLean=0,gesture=null){','strikeLean=0,gesture=null,ordinary=false,releasedArrow=false,ready=0){')
    change('s.flash>0,null,0,0,gesture);',
           "s.flash>0,null,0,0,gesture,nativeCenter||!isArcher&&!(s.archetype==='regiment'&&i===0),!!individual?.arrow,memberReady,null,spearBand);")
    # The first edit has no existing slot. applyShowcaseAppearance creates it
    # and refreshes geometry, including lance views, in setRenderWeaponPalette.
    change(""" if(hsl)paintColorSlot(weaponSlots[family][key],hsl,0);
 if(family==='lance')for(const view of lanceShaftViews)paintLanceGeometry(view);""", "")
    change(' const k=(hero?1.00:.515)*scale,showcase=',""" const imported=ordinary&&infantryEnabled&&infantryLab()&&!hero&&!enemy&&
  (warbandKit(type,archetype)||legacyInfantry(type)||(infantryChoice==='equipped'&&
   ((archetype==='regiment'&&((type==='archer'&&silhouetteFinish)||rosterRegiment(type)))||
    rosterHealer(type,archetype))));
 let k=(hero?1.00:.515)*scale,showcase=""")
    change('  const gx=s.x+off.x+dx,gz=s.z+off.z+dz,stationY=gesture?terrain(gx,gz):baseY;', '''  const newFootprint=!!centerMember&&!legacyInfantry(s.type)&&i!==0&&!isArcher;
  const gx=ranged?s.x+ranged.x:s.x+off.x+dx+(newFootprint?vd.x*lunge:0);
  const gz=ranged?s.z+ranged.z:s.z+off.z+dz+(newFootprint?vd.z*lunge:0);
  const stationY=gesture||newFootprint?terrain(gx,gz):baseY;''')
    change('   const y=pose?.gesture?terrain(gx,gz):h+turnHopHeight(s,i,false);', '''   const newFootprint=!!anchor&&!legacyInfantry(s.type)&&i!==0&&!pose?.isBackup;
   if(newFootprint&&!archerBound){
    const member=occupation.members.get(i),direction=s.strikeDir;
    gx+=(direction?.x||0)*(member?.lunge||0);
    gz+=(direction?.z||0)*(member?.lunge||0);
   }
   const y=newFootprint?terrain(gx,gz)-.85*tileCompressionAt(Math.round(gx),Math.round(gz),state.time)
     +(pose?.gesture?0:turnHopHeight(s,i,false)):pose?.gesture?terrain(gx,gz):h+turnHopHeight(s,i,false);''')
    change('const pitch=pose?.pitch||strikeLean', "const pitch=imported?(type==='archer'&&!(finalSoldiers&&scaledSoldiers)?-(gesture?.draw||0)*.065:0):pose?.pitch||strikeLean")
    change(' const part=(m,px,py,pz,', ' let socket,mountedEquipment=false;\n const part=(m,px,py,pz,')
    change(' if(banner){\n  drawAppearanceBanner', ' mountedEquipment=false;\n if(banner){\n  if(imported&&banner===true)k=.515*1.09;\n  drawAppearanceBanner')
    change('  const wx=x+(px*co+localZ*si)*k,', """  if(mountedEquipment&&socket?.equipmentScale){
   const pivot=type==='knight'&&(region==='outer'||region==='inner')?socket.shield:socket;
   const factor=socket.equipmentScale;
   px=pivot.x+(px-pivot.x)*factor;
   localY=pivot.y+(localY-pivot.y)*factor;
   localZ=pivot.z+(localZ-pivot.z)*factor;
   sx*=factor;sy*=factor;sz*=factor;
  }
  const wx=x+(px*co+localZ*si)*k,""")
    change('wy=y+localY*k+bob+turnHop','wy=y+localY*k+(imported&&(mountedEquipment||banner!==true)?0:bob+turnHop)')
    change(' const bodyW=1.06, bodyH=1.00;',"""
 if(imported){
  const follower=ordinary&&parityFinish&&rosterHealer(type,archetype)&&squadId!=null;
  const kit=captain?.accents?captain:follower?healerFollowers:null;
  const custom=kit&&!flash&&!allyTint&&Object.keys(kit.colors).length;
  const style=infantryPalette(type,archetype,allyTint,custom?kit.colors:materials,appearance,flash,robe,trim,mantle,porcelain,kit);
  if(station&&captain===kaelKit){
   const group=individualVisuals.get(leader.id);
   ready=memberSpearReady(group,station,null,x,z,angle,null,null,t,ready,leader.formation,true,gesture.swing,
    held=>kaelBlocked(station,style,x,y,z,k,angle,motion,walkPhase,turnHop,held));
  }
  socket=drawInfantry(style,x,y,z,k,angle,motion,walkPhase,gesture,outlineBoost>0,type,t,turnHop,ready);
  if(station&&!captain)recordSpearPeer(station,style.batches[0]);
 }else{
 const bodyW=1.06, bodyH=1.00;""")
    change(" const weapon=(m,px,py,pz,sx,sy,sz,c,shade,region)=>part(", " }\n mountedEquipment=true;\n const weapon=(m,px,py,pz,sx,sy,sz,c,shade,region)=>part(")
    # Rebase the unmodified procedural bow, string and nocked arrow about
    # the center of the limb. Keep draw tilt and pull on the existing signal.
    change('  const localY=py*height*ct-pz*st,localZ=py*height*st+pz*ct;',"""
  const bow=mountedEquipment&&imported&&type==='archer',carry=bow&&socket.bow;
  if(bow){px-=.38;py-=1.01;pz-=.09;yaw=carry?carry.yaw:.92;}
  let localY=py*height*ct-pz*st+(bow?socket.y:0);
  let localZ=py*height*st+pz*ct;
  if(carry){
   const offset=archerBowOffset(carry,px,py,pz);
   px=socket.x+offset.x;localY=socket.y+offset.y;localZ=socket.z+offset.z;
   sx*=archerBowScale;sy*=archerBowScale;sz*=archerBowScale;
  }else if(bow){
   // A single fixed grip angle keeps the original draw clear of the tunic.
   const u=px;
   px=socket.x+u*Math.cos(yaw)+localZ*Math.sin(yaw);
   localZ=socket.z-u*Math.sin(yaw)+localZ*Math.cos(yaw);
  }""")
    change('const pull=(gesture?.draw||0)*.24;', 'const pull=socket?.bow&&finalSoldiers&&scaledSoldiers?0:(gesture?.draw||0)*.24;')
    change('  if(pull>.005){', """  if(socket?.bow){
   const center=.995,half=.475;
   const length=Math.hypot(half,pull),tilt=Math.atan2(pull,half);
   if(pull>.005){
    for(const side of [-1,1])
     part(cube,wx-.04,center+side*half/2,wz-pull/2,.008,length,.009,'#f8f0e4','weapons','light','string',0,0,side*tilt);
   }else weapon(cube,wx-.04,center,wz,.008,2*half,.009,'#f8f0e4','light','string');
   if(socket.bow.aim>.45&&!releasedArrow){
    weapon(cube,wx-.15,.995,wz-pull,.22,.014,.014,'#dac4a8','dark');
    part(cone,wx-.26,.995,wz-pull,.035,.072,.035,'#f6f0e5','weapons','light',null,0,Math.PI/2);
   }
  }else if(pull>.005){""")
    change("  weapon(cube,wx-.115,.99,wz-pull,.22,.014,.014,'#dac4a8','dark');",
           "  if(!socket?.bow)weapon(cube,wx-.115,.99,wz-pull,.22,.014,.014,'#dac4a8','dark');")
    change("  weapon(cone,wx-.244,.99,wz-pull,.035,.072,.035,'#f6f0e5','light');",
           "  if(!socket?.bow)weapon(cone,wx-.244,.99,wz-pull,.035,.072,.035,'#f6f0e5','light');")
    change('  weapon(cube,-.20,.60,.15,.25,.32,.10,', '  weapon(cube,socket?.shield.x??-.20,socket?.shield.y??.60,socket?socket.shield.z+.035:.15,.25,.32,.10,')
    change('  weapon(cube,-.20,.60,.22,.16,.23,.06,', '  weapon(cube,socket?.shield.x??-.20,socket?.shield.y??.60,socket?socket.shield.z+.105:.22,.16,.23,.06,')
    change("  part(cube,.15,.69,.09+(gesture?.gripZ||0),.05,.90,.05,'#d4d4c4','weapons','light',null,0,gesture?.weaponRoll||0);", """
  const roll=gesture?.weaponRoll||0,gripOffset=.09;
  part(cube,socket?socket.x-gripOffset*Math.sin(roll):.15,
   socket?socket.y+gripOffset*Math.cos(roll):.69,
   socket?.z??(.09+(gesture?.gripZ||0)),.05,.90,.05,'#d4d4c4','weapons','light',null,0,roll);""")
    change("  const wx=hero?.145:.18,wz=(hero?.115:.10)+(gesture?.gripZ||0),lift=(gesture?.cast||0)*.18;",
           "  const wx=socket?.x??(hero?.145:.18),wz=socket?.z??((hero?.115:.10)+(gesture?.gripZ||0)),lift=socket?socket.y-.545:(gesture?.cast||0)*.18;")
    change("  weapon(cube,wx,.725+lift", """  if(captain===miraKit){
   const accent=([key,,base])=>!flash&&!allyTint&&miraKit.colors[key]?
    '#'+miraKit.colors[key].resolve('main',base).painted.color.getHexString():base;
   weapon(miraStaff,wx,lift,wz,1,1,1,accent(miraKit.accents[3]),'main','handle');
   weapon(ball,wx+.009,1.373+lift,wz,.046,.055,.046,accent(miraKit.accents[4]),'main','orb');
  }else{
  weapon(cube,wx,.725+lift""")
    change('  part(ball,wx,.545+lift,wz,.063,.067,.063,', '  } if(!socket)part(ball,wx,.545+lift,wz,.063,.067,.063,')
    change('  const swordPart=swordPose?',"""  const swordPart=socket?(m,px,py,pz,sx,sy,sz,c,group,shade,region)=>{
   const a=socket.swordRoll??(-.43-roll),b=socket.swordYaw??(.76+yaw);
   // Offset in facing space before part() applies the equipment scale and heading.
   // Ordinary palms sit closer to the guard than Bran's centered socket.
   const soldierGrip=!captain&&ordinary&&state.training&&infantryChoice==='equipped'&&
    (archetype==='hero'||archetype==='regiment');
   const forward=refined&&(captain===branKit||soldierGrip)?.029:0;
   const seat=refined&&captain===branKit?(SWORD_JOINS.guardTop+SWORD_JOINS.pommel)/2:
    refined&&soldierGrip?.025:0;
   const dy=py-(refined?SWORD_GRIP_ANCHOR:.655)-seat;
   part(m,socket.x-dy*Math.sin(a)*Math.cos(b),socket.y+dy*Math.cos(a),
    socket.z+forward+dy*Math.sin(a)*Math.sin(b),sx,sy,sz,c,group,shade,region,b,a);
  }:swordPose?""")
    change('  swordPart(ball,wx,.600','  if(!socket)swordPart(ball,wx,.600')
    change('  if(customShaft)part(shaft,wx,.690',"""  if(socket){
   const tilt=socket.lanceTilt??(.10+1.22*(gesture?.swing||0));
   const mounted=(mesh,h,w,l,d,color,shade,region)=>{
    const length=socket.lanceLength??1,dy=(h-(socket.lanceGrip??.485))*length;
    part(mesh,socket.x,socket.y+dy*Math.cos(tilt),socket.z+dy*Math.sin(tilt),w,l*length,d,color,
      mesh===customShaft?null:'weapons',shade,region,0,0,tilt);
   };
   // Seat the shortened shaft just inside the head without moving either endpoint.
   const join=socket.lanceLength ? .045 : 0;
   const diameter=captain===kaelKit?.038*.67:.038;
   mounted(shaft,.690+join/2,diameter,1.46+join,diameter,customShaft?'#ffffff':'#e0d3c0');
   if(captain===kaelKit)mounted(cube,socket.lanceGrip,.053*.67,.34,.053*.67,'#49352a','dark','handle');
   mounted(captain===kaelKit?kaelPoint:spearTip,1.455,1,1,1,'#f6efe2','light','tip');
   mounted(ball,1.416,.061,.044,.061,trim,'dark','tip');
  }else{
  if(customShaft)part(shaft,wx,.690""")
    change("  weapon(ball,wx,hero?1.535:1.416,wz,.061,.044,.061,trim,'dark','tip');",
           "  weapon(ball,wx,hero?1.535:1.416,wz,.061,.044,.061,trim,'dark','tip');\n  }")
    change('allyTint=otherAllyColor(s.owner);',
           'allyTint=otherAllyColor(infantryLab()&&infantryOwners?s.id%4:s.owner);')
    change(' prepareIndividualVisuals(state.time);',""" beginInfantry();
 const infantryStarted=performance.now();
 prepareIndividualVisuals(state.time);
 infantryCpu=performance.now()-infantryStarted;""")
    change(' finishBannerFrame();',' drawInfantryStudy();\n finishBannerFrame();')
    change('CAMERA_RADIUS,CAMERA_HEIGHT,cameraRig.z+', 'CAMERA_RADIUS,studyingInfantry()?6:CAMERA_HEIGHT,cameraRig.z+')
    change(' camera.lookAt(cameraRig.x,0,cameraRig.z);',' camera.lookAt(cameraRig.x,studyingInfantry()?.36:0,cameraRig.z);')
    change(' const sphereInstances=finishDraw();',' endInfantry();\n const sphereInstances=finishDraw();')
    change('submitBattlefieldScene();renderSelectedOutline();submitCanvasEffects();return;',
           'submitBattlefieldScene();renderSelectedOutline();submitCanvasEffects();infantryStatus();return;')
    change('const active=state.phase!==\'menu\'&&!state.training?gameplayAppearance:null;',
           "const active=state.phase!=='menu'?gameplayAppearance:null;")
    change('cameraRig.span=clamp(cameraRig.span,CAMERA_MIN_SPAN,CAMERA_MAX_SPAN);',
           "cameraRig.span=clamp(cameraRig.span,(state?.training||state?.phase==='showcase')?1:CAMERA_MIN_SPAN,CAMERA_MAX_SPAN);")
    change('clamp(old*factor,CAMERA_MIN_SPAN,CAMERA_MAX_SPAN)',
           "clamp(old*factor,infantryLab()?1:CAMERA_MIN_SPAN,CAMERA_MAX_SPAN)")
    # Preserve the stored manual choice separately from the live Training default.
    change('function loadDesktopCameraConfig(){', '''let trainingEdgeOverride;
function trainingEdgeEnabled(){
 return state?.training?(trainingEdgeOverride??isFullscreenActive()):desktopCameraNav.edgePanEnabled;
}
function loadDesktopCameraConfig(){''')
    change('  if(raw)setDesktopCameraConfig(JSON.parse(raw),false);','''  if(raw){
   const saved=JSON.parse(raw);
   setDesktopCameraConfig(saved,false);
   // The old default was true, including in snapshots saved for other sliders.
   if(saved.edgePanExplicit===true&&typeof saved.edgePanEnabled==='boolean'||
      saved.edgePanExplicit===undefined&&saved.edgePanEnabled===false)
    trainingEdgeOverride=saved.edgePanEnabled;
  }''')
    change(" if(!desktopCameraNav.edgePanEnabled)return 'disabled';"," if(!trainingEdgeEnabled())return 'disabled';")
    change(" if(edge)edge.checked=!!desktopCameraNav.edgePanEnabled;"," if(edge)edge.checked=trainingEdgeEnabled();\n if($('edgePanAuto'))$('edgePanAuto').hidden=!state?.training;")
    change("speed.disabled=!desktopCameraNav.edgePanEnabled;","speed.disabled=!trainingEdgeEnabled();")
    change('if(persist){\n  try{if(typeof localStorage', '''if(persist){
  if(typeof patch.edgePanEnabled==='boolean')trainingEdgeOverride=patch.edgePanEnabled;
  try{if(typeof localStorage''')
    change('JSON.stringify(desktopCameraNav)','JSON.stringify({...desktopCameraNav,edgePanExplicit:trainingEdgeOverride!==undefined})')
    change('<label for="edgePanSpeed"', '<button type="button" id="edgePanAuto" hidden>Use fullscreen default</button>\n  <label for="edgePanSpeed"')
    change("if($('edgePanSpeed')){",'''$('edgePanAuto').onclick=()=>{
 trainingEdgeOverride=undefined;
 setDesktopCameraConfig({});
};
function syncTrainingEdgeDefault(){
 if(!trainingEdgeEnabled())cancelDesktopEdgePan();
 syncDesktopCameraConfigUI();
}
document.addEventListener('fullscreenchange',syncTrainingEdgeDefault);
document.addEventListener('webkitfullscreenchange',syncTrainingEdgeDefault);
if($('edgePanSpeed')){''')
    # Omit obsolete Training markup and its unguarded event bindings.
    def omit(start,end):
        first = html.index(start)
        change(html[first:html.index(end,first)],'')
    omit('<details id="individualAnimationLab"','<label for="trainingFaction">')
    omit('<details class="trainingDetail" id="trainingMovementLab"','<section class="trainingDamage"')
    omit("$('individualAnimationMode').onchange=", "// Phase 2: training-only upgrade allocation.")
    change("$('individualDemoHint').textContent=", "if($('individualDemoHint'))$('individualDemoHint').textContent=")
    change('trainingLogCleared=false;state.training=true;', 'trainingLogCleared=false;state.training=true;lockCaptainLab();syncTrainingEdgeDefault();')
    change('<div id="trainingControls" class="trainingControls">',
           '<div id="trainingControls" class="trainingControls"><section id="infantryTrain" class="infantryPanel"></section>')
    change('<fieldset id="showcaseControls">','<fieldset id="showcaseControls"><section id="infantryShow" class="infantryPanel"></section>')
    change(' bindShowcaseControls();'," bindShowcaseControls();bindInfantry($('infantryShow'));")
    change('</style></head>',"""
.infantryPanel{display:grid;gap:6px;padding:10px;background:#192f38;border:1px solid #56727a;
 border-radius:9px;color:#ebf6ed;font-size:13px;margin:4px 0 8px;min-width:0}
.infantryPanel strong{letter-spacing:.12em;color:#f2d896;font-size:11px}
.infantryPanel select{width:100%}.infantryPanel .trainingActions{display:flex;gap:4px}
.infantryPanel button{flex:1;padding:6px 3px;font-size:11px}
.infantryPanel output{color:#a6ded1;font:11px/1.4 monospace}
.infantryPanel small{color:#c6d6d5;line-height:1.35}
.infantryKit{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.infantryKit label{display:grid;gap:3px;font-size:11px;color:#c3d4dc;min-width:0}
.infantryKit select{padding:5px 3px;font-size:11px}
.infantryPanel .infantryScale{display:flex;align-items:center;gap:6px}
.infantryPanel .infantryScale select{flex:1;width:0}
.infantryPanel button:hover{border-color:#f2d896}
.infantryPanel .infantryInspection{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px}
.infantryPanel .infantryInspection button{min-width:0}
#infantryTrain{background:#102a36;border-color:#41616e;gap:9px;padding:11px}
#infantryTrain strong{color:#f8d491;letter-spacing:.09em;font-size:12px}
#infantryTrain .roleScale{display:grid;gap:0;font-size:12px;color:#ecf4ee}
#infantryTrain .roleScale b{float:right;color:#f8d491;font-variant-numeric:tabular-nums}
#infantryTrain input[type=range]{width:100%;height:28px;margin:0;accent-color:#87d9c6;touch-action:pan-y}
#infantryTrain button{min-height:32px;font-weight:600;font-size:12px}
#infantryTrain button:focus-visible,#infantryTrain input:focus-visible{outline:2px solid #f8d491}
#infantryTrain .labGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
#infantryTrain button[data-drill=defaults]{background:#a1decf;color:#082733}
.kitPaint summary{cursor:pointer;color:#f2d896;padding:5px 0}
.kitPaint label{display:flex;align-items:center;justify-content:space-between;gap:3px}
.kitPaint input{width:34px;min-width:0;height:32px;padding:1px}
#infantryTrain small{font-size:11px;line-height:1.35}
#infantryTrain output{border-top:1px solid #43606b;padding-top:6px;line-height:1.55}
#trainingControls .trainingActions{flex-wrap:wrap}
@media(pointer:coarse){#infantryTrain button,#infantryTrain input[type=range]{min-height:38px}}
</style></head>""")
    change('function figurePaint(color){',(LAB/'lab.part').read_text()+'\nfunction figurePaint(color){')
    change('scheduleFrame();\n})();', "bindInfantry($('infantryTrain'));\n" + """
if(!developmentDiagnostics&&!bootParams.has('menu')&&startTrainingGround())captainDrill('defaults');
scheduleFrame();
})();""")
    # Consume the final anchor step once, before the existing independent
    # banner speed limiter. Its normal march, clearance and goal remain intact.
    change('   stepIndependentBanner(group,t,dt,travelling,slotsChanged', '''   if(state.training&&anchorHome!==undefined&&group.banner){
    const flag=group.banner;
    if(flag.arrival&&(flag.owner!==s||t<flag.last||t-flag.last>.25||dx*dx+dz*dz>=1)){
     flag.x=flag.goalX;flag.z=flag.goalZ;flag.arrival=false;
    }
    if(warbandCarry&&flag.home===anchorHome){
     flag.x-=dx;flag.z-=dz;
     flag.arrival=true;flag.owner=s;
    }
    if(flag.arrival)flag.last=t;
   }
   stepIndependentBanner(group,t,dt,travelling,slotsChanged''')
    change('steadyWarband&&!anchorWarband?cameraRig.yaw:undefined,anchorHome);','''steadyWarband&&!anchorWarband?cameraRig.yaw:undefined,anchorHome);
   if(group.banner?.arrival){
    const flag=group.banner;
    if((flag.x-flag.goalX)**2+(flag.z-flag.goalZ)**2<=1e-8){
     flag.x=flag.goalX;flag.z=flag.goalZ;flag.arrival=false;flag.owner=null;
    }
   }''')
    # Bind the step to the existing leader station, outside the slot allocator.
    change('  group.hero=hero;', '''  group.hero=hero;
  if(steadyWarband&&state.training&&hero&&captainProfile(s))
   stepCaptainStation(s,group,hero,t,dt,travelling);''')
    # The only opt-in site is the real drawSquad leader call.
    change('function figurePaint(color){',(LAB/'captains.part').read_text()+'\nfunction figurePaint(color){')
    change('releasedArrow=false,ready=0){','releasedArrow=false,ready=0,leader=null,station=null){')
    change('plant,planted?lunge*1.85:0);','plant,planted?lunge*1.85:0,null,false,false,ready,s,spearBand);')
    change(' const imported=ordinary&&',""" const captain=leader&&hero&&!enemy&&captainProfile(leader);
 if(captain){
  // Reuse Soldier weapon dimensions. Preserve the original leader root and lunge.
  if(knightStudies.has(leader))type='knight';
  const station=individualVisuals.get(leader.id)?.captainStep;
  if(station){motion=station.gait;walkPhase=station.localPhase;}
  hero=false;scale=1;
  const pulse=lungeWave(leader.attackPulse, .12,1);
  gesture={swing:pulse,draw:pulse,cast:pulse};
  if(captain!==kaelKit)ready=type==='lancer'?pulse:0;
 }
 const imported=!!captain||ordinary&&""")
    change('  const style=infantryPalette(type,archetype,allyTint,','  let style=infantryPalette(type,archetype,allyTint,')
    change('  if(station&&captain===kaelKit){','  if(captain)style=captainView(style,captain,type);\n  if(station&&captain===kaelKit){')
    change(' return {material,palette,batches:[],frame:-1};',
           ' const batches=[];return {material,palette,batches,groups:[batches],frame:-1};')
    change('for(const b of style.batches)b.count=0;', 'for(const group of style.groups)for(const b of group)b.count=0;')
    change('  for(const b of style.batches){','  for(const group of style.groups)for(const b of group){')
    change(' const bodyScale=style?.scaled?smallSoldierScale:figurineScale;',
           ' const profile=style?.profile,bodyScale=profile?captainPercent/100:style?.warband?followerPercent/100:style?.scaled?smallSoldierScale:figurineScale;')
    change('pose.equipmentScale=bodyScale*soldierEquipmentScale;',
           'pose.equipmentScale=bodyScale*soldierEquipmentScale*(profile?1.05:1);')
    change('  const grip=bow||knight||healer?',"""  const grip=profile?(bow||knight||healer?
   (i===4?profile.grips.free:i===2&&knight?profile.grips.shield:null):
   i===2?profile.grips[type]:null):bow||knight||healer?""")
    change(' const signal=forward?',""" if(profile&&type==='lancer')pose.lanceGrip=.438;
 const signal=forward?""")
    change('weapon(curvedBow,wx', 'weapon(captain===wrenKit?wrenBow:curvedBow,wx')
    change('const factor=socket.equipmentScale;', 'const factor=socket.equipmentScale*(captain===branKit?.94:1);')
    change('i===2 ? .020*cue', 'i===2 ? .020*cue+(profile===branKit?.018:0)')
    change('function figurePaint(color){', (LAB/'mounted-art.part').read_text()+
           (LAB/'mounted.part').read_text()+'\nfunction figurePaint(color){')
    change('</style></head>',(LAB/'mounted.css').read_text()+'</style></head>')
    change("bindInfantry($('infantryTrain'));","bindInfantry($('infantryTrain'));bindMounted($('infantryTrain'));")
    change(' walkVisualFrame++;',' updateMounted();walkVisualFrame++;')
    change(' drawInfantryStudy();',' drawInfantryStudy();drawMounted();')
    change("if(state.training&&trainingPlacementArmed&&!forced){keepArmedWhileShift", """if(mounted?.armed&&state.training){
  const dest=pickTile(p);
  if(dest){mounted.armed=false;mountedOrder(dest.x-MAP_CENTER.x,dest.z-(H-1)/2);mountedUI()}
  return true;
 }
 if(state.training&&trainingPlacementArmed&&!forced){keepArmedWhileShift""")
    # Only this assembled Solo permits portrait. The fullscreen request and
    # landscape lock/unlock handlers remain those of the pinned engine.
    change("const blocked=mobile&&(portraitViewport.matches||!!embeddedPortrait);",
           "const blocked=false;")
    change('</style></head>',(LAB/'portrait.css').read_text()+'</style></head>')
    change("if(!hudSettings.open)return;",
           "if(!hudSettings.open||event.target.closest?.('#reviewToggle'))return;")
    change("scheduleFrame();\n})();", (LAB/'portrait.part').read_text()+
           "\nbindPortraitReview();\nif(state.training&&bootParams.has('mounted'))mountedStart();\nscheduleFrame();\n})();")
    license_text=(directory.parent/'LICENSE').read_text()
    change('</head>', '<!--\n'+license_text+'\n-->\n</head>')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    args = parser.parse_args()
    output = ROOT/'dist'/ARTIFACT
    output.parent.mkdir(exist_ok=True)
    data = build(args.three)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
