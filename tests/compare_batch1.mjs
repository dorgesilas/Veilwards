// Run the actual old/current harnesses with identical no-aura balanced fixtures.
// CF2E candidate expectations include the approved underlying ATK compensation; baseline measurements stay unchanged.
// The v4.45.1 fixture is an exact subset of the immutable original archive.
import {readFileSync} from 'node:fs';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
import {createContext,runInContext} from 'node:vm';import assert from 'node:assert/strict';
const candidate=join(dirname(fileURLToPath(import.meta.url)),'..'),baseline=process.argv[2];
if(!baseline)throw Error('Usage: node tests/compare_batch1.mjs <v4451-fixture-root>');
function load(kitRoot,testPath){const source=readFileSync(join(kitRoot,testPath),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/^const root=.*;$/m,'const root=kitRoot;');return new Function('readFileSync','join','createContext','runInContext','assert','test','kitRoot',source+'\nreturn {makeHarness,phase2Enemy};')(readFileSync,join,createContext,runInContext,assert,()=>{},kitRoot);}
function measure(kitRoot,testPath){const lib=load(kitRoot,testPath);function unit(archetype,type){const h=lib.makeHarness(),a=h.api;a.reset();a.recruit(0,archetype,type);const u=a.getUnit(0);Object.assign(u,{x:8,z:7,attack:100});if(archetype==='regiment')a.getUnit(1).retired=true;const target=lib.phase2Enemy(9001,8,8);a.getState().enemies=[target];return {h,a,u,target};}
 const out={};let x=unit('hero','archer');x.u.soldiers=0;x.u.attack=0;x.a.update(.05);out.wren_ordinary_hero_only=2000-x.target.hp;
 x=unit('hero','archer');x.u.soldiers=0;out.wren_survivor_helper_hero_only=x.a.phase2SurvivingPower(x.u);
 x=unit('hero','archer');x.u.soldiers=0;x.u.attack=0;x.u.mainActionCount=4;x.a.gainGeneralUpgrade(0,'wren-piercing-strike');x.a.update(.05);out.wren_piercing_hero_only=2000-x.target.hp;
 x=unit('regiment','vanguard');x.u.soldiers=3;x.u.attack=0;x.a.update(.05);out.swords_ordinary_three_models=2000-x.target.hp;
 x=unit('regiment','vanguard');x.u.soldiers=3;x.a.gainGeneralUpgrade(0,'regiment-archer-backup');runInContext('phase2UpdateBackupArcher(state.squads[0],.05)',x.h.ctx);out.backup_three_models=2000-x.target.hp;
 x=unit('lone','vanguard');x.a.gainGeneralUpgrade(0,'lone-damage-training');x.u.attack=0;x.a.update(.05);out.damage49_training10percent=2000-x.target.hp;
 x=unit('lone','vanguard');const s=x.a.getState();s.phase='shop';s.wallet[0]=20;s.offers[0]=[{kind:'promote',unitId:0}];assert.equal(x.a.processShop(0,{kind:'buy',index:0}),true);out.promote49_times1_16=x.u.damage;return out;
}
const before=measure(baseline,'tools/regression.test.mjs'),after=measure(candidate,'tests/regression.test.mjs'),expected=[16.8*(2/.86),16.8*(2/.86),11.76*(2/.86),10.2*(2/1.08),5.1*(2/1.08),53.9*(2/.83),56.84*(2/.83)];let i=0;
const rows=Object.keys(before).map(scenario=>{const value=expected[i++];assert.ok(Math.abs(after[scenario]-value)<1e-9,scenario);return {scenario,baseline_raw:before[scenario],candidate_raw:after[scenario],baseline_display:Number(before[scenario].toPrecision(12)),candidate_display:Number(after[scenario].toPrecision(12)),expected:value};});
console.log(JSON.stringify({method:'Actual authoritative update/effect/shop/helper callbacks in both source versions; balanced formation, no aura; raw binary64 values retained; display columns formatted only for reporting.',rows},null,2));
