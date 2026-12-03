// Turns ontology/schemes/*.json into what the two engines embed. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = new URL('ontology/schemes/', import.meta.url);
export const schemes = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
const slim = schemes.map((s) => ({ id: s.id, caseInsensitive: s.caseInsensitive === true,
  rules: s.rules.map((r) => (r.hazard ? { match: r.match, actions: r.actions, hazard: r.hazard } : { match: r.match, actions: r.actions })),
  sets: (s.sets || []).map((x) => { const o = { name: x.name }; if (x.permissions) o.permissions = x.permissions; if (x.actions) o.actions = x.actions; if (x.hazards) o.hazards = x.hazards; return o; }) }));
export const modules = slim;
const CORE = ['crud'];
const json = JSON.stringify(slim.filter((s) => CORE.includes(s.id)));
writeFileSync(new URL('wasm/src/catalog.json', import.meta.url), json + '\n');
writeFileSync(new URL('src/catalog.js', import.meta.url), `/*! whoamami permission schemes, generated from ontology/schemes by build-catalog.mjs. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WhoamamiCatalog = factory();
})(typeof self !== 'undefined' ? self : this, function () { return ${json}; });
`);
if (process.argv[1] && process.argv[1].endsWith('build-catalog.mjs')) console.log('schemes:', slim.length, '(core:', CORE.join(', ') + ');', slim.reduce((n, s) => n + s.rules.length, 0), 'rules,', slim.reduce((n, s) => n + s.sets.length, 0), 'sets,', (json.length / 1024).toFixed(0), 'kB');
