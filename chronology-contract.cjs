const {readFileSync}=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const data=JSON.parse(readFileSync(process.env.VEILWARDS_CHRONOLOGY_JSON,'utf8'));
for(const r of data.results)test(`recovered audit chronological handoff lock=${r.lock} updates=${r.steps.join('+')}`,()=>{
 assert.equal(r.summary.first,'active');assert.equal(r.summary.second,'dbno');assert.ok(Math.abs(r.summary.dbnoRemaining-.025)<1e-10,JSON.stringify(r.summary));assert.ok(Math.abs(r.summary.resurrectionProgress-.005)<1e-10,JSON.stringify(r.summary));assert.equal(r.summary.helperTarget,2);
});
