/* Node helper: every permission scheme module, and a way to attach the ones a dataset names. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', 'ontology', 'schemes');
function all() { return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); }
/* Returns a copy of the dataset with the modules its edges name placed ahead of its own schemes, so the dataset's rules still win. */
function attach(dataset) {
  if (!dataset || typeof dataset !== 'object' || !Array.isArray(dataset.edges)) return dataset;
  const need = new Set(dataset.edges.filter((e) => e && typeof e.scheme === 'string').map((e) => e.scheme));
  const mods = all().filter((s) => need.has(s.id));
  return Object.assign({}, dataset, { schemes: mods.concat(Array.isArray(dataset.schemes) ? dataset.schemes : []) });
}
module.exports = { all, attach };
