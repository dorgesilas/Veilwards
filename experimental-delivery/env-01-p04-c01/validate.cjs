// node validate.cjs assets > validation.json
const validator=require('gltf-validator'),fs=require('node:fs'),dir=process.argv[2];
(async()=>{
 const files=fs.readdirSync(dir).filter(p=>p.endsWith('.glb')).sort();
 const manifest=JSON.parse(fs.readFileSync(dir+'/manifest.json'));
 const results={validator:validator.version(),files:files.length,errors:0,warnings:0,triangles:0};
 for(const file of files){
  const bytes=fs.readFileSync(dir+'/'+file);
  const {issues,info}=await validator.validateBytes(bytes,{uri:file});
  const v=Object.values(manifest.modules).flatMap(o=>o.variants).find(v=>v.file===file);
  if(info.totalTriangleCount!==v.triangles||v.sha256!==require('node:crypto').createHash('sha256').update(bytes).digest('hex'))throw Error(file);
  results.triangles+=info.totalTriangleCount;
  results.errors+=issues.numErrors;results.warnings+=issues.numWarnings;
  if(issues.numErrors||issues.numWarnings)console.error(file,issues);
 }
 console.log(JSON.stringify(results,null,2));if(results.errors||results.files!==99)process.exitCode=1;
})();
