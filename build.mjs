// Builds dist/ and the published pages. No dependencies. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node build.mjs          (run `cargo build --release --target wasm32-unknown-unknown` in wasm/ first to refresh the module)
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { schemes } from './build-catalog.mjs';
const require = createRequire(import.meta.url);
const VERSION = '0.1.0';
// The newest release, as docs/releases.json records it. A release is a commit: the CDN serves any commit, and tags cannot be assumed to exist.
const RELEASES = JSON.parse(readFileSync(new URL('docs/releases.json', import.meta.url), 'utf8'));

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const out = (p, t) => { mkdirSync(new URL(p.replace(/[^/]+$/, ''), import.meta.url), { recursive: true }); writeFileSync(new URL(p, import.meta.url), t); if (!/schemes\//.test(p)) console.log(p, (Buffer.byteLength(t) / 1024).toFixed(0) + ' kB'); };
const NOTE = 'Copyright (c) 2026 Mehmet Yilmaz | PolyForm Noncommercial License 1.0.0 | https://github.com/cablepull/whoamami';

const built = new URL('wasm/target/wasm32-unknown-unknown/release/whoamami_engine.wasm', import.meta.url);
mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
if (existsSync(built)) copyFileSync(built, new URL('dist/whoamami-engine.wasm', import.meta.url));
const wasmFile = new URL('dist/whoamami-engine.wasm', import.meta.url);
const wasm = existsSync(wasmFile) ? readFileSync(wasmFile) : null;
if (!wasm) console.log('note: no WebAssembly engine built; the bundle will run on the JavaScript engine');

const logoFile = new URL('docs/img/icon-64.png', import.meta.url);
const logo = existsSync(logoFile) ? 'data:image/png;base64,' + readFileSync(logoFile).toString('base64') : '';
const favicon = existsSync(new URL('docs/img/icon-32.png', import.meta.url)) ? 'data:image/png;base64,' + readFileSync(new URL('docs/img/icon-32.png', import.meta.url)).toString('base64') : '';
const banner = `/*! whoamami ${VERSION} | ${NOTE} */\n`;
const start = `
/* One call: Whoamami.start(element, { datasets: [{ title, data }] }). Uses the embedded WebAssembly engine, or JavaScript if it will not load.
   Permission schemes load on demand from the schemes/ folder beside this file, unless they are already registered. */
(function (root) {
  var B64 = '${wasm ? wasm.toString('base64') : ''}';
  root.Whoamami.logo = '${logo}';
  root.Whoamami.schemeIds = ${JSON.stringify(schemes.map((s) => s.id))};
  var cs = typeof document !== 'undefined' ? document.currentScript : null;
  if (cs && cs.src) root.Whoamami.schemeBase = cs.src.replace(/[^/]*$/, '') + 'schemes/';
  root.Whoamami.wasmBytes = function () { if (!B64) return null; var s = atob(B64), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  root.Whoamami.start = function (element, options) {
    options = options || {};
    if (!options.wasmBytes && options.engine !== 'javascript') { try { options.wasmBytes = root.Whoamami.wasmBytes(); } catch (e) { /* JavaScript engine */ } }
    return root.Whoamami.mount(element, options).ready;
  };
  root.Whoamami.engineJS = root.WhoamamiEngineJS; root.Whoamami.text = root.WhoamamiText;
})(typeof self !== 'undefined' ? self : this);
`;
const bundle = banner + ['src/catalog.js', 'src/engine.js', 'src/wasm-engine.js', 'src/text.js', 'src/shell.js'].map(read).join('\n') + start;
out('dist/whoamami.js', bundle);

// permission schemes as modules: one JSON and one self-registering script each, an index, and all of them in one file
const moduleJs = (s) => `/*! whoamami scheme ${s.id} | ${NOTE} */\n(function (root) { var d = ${JSON.stringify(s)}; if (root.Whoamami) root.Whoamami.registerScheme(d); if (typeof module === 'object' && module.exports) module.exports = d; })(typeof self !== 'undefined' ? self : this);\n`;
const index = schemes.map((s) => ({ id: s.id, name: s.name, vendor: s.vendor, models: s.models, grammar: s.grammar, rules: s.rules.length, sets: (s.sets || []).length, json: s.id + '.json', script: s.id + '.js' }));
const allJs = `/*! whoamami: every permission scheme in one file | ${NOTE} */\n(function (root) { var all = ${JSON.stringify(schemes)}; if (root.Whoamami) all.forEach(root.Whoamami.registerScheme); if (typeof module === 'object' && module.exports) module.exports = all; })(typeof self !== 'undefined' ? self : this);\n`;
for (const base of ['dist/schemes/', 'docs/schemes/']) {
  for (const s of schemes) { out(base + s.id + '.json', JSON.stringify(s, null, 1) + '\n'); out(base + s.id + '.js', moduleJs(s)); }
  out(base + 'index.json', JSON.stringify({ whoamami: VERSION, schemes: index }, null, 1) + '\n'); out(base + 'all.js', allJs);
}
console.log('schemes:', schemes.length, 'modules,', schemes.reduce((n, s) => n + s.rules.length, 0), 'rules,', schemes.reduce((n, s) => n + (s.sets || []).length, 0), 'named sets');

const examples = readdirSync(new URL('examples/data/', import.meta.url)).sort().map((f) => JSON.parse(read('examples/data/' + f)));
const order = ['dashi-labs', 'miso-mutual', 'umami-assist', 'tamago-water'];
examples.sort((a, b) => order.indexOf(a.meta.id) - order.indexOf(b.meta.id));
const safe = (t) => t.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const page = (script, data) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>whoamami</title>
<meta name="description" content="Whoamami: access and identity graphs for security data.">
${favicon ? `<link rel="icon" type="image/png" href="${favicon}">` : ''}
<style>html,body{margin:0;height:100%;background:#12100e}#app{height:100vh;height:100dvh}</style>
</head>
<body>
<div id="app"></div>
<noscript>Whoamami needs JavaScript.</noscript>
${script}
<script>
(function () {
  var params = {}; (location.hash || '').replace(/^#/, '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) params[p[0]] = decodeURIComponent(p[1] || ''); });
  function go(datasets) {
    Whoamami.start(document.getElementById('app'), { datasets: datasets, dataset: params.example, view: params.view, mode: params.mode, engine: params.engine, select: params.select,
      onState: function (s) { try { history.replaceState(null, '', '#example=' + encodeURIComponent(s.dataset || '') + '&view=' + s.view + (s.select ? '&select=' + encodeURIComponent(s.select) : '') + (s.mode === '2d' ? '&mode=2d' : '')); } catch (e) { /* file pages may refuse */ } } })
      .then(function (app) { window.whoamamiApp = app; if (params.finding) app.finding(params.finding); });
  }
  ${data}
})();
</script>
</body>
</html>
`;
const inline = 'go(' + safe(JSON.stringify(examples.map((d) => ({ title: d.meta.title, data: d })))) + ');';
const fetched = (prefix) => `Promise.all(${JSON.stringify(examples.map((d) => prefix + d.meta.id + '.json'))}.map(function (u) { return fetch(u).then(function (r) { return r.json(); }); })).then(function (list) { go(list.map(function (d) { return { title: d.meta.title, data: d }; })); });`;
// 1. the single file: engine, every scheme and the examples inside; runs from disk with no network
const single = page('<script>\n' + safe(bundle) + '\n' + safe(allJs) + '</script>', inline);
out('dist/whoamami.html', single);
out('docs/app/index.html', single);
// 2. the library as GitHub Pages serves it: schemes load on demand from docs/schemes
out('docs/whoamami.js', bundle);
for (const d of examples) out('docs/examples/data/' + d.meta.id + '.json', JSON.stringify(d) + '\n');
out('docs/examples/modular.html', page('<script src="../whoamami.js"></script>', fetched('data/')));
// 3. the examples from the CDN: the library, its schemes and the example data all come from the commit that is the release.
//    examples/cdn.html shows the newest release in docs/releases.json; examples/cdn.html?v=0.1.0 shows that one.
out('docs/examples/cdn.html', page('', `var want = (location.search.match(/[?&]v=([^&]+)/) || [])[1];
  fetch('../releases.json').then(function (r) { return r.json(); }).then(function (list) {
    var rel = list.filter(function (x) { return x.version === want; })[0] || list[0];
    var base = 'https://cdn.jsdelivr.net/gh/cablepull/whoamami@' + rel.commit + '/';
    var s = document.createElement('script'); s.src = base + rel.library;
    s.onload = function () {
      Promise.all(rel.examples.map(function (id) { return fetch(base + 'docs/examples/data/' + id + '.json').then(function (r) { return r.json(); }); }))
        .then(function (data) { go(data.map(function (d) { return { title: d.meta.title, data: d }; })); document.title = 'whoamami ' + rel.version + ' from the CDN'; });
    };
    s.onerror = function () { document.getElementById('app').textContent = 'The CDN did not serve release ' + rel.version + ' (' + rel.commit.slice(0, 7) + ').'; };
    document.head.appendChild(s);
  });`));
out('docs/llms.txt', read('llms.txt'));
// 4. the vocabulary and the icons, for people and models
const E = require('./src/engine.js'), Shell = require('./src/shell.js'), T = require('./src/text.js');
out('docs/ontology.json', JSON.stringify({ whoamami: VERSION, engine: E.version, contract: '1', vocabulary: E.vocabulary, hazards: T.HAZARD, principles: T.PRINCIPLE, findingNames: T.KIND, schemes: index }, null, 1) + '\n');
const hz = (s) => [...new Set(s.rules.map((r) => r.hazard).concat(...(s.sets || []).map((x) => x.hazards || [])).filter(Boolean))].sort();
out('docs/SCHEMES.md', `# Permission schemes\n\nGenerated by \`build.mjs\` from [../ontology/schemes](../ontology/schemes). ${schemes.length} schemes, ${schemes.reduce((n, s) => n + s.rules.length, 0)} rules, ${schemes.reduce((n, s) => n + (s.sets || []).length, 0)} named sets. How a scheme works is in [ONTOLOGY.md](ONTOLOGY.md#7-permission-schemes); what was checked is in [../ontology/VERIFICATION.md](../ontology/VERIFICATION.md).\n\n| Scheme | System | Models | Grammar | Rules | Named sets |\n|---|---|---|---|---|---|\n`
  + schemes.map((s) => `| [\`${s.id}\`](#${s.id}) | ${s.name} | ${s.models.join(', ')} | ${s.grammar} | ${s.rules.length} | ${(s.sets || []).length} |`).join('\n') + '\n\n'
  + schemes.map((s) => `## ${s.id}\n\n**${s.name}**${s.vendor ? ' (' + s.vendor + ')' : ''}. Module: [\`schemes/${s.id}.json\`](schemes/${s.id}.json).\n\n- **Verified:** ${s.verified}\n`
    + (s.reference.length ? `- **Reference:** ${s.reference.map((r) => `[${r.title}](${r.url})`).join('; ')}\n` : '') + (hz(s).length ? `- **Hazards used:** ${hz(s).map((x) => '\`' + x + '\`').join(', ')}\n` : '')
    + ((s.sets || []).length ? `- **Named sets:** ${s.sets.map((x) => x.name).join('; ')}\n` : '')
    + `- **Permissions named outright** (${s.rules.filter((r) => !r.match.includes('*')).length}): ${s.rules.filter((r) => !r.match.includes('*')).map((r) => '\`' + r.match + '\`').join(', ') || 'none'}\n- **Pattern rules** (${s.rules.filter((r) => r.match.includes('*')).length}): ${s.rules.filter((r) => r.match.includes('*')).map((r) => '\`' + r.match.replace(/\|/g, '\\|') + '\` \u2192 ' + (r.actions.join(', ') || 'nothing')).join('; ') || 'none'}\n`).join('\n'));
const icons = Shell.Whoamami.icons;
const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n<!-- whoamami icons, original to this project. ${NOTE} -->\n` + Object.keys(icons).map((k) => `<symbol id="wam-${k}" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${icons[k]}"/></symbol>`).join('\n') + '\n</svg>\n';
out('dist/whoamami-icons.svg', sprite); out('docs/icons.svg', sprite);
