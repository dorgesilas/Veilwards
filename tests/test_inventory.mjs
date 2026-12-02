// Register actual test callbacks without running them, including generated cases.
// Keep the hashed inventory for release accounting and list current names for discovery.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createContext,runInContext} from 'node:vm';
import assert from 'node:assert/strict';

const usage = `Usage:
  node tests/test_inventory.mjs --names [REGEX]
  node tests/test_inventory.mjs <regression-file> <kit-root>`;

function collectInventory(file, kitRoot, recordTest) {
 const source = readFileSync(file, 'utf8').replace(/^import .*;\r?\n/gm, '')
  .replace(/^const root=.*;$/m, 'const root=kitRoot;');
 new Function('readFileSync', 'join', 'createContext', 'runInContext', 'assert', 'test', 'kitRoot', source)
  (readFileSync, join, createContext, runInContext, assert, recordTest, kitRoot);
}

function main(args) {
 const [mode, value] = args;
 if (mode === '--help' && args.length === 1) {
  console.log(usage);
  return;
 }
 if (mode === '--names' && args.length <= 2) {
  const pattern = value === undefined ? null : new RegExp(value);
  const names = [];
  const file = fileURLToPath(new URL('./regression.test.mjs', import.meta.url));
  const root = fileURLToPath(new URL('../', import.meta.url));
  collectInventory(file, root, name => {
   if (!pattern || pattern.test(name)) names.push(name);
  });
  if (names.length === 0) throw new Error(`No tests matched ${JSON.stringify(value)}.`);
  process.stdout.write(names.join('\n') + '\n');
  return;
 }
 if (mode && !mode.startsWith('-') && args.length === 2) {
  const inventory = [];
  collectInventory(mode, value, (name, callback) => {
   inventory.push({name, bodyHash:createHash('sha256').update(callback.toString()).digest('hex')});
  });
  process.stdout.write(JSON.stringify(inventory, null, 2) + '\n');
  return;
 }
 throw new Error(usage);
}

try {
 main(process.argv.slice(2));
} catch (error) {
 console.error(error.message);
 process.exitCode = 1;
}
