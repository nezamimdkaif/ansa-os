// Runs the JS engine on cases.json with the ORIGINAL Python catalog JSON. Usage: node run_js.mjs cases.json catalog.json
import { readFileSync } from 'node:fs';
import { checkConfig, buildCommand } from '../../client/src/data/engine.js';
const [casesFile, catFile] = process.argv.slice(2);
const cases = JSON.parse(readFileSync(casesFile, 'utf8'));
const catalog = JSON.parse(readFileSync(catFile, 'utf8'));
const out = { checks: cases.configs.map((c) => checkConfig(c, catalog)),
  builds: cases.builds.map(([d, o, b]) => buildCommand(d, o, b, catalog)) };
process.stdout.write(JSON.stringify(out));
