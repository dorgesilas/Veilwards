// Direct C03 control for the four live heroes in this Solo fixture. Leave
// the original controller, profile, occupancy and route objects in place.
stepSquadMovement=(s,dt)=>stepMarchRoute(s,dt,marchProfile(s),effectiveMarchMaxSpeed(s),
 s.tacticalOrder?.rollingGoal===true,s.archetype==='hero'||momentumEligible(s)||supportMarch(s));
