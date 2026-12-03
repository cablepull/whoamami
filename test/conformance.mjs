// Conformance suite: both engines must give the same answers, and the answers on record.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node test/conformance.mjs            compare JavaScript, WebAssembly and test/expected
//   node test/conformance.mjs --update   rewrite test/expected from the JavaScript reference
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const JS = require(join(root, 'src/engine.js'));
const WasmLoader = require(join(root, 'src/wasm-engine.js'));
const Schemes = require(join(root, 'src/schemes-node.cjs'));
const update = process.argv.includes('--update');

function diff(a, b, path, out) {
  if (out.length > 5) return;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') { if (a !== b) out.push(`${path}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); return; }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push(`${path}: array vs object`); return; }
  if (Array.isArray(a)) { if (a.length !== b.length) { out.push(`${path}: length ${a.length} vs ${b.length}`); return; } a.forEach((x, i) => diff(x, b[i], `${path}[${i}]`, out)); return; }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) { if (!(k in a) || !(k in b)) { out.push(`${path}.${k}: missing on one side`); continue; } diff(a[k], b[k], `${path}.${k}`, out); }
}

function requests(ds) {
  const reqs = [{ op: 'analyze' }, { op: 'matrix', mode: 'entitled' }, { op: 'matrix', mode: 'attainable' }, { op: 'matrix', mode: 'attainable', block: ['mfa', 'approval', 'activation', 'breakGlass', 3] }];
  const nodes = ds && Array.isArray(ds.nodes) ? ds.nodes.filter((n) => n && typeof n.id === 'string') : [];
  const edges = ds && Array.isArray(ds.edges) ? ds.edges.filter((e) => e && typeof e.id === 'string') : [];
  for (const n of nodes) {
    reqs.push({ op: 'reach', from: n.id, mode: 'attainable' }, { op: 'reach', from: n.id, mode: 'entitled' }, { op: 'who', to: n.id, mode: 'attainable' });
    reqs.push({ op: 'reach', from: n.id, mode: 'attainable', block: ['mfa', 'approval', 'time', 'network'] }, { op: 'who', to: n.id, action: 'write', mode: 'entitled' }, { op: 'who', to: n.id, action: 'alpha' });
  }
  for (const s of [...nodes.slice(0, 6), ...edges.slice(0, 6), ...edges.slice(-3)]) reqs.push({ op: 'provenance', subject: s.id });
  reqs.push({ op: 'reach', from: 'nope' }, { op: 'reach', from: 5 }, { op: 'who', to: 'nope', action: 7 }, { op: 'provenance', subject: 'nope' }, { op: 'provenance' }, { op: 'nonsense' }, {});
  return reqs;
}

const fixtures = [];
for (const f of readdirSync(join(root, 'examples/data')).sort()) fixtures.push(['example-' + f.replace('.json', ''), join(root, 'examples/data', f)]);
for (const f of readdirSync(join(root, 'test/fixtures')).sort()) fixtures.push([f.replace('.json', ''), join(root, 'test/fixtures', f)]);

const wasmPath = join(root, 'dist/whoamami-engine.wasm');
const wasm = existsSync(wasmPath) ? await WasmLoader.create(readFileSync(wasmPath)) : null;
if (!wasm) console.log('note: dist/whoamami-engine.wasm not built; checking the JavaScript engine only');

let failures = 0, checks = 0;
for (const [name, file] of fixtures) {
  const ds = Schemes.attach(JSON.parse(readFileSync(file, 'utf8')));
  const got = requests(ds).map((r) => ({ request: r, js: JS.run({ ...r, dataset: ds }) }));
  const expectedFile = join(root, 'test/expected', name + '.json.gz');
  if (update) writeFileSync(expectedFile, gzipSync(JSON.stringify(got.map((g) => ({ request: g.request, result: g.js }))), { level: 9 }));
  const expected = existsSync(expectedFile) ? JSON.parse(gunzipSync(readFileSync(expectedFile)).toString('utf8')) : null;
  if (!expected) { console.log(`FAIL ${name}: no expected output on record`); failures++; continue; }
  if (expected.length !== got.length) { console.log(`FAIL ${name}: ${got.length} requests, ${expected.length} on record`); failures++; continue; }
  got.forEach((g, i) => {
    const label = `${name} ${JSON.stringify(g.request)}`;
    let out = []; diff(expected[i].result, g.js, 'result', out); checks++;
    if (out.length) { failures++; console.log(`FAIL javascript vs record: ${label}\n  ${out.join('\n  ')}`); }
    if (wasm) {
      out = []; diff(g.js, wasm.run({ ...g.request, dataset: ds }), 'result', out); checks++;
      if (out.length) { failures++; if (failures < 25) console.log(`FAIL webassembly vs javascript: ${label}\n  ${out.join('\n  ')}`); }
    }
  });
}
console.log(`${fixtures.length} fixtures, ${checks} checks, ${failures} failures` + (wasm ? `; engines: ${JS.name}, ${wasm.name}` : ''));
process.exit(failures ? 1 : 0);
