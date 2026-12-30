"""P-VIS-03 / P04-C07 isolated Training Solo Small Duel presentation comparison.

Extends the pinned A01 dueling viewer cleanly without altering build.py,
build_dueling.py, or untouched A01 reproduction. Selectively integrates
EN-VIS-INT-01-P01's Meshy enemy rigid-section renderer, occupation controller,
and ground contact shadows, plus Modes A-E and independent diagnostic switches.
"""
from base64 import b64encode
import hashlib
import json
import math
from pathlib import Path
import struct

from build_dueling import build_dueling, LAB, one_replace, build

ROOT = Path(__file__).resolve().parent.parent
NAME = 'Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html'

# Exact EN-VIS-INT-01-P01 (8925945657b25cea68ecfd46a680e502abafbe2c) asset specs & SHA-256 verification.
ENEMY_VISUAL_SECTIONS = ('body', 'right_leg', 'right_arm', 'left_leg', 'left_arm')
ENEMY_GLB_COMPONENTS = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}
ENEMY_VISUAL_SPECS = (
    ('Swift', 'bd6662722ae1670a50f5eb31a45dfef3c23ca8dfdddd61609306880a57c0ad23', False),
    ('Wisp', '83010f33c5d111c46f3e7b91005d116a787f9b6ffab0676cc4dfd46ad2bf73df', True),
    ('Brute', '6d2c37613ade82f4c7ebcd504aa3e9989889115f4ece0f29af97ebb4c175edb3', False),
)


def _read_rigid_glb(payload):
    if len(payload) < 12 or struct.unpack_from('<4sII', payload) != (b'glTF', 2, len(payload)):
        raise ValueError('Expected a complete glTF 2.0 GLB')
    chunks = {}
    offset = 12
    while offset < len(payload):
        length, tag = struct.unpack_from('<I4s', payload, offset)
        offset += 8
        if offset + length > len(payload) or tag in chunks:
            raise ValueError('Invalid or duplicate GLB chunk')
        chunks[tag] = payload[offset : offset + length]
        offset += length
    return json.loads(chunks[b'JSON']), chunks[b'BIN\0']


def _read_glb_accessor(gltf, binary, index, kind):
    accessor = gltf['accessors'][index]
    component = accessor['componentType']
    if accessor['type'] != kind or accessor.get('sparse') or accessor.get('normalized'):
        raise ValueError(f'Unsupported accessor {index}')
    if kind == 'VEC3' and component != 5126 or kind == 'SCALAR' and component not in (5121, 5123, 5125):
        raise ValueError(f'Unsupported accessor component {index}')
    element = struct.Struct('<' + ENEMY_GLB_COMPONENTS[component] * (3 if kind == 'VEC3' else 1))
    view = gltf['bufferViews'][accessor['bufferView']]
    stride = view.get('byteStride', element.size)
    start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    end = start + (accessor['count'] - 1) * stride + element.size
    if view['buffer'] or stride < element.size or end > min(len(binary), view.get('byteOffset', 0) + view['byteLength']):
        raise ValueError(f'Invalid buffer range for accessor {index}')
    return [element.unpack_from(binary, start + i * stride) for i in range(accessor['count'])]


def _pack_vec3(vectors):
    return b64encode(b''.join(struct.pack('<3f', *point) for point in vectors)).decode('ascii')


def _prepare_enemy_model(asset_path, metadata_path, expected_sha256, *, attach_sword=False, indexed=True):
    payload = asset_path.read_bytes()
    actual_sha256 = hashlib.sha256(payload).hexdigest()
    if actual_sha256 != expected_sha256:
        raise ValueError(f'SHA-256 mismatch for enemy asset {asset_path.name}: {actual_sha256} != {expected_sha256}')
    meta = json.loads(metadata_path.read_text(encoding='utf-8'))
    gltf, binary = _read_rigid_glb(payload)
    if any(gltf.get(key) for key in ('skins', 'animations', 'images', 'textures', 'extensionsRequired')):
        raise ValueError(f'Expected rigid, untextured geometry in {asset_path.name}')
    if len(gltf['buffers']) != 1 or gltf['buffers'][0].get('uri') or len(gltf['materials']) != 1:
        raise ValueError(f'Expected one embedded binary buffer and shared material in {asset_path.name}')
    if meta['axes'] != {'up': '+Y', 'forward': '+Z', 'character_left': '+X'}:
        raise ValueError(f'Expected +Y up and +Z forward in {metadata_path.name}')
    (root_index,) = gltf['scenes'][gltf.get('scene', 0)]['nodes']
    root = gltf['nodes'][root_index]
    if set(root) - {'name', 'children', 'extras'}:
        raise ValueError(f'Expected an identity root node in {asset_path.name}')
    nodes = {gltf['nodes'][i]['name']: gltf['nodes'][i] for i in root['children']}
    if set(nodes) != set(ENEMY_VISUAL_SECTIONS) or len(root['children']) != len(ENEMY_VISUAL_SECTIONS):
        raise ValueError(f'Expected the five named rigid sections in {asset_path.name}')
    ground = meta['ground_y']
    height = meta['height_excluding_horns'] - ground
    if height <= 0:
        raise ValueError(f'Crown must be above the ground in {metadata_path.name}')
    grip = meta['right_hand_grip_approx_root_xyz'] if attach_sword else None
    parts = []
    for name in ENEMY_VISUAL_SECTIONS:
        node = nodes[name]
        if set(node) - {'name', 'mesh', 'translation', 'extras'}:
            raise ValueError(f'Expected translation-only leaf {name} in {asset_path.name}')
        (primitive,) = gltf['meshes'][node['mesh']]['primitives']
        if primitive.get('mode', 4) != 4 or primitive.get('material') != 0 or primitive.get('targets'):
            raise ValueError(f'Expected shared rigid triangles for {name} in {asset_path.name}')
        attrs = primitive['attributes']
        positions, colors, normals = (
            _read_glb_accessor(gltf, binary, attrs[key], 'VEC3') for key in ('POSITION', 'COLOR_0', 'NORMAL')
        )
        indices = [i for (i,) in _read_glb_accessor(gltf, binary, primitive['indices'], 'SCALAR')]
        if not (len(positions) == len(colors) == len(normals)) or len(indices) % 3 or any(i >= len(positions) for i in indices):
            raise ValueError(f'Invalid triangles or mismatched attributes in {name}')
        if any(not math.isfinite(x) for table in (positions, colors, normals) for row in table for x in row):
            raise ValueError(f'Nonfinite geometry in {name}')
        px, py, pz = node['translation']
        pivot = [px / height, (py - ground) / height, pz / height]
        normalized = [tuple(v / height for v in vertex) for vertex in positions]
        remap = None
        used = indices
        if indexed:
            unique, distinct, candidate = {}, [], []
            for vertex in indices:
                record = struct.pack('<9f', *normalized[vertex], *colors[vertex], *normals[vertex])
                if record not in unique:
                    unique[record] = len(distinct)
                    distinct.append(vertex)
                candidate.append(unique[record])
            if len(distinct) * 24 + len(candidate) * 2 < len(indices) * 24:
                used, remap = distinct, candidate
        part = {
            'name': name,
            'pivot': pivot,
            'triangles': len(indices) // 3,
            'positions': _pack_vec3(normalized[i] for i in used),
            'colors': _pack_vec3(colors[i] for i in used),
            'normals': _pack_vec3(normals[i] for i in used),
        }
        if remap is not None:
            part['indices'] = b64encode(struct.pack(f'<{len(remap)}H', *remap)).decode('ascii')
        if name == 'right_arm' and grip is not None:
            part['grip'] = [(coord - origin) / height for coord, origin in zip(grip, (px, py, pz), strict=True)]
        if name.endswith('_leg'):
            part['sole'] = list(dict.fromkeys(vertex for vertex in normalized if vertex[1] + pivot[1] < 0.075))
        parts.append(part)
    total = sum(part['triangles'] for part in parts)
    if total != meta['total_triangles']:
        raise ValueError(f'GLB triangle count {total} differs from its manifest in {asset_path.name}')
    return {
        'sourceSha256': actual_sha256,
        'triangles': total,
        'hornHeight': (meta['height_including_horns'] - ground) / height,
        'parts': parts,
    }


def pack_enemy_visual_assets(source):
    library = source / 'assets' / 'enemies'
    models = {}
    for archetype, expected_sha256, attach_sword in ENEMY_VISUAL_SPECS:
        glb = library / f'Veilwards_{archetype}_RigidSections.glb'
        meta = glb.with_suffix('.json')
        models[f'meshy-{archetype.lower()}'] = _prepare_enemy_model(
            glb, meta, expected_sha256, attach_sword=attach_sword, indexed=True,
        )
    return 'const ENEMY_VISUAL_ASSETS=' + json.dumps(models, separators=(',', ':')) + ';\n'


def small_duel(html):
    folder = LAB / 'small_duel'
    p01_enemy_js = (folder / 'p01_enemy_visual.part').read_text(encoding='utf-8')

    # Inject optional group-level enemy additional impact response inside P01 drawEnemyVisual
    # (strictly zero effect when duelState.impactResponse is OFF).
    p01_enemy_js = one_replace(
        p01_enemy_js,
        """  const tilt=.015+m.gait*.052+strike*(full?.16:.14)+follow*.085-load*profile.cue.weight*.78+fall*fall*1.18;
  const roll=idle*.45+m.bank*.105*freeze+profile.cue.weight*(load-.52*follow)+fall*.42*(index%2?1:-1);
  enemyVisualRoot.setFromEuler(enemyVisualEuler.set(tilt,m.heading,roll));
  const modelScale=scale*(1-.23*fall*fall);""",
        """  const eImp=typeof sampleEnemyImpact==='function'?sampleEnemyImpact(e,m,time,strike):0;
  const eImpTilt=eImp>1e-5?clamp(e._impZ||0,-.8,1)*.12:0;
  const eImpRoll=eImp>1e-5?clamp(e._impX||0,-.6,.6)*.09:0;
  const tilt=.015+m.gait*.052+strike*(full?.16:.14)+follow*.085-load*profile.cue.weight*.78+fall*fall*1.18+eImpTilt;
  const roll=idle*.45+m.bank*.105*freeze+profile.cue.weight*(load-.52*follow)+fall*.42*(index%2?1:-1)+eImpRoll;
  enemyVisualRoot.setFromEuler(enemyVisualEuler.set(tilt,m.heading,roll));
  const modelScale=scale*(1-.23*fall*fall)*(1-.032*eImp);""",
    )
    p01_enemy_js = one_replace(
        p01_enemy_js,
        '  const y=footY-.85*compression+.010*ratio+lift-.118*fall*fall*ratio;',
        '  const y=footY-.85*compression+.010*ratio+lift-.118*fall*fall*ratio-.014*eImp*ratio;',
    )

    # 1. Pack verified ENEMY_VISUAL_ASSETS inside the engine IIFE so both browser
    # and Node host harnesses resolve it in lexical scope.
    enemy_assets_js = pack_enemy_visual_assets(ROOT / 'src')
    html = one_replace(
        html,
        "(()=>{'use strict';",
        "(()=>{'use strict';\n" + enemy_assets_js,
    )

    # 2. P01 engine hook: growPaintedFigureBatch optional instanceColors=true (batchColorAttrs === 0).
    html = one_replace(
        html,
        """function growPaintedFigureBatch(geometry,previous,name){
 const capacity=previous?previous.instanceMatrix.count*2:32;
 const batch=new THREE.InstancedMesh(geometry,paintedVertexMaterial('#ffffff'),capacity);
 batch.name=name;
 // Match the individual meshes in both the camera and light views.
 batch.frustumCulled=false;
 batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  .setUsage(THREE.DynamicDrawUsage);
 batch.count=previous?.count??0;
 if(previous){
  batch.instanceMatrix.array.set(previous.instanceMatrix.array);
  batch.instanceColor.array.set(previous.instanceColor.array);""",
        """function growPaintedFigureBatch(geometry,previous,name,instanceColors=true){
 const capacity=previous?previous.instanceMatrix.count*2:32;
 const batch=new THREE.InstancedMesh(geometry,paintedVertexMaterial('#ffffff'),capacity);
 batch.name=name;
 // Match the individual meshes in both the camera and light views.
 batch.frustumCulled=false;
 batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 if(instanceColors)batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  .setUsage(THREE.DynamicDrawUsage);
 batch.count=previous?.count??0;
 if(previous){
  batch.instanceMatrix.array.set(previous.instanceMatrix.array);
  if(instanceColors)batch.instanceColor.array.set(previous.instanceColor.array);""",
    )

    # 3. P01 engine hook: releaseLostRenderResources & clearIndividualVisuals.
    html = one_replace(
        html,
        ' for(const batch of figureSilhouetteBatches.values())batch.userData.allocateInstanceBuffers=true;',
        ' for(const batch of figureSilhouetteBatches.values())batch.userData.allocateInstanceBuffers=true;\n'
        ' if(typeof releaseEnemyVisualResources===\'function\')releaseEnemyVisualResources();',
    )
    html = one_replace(
        html,
        ' individualVisualTime=null;individualVisualPhase=null;individualVisualBattle=null;\n}',
        ' individualVisualTime=null;individualVisualPhase=null;individualVisualBattle=null;\n'
        ' if(typeof resetEnemyVisualPresentation===\'function\')resetEnemyVisualPresentation();\n}',
    )

    # 4. P01 engine hook: beginLooseMarch / stepLooseMarch / advanceFormationOffset / stepCoordinated adapters.
    html = one_replace(
        html,
        """function beginLooseMarch(s,m,t,steadyRegiment=false){
 const {off,gesture}=m,regiment=s.archetype==='regiment';
 const max=looseMarchLimits[s.archetype]-.20,scale=Math.min(regiment?(steadyRegiment?1:1.14):1.04,""",
        """function beginLooseMarch(s,m,t,steadyRegiment=false,limit=looseMarchLimits[s.archetype]){
 const {off,gesture}=m,regiment=s.archetype==='regiment';
 const max=limit-.20,scale=Math.min(regiment?(steadyRegiment?1:1.14):1.04,""",
    )
    html = one_replace(
        html,
        """function stepLooseMarch(s,m,heading,dx,dz,t,dt,consolidated,waypoint,spread,steadyRegiment=false){
 const {off}=m,limit=looseMarchLimits[s.archetype];
 const oldX=off.x-dx,oldZ=off.z-dz;
 const lag=oldX*oldX+oldZ*oldZ;
 if(t<m.departAt&&lag<(limit-.10)**2){
  off.x=oldX;off.z=oldZ;m.localMoving=false;
  return;
 }""",
        """function stepLooseMarch(s,m,heading,dx,dz,t,dt,consolidated,waypoint,spread,steadyRegiment=false,motion){
 const {off}=m,limit=motion?.limit??looseMarchLimits[s.archetype];
 const oldX=motion?off.x:off.x-dx,oldZ=motion?off.z:off.z-dz;
 const lag=oldX*oldX+oldZ*oldZ;
 if(t<m.departAt&&lag<(limit-.10)**2){
  if(motion){motion.move(m,oldX,oldZ,dt);return;}
  off.x=oldX;off.z=oldZ;m.localMoving=false;
  return;
 }""",
    )
    html = one_replace(
        html,
        """ let x=oldX+(goalX-oldX)*mix+dx*(1-mix)*.88;
 let z=oldZ+(goalZ-oldZ)*mix+dz*(1-mix)*.88;
 if(x*x+z*z>limit*limit){""",
        """ const correction=mix*(motion?.stationScale??1);
 let x=oldX+(goalX-oldX)*correction+dx*(1-mix)*.88;
 let z=oldZ+(goalZ-oldZ)*correction+dz*(1-mix)*.88;
 if(motion){motion.move(m,x,z,dt);return;}
 if(x*x+z*z>limit*limit){""",
    )
    html = one_replace(
        html,
        """function advanceFormationOffset(s,off,gx,gz,dt,speed,minSpeed=.55){
 const dx=gx-off.x,dz=gz-off.z,distance2=dx*dx+dz*dz;
 if(distance2<=1e-10||dt<=0)return 0;
 const distance=Math.sqrt(distance2),step=Math.min(distance,dt*Math.min(speed,minSpeed+6*distance));""",
        """function advanceFormationOffset(s,off,gx,gz,dt,speed,minSpeed=.55,response=1){
 const dx=gx-off.x,dz=gz-off.z,distance2=dx*dx+dz*dz;
 if(distance2<=1e-10||dt<=0)return 0;
 const distance=Math.sqrt(distance2),step=Math.min(distance,dt*Math.min(speed,response*(minSpeed+6*distance)));""",
    )
    html = one_replace(
        html,
        """function stepCoordinated(s,m,group,hero,target,dt,marching,waypoint,speedLimit=m.isBanner?1.5:m.profile.step){
 const off=m.off;
 let gx=waypoint?.x??m.detour?.x??m.goalX,gz=waypoint?.z??m.detour?.z??m.goalZ;
 if(group.formationSpread&&!m.isBanner&&!m.detour){
  const lateral=group.layout.soldiers[m.stationSlot??m.slot][0];
  const x=gx+lateral*group.formationSpreadX,z=gz+lateral*group.formationSpreadZ;
  // Leave an already accepted destination alone if expansion cannot fit.
  if(x*x+z*z<=looseMarchLimits.hero**2){gx=x;gz=z;}
 }
 const dx=gx-off.x,dz=gz-off.z;
 const distance2=dx*dx+dz*dz;
 let moved=0;
 if(distance2<=.018**2){
  m.detour=null;
  m.velocity=0;
 }else if(dt>0){
  const distance=Math.sqrt(distance2);
  const speed=Math.min(speedLimit,.38+6*distance,(m.velocity||0)+8*dt);
  const step=Math.min(distance,speed*dt),ux=dx/distance,uz=dz/distance;
  const x=off.x+ux*step,z=off.z+uz*step;
  const clearanceHero=m.isBanner&&group.members.size===1?null:hero;
  if(canMoveOccupation(s,m,x,z,group,clearanceHero,target)){
   off.x=x;off.z=z;moved=step;m.velocity=step/dt;
  }else if(waypoint){
   m.heroYield=null;m.velocity=0;
  }else{
   m.velocity=0;
   if(!m.triedSidestep){
    m.triedSidestep=true;
    const side=m.slot%2?1:-1;
    for(const sign of [side,-side]){
     const sx=off.x+.055*ux+.17*uz*sign,sz=off.z+.055*uz-.17*ux*sign;
     if(canMoveOccupation(s,m,sx,sz,group,clearanceHero,target)&&
        canMoveOccupation(s,m,(sx+off.x)*.5,(sz+off.z)*.5,group,clearanceHero,target)){
      m.detour={x:sx,z:sz};break;
     }
    }
   }else m.detour=null;
   if(!m.detour){
    m.goalX=off.x;m.goalZ=off.z;
    group.stalled=true;
   }
  }
 }""",
        """const coordinatedAcceleration=8;
function stepCoordinated(s,m,group,hero,target,dt,marching,waypoint,speedLimit=m.isBanner?1.5:m.profile.step,motion){
 const off=m.off;
 let gx=waypoint?.x??m.detour?.x??m.goalX,gz=waypoint?.z??m.detour?.z??m.goalZ;
 if(group.formationSpread&&!m.isBanner&&!m.detour){
  const lateral=group.layout.soldiers[m.stationSlot??m.slot][0];
  const x=gx+lateral*group.formationSpreadX,z=gz+lateral*group.formationSpreadZ;
  // Leave an already accepted destination alone if expansion cannot fit.
  if(x*x+z*z<=looseMarchLimits.hero**2){gx=x;gz=z;}
 }
 const dx=gx-off.x,dz=gz-off.z;
 const distance2=dx*dx+dz*dz;
 let moved=0;
 if(distance2<=.018**2){
  m.detour=null;
  if(motion)motion.move(m,off.x,off.z,dt);
  else m.velocity=0;
 }else if(dt>0){
  const distance=Math.sqrt(distance2);
  const response=motion?.stationScale??1;
  const speed=Math.min(speedLimit,response*(.38+6*distance),(m.velocity||0)+coordinatedAcceleration*response*dt);
  const step=Math.min(distance,speed*dt),ux=dx/distance,uz=dz/distance;
  const x=off.x+ux*step,z=off.z+uz*step;
  const clearanceHero=m.isBanner&&group.members.size===1?null:hero;
  if(motion?motion.canMove(m,x,z):canMoveOccupation(s,m,x,z,group,clearanceHero,target)){
   if(motion)moved=motion.move(m,x,z,dt);
   else{off.x=x;off.z=z;moved=step;m.velocity=step/dt;}
  }else if(waypoint){
   m.heroYield=null;if(motion)motion.move(m,off.x,off.z,dt);else m.velocity=0;
  }else{
   if(motion)motion.move(m,off.x,off.z,dt);
   else m.velocity=0;
   if(!m.triedSidestep){
    m.triedSidestep=true;
    const side=m.slot%2?1:-1;
    for(const sign of [side,-side]){
     const sx=off.x+.055*ux+.17*uz*sign,sz=off.z+.055*uz-.17*ux*sign;
     const mx=(sx+off.x)*.5,mz=(sz+off.z)*.5;
     if(motion?motion.canMove(m,sx,sz)&&motion.canMove(m,mx,mz):
        canMoveOccupation(s,m,sx,sz,group,clearanceHero,target)&&canMoveOccupation(s,m,mx,mz,group,clearanceHero,target)){
      m.detour={x:sx,z:sz};break;
     }
    }
   }else m.detour=null;
   if(!m.detour){
    m.goalX=off.x;m.goalZ=off.z;
    group.stalled=true;
   }
  }
 }
 if(motion)return;""",
    )

    # 5. P01 combat hooks: observeEnemyOccupationTarget & recordEnemyOccupationStrike (exact 1.10 reach preserved).
    html = one_replace(
        html,
        """ if(state.training&&e.trainingDummy&&!state.trainingEnemyAttacks){e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);continue;}
 if(state.pointControl&&typeof pointControlEnemyStep==='function'&&pointControlEnemyStep(e,dt))continue;
 const near=closestActiveAlly(e,(state.training?99:2.5)-1e-7);const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});if(!t){e.route=[];continue;}const d=dist(e,t);
 if(d<1.1){
  // Engaged enemies stop marching and snap to the threat as readily as allies.
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);
  e.heading=stepAngle(e.heading||0,Math.atan2(t.x-e.x,t.z-e.z),19*dt);
  if(e.attack<=0){
   e.attack=e.rate;e.attackPulse=.23;const enemyAction=beginCombatAction(e,'enemy',{source:'enemy-basic'});
   const dx=t.x-e.x,dz=t.z-e.z,dl=Math.hypot(dx,dz)||1;e.strikeDir={x:dx/dl,z:dz/dl};
   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}
   else resolveIncomingAllyDamage(enemyAction,t,enemyAction.offense.combinedATK,e);
  }}""",
        """ if(state.training&&e.trainingDummy&&!state.trainingEnemyAttacks){
  if(typeof observeEnemyOccupationTarget==='function')observeEnemyOccupationTarget(e,null,Infinity,1.1,'hold');
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);continue;
 }
 if(state.pointControl&&typeof pointControlEnemyStep==='function'&&pointControlEnemyStep(e,dt))continue;
 const near=closestActiveAlly(e,(state.training?99:2.5)-1e-7);const t=near||(state.training?null:{...CRYSTAL_TILE,beacon:true});
 if(!t){if(typeof observeEnemyOccupationTarget==='function')observeEnemyOccupationTarget(e,null,Infinity,1.1,'invalid');e.route=[];continue;}
 const d=dist(e,t);
 if(!t.beacon&&typeof observeEnemyOccupationTarget==='function')observeEnemyOccupationTarget(e,t,d,1.1);
 if(d<1.1){
  // Engaged enemies stop marching and snap to the threat as readily as allies.
  e.route=[];e.moveVelocity=Math.max(0,(e.moveVelocity||0)-enemyMarchProfile(e).brake*dt);
  e.heading=stepAngle(e.heading||0,Math.atan2(t.x-e.x,t.z-e.z),19*dt);
  if(e.attack<=0){
   e.attack=e.rate;e.attackPulse=.23;const enemyAction=beginCombatAction(e,'enemy',{source:'enemy-basic'});
   const dx=t.x-e.x,dz=t.z-e.z,dl=Math.hypot(dx,dz)||1;e.strikeDir={x:dx/dl,z:dz/dl};
   if(!t.beacon&&typeof recordEnemyOccupationStrike==='function')recordEnemyOccupationStrike(e,t);
   if(t.beacon){if(resolveBeaconHit(enemyAction))return;}
   else resolveIncomingAllyDamage(enemyAction,t,enemyAction.offense.combinedATK,e);
  }}""",
    )

    # 6. Confirmed damage and protected-contact visual observation hooks for Independent Switch 1.
    # Zero modification to damage math, ordering, authoritative immunity, lifesteal, or facing!
    html = one_replace(
        html,
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n return actual;",
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n"
        " if(typeof recordDuelImpact==='function'){\n"
        "  if(removed>0&&!defense.invulnerable)recordDuelImpact('enemy',target,actor,removed,state.time,false);\n"
        "  else if(defense.invulnerable&&amount>0&&!target.trainingDummy&&typeof duelState!=='undefined'&&duelState.active&&duelState.invincibleEnemies){\n"
        "   const nominal=amount*Math.max(0,1-(defense.netDR||0));\n"
        "   if(nominal>0)recordDuelImpact('enemy',target,actor,nominal,state.time,true);\n"
        "  }\n"
        " }\n"
        " return actual;",
    )
    html = one_replace(
        html,
        " if(defense.invulnerable){\n"
        "  const before=combatRecorderBefore(target,'ally');\n"
        "  combatRecorderDamage(action,target,before,incoming?.raw??amount,0,defense,0);return 0;\n"
        " }",
        " if(defense.invulnerable){\n"
        "  const before=combatRecorderBefore(target,'ally');\n"
        "  combatRecorderDamage(action,target,before,incoming?.raw??amount,0,defense,0);\n"
        "  if(typeof duelState!=='undefined'&&duelState.active&&duelState.invincibleAllies&&target.invulnerable===true){\n"
        "   const rawIn=incoming&&Number.isFinite(incoming.raw)?incoming.raw:amount;\n"
        "   const nominal=rawIn*Math.max(0,1-(defense.netDR||0));\n"
        "   if(nominal>0){\n"
        "    target.flash=.16;\n"
        "    if(typeof recordDuelImpact==='function')recordDuelImpact('ally',target,attacker,nominal,state.time,true);\n"
        "   }\n"
        "  }\n"
        "  return 0;\n"
        " }",
    )
    html = one_replace(
        html,
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n // Keep the ordinary enemy's reaction-before-defeat ordering.",
        " dispatchCombatEffects('damage',action,{target,amount:actual});\n"
        " if(actual>0&&typeof recordDuelImpact==='function')recordDuelImpact('ally',target,attacker,actual,state.time,false);\n"
        " // Keep the ordinary enemy's reaction-before-defeat ordering.",
    )

    # 7. P01 rendering hooks: drawEnemy, drawFieldHealthPills (with HP visibility toggle), render, drawFrame.
    html = one_replace(
        html,
        'function drawEnemy(e,t){\n // Defeated Training records remain available to Reset Combat, not rendering.',
        p01_enemy_js + '\nfunction drawEnemy(e,t){\n'
        ' if(typeof enemyVisualHasRemodel===\'function\'&&enemyVisualHasRemodel(e)){drawEnemyVisual(e,t,false);return;}\n'
        ' // Defeated Training records remain available to Reset Combat, not rendering.',
    )

    # Field HP pills: render both friendly white-outlined pills and enemy red-outlined pills,
    # consistently hidden/shown across both sides by duelState.hpVisible.
    html = one_replace(
        html,
        """function drawFieldHealthPills(){
 const {w,h}=playableView,pixelsPerTile=h/cameraRig.span;
 const width=clamp(pixelsPerTile*.82,18,clamp(w*.046,18,44));
 const height=clamp(pixelsPerTile*.13,4.5,w<760?5.5:6.5);
 const radius=height/2,offset=clamp(pixelsPerTile*.30,5,19);
 fxCtx.save();fxCtx.strokeStyle='#f1f6f5';fxCtx.lineWidth=1;
 for(const s of state.squads){
  if(s.retired||!s.alive)continue;
  const anchor=project(s.x,terrain(s.x,s.z),s.z);
  const x=anchor.x-width/2,y=anchor.y+offset;
  if(x<-width||x>w||y<-height||y>h)continue;
  const health=clamp(s.hp/s.maxHp,0,1),critical=health>0&&health<=.25;
  const fill=critical?'#f26969':health<.55?'#e5b365':'#80bda7';
  fxCtx.globalAlpha=critical?1:.80;
  fxCtx.fillStyle=health===1?fill:critical?'#4e2930':'#182932';
  fxCtx.beginPath();fxCtx.roundRect(x,y,width,height,radius);fxCtx.fill();
  if(health>0&&health<1){
   fxCtx.save();fxCtx.clip();
   fxCtx.fillStyle=fill;
   fxCtx.fillRect(x,y,width*health,height);fxCtx.restore();
  }
  fxCtx.stroke();
 }
 fxCtx.restore();
}""",
        """function drawFieldHealthPills(){
 if(typeof duelState!=='undefined'&&duelState.active&&!duelState.hpVisible)return;
 const {w,h}=playableView,pixelsPerTile=h/cameraRig.span;
 const width=clamp(pixelsPerTile*.82,18,clamp(w*.046,18,44));
 const height=clamp(pixelsPerTile*.13,4.5,w<760?5.5:6.5);
 const radius=height/2,offset=clamp(pixelsPerTile*.30,5,19);
 fxCtx.save();fxCtx.lineWidth=1;
 const drawPill=(unit,outline)=>{
  const anchor=project(unit.x,terrain(unit.x,unit.z),unit.z);
  const x=anchor.x-width/2,y=anchor.y+offset;
  if(x<-width||x>w||y<-height||y>h)return;
  const health=clamp(unit.hp/unit.maxHp,0,1),critical=health>0&&health<=.25;
  const fill=critical?'#f26969':health<.55?'#e5b365':'#80bda7';
  fxCtx.globalAlpha=critical?1:.80;
  fxCtx.strokeStyle=outline;
  fxCtx.fillStyle=health===1?fill:critical?'#4e2930':'#182932';
  fxCtx.beginPath();fxCtx.roundRect(x,y,width,height,radius);fxCtx.fill();
  if(health>0&&health<1){
   fxCtx.save();fxCtx.clip();
   fxCtx.fillStyle=fill;
   fxCtx.fillRect(x,y,width*health,height);fxCtx.restore();
  }
  fxCtx.stroke();
 };
 if(usesBattlefieldReadabilityAnimation())for(const s of state.squads){
  if(!s.retired&&s.alive)drawPill(s,'#f1f6f5');
 }
 if(typeof enemyVisualHasRemodel==='function'&&typeof enemyVisualActive==='function'&&enemyVisualActive()){
  for(const e of state.enemies){
   if(e.hp>0&&enemyVisualHasRemodel(e))drawPill(e,'#ff3948');
  }
 }
 fxCtx.restore();
}""",
    )
    html = one_replace(
        html,
        ' if(usesBattlefieldReadabilityAnimation())drawFieldHealthPills();',
        ' if(usesBattlefieldReadabilityAnimation()||(typeof enemyVisualActive===\'function\'&&enemyVisualActive()))drawFieldHealthPills();',
    )

    # Render frame begin/finish for P01 enemy visual batches & contact shadows.
    html = one_replace(
        html,
        """ const pieces=[...state.enemies.map(e=>({d:e.x+e.z,e,type:'enemy'})),...state.squads.map(s=>({d:s.x+s.z,e:s,type:'squad'}))];
 for(const p of pieces){p.type==='squad'?drawSquad(p.e,state.time):drawEnemy(p.e,state.time)}
 if(state?.pointControl&&typeof drawPointControlDormantEnemies==='function')drawPointControlDormantEnemies(state.time);
 drawInfantryStudy();""",
        """ const hasEnemyVisuals=typeof beginEnemyVisualFrame==='function'&&typeof enemyVisualActive==='function'&&enemyVisualActive();
 let enemyVisualCpuMs=0;
 if(hasEnemyVisuals)beginEnemyVisualFrame(state.time);
 const pieces=[...state.enemies.map(e=>({d:e.x+e.z,e,type:'enemy'})),...state.squads.map(s=>({d:s.x+s.z,e:s,type:'squad'}))];
 for(const p of pieces){
  if(p.type==='squad')drawSquad(p.e,state.time);
  else if(capture&&hasEnemyVisuals){
   const started=performance.now();drawEnemy(p.e,state.time);enemyVisualCpuMs+=performance.now()-started;
  }else drawEnemy(p.e,state.time);
 }
 if(state?.pointControl&&typeof drawPointControlDormantEnemies==='function')drawPointControlDormantEnemies(state.time);
 const enemyVisualFinish=capture&&hasEnemyVisuals?performance.now():0;
 const enemyVisualCasters=hasEnemyVisuals?finishEnemyVisualFrame(state.time,capture):0;
 if(enemyVisualFinish)capture.add('enemyVisualPoseAndUpload',enemyVisualCpuMs+performance.now()-enemyVisualFinish);
 drawInfantryStudy();""",
    )
    html = one_replace(
        html,
        ' lastShadowCasterCount=sphereInstanceCasters+(shadowsEnabled?figureSilhouetteFrame.instances:0);',
        ' lastShadowCasterCount=(typeof enemyVisualCasters===\'number\'?enemyVisualCasters:0)+sphereInstanceCasters+(shadowsEnabled?figureSilhouetteFrame.instances:0);',
    )

    # drawFrame: use smallDuelStep and updateEnemyOccupation right after authoritative step.
    html = one_replace(
        html,
        '  if(guest)updateGuestPresentation(dt);else miniatureStep(dt,frameDelta);',
        '  if(guest)updateGuestPresentation(dt);else smallDuelStep(dt,frameDelta);\n'
        '  if(typeof updateEnemyOccupation===\'function\'){\n'
        '   const poseStarted=capture?performance.now():0;\n'
        '   updateEnemyOccupation();\n'
        '   if(capture)capture.add(\'enemyVisualController\',performance.now()-poseStarted);\n'
        '  }',
    )

    # 8. Insert Modes A-E & switches right before combatFootwork, and dispatch friendly melee through stepSmallDuelFootwork.
    modes_js = (folder / 'modes.part').read_text(encoding='utf-8')
    html = one_replace(
        html,
        'function combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){',
        modes_js + '\nfunction combatFootwork(s,g,t,dt,dx,dz,moving,changed,cells){\n'
        ' if(stepSmallDuelFootwork(s,g,t,dt,dx,dz,moving,changed,cells))return;',
    )

    # 9. Apply local pose overlays (Modes B, C, D & friendly additional impact response) cleanly
    # in sampleMiniature, captainLeg, captainCurve, poseCaptain, equipCommander, submitMiniature, and equipMiniature.
    # Modes A, C, and E keep exact A01 math when !p.dStrongActive; Modes B and D use coherent hip-pivot
    # upper-body articulation (feet strictly planted) and peer-safe weapon/guard overlays.
    html = one_replace(
        html,
        ' if(p.preparedMelee&&!m.captain)samplePreparation(s,p,m,t,s.type===\'lancer\');\n return p;',
        ' if(p.preparedMelee&&!m.captain)samplePreparation(s,p,m,t,s.type===\'lancer\');\n'
        ' sampleDuelPoseOverlay(s,m,p,t);\n return p;',
    )
    html = one_replace(
        html,
        ' hipJoint.set(side*.029+(p.wfBodyX||0),.18+p.rise+(p.wfBodyY||0),p.weight+(p.wfBodyZ||0));',
        ' hipJoint.set(side*.029+(p.wfBodyX||0)+(p.dBodyShiftX||0),.18+p.rise+(p.wfBodyY||0),p.weight+(p.wfBodyZ||0)+(p.dBodyShiftZ||0));',
    )
    html = one_replace(
        html,
        '  p.lean=.054*p.stance+.115*p.extend-.032*p.load;\n }',
        '  p.lean=.054*p.stance+.115*p.extend-.032*p.load+(p.dBodyLean||0);\n'
        '  p.rise+=(p.dBodyRise||0);\n }',
    )
    html = one_replace(
        html,
        ' beltFrame.makeRotationX(p.lean);\n'
        ' beltFrame.setPosition(p.wfBodyX||0,p.rise+(p.wfBodyY||0)+.18*(1-Math.cos(p.lean)),p.weight+(p.wfBodyZ||0)-.18*Math.sin(p.lean));',
        ' if(p.dBodyRoll||p.dBodyTwist){\n'
        '  beltFrame.makeRotationFromEuler(duelPivotEuler.set(p.lean,p.dBodyTwist||0,p.dBodyRoll||0,\'YXZ\'));\n'
        '  const be=beltFrame.elements;\n'
        '  beltFrame.setPosition((p.wfBodyX||0)+(p.dBodyShiftX||0)-be[4]*.18,p.rise+(p.wfBodyY||0)+.18*(1-be[5]),p.weight+(p.wfBodyZ||0)+(p.dBodyShiftZ||0)-be[6]*.18);\n'
        ' }else{\n'
        '  beltFrame.makeRotationX(p.lean);\n'
        '  beltFrame.setPosition((p.wfBodyX||0)+(p.dBodyShiftX||0),p.rise+(p.wfBodyY||0)+.18*(1-Math.cos(p.lean)),p.weight+(p.wfBodyZ||0)+(p.dBodyShiftZ||0)-.18*Math.sin(p.lean));\n'
        ' }',
    )
    html = one_replace(
        html,
        """ p.angle=spear?.18+ready*(1.48-.18)-p.lean:
  .26+.31*guard+(chop?-.90:.57)*a+(chop?1.28:.93)*e-p.lean;
 p.handY=spear?.184+.054*ready-.011*a+.011*e:
  .208+.035*guard+(chop?.095:-.020)*a+(chop?-.032:.009)*e;
 p.handZ=spear?.086+.044*ready-.044*a+.095*e:
  .086+.031*guard-.031*a+.081*e;""",
        """ const cRec=p.dStrongActive?0:(p.dRecEnv||0);
 p.angle=(spear?.18+ready*(1.48-.18)+(p.dGuardSpearPitch||0):
  .26+.31*guard+(chop?-.90:.57)*a+(chop?1.28:.93)*e-.34*cRec+(p.dGuardSwordA||0))-p.lean;
 p.handY=spear?.184+.054*ready-.011*a+.011*e:
  .208+.035*guard+(chop?.095:-.020)*a+(chop?-.032:.009)*e-.020*cRec+(p.dGuardSwordY||0);
 p.handZ=spear?.086+.044*ready-.044*a+.095*e:
  .086+.031*guard-.031*a+.081*e-.036*cRec+(p.dGuardSwordZ||0);""",
    )
    html = one_replace(
        html,
        """ miniRig.rotation.set(p.angle*p.open-(spear?p.lean*(1-p.open):0),0,0,'YXZ');
 if(!spear)miniRig.rotateY(-Math.PI/2);
 miniAxis.copy(miniUp).applyQuaternion(miniRig.quaternion);
 miniRig.position.copy(firstGrip);miniRig.scale.setScalar(1);miniPut(kit.weapon);
 if(spear){
  firstGrip.addScaledVector(miniAxis,-Math.max(0,(firstGrip.z-.090)*.58));
  secondGrip.copy(firstGrip).addScaledVector(miniAxis,.060);
  miniElbow.set(-.108,.176+.021*ready,.055+.081*e-.022*a);
  captainArm(s.type,-1,miniElbow,firstGrip);
 }else{
  secondGrip.copy(firstGrip);
  miniElbow.set(-.096,.211,.050);
  firstGrip.set(-.114,.209+.038*guard,.092+.034*guard);
  captainArm(s.type,-1,miniElbow,firstGrip);
  miniRig.quaternion.identity();miniRig.scale.setScalar(1);miniRig.position.copy(firstGrip);miniPut(bucklers);
 }""",
        """ if(p.dStrongActive){
  if(spear){
   // When front followers hold p.open narrow (upright spear in front of chest), keep pitch
   // gently forward-neutral and express guard through outward (-X) cant + axial slide so the
   // shaft never clips Kael's head/hair or front peers.
   const safePitch=p.open<.5?clamp(-(p.dStrongSpearPitch||0)*.28,-.04,.16):(p.dStrongSpearPitch||0);
   const safeRoll=Math.max(0,p.dStrongSpearRoll||0);
   miniRig.rotation.set(p.angle*p.open-p.lean*(1-p.open)+safePitch,0,safeRoll,'YXZ');
   miniAxis.copy(miniUp).applyQuaternion(miniRig.quaternion);
   const sAx=p.dStrongSpearSlide||0;
   if(sAx)firstGrip.addScaledVector(miniAxis,sAx);
   miniRig.position.copy(firstGrip);miniRig.scale.setScalar(1);miniPut(kit.weapon);
   firstGrip.addScaledVector(miniAxis,-Math.max(0,(firstGrip.z-.090)*.58));
   secondGrip.copy(firstGrip).addScaledVector(miniAxis,.060);
   miniElbow.set(-.108,.176+.021*ready,.055+.081*e-.022*a);
   captainArm(s.type,-1,miniElbow,firstGrip);
  }else{
   const safeZ=p.open<.85?Math.min(.008,p.dStrongSwordZ||0):(p.dStrongSwordZ||0);
   const safeA=p.open<.85?Math.min(.10,p.dStrongSwordA||0):(p.dStrongSwordA||0);
   firstGrip.x+=(p.dStrongSwordX||0);
   firstGrip.y+=(p.dStrongSwordY||0);
   firstGrip.z+=safeZ;
   miniRig.rotation.set(p.angle*p.open+safeA,p.dStrongSwordAz||0,p.dStrongSwordRoll||0,'YXZ');
   miniRig.rotateY(-Math.PI/2);
   miniAxis.copy(miniUp).applyQuaternion(miniRig.quaternion);
   miniRig.position.copy(firstGrip);miniRig.scale.setScalar(1);miniPut(kit.weapon);
   secondGrip.copy(firstGrip);
   miniElbow.set(-.096,.211,.050);
   firstGrip.set(-.114+(p.dBodyShiftX||0)*.4+(p.dStrongBucklerX||0),.209+.038*guard+(p.dStrongBucklerY||0),Math.min(.166,.092+.034*guard+(p.dStrongBucklerZ||0)+.012*(p.dImp||0)));
   captainArm(s.type,-1,miniElbow,firstGrip);
   miniRig.quaternion.identity();miniRig.scale.setScalar(1);miniRig.position.copy(firstGrip);miniPut(bucklers);
  }
 }else{
  miniRig.rotation.set(p.angle*p.open-(spear?p.lean*(1-p.open):0),0,0,'YXZ');
  if(!spear)miniRig.rotateY(-Math.PI/2);
  miniAxis.copy(miniUp).applyQuaternion(miniRig.quaternion);
  miniRig.position.copy(firstGrip);miniRig.scale.setScalar(1);miniPut(kit.weapon);
  if(spear){
   const dAx=-.055*cRec+(p.dGuardSpearSlide||0);
   if(dAx)firstGrip.addScaledVector(miniAxis,dAx);
   firstGrip.addScaledVector(miniAxis,-Math.max(0,(firstGrip.z-.090)*.58));
   secondGrip.copy(firstGrip).addScaledVector(miniAxis,.060);
   miniElbow.set(-.108,.176+.021*ready,.055+.081*e-.022*a);
   captainArm(s.type,-1,miniElbow,firstGrip);
  }else{
   secondGrip.copy(firstGrip);
   miniElbow.set(-.096,.211,.050);
   firstGrip.set(-.114+(p.dBodyShiftX||0)*.4,.209+.038*guard+.014*cRec+(p.dGuardBucklerY||0),.092+.034*guard-.016*cRec+(p.dGuardBucklerZ||0)+.012*(p.dImp||0));
   captainArm(s.type,-1,miniElbow,firstGrip);
   miniRig.quaternion.identity();miniRig.scale.setScalar(1);miniRig.position.copy(firstGrip);miniPut(bucklers);
  }
 }""",
    )
    # Follower body settle, hip-pivot upper-body articulation (boots stay 100% planted!).
    html = one_replace(
        html,
        """ const wfCs=p.wfBodyX||p.wfBodyZ?Math.cos(p.yaw):1,wfSn=p.wfBodyX||p.wfBodyZ?Math.sin(p.yaw):0;
 const wfShX=size*((p.wfBodyX||0)*wfCs+(p.wfBodyZ||0)*wfSn),wfShZ=size*(-(p.wfBodyX||0)*wfSn+(p.wfBodyZ||0)*wfCs);""",
        """ const dShX=(p.wfBodyX||0)+(p.dStrongActive?(p.dBodyShiftX||0)*.25:(p.dBodyShiftX||0)),dShZ=(p.wfBodyZ||0)+(p.dStrongActive?(p.dBodyShiftZ||0)*.25:0);
 const wfCs=dShX||dShZ?Math.cos(p.yaw):1,wfSn=dShX||dShZ?Math.sin(p.yaw):0;
 const wfShX=size*(dShX*wfCs+dShZ*wfSn),wfShZ=size*(-dShX*wfSn+dShZ*wfCs);""",
    )
    html = one_replace(
        html,
        """ miniRoot.elements[12]+=wfShX;
 miniRoot.elements[13]+=size*(p.bounce+(p.wfBodyY||0));
 miniRoot.elements[14]+=wfShZ;""",
        """ if(p.dStrongActive){
  beltFrame.makeRotationFromEuler(duelPivotEuler.set(p.dBodyLean||0,p.dBodyTwist||0,p.dBodyRoll||0,'YXZ'));
  const be=beltFrame.elements;
  const h=.14;
  beltFrame.setPosition((p.wfBodyX||0)+(p.dBodyShiftX||0)-be[4]*h,p.bounce+(p.wfBodyY||0)+(p.dBodyRise||0)+h*(1-be[5]),(p.wfBodyZ||0)+(p.dBodyShiftZ||0)-be[6]*h);
  miniRoot.multiply(beltFrame);
 }else{
  miniRoot.elements[12]+=wfShX;
  miniRoot.elements[13]+=size*(p.bounce+(p.wfBodyY||0)+(p.dBodyRise||0));
  miniRoot.elements[14]+=wfShZ;
 }""",
    )
    # Follower sword/spear local recovery & active guard offsets (protectBlade stays intact for strikes & forward lanes!).
    html = one_replace(
        html,
        """ if(!spear&&p.preparedMelee){
  swordPose(p,reach);
  protectBlade(s,m,p,p.t-(p.bladeTime??p.t));
  p.bladeTime=p.t;
 }
 miniRig.rotation.set(miniKey[3],miniKey[4],0,'YXZ');""",
        """ const cRec=p.dStrongActive?0:(p.dRecEnv||0);
 if(!spear&&p.preparedMelee){
  swordPose(p,reach);
  if(!p.dStrongActive&&(cRec||p.dGuardSwordX||p.dGuardSwordY||p.dGuardSwordZ||p.dGuardSwordA)){
   miniKey[0]+=-.010*cRec+(p.dGuardSwordX||0);
   miniKey[1]+=-.018*cRec+(p.dGuardSwordY||0);
   miniKey[2]+=-.032*cRec+(p.dGuardSwordZ||0);
   miniKey[3]+=-.30*cRec+(p.dGuardSwordA||0);
  }
  protectBlade(s,m,p,p.t-(p.bladeTime??p.t));
  p.bladeTime=p.t;
 }
 if(!spear&&p.dStrongActive&&reach<=1e-4){
  // Apply peer-safe B/D guard overlay at final hierarchy after protectBlade so rear/crowded
  // followers still visibly draw back, raise, and cant their sword without poking forward peers.
  const tight=(p.bladeOpen??1)<.85;
  const sX=p.dStrongSwordX||0,sY=p.dStrongSwordY||0;
  const sZ=tight?Math.min(.008,p.dStrongSwordZ||0):(p.dStrongSwordZ||0);
  const sA=tight?Math.min(.12,p.dStrongSwordA||0):(p.dStrongSwordA||0);
  miniKey[0]+=sX;miniKey[1]+=sY;miniKey[2]+=sZ;
  miniKey[3]+=sA;miniKey[4]+=(p.dStrongSwordAz||0);
  miniKey[8]+=sX*.55;miniKey[9]+=sY*.55;miniKey[10]=Math.max(-.022,miniKey[10]+sZ*.50);
 }
 if(spear){
  if(p.dStrongActive&&reach<=1e-4){
   const safeSP=p.guard<.5?clamp(-(p.dStrongSpearPitch||0)*.25,-.04,.14):(p.dStrongSpearPitch||0);
   miniKey[3]+=safeSP;
  }else if(p.dGuardSpearPitch){
   miniKey[3]+=p.dGuardSpearPitch;
  }
 }
 miniRig.rotation.set(miniKey[3],miniKey[4],p.dStrongActive&&reach<=1e-4?(spear?Math.max(0,p.dStrongSpearRoll||0):(p.dStrongSwordRoll||0)):0,'YXZ');""",
    )
    html = one_replace(
        html,
        """ if(spear){
  // Keep both contacts on the same rigid shaft. A blocked rear member
  // retains C02's compact upright response instead of thrusting through peers.
  firstGrip.addScaledVector(miniAxis,p.preparedMelee?p.slide:.064*stroke);
  firstGrip.z+=.025*(1-blend)*reach;
  secondGrip.copy(firstGrip).addScaledVector(miniAxis,.145);
 }""",
        """ if(spear){
  // Keep both contacts on the same rigid shaft. A blocked rear member
  // retains C02's compact upright response instead of thrusting through peers.
  let sSlide=p.dStrongActive&&reach<=1e-4?(p.dStrongSpearSlide||0):-.068*cRec+(p.dGuardSpearSlide||0);
  const baseSlide=p.preparedMelee?p.slide:.064*stroke;
  if(p.dStrongActive&&reach<=1e-4&&miniAxis.z>.12){
   // Keep the rear hand cleanly in front/beside the hip (z >= -0.018) so arms never pull behind the coat.
   const curZ=firstGrip.z+miniAxis.z*baseSlide;
   const minAllowed=(-.018-curZ)/miniAxis.z;
   if(sSlide<minAllowed)sSlide=Math.min(0,minAllowed);
  }
  firstGrip.addScaledVector(miniAxis,baseSlide+sSlide);
  firstGrip.z+=.025*(1-blend)*reach;
  secondGrip.copy(firstGrip).addScaledVector(miniAxis,.145);
  if(p.dStrongActive&&reach<=1e-4&&sSlide){
   const eS=sSlide*.42;
   miniKey[5]+=miniAxis.x*eS;miniKey[6]+=miniAxis.y*eS;miniKey[7]=Math.max(-.028,miniKey[7]+miniAxis.z*eS);
   miniKey[8]+=miniAxis.x*eS;miniKey[9]+=miniAxis.y*eS;miniKey[10]=Math.max(-.028,miniKey[10]+miniAxis.z*eS);
  }
 }""",
    )
    html = one_replace(
        html,
        'const idleEnd=new THREE.Vector3(-.039,.147,.021);',
        'const idleEnd=new THREE.Vector3(-.039,.147,.021),duelLeftHand=new THREE.Vector3();',
    )
    html = one_replace(
        html,
        """ miniElbow.fromArray(miniKey,5);
 sleeveSegment(leftRoot,miniElbow,kit.color);
 sleeveSegment(miniElbow,spear?firstGrip:idleEnd,kit.color);""",
        """ miniElbow.fromArray(miniKey,5);
 if(!spear&&p.dStrongActive){
  miniElbow.x+=(p.dStrongLeftArmX||0)*.52;
  miniElbow.y+=(p.dStrongLeftArmY||0)*.52;
  miniElbow.z=Math.max(-.015,miniElbow.z+(p.dStrongLeftArmZ||0)*.52);
 }
 sleeveSegment(leftRoot,miniElbow,kit.color);
 const leftTarget=spear?firstGrip:(p.dStrongActive
  ?duelLeftHand.set(idleEnd.x+(p.dStrongLeftArmX||0),idleEnd.y+(p.dStrongLeftArmY||0),idleEnd.z+(p.dStrongLeftArmZ||0)+.012*(p.dImp||0))
  :duelLeftHand.set(idleEnd.x+(p.dBodyShiftX||0)*.5,idleEnd.y+.014*cRec+(p.dGuardBucklerY||0)*.8,idleEnd.z+.012*cRec+(p.dGuardBucklerZ||0)*.8+.012*(p.dImp||0)));
 sleeveSegment(miniElbow,leftTarget,kit.color);""",
    )

    # 10. Expose enemyVisual / setEnemyContactShadows / setEnemyVisualMode on __VEILWARDS_DEV__.
    html = one_replace(
        html,
        ',benchmark:benchmarkDev};',
        ',enemyVisual:()=>typeof enemyVisualStats===\'function\'?enemyVisualStats():null,\n'
        ' setEnemyContactShadows:on=>typeof setEnemyContactShadows===\'function\'?setEnemyContactShadows(on):false,\n'
        ' setEnemyVisualMode:mode=>typeof setEnemyVisualMode===\'function\'?setEnemyVisualMode(mode):false,\n'
        ' benchmark:benchmarkDev};',
    )

    # 11. Inject Small Duel UI CSS + JS and boot into Opening Preset (Vanguard Shield vs Wisp, Mode A, Impact Off, HP On).
    duel_css = (folder / 'duel_ui.css').read_text(encoding='utf-8')
    duel_ui_js = (folder / 'duel_ui.part').read_text(encoding='utf-8')
    html = one_replace(html, 'body>:not(#gameRoot,#miniLab)', 'body>:not(#gameRoot,#miniLab,#smallDuelPanel)')
    html = one_replace(html, '#miniLab{z-index:9999;', duel_css + '\n#miniLab{z-index:9999;')
    html = one_replace(
        html,
        'if(startTrainingGround())resetMiniatures();',
        duel_ui_js + '\nif(startTrainingGround())startSmallDuel(false);',
    )

    # 12. Update build title and buildId stamp cleanly.
    html = one_replace(html, 'P04 C06-A01 · Dueling footwork', 'P04 C07-A02 · Planted combat expression')
    html = one_replace(html, '"buildId":"P-VIS-03-P04-C06-A01"', '"buildId":"P-VIS-03-P04-C07-A02"')
    return html


def build_small_duel(three):
    return small_duel(build_dueling(three).decode('utf-8')).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel, NAME)
