let unit,seed,paths;
const pathOriginal=pf;
pf=(...args)=>{paths++;return pathOriginal(...args)};
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
window.boot=(ridge=false)=>{seed=51;paths=0;chosenRole='archer';resetMiniatures(ridge);unit=liveRole('archer')};
window.tick=dt=>{if(dt)miniatureStep(dt);beginInfantry();startDraw(true,true);beginBannerFrame();beginMiniatures();prepareIndividualVisuals(state.time);for(const s of state.squads)drawSquad(s,state.time)};
window.run=src=>eval(src);
