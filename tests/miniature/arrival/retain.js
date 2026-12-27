// Replay-only experiment. Keep the C06 station stream (including rank,
// attack, phase and pivot decisions) intact. Change only draw submissions.
const retained = new WeakMap();
const restC06 = fluidRest, poseC06 = sampleMiniature;

function reserved(s, g, m, t) {
 const p = miniatureHistory.get(s.id * 8 + m.slot);
 return !p || p.pivoting || p.swing || p.ready || m.contact || m.spearRank ||
        m.playCue || m.started || m.finishing || m.retracting || m.departAt > t ||
        g.target || g.pivotAt !== undefined;
}

function exclusion(s, g, t) {
 if (s.route.length || s.navHostileBlocked || s.navOccupancyMult < .999 ||
     s.turnProgress < 1 || t < (g.releaseAt ?? 0) || g.slots.length !== 5) return 'busy';
 // Leave a full travel join before a known enemy can acquire the squad.
 // A newly injected target is deliberately *not* predicted by this guard.
 for (const e of state.enemies) {
  if (!e.retired && e.hp>0 && (s.x-e.x)**2+(s.z-e.z)**2 <= (s.range+.86)**2)
   return 'near target';
 }
 const other = state.squads[1 - s.id];
 if (other && other.alive && !other.retired &&
     (s.x-other.x)**2 + (s.z-other.z)**2 < 1.45**2) return 'shared';
 for (const m of g.members.values()) {
  if (reserved(s,g,m,t)) return 'reserved';
  if (m.localMoving || m.vx || m.vz ||
      m.off.x**2 + m.off.z**2 > .85**2 || !pivotRoom(s,g,m)) return 'room';
 }
 return '';
}

// Snapshot before planOccupation reorients the stations. Group identity,
// rather than squad number, distinguishes replacement and reset.
fluidRest = (g,t,moving,target,dx,dz) => {
 const edge = restC06(g,t,moving,target,dx,dz);
 const s = liveRole(chosenRole);
 if (!s || individualVisuals.get(s.id) !== g || !momentumEligible(s)) return edge;
 let a = retained.get(g);
 if (!a) {
  a = {route:false, arrived:false, held:false, reason:'', travel:0, points:[]};
  retained.set(g,a);
 }
 if (s.route.length) a.arrived = false;
 else if (a.route) a.arrived = !!(dx || dz) && dx*dx+dz*dz <= .01 &&
     Number.isInteger(s.x) && Number.isInteger(s.z);
 a.route = !!s.route.length;
 if (target) a.arrived = false;
 if (a.held && (target || g.slots !== a.slots || g.pivotAt !== undefined)) {
  a.held = false;
  a.reason = target ? 'contact' : g.slots !== a.slots ? 'loss' : 'pivot';
 }
 if (a.held && (dx || dz)) {
  // Keep the first .1 tile of departure fully responsive. Spend no
  // displacement while the root is stationary, including Hold and braking.
  a.travel += Math.hypot(dx,dz);
  if (a.travel >= .85) { a.held = false; a.reason = 'travel'; }
 }
 // A short move interrupted by Hold can end before the travel join.
 // Freeze the actual partial stance before the next quiet reassignment.
 if (edge && a.held && a.travel) {
  const w = Math.min(1,(.85-a.travel)/.75);
  for (const m of g.members.values()) {
   const point = a.points[m.slot];
   point.x = m.off.x + w*(point.x-m.off.x);
   point.z = m.off.z + w*(point.z-m.off.z);
  }
  a.travel = 0;
 }
 if (edge && a.arrived && !a.held) {
  a.arrived = false;
  a.reason = exclusion(s,g,t);
  if (!a.reason) {
   a.held = true;
   a.slots = g.slots;
   a.travel = 0;
   for (const m of g.members.values()) a.points[m.slot] = {x:m.off.x,z:m.off.z};
  }
 }
 return edge;
};

sampleMiniature = (s,i,m,gx,gz,t,ready) => {
 const p = poseC06(s,i,m,gx,gz,t,ready);
 const g = individualVisuals.get(s.id), a = retained.get(g);
 if (!a?.held) return p;
 if (reserved(s,g,m,t)) return p;
 const point = a.points[i], weight = Math.min(1,(.85-a.travel)/.75);
 const x = m.off.x + weight*(point.x-m.off.x);
 const z = m.off.z + weight*(point.z-m.off.z);
 if (x*x+z*z > 1.35**2 || !occupationGroundOpen(s,x,z,m.off.x,m.off.z) ||
     terrain(s.x+x,s.z+z) !== terrain(gx,gz)) return p;
 // Never write back to miniatureHistory. Repeated renders see the same pose.
 const shown = {...p, x:p.x+(x-m.off.x), z:p.z+(z-m.off.z)};
 if (!a.travel) shown.stride = shown.leftLift = shown.rightLift = shown.bounce = 0;
 return shown;
};
