const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const artifact = process.env.ENEMY_VISUAL_HTML || path.join(__dirname, '../dist/Veilwards_EN-VIS-01-MESHY-01_Solo.html');
const url = process.argv[2] || 'http://127.0.0.1:3000/meshy/';
const out = process.argv[3] || 'test-results/meshy-wisp';
const capture = (page, name) => page.screenshot({path: path.join(out, name + '.png')});

async function main() {
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=gl', '--disable-gpu-vsync'],
  });
  const errors = [];
  try {
    const bytes = fs.readFileSync(artifact);
    const offline = await browser.newPage({offline: true, viewport: {width: 1160, height: 720}});
    offline.on('pageerror', error => errors.push(error.message));
    await offline.setContent(bytes.toString('utf8'));
    await offline.waitForFunction(() => window.__VEILWARDS_DEV__?.training().active &&
      window.__VEILWARDS_DEV__.rendererInstance.info.render.calls > 0);
    assert.equal(await offline.locator('#mainMenu').isVisible(), false);
    const model = offline.locator('#enemyLabWispModel');
    const mode = offline.locator('#enemyLabMode');
    assert.equal(await model.inputValue(), 'procedural');
    await model.selectOption('meshy');
    await offline.locator('#enemyLabTarget').selectOption('2');
    await capture(offline, 'tactical');
    await offline.locator('#enemyLabClose').click();
    await capture(offline, 'meshy-close');
    await model.selectOption('procedural');
    await capture(offline, 'procedural-close');
    await mode.selectOption('original');
    assert.ok(await model.isDisabled());
    await mode.selectOption('basic');
    assert.equal(await model.isEnabled(), true);
    await model.selectOption('meshy');
    assert.equal(await offline.locator('#enemyLabCount').textContent(), '3 enemies · 6 living models');
    await offline.close();

    const page = await browser.newPage({viewport: {width: 900, height: 560}});
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '?enemyLabTest=1');
    await page.waitForFunction(() => window.__ENEMY_VISUAL_LAB__?.state().training);
    const result = await page.evaluate(() => {
      const lab = window.__ENEMY_VISUAL_LAB__;
      window.__VEILWARDS_DEV__.setShadows(false);
      lab.draw();
      const baselineParts = lab.sections();
      const state = lab.state(), wisp = state.enemies.find(e => e.kind === 'wisp');
      const before = JSON.stringify(lab.authority());
      const selector=document.getElementById('enemyLabWispModel');
      selector.value='meshy';selector.onchange();
      lab.draw();
      const modeSwitchEquivalent = before === JSON.stringify(lab.authority());
      const model = lab.sections().find(section => section.kind === 'meshy-wisp');
      const batches = lab.batches().filter(batch => batch.geometry.userData.meshySection);
      const restMatrices = batches.map(batch => [batch.geometry.userData.meshySection, batch.count]);
      lab.hp(wisp,.45);
      lab.draw();
      const casualty = {living: lab.fractions(wisp), falling: lab.checkStats().falling};
      for (let i=0;i<15;i++) lab.step(1/30, i===14);
      casualty.survivingBatch = lab.batches().filter(batch => batch.geometry.userData.meshySection).every(batch => batch.count===1);

      lab.prepare('turns', 2);
      const moving = lab.state().enemies.find(e => e.kind === 'wisp');
      lab.focus(moving.x, moving.z, 5);
      let previous, followThrough=0, supportSamples=0, minFoot=Infinity,maxFoot=-Infinity;
      const floorMatrix = batches[0].matrixWorld.clone();
      for (let i=0;i<100;i++) {
        lab.step(1/30, i%4===0);
        if (i%4) continue;
        const pose = lab.pose(moving)[0];
        if(previous && Math.abs(pose.yaw-previous.yaw)>.035 && pose.gaitPhase!==previous.gaitPhase)followThrough++;
        if(previous && Math.hypot(moving.x-previous.x,moving.z-previous.z)<.012 &&
            Math.abs(pose.yaw-previous.yaw)>.035 && Math.hypot(pose.x-previous.ox,pose.z-previous.oz)>.001)supportSamples++;
        previous = {yaw:pose.yaw,gaitPhase:pose.gaitPhase,x:moving.x,z:moving.z,ox:pose.x,oz:pose.z};
        let lowest=Infinity;
        for(const batch of lab.batches()){
          if(!batch.geometry.userData.meshySection?.endsWith('_leg'))continue;
          const attrs=batch.geometry.attributes.position;
          batch.getMatrixAt(0, floorMatrix);
          const m=floorMatrix.elements;
          for(let n=0;n<attrs.count;n++)lowest=Math.min(lowest,
            m[1]*attrs.getX(n)+m[5]*attrs.getY(n)+m[9]*attrs.getZ(n)+m[13]-pose.y);
        }
        minFoot=Math.min(minFoot,lowest);
        maxFoot=Math.max(maxFoot,lowest);
      }

      lab.lineup();
      lab.invincible(true);
      const target=lab.state().enemies.find(e=>e.kind==='wisp');
      const [ally,healer]=lab.state().squads;
      const start=[target.x,target.z];
      lab.state().enemies=[target];
      ally.x=target.x+.94;ally.z=target.z-.18;healer.x-=2;
      target.attack=.35;
      lab.focus(target.x+.15,target.z,3.4);
      lab.draw();
      let attack=false, weaponSweep=0;
      const readArm=()=>{
        const blade=lab.batches().find(batch=>batch.geometry.userData.meshySection==='right_arm');
        blade.getMatrixAt(0,floorMatrix);
        return floorMatrix.elements.slice(0,12);
      };
      for(let i=0;i<60;i++){
        lab.step(1/60);
        if(target.attackPulse>.20){
          attack=true;
          const wind=readArm();
          for(let j=0;j<10;j++)lab.step(1/60,j%2===1);
          const cut=readArm();
          weaponSweep=Math.hypot(...cut.map((value,index)=>value-wind[index]));
          break;
        }
      }
      const retaliationStationary=target.x===start[0]&&target.z===start[1]&&target.route.length===0;
      return {asset:lab.asset(), baselineParts:baselineParts.map(part=>[part.kind,part.triangles]),
        model, restMatrices, modeSwitchEquivalent, casualty, followThrough, supportSamples,
        minFoot,maxFoot,attack,weaponSweep,retaliationStationary};
    });
    await capture(page, 'meshy-attack');
    await page.evaluate(() => {
      const lab=window.__ENEMY_VISUAL_LAB__;
      lab.clear();lab.draw();
    });
    assert.equal(await page.evaluate(()=>window.__ENEMY_VISUAL_LAB__.checkStats().batches),0);
    assert.equal(result.asset.triangles,740);
    assert.equal(result.model.triangles,776);
    assert.equal(result.model.height,.59946);
    assert.deepEqual(result.model.equipment,['sword']);
    assert.equal(result.restMatrices.length,5);
    assert.ok(result.restMatrices.every(([,count])=>count===2));
    assert.ok(result.modeSwitchEquivalent);
    assert.deepEqual(result.casualty,{living:1,falling:1,survivingBatch:true});
    assert.ok(result.followThrough>0 && result.supportSamples>0);
    assert.ok(result.minFoot>-.012 && result.maxFoot<.045);
    assert.ok(result.attack && result.weaponSweep>.15 && result.retaliationStationary);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({
      htmlSha256:createHash('sha256').update(bytes).digest('hex'),offline:true,...result},null,2)+'\n');
    console.log('Passed offline boot, model comparison, skeletal-free movement, attack, casualties and cleanup.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
