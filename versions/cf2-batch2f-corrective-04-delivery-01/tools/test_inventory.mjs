// Register actual test callbacks without running them, including generated cases.
// Used only for release accounting against the immutable previous recovery ZIP.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createContext,runInContext} from 'node:vm';
import assert from 'node:assert/strict';
const [file,kitRoot]=process.argv.slice(2),inventory=[];
const source=readFileSync(file,'utf8').replace(/^import .*;\r?\n/gm,'')
 .replace(/^const root=.*;$/m,'const root=kitRoot;');
const test=(name,callback)=>inventory.push({name,bodyHash:createHash('sha256').update(callback.toString()).digest('hex')});
new Function('readFileSync','join','createContext','runInContext','assert','test','kitRoot',source)
 (readFileSync,join,createContext,runInContext,assert,test,kitRoot);
process.stdout.write(JSON.stringify(inventory,null,2)+'\n');
