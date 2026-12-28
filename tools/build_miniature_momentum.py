"""C05 Training Solo only. Keep the C04 builder, viewer and engine intact."""
import argparse
import hashlib
from pathlib import Path
from build_miniature_fluid import LAB, ROOT, fluid, one_replace

NAME = 'Veilwards_P-VIS-03-P02-C05_Mid_Weight_Momentum_Solo.html'


def momentum(three):
    html = fluid(three).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P02-C04"', '"buildId":"P-VIS-03-P02-C05"')
    change('P-VIS-03-P02-C04 · Fluid Formation', 'P-VIS-03-P02-C05 · Mid-Weight Momentum')
    hook = 'function stepSquadMovement(s,dt){'
    change(hook, (LAB/'momentum/turn.part').read_text() + hook)
    change('s.tacticalOrder?.rollingGoal===true);}', 's.tacticalOrder?.rollingGoal===true,momentumEligible(s));}')
    change('profile,maxSpeed,rollingEnd=false){', 'profile,maxSpeed,rollingEnd=false,momentum=false){')
    change(' // Start a new maneuver only for an actual tile-direction change.',
           ''' const turn=momentum?momentumTurn(s,desired,dt,profile):null;
 if(!turn){
 // Start a new maneuver only for an actual tile-direction change.''')
    change(' const turning=(s.turnProgress??1)<.999;', ' }\n const turning=(s.turnProgress??1)<.999;')
    change(' const wanted=turning?0:Math.min(effectiveMaxSpeed,stoppingCap);',
           ''' const limit=turn?effectiveMaxSpeed*turn.factor:effectiveMaxSpeed;
 const wanted=turn?Math.min(limit,stoppingCap,turn.available+profile.accel*dt*turn.factor):turning?0:Math.min(effectiveMaxSpeed,stoppingCap);''')
    change(''' if(turning)return;
 const step=Math.min(distance,s.moveVelocity*dt);''',
           ''' if(turning&&!turn)return;
 let travel=s.moveVelocity;
 if(turn){
  // The profile still brakes the scalar at its normal rate. Only its
  // aligned portion is usable. Recover lost travel at finite acceleration.
  const previous=turn.available;
  travel=Math.min(travel,limit,previous+profile.accel*dt*turn.factor);
  turn.available=travel;
  if(travel<=0)return;
 }
 const step=Math.min(distance,travel*dt);''')
    change(''' const side=navEntitySide(s);
 const res=navResolvePhysicalStep(s,s.x,s.z,targetX,targetZ,s.id,side);''',
           ''' const side=navEntitySide(s);
 const res=navResolvePhysicalStep(s,s.x,s.z,targetX,targetZ,s.id,side);
 if(turn&&res.moved>1e-9)turn.bearing=Math.atan2(res.x-s.x,res.z-s.z);''')
    change(''' if(!navOccupancyEnabled){
  s.x=targetX;s.z=targetZ;''',''' if(!navOccupancyEnabled){
  if(turn)turn.bearing=desired;
  s.x=targetX;s.z=targetZ;''')
    return html.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('three', type=Path)
    data = momentum(parser.parse_args().three)
    output = ROOT/'dist'/NAME
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(data)
    print(output, len(data), hashlib.sha256(data).hexdigest())
