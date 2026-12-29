// Independent control: force the existing C05 path for the two test roles.
// Use the same original march profile, speeds, route, occupancy and endpoint.
stepSquadMovement=(s,dt)=>stepMarchRoute(s,dt,marchProfile(s),effectiveMarchMaxSpeed(s),
 s.tacticalOrder?.rollingGoal===true,['archer','healer'].includes(s.type)||momentumEligible(s));
