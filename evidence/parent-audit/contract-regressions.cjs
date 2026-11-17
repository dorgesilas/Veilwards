require('./probes.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const r=JSON.parse(fs.readFileSync(path.join(__dirname,'evidence/probes.json')));
test('F-01 intermission readiness survives the real stage transition',()=>assert.equal(r.intermission.restored,r.intermission.afterWait));
test('F-02 real parent live checkpoint receives one-time base ATK compensation',()=>assert.ok(Math.abs(r.actualParentLive.afterRecovery-19*2/1.12)<1e-10));
test('F-03 ordinary execution excludes automatic rescue contribution',()=>assert.equal(r.rescueExecution.progress,0));
test('F-03 active skill execution excludes automatic rescue contribution',()=>assert.equal(r.rescueActiveSkill.progress,0));
