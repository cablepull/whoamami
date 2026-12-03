// Checks the permission schemes against published references. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node ontology/tools/verify.mjs <folder of reference files>      (see ontology/VERIFICATION.md for what to download)
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
await import('../../build-catalog.mjs');
const E = require('../../src/engine.js');
const dir = process.argv[2] || '.';
const load = (id) => JSON.parse(readFileSync(new URL('../schemes/' + id + '.json', import.meta.url), 'utf8'));
const ref = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : null);
const literal = (m) => !/(^|[^\\])\*/.test(m);
const ALL = ['aws-iam', 'gcp-iam'].map(load);
let failures = 0;
const report = (name, ok, text) => { if (!ok) failures++; console.log((ok ? 'ok   ' : 'FAIL ') + name + ': ' + text); };
const missingFrom = (scheme, known, fold) => load(scheme).rules.map((r) => r.match).filter((m) => !m.includes('*')).filter((m) => !known.has(fold ? m.toLowerCase() : m));

let t = ref('aws.json');
if (t) {
  const all = []; for (const s of JSON.parse(t)) for (const p of s.privileges) all.push([s.prefix + ':' + p.privilege, p.access_level]);
  const known = new Set(all.map((a) => a[0].toLowerCase()));
  const miss = missingFrom('aws-iam', known, true);
  report('aws-iam literals', miss.length === 0, miss.length ? 'not in the published list: ' + miss.join(', ') : 'every literal action exists');
  const cls = (acts) => (acts.includes('admin') ? 'P' : acts.some((a) => ['write', 'delete', 'execute', 'use'].includes(a)) ? 'W' : 'R');
  const aws = (lv) => (lv.includes('Permissions') ? 'P' : lv === 'Read' || lv === 'List' ? 'R' : lv === 'Unknown' ? '?' : 'W');
  let agree = 0, n = 0, fallback = 0; const conf = {};
  for (const [name, lv] of all) { const a = aws(lv); if (a === '?') continue; const r = E.resolvePermission('aws-iam', name, ALL); n++; if (r.match === '*') fallback++; const m = cls(r.actions); if (m === a) agree++; else conf[a + '>' + m] = (conf[a + '>' + m] || 0) + 1; }
  report('aws-iam access levels', agree / n > 0.9, `${all.length} published actions; ${(100 * agree / n).toFixed(1)}% of ${n} classified land in AWS's own level (read, write, permissions management); ${fallback} fall to the default rule; disagreements ${JSON.stringify(conf)}`);
}
t = ref('gcp.json');
if (t) {
  const names = Object.keys(JSON.parse(t)), known = new Set(names);
  const miss = missingFrom('gcp-iam', known, false);
  report('gcp-iam literals', miss.length === 0, miss.length ? 'not in the published list: ' + miss.join(', ') : 'every literal permission exists');
  let fallback = 0; for (const p of names) if (E.resolvePermission('gcp-iam', p, ALL).match === '*') fallback++;
  report('gcp-iam coverage', true, `${names.length} published permissions; ${(100 * (1 - fallback / names.length)).toFixed(1)}% matched by a specific rule, ${fallback} fall to the default (write)`);
  const roles = ref('gcproles.json');
  if (roles) { const miss2 = load('gcp-iam').sets.map((s) => s.name).filter((n) => !/roles\/(owner|editor|viewer)$/.test(n) && !roles.includes('"' + n + '"')); report('gcp-iam predefined roles', miss2.length === 0, miss2.length ? 'not found: ' + miss2.join(', ') : 'named predefined roles exist'); }
}
t = ref('azops.json');
if (t) {
  const names = []; (function walk(v) { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.name === 'string' && v.name.includes('/') && ('isDataAction' in v || 'origin' in v)) names.push(v.name); Object.values(v).forEach(walk); } })(JSON.parse(t));
  const known = new Set(names.map((n) => n.toLowerCase()));
  const miss = missingFrom('azure-rbac', known, true);
  report('azure-rbac literals', miss.length === 0, miss.length ? 'not in the published list: ' + miss.join(', ') : 'every literal operation exists');
  const tails = names.filter((n) => !/\/(read|write|delete|action)$/i.test(n)).length;
  report('azure-rbac suffixes', tails === 0, `${names.length} published operations; ${tails} end in something other than read, write, delete or action`);
}
t = ref('azroles.json');
if (t) {
  const roles = JSON.parse(t).roles; let bad = [];
  for (const s of load('azure-rbac').sets) { const r = roles.find((x) => x.name === s.name); if (!r) { bad.push(s.name + ' (missing)'); continue; } if (s.permissions && JSON.stringify(r.rawPermissions[0].actions) !== JSON.stringify(s.permissions)) bad.push(s.name + ' (actions differ)'); }
  report('azure-rbac built-in roles', bad.length === 0, bad.length ? bad.join(', ') : `${load('azure-rbac').sets.length} role definitions match the published ones`);
}
const contains = (file, scheme, names, label) => { const text = ref(file); if (!text) return; const miss = names.filter((n) => !text.includes(n)); report(scheme, miss.length === 0, miss.length ? 'not found in ' + file + ': ' + miss.join(', ') : `${names.length} ${label} found in the reference`); };
contains('entra.md', 'entra-roles', load('entra-roles').sets.map((s) => '[' + s.name + ']'), 'role names');
contains('cap.h', 'linux-capabilities', load('linux-capabilities').rules.map((r) => r.match).filter((m) => /^CAP_[A-Z_]+$/.test(m)), 'capability names');
contains('winpriv.md', 'windows-privileges', load('windows-privileges').rules.map((r) => r.match).filter(literal), 'privilege names');
contains('ntfs.md', 'windows-file', load('windows-file').rules.map((r) => r.match).filter((m) => /^(FILE_|DELETE$|SYNCHRONIZE$)/.test(m)), 'file access right constants');
contains('adenum.md', 'active-directory rights', load('active-directory').rules.map((r) => r.match).filter((m) => /^[A-Za-z]+$/.test(m)), 'right names');
contains('adrights.md', 'active-directory extended rights', load('active-directory').rules.map((r) => r.match).filter((m) => m.includes('-')), 'extended right names');
contains('pg.sgml', 'postgresql', ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'CREATE', 'CONNECT', 'TEMPORARY', 'EXECUTE', 'USAGE', 'SET', 'ALTER SYSTEM', 'MAINTAIN'].map((k) => '<literal>' + k + '</literal>'), 'privilege keywords');
contains('vault.mdx', 'vault', load('vault').rules.map((r) => '- `' + r.match + '`'), 'capabilities');
contains('k8s.md', 'kubernetes-rbac', ['`get`', '`list`', '`create`', '`update`', '`patch`', '`watch`', '`delete`', '`deletecollection`', '**impersonate**', '**bind**', '**escalate**', '**approve**'], 'verbs');
contains('ghroles.md', 'github', ['**Read:**', '**Triage:**', '**Write:**', '**Maintain:**', '**Admin:**'], 'role names');
t = ref('graph.md');
if (t) { const names = load('microsoft-graph').rules.map((r) => r.match).filter((m) => !m.includes('*') && m.includes('.')); const miss = names.filter((n) => !t.includes('### ' + n)); report('microsoft-graph', miss.length === 0, miss.length ? 'not found: ' + miss.join(', ') : `${names.length} named permissions found among ${(t.match(/^### /gm) || []).length} published`); }
contains('oidc.txt', 'oidc-scopes', load('oidc-scopes').rules.map((r) => r.match), 'scope names');
t = ref('yc-roles.txt');
if (t) {
  const roles = t.split('\n').filter(Boolean).map((r) => r.replace(/^primitive-roles\./, '')), known = new Set(roles);
  const miss = load('yandex-cloud').rules.map((r) => r.match).filter((m) => !m.includes('*') && m.includes('.')).filter((m) => !known.has(m));
  report('yandex-cloud literals', miss.length === 0, miss.length ? 'not in the documentation source: ' + miss.join(', ') : 'every named role exists');
  let fallback = 0; for (const r of roles) if (E.resolvePermission('yandex-cloud', r, [load('yandex-cloud')]).match === '*') fallback++;
  report('yandex-cloud coverage', true, `${roles.length} role definitions; ${(100 * (1 - fallback / roles.length)).toFixed(1)}% matched by a specific rule, ${fallback} fall to the default (write)`);
}
console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
process.exit(failures ? 1 : 0);
