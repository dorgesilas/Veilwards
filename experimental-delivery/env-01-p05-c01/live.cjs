const assert=require('node:assert/strict');
require('./browser.cjs')(960,600,async p=>{
 await p.waitForFunction(()=>document.querySelector('#dimensions').textContent.includes('41'));
 assert.equal(await p.evaluate(()=>!!window.lab),false);
 await p.keyboard.press('Space');assert.equal(await p.getAttribute('#pause','aria-pressed'),'true');
 await p.selectOption('#count','0');
 await p.selectOption('#field','wild');await p.click('#overview');await p.click('#landmark');
 await p.keyboard.press('b');await p.check('#arch-cast');await p.click('[data-arch=high]');
 await p.selectOption('#field','front');
 assert(await p.isChecked('#arch-cast'));assert.equal(await p.getAttribute('[data-arch=high]','aria-pressed'),'true');
 await p.click('#arch-default');await p.click('#natural-tab');await p.click('[data-lod=low]');
 await p.click('#previous');await p.click('#painted');await p.click('#env-close');
 await p.click('#center');await p.click('#right');await p.click('#in');await p.click('#perf');
 await p.selectOption('#quality','reduced');await p.uncheck('#shadows');
 await p.waitForFunction(()=>document.querySelector('#readout').textContent.includes('720 × 450')&&document.querySelector('#readout').textContent.includes('Shadow draws0'));
 const readout=await p.locator('#readout div').allTextContents();
 await p.click('#perf');await p.selectOption('#field','beach');await p.click('#overview');
 const responsive=[];
 for(const width of [320,390,811,960,1181,1280]){
  await p.setViewportSize({width,height:780});
  const bars=await p.evaluate(()=>Array.from(document.querySelector('header').children).filter(el=>el.offsetWidth).map(el=>{
   const b=el.getBoundingClientRect();return [b.left,b.right];
  }));
  console.error(width,JSON.stringify(bars));
  for(const [i,[l,r]] of bars.entries())assert(l>=0&&r<=width&&(!i||l>=bars[i-1][1]));
  responsive.push({width,bars});
 }
 return {readout,responsive};
},true).catch(e=>{console.error(e);process.exitCode=1});
