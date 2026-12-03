/*! whoamami shell: renderer and interface. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
(function (root) {
  'use strict';
  var VERSION = '0.1.1';
  var Text = root.WhoamamiText;
  var VIEWS = [
    { id: 'strata', label: 'Strata', graph: true, hint: 'Identities above, what they reach below. A route reads as a staircase.' },
    { id: 'realms', label: 'Realms', graph: true, hint: 'Trust boundaries as boxes; in 3D, as volumes. Thick lines are federation and provisioning.' },
    { id: 'reach', label: 'Reach', graph: true, hint: 'Select something, then read left to right: what it reaches, or who reaches it.' },
    { id: 'matrix', label: 'Matrix', hint: 'Every principal against every resource.' },
    { id: 'findings', label: 'Findings', hint: 'Where the access breaks a principle.' },
    { id: 'provenance', label: 'Provenance', hint: 'Every claim behind the selection, and where it came from.' },
    { id: 'text', label: 'For a model', hint: 'The same data as attributed text.' },
    { id: 'schemes', label: 'Schemes', hint: 'The permission vocabularies in use.' }
  ];
  /* Original icons, drawn for this project on a 24 by 24 grid. Filled with the even-odd rule. */
  var ICONS = {
    human: 'M12 4a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5z',
    service: 'M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z',
    agent: 'M11 2h2v3h5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5z M8.5 9.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3z M15.5 9.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3z M8 20h8v2H8z',
    device: 'M4 4.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z M5 6.5v8h14v-8z M8 18.5h8v2H8z',
    external: 'M9 6a3 3 0 1 0 0 6a3 3 0 0 0 0-6z M3 21c0-3.6 2.5-6 6-6s6 2.4 6 6z M15 3h6v6h-2V6.4l-3.3 3.3l-1.4-1.4L17.6 5H15z',
    anonymous: 'M3 9c3-2 6-2 9 0c3-2 6-2 9 0c0 4-2 7-5 7c-2 0-3-1.5-4-1.5S10 16 8 16c-3 0-5-3-5-7z M7.5 10.2a1.6 1.2 0 1 0 0 2.4a1.6 1.2 0 0 0 0-2.4z M16.5 10.2a1.6 1.2 0 1 0 0 2.4a1.6 1.2 0 0 0 0-2.4z',
    group: 'M9 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6z M3 19c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5z M16.5 6.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z M15.6 13.2c3 .1 5.4 1.9 5.4 5.3h-4.2c0-2.1-.4-3.9-1.2-5.3z',
    role: 'M9 2h6v3h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3z M12 9a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z M8 19c0-2 1.8-3.2 4-3.2s4 1.2 4 3.2z',
    credential: 'M8 7a5 5 0 1 0 4.6 7H15v3h3v-3h3v-4h-8.4A5 5 0 0 0 8 7z M8 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4z',
    authority: 'M12 2l9 5v2H3V7z M5 10h2.5v8H5z M10.75 10h2.5v8h-2.5z M16.5 10H19v8h-2.5z M3 19h18v2.5H3z',
    resource: 'M12 2l9 5v10l-9 5l-9-5V7z M12 4.3L5.6 7.9L12 11.5l6.4-3.6z M5 9.6v6.3l6 3.3v-6.3z M19 9.6l-6 3.3v6.3l6-3.3z',
    data: 'M12 3c4.4 0 8 1.3 8 3v12c0 1.7-3.6 3-8 3s-8-1.3-8-3V6c0-1.7 3.6-3 8-3z M6 6.6c1 .8 3.3 1.4 6 1.4s5-.6 6-1.4C17 5.7 14.7 5 12 5s-5 .7-6 1.6z',
    compute: 'M5 5h14v14H5z M8 8v8h8V8z M9 2h2v2H9z M13 2h2v2h-2z M9 20h2v2H9z M13 20h2v2h-2z M2 9h2v2H2z M2 13h2v2H2z M20 9h2v2h-2z M20 13h2v2h-2z',
    realm: 'M3 5h18v14H3z M5 7v10h14V7z'
  };
  var PLANES = ['Resources', 'Credentials and authorities', 'Groups and roles', 'Principals'];
  var PLANE_OF = { resource: 0, trust: 1, collection: 2, principal: 3 };
  var COLOR = { principal: '#b98cf0', collection: '#6aa3f5', trust: '#45c8b4', resource: '#e6a43c', realm: '#9aa3b2' };
  var EDGE_COLOR = { memberOf: '#8f7fe0', assumes: '#8f7fe0', grants: '#9c9287', holds: '#45c8b4', stores: '#45c8b4', authenticatesAs: '#45c8b4', runsAs: '#e8743b', issuesFor: '#5aa9ff', federates: '#5aa9ff', provisions: '#5aa9ff', contains: '#5c5248', owns: '#5c5248' };
  var registry = Object.create(null), loading = Object.create(null);

  function registerScheme(def) { if (def && typeof def.id === 'string') registry[def.id] = def; return def; }
  /* Loads scheme modules that are not registered yet, as script files beside the library. Resolves either way. */
  function loadSchemes(ids, base) {
    return Promise.all(ids.map(function (id) {
      var known = root.Whoamami.schemeIds;
      if (registry[id] || !base || typeof document === 'undefined' || !/^[A-Za-z0-9._-]+$/.test(id) || (known.length && known.indexOf(id) < 0)) return null;
      return loading[id] || (loading[id] = new Promise(function (done) {
        var s = document.createElement('script'); s.src = base + id + '.js'; s.onload = done; s.onerror = done; document.head.appendChild(s);
      }));
    }));
  }

  var CSS = [
    '.wam{--bg:#12100e;--panel:#1b1815;--ink:#f0e8de;--dim:#a3978a;--line:#322b25;--hot:#e8743b;--ok:#6fae8a;--bad:#ef5a5a;--warn:#e6c14a;--two:#a08bf5;',
    'position:relative;display:flex;flex-direction:column;height:100%;min-height:520px;background:var(--bg);color:var(--ink);font:14px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden}',
    '.wam.light{--bg:#faf6f0;--panel:#fff;--ink:#241e19;--dim:#6d6359;--line:#e3dace;--hot:#c2531d;--ok:#2f7a55;--bad:#c93636;--warn:#9a7a10;--two:#5b45c9}',
    '.wam *{box-sizing:border-box}.wam button,.wam select{font:inherit;color:inherit}',
    '.wam-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid var(--line)}',
    '.wam-name{font-weight:700;font-size:17px;letter-spacing:-.01em;margin-right:4px}.wam-name b{color:var(--hot)}.wam-name i{color:var(--two);font-style:normal}',
    '.wam select,.wam-btn{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:5px 9px;cursor:pointer;max-width:100%}',
    '.wam-btn:hover,.wam select:hover{border-color:var(--hot)}.wam-btn.on{border-color:var(--hot);color:var(--hot)}',
    '.wam-grow{flex:1}.wam-engine{font-size:12px;color:var(--dim)}.wam-engine b{color:var(--ok);font-weight:600}.wam-engine.fallback b{color:var(--hot)}',
    '.wam-tabs{display:flex;gap:2px;overflow-x:auto;padding:0 6px;border-bottom:1px solid var(--line);scrollbar-width:thin}',
    '.wam-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 10px;white-space:nowrap;cursor:pointer;color:var(--dim)}.wam-tab.on{color:var(--ink);border-bottom-color:var(--hot)}',
    '.wam-opts{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 10px;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--dim)}.wam-opts .wam-btn{padding:2px 8px}',
    '.wam-body{flex:1;display:flex;min-height:0}.wam-stage{position:relative;flex:1;min-width:0;min-height:260px;display:flex;flex-direction:column}',
    '.wam-canvas{position:relative;flex:1;min-height:0}.wam-canvas canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}',
    '.wam-hint{position:absolute;left:10px;bottom:8px;font-size:12px;color:var(--dim);pointer-events:none;max-width:60%}',
    '.wam-legend{position:absolute;right:8px;bottom:8px;font-size:11px;color:var(--dim);background:color-mix(in srgb,var(--bg) 85%,transparent);padding:6px 8px;border-radius:7px;border:1px solid var(--line)}',
    '.wam-legend i{display:inline-block;width:14px;height:0;border-top:2px solid;margin-right:6px;vertical-align:middle}.wam-legend div{white-space:nowrap}',
    '.wam-side{width:350px;max-width:44%;border-left:1px solid var(--line);overflow:auto;padding:12px;background:var(--panel)}.wam-doc{flex:1;overflow:auto;padding:14px}',
    '.wam h3{margin:0 0 2px;font-size:16px;display:flex;gap:8px;align-items:center}.wam h4{margin:16px 0 6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim);font-weight:600}',
    '.wam-sub{color:var(--dim);font-size:12.5px}.wam-chip{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:1px 8px;margin:2px 4px 2px 0;font-size:11.5px}',
    '.wam-chip.warn{border-color:var(--hot);color:var(--hot)}.wam-chip.bad{border-color:var(--bad);color:var(--bad)}.wam-chip.ok{border-color:var(--ok);color:var(--ok)}.wam-chip.fed{border-color:#5aa9ff;color:#5aa9ff}',
    '.wam-attr{border-top:1px solid var(--line);padding:6px 0}.wam-attr b{font-weight:600}.wam-attr .v{float:right;max-width:55%;text-align:right;overflow-wrap:anywhere}',
    '.wam-claim{font-size:12px;color:var(--dim);display:flex;gap:6px;justify-content:space-between;padding:1px 0}.wam-claim .stale{color:var(--hot)}',
    '.wam-link{color:var(--hot);cursor:pointer;text-decoration:none;background:none;border:0;padding:0;text-align:left}.wam-link:hover{text-decoration:underline}',
    '.wam-row{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:7px 2px;cursor:pointer}.wam-row:hover,.wam-row.on{background:color-mix(in srgb,var(--hot) 9%,transparent)}',
    '.wam-sev{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px}.wam-sev.high{background:var(--bad)}.wam-sev.medium{background:var(--hot)}.wam-sev.low{background:var(--warn)}',
    '.wam-step{font-size:12.5px;padding:4px 0 4px 10px;border-left:2px solid var(--hot);margin-left:4px}.wam-step small{color:var(--dim);display:block}',
    '.wam table{border-collapse:collapse;font-size:12.5px}.wam th,.wam td{border:1px solid var(--line);padding:4px 7px;text-align:left;vertical-align:top}.wam th{color:var(--dim);font-weight:600;background:var(--panel);position:sticky;top:0}',
    '.wam-mx td{text-align:center;cursor:pointer;min-width:30px;font-weight:600}.wam-mx td.hot{color:var(--hot)}.wam-mx td.cond{outline:1px dashed var(--dim);outline-offset:-3px}.wam-mx th.col{writing-mode:vertical-rl;font-weight:500;white-space:nowrap;vertical-align:bottom}',
    '.wam-mx td:hover{background:color-mix(in srgb,var(--hot) 14%,transparent)}.wam-mx th.rowh{cursor:pointer;position:sticky;left:0}',
    '.wam pre{white-space:pre-wrap;font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;margin:0}.wam-ico{width:18px;height:18px;flex:none;fill:currentColor}',
    '.wam-note{color:var(--dim);font-size:12.5px;margin:6px 0}.wam-drop{outline:2px dashed var(--hot);outline-offset:-6px}',
    '@media (max-width:760px){.wam-body{flex-direction:column}.wam-side{width:auto;max-width:none;border-left:0;border-top:1px solid var(--line);max-height:45%}.wam-hint{display:none}}'
  ].join('');

  function h(tag, props, kids) {
    var e = document.createElement(tag), k;
    if (props) for (k in props) { if (k === 'text') e.textContent = props[k]; else if (k === 'on') for (var ev in props.on) e.addEventListener(ev, props.on[ev]); else if (k === 'class') e.className = props[k]; else e.setAttribute(k, props[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function iconName(n) {
    if (n.kind !== 'resource') return ICONS[n.kind] ? n.kind : 'resource';
    if (/bucket|database|share|vault|store|mailbox|repository|register/i.test(n.type)) return 'data';
    if (/server|workload|workstation|console|controller|cluster|namespace|pipeline|gateway|firewall|tool|domain/i.test(n.type)) return 'compute';
    return 'resource';
  }
  function svgIcon(name) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'wam-ico'); var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[name]); p.setAttribute('fill-rule', 'evenodd'); s.appendChild(p); return s; }
  function download(name, text, type) { var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  var LETTER = [['admin', 'A'], ['delete', 'D'], ['write', 'W'], ['execute', 'X'], ['use', 'U'], ['read', 'R']];
  function letter(actions) { for (var i = 0; i < LETTER.length; i++) if (actions.indexOf(LETTER[i][0]) >= 0) return LETTER[i][1]; return actions.length ? '•' : ''; }

  function mount(element, opts) {
    opts = opts || {};
    if (!document.getElementById('wam-css')) document.head.appendChild(h('style', { id: 'wam-css', text: CSS }));
    var S = { list: (opts.datasets || []).slice(), di: 0, data: null, A: null, ix: null, view: 'strata', three: opts.mode !== '2d', sel: null, mode: 'attainable', dir: 'out', block: [], hl: null, finding: null,
      cam: { yaw: -0.55, pitch: 1.0, zoom: 1, px: 0, py: 0 }, light: false, hover: null, engine: null, fallback: false, sev: '' };
    VIEWS.forEach(function (v) { if (v.id === opts.view) S.view = v.id; });
    S.list.forEach(function (d, i) { if (d.data && d.data.meta && d.data.meta.id === opts.dataset) S.di = i; });
    (opts.schemes || []).forEach(registerScheme);
    var icons = {}; Object.keys(ICONS).forEach(function (k) { icons[k] = new Path2D(ICONS[k]); });

    var pick = h('select', { 'aria-label': 'Dataset', on: { change: function () { S.di = +pick.value; S.sel = null; S.hl = null; S.finding = null; load(); } } });
    var b3 = h('button', { class: 'wam-btn', on: { click: function () { S.three = !S.three; S.cam.px = S.cam.py = 0; S.cam.zoom = 1; render(); } } });
    var file = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', on: { change: function () { if (file.files[0]) readFile(file.files[0]); file.value = ''; } } });
    var engineLabel = h('span', { class: 'wam-engine' });
    var top = h('div', { class: 'wam-top' }, [root.Whoamami.logo ? h('img', { src: root.Whoamami.logo, alt: '', width: 26, height: 26, style: 'border-radius:6px' }) : null, h('span', { class: 'wam-name' }, [h('b', { text: 'whoam' }), h('i', { text: 'am' }), h('b', { text: 'i' })]), pick, b3,
      h('button', { class: 'wam-btn', text: 'Open file', on: { click: function () { file.click(); } } }), file,
      h('button', { class: 'wam-btn', text: 'Light / dark', on: { click: function () { S.light = !S.light; rootEl.classList.toggle('light', S.light); draw(); } } }), h('span', { class: 'wam-grow' }), engineLabel]);
    var tabs = h('div', { class: 'wam-tabs', role: 'tablist' });
    VIEWS.forEach(function (v) { var b = h('button', { class: 'wam-tab', text: v.label, role: 'tab', on: { click: function () { setView(v.id); } } }); b.dataset.view = v.id; tabs.appendChild(b); });
    var optsBar = h('div', { class: 'wam-opts' }), canvas = h('canvas'), hint = h('div', { class: 'wam-hint' }), legend = h('div', { class: 'wam-legend' });
    var canvasWrap = h('div', { class: 'wam-canvas' }, [canvas, hint, legend]), doc = h('div', { class: 'wam-doc' }), stage = h('div', { class: 'wam-stage' }, [canvasWrap, doc]), side = h('div', { class: 'wam-side' });
    var rootEl = h('div', { class: 'wam' }, [top, tabs, optsBar, h('div', { class: 'wam-body' }, [stage, side])]);
    element.innerHTML = ''; element.appendChild(rootEl);
    var ctx = canvas.getContext('2d'), SC = null, placed = [];

    /* ------------------------------------------------------------- data */
    function current() { return S.list[S.di] ? S.list[S.di].data : null; }
    function load() {
      var ds = current();
      pick.innerHTML = ''; S.list.forEach(function (d, i) { var o = h('option', { value: i, text: d.title || (d.data.meta && d.data.meta.title) || 'Dataset ' + (i + 1) }); if (i === S.di) o.selected = true; pick.appendChild(o); });
      if (!ds) { S.A = null; render(); return Promise.resolve(); }
      var need = []; (Array.isArray(ds.edges) ? ds.edges : []).forEach(function (e) { if (e && typeof e.scheme === 'string' && need.indexOf(e.scheme) < 0) need.push(e.scheme); });
      return loadSchemes(need, opts.schemeBase || root.Whoamami.schemeBase).then(function () {
        var mods = need.filter(function (id) { return registry[id]; }).map(function (id) { return registry[id]; });
        S.data = Object.assign({}, ds, { schemes: mods.concat(Array.isArray(ds.schemes) ? ds.schemes : []) });
        S.A = S.engine.analyze(S.data); S.ix = Text.index(S.A); S.byId = Object.create(null); S.edgeById = Object.create(null);
        S.A.nodes.forEach(function (n) { S.byId[n.id] = n; }); S.A.edges.forEach(function (e) { S.edgeById[e.id] = e; });
        if (S.sel && !S.byId[S.sel] && !S.edgeById[S.sel]) S.sel = null;
        S.cache = Object.create(null); render();
      });
    }
    function readFile(f) { var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); S.list.push({ title: (d.meta && d.meta.title) || f.name, data: d }); S.di = S.list.length - 1; S.sel = null; S.hl = null; load(); } catch (e) { side.textContent = 'That file is not JSON: ' + e.message; } }; r.readAsText(f); }
    rootEl.addEventListener('dragover', function (e) { e.preventDefault(); rootEl.classList.add('wam-drop'); });
    rootEl.addEventListener('dragleave', function () { rootEl.classList.remove('wam-drop'); });
    rootEl.addEventListener('drop', function (e) { e.preventDefault(); rootEl.classList.remove('wam-drop'); if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]); });
    function memo(key, fn) { return S.cache[key] || (S.cache[key] = fn()); }
    function reachOf(id) { return memo('r|' + id + '|' + S.mode + '|' + S.block.join(','), function () { return S.engine.reach(S.data, id, S.mode, S.block); }); }
    function whoOf(id) { return memo('w|' + id + '|' + S.mode + '|' + S.block.join(','), function () { return S.engine.who(S.data, id, '', S.mode, S.block); }); }

    /* ------------------------------------------------------------ scene */
    function scene() {
      var A = S.A, nodes = [], links = [], planes = [], boxes = [], pos = Object.create(null), DX = 2.3, DY = 1.7, ZS = 3.2;
      function put(id, x, y, z, extra) { var o = { id: id, x: x, y: y, z: z }; if (extra) for (var k in extra) o[k] = extra[k]; pos[id] = o; nodes.push(o); return o; }
      function link(a, b, e, extra) { if (!pos[a] || !pos[b] || a === b) return; var o = { a: a, b: b, e: e }; if (extra) for (var k in extra) o[k] = extra[k]; links.push(o); }
      if (S.view === 'strata') {
        var rank = Object.create(null); A.realms.forEach(function (r, i) { rank[r.id] = i; });
        var rows = [[], [], [], []];
        A.nodes.forEach(function (n) { rows[PLANE_OF[n.category]].push(n); });
        var cols = 1; rows.forEach(function (r) { r.sort(function (a, b) { return (rank[a.realm] || 0) - (rank[b.realm] || 0); }); cols = Math.max(cols, Math.ceil(Math.sqrt(r.length * 2.4))); });
        var depth = 1; rows.forEach(function (r) { depth = Math.max(depth, Math.ceil(r.length / cols)); });
        rows.forEach(function (r, z) {
          var nr = Math.ceil(r.length / cols) || 1;
          r.forEach(function (n, i) { var c = i % cols, w = Math.floor(i / cols), inRow = Math.min(cols, r.length - w * cols); put(n.id, (c - (inRow - 1) / 2) * DX, (w - (nr - 1) / 2) * DY, z * ZS); });
          planes.push({ z: z * ZS, label: PLANES[z], x0: -cols * DX / 2 - .4, x1: cols * DX / 2 + .4, y0: -depth * DY / 2 - .2, y1: depth * DY / 2 + .2, index: z });
        });
        A.edges.forEach(function (e) { if (e.kind !== 'owns') link(e.from, e.to, e); });
        return { nodes: nodes, links: links, planes: planes, boxes: boxes, flat: 'stack', step: depth * DY + 1.6 };
      }
      if (S.view === 'realms') {
        var kids = Object.create(null), members = Object.create(null), GAP = 1.1;
        A.realms.forEach(function (r) { (kids[r.parent] = kids[r.parent] || []).push(r); });
        A.nodes.forEach(function (n) { (members[n.realm] = members[n.realm] || []).push(n); });
        var size = function (r) {
          var m = members[r.id] || [], c = Math.max(1, Math.ceil(Math.sqrt(m.length * 1.6))), gw = m.length ? c * DX : 0, gh = m.length ? Math.ceil(m.length / c) * DY : 0, cw = 0, ch = 0;
          (kids[r.id] || []).forEach(function (k) { size(k); cw += k.w + GAP; ch = Math.max(ch, k.h); }); if (cw) cw -= GAP;
          r.cols = c; r.gh = gh; r.w = Math.max(gw, cw, 3) + GAP; r.h = gh + (ch ? ch + GAP : 0) + GAP + .5;
        };
        var place = function (r, x, y, d) {
          boxes.push({ x0: x, y0: y, x1: x + r.w, y1: y + r.h, label: r.name, id: r.id, depth: d });
          put(r.id, x + .55, y + .45, 3 * ZS + .2, { realm: true });
          (members[r.id] || []).forEach(function (n, i) { put(n.id, x + GAP / 2 + (i % r.cols + .5) * DX, y + .9 + (Math.floor(i / r.cols) + .5) * DY, PLANE_OF[n.category] * ZS); });
          var cx = x + GAP / 2; (kids[r.id] || []).forEach(function (k) { place(k, cx, y + .7 + r.gh + GAP / 2, d + 1); cx += k.w + GAP; });
        };
        var tops = (kids[''] || []).slice(); if (members['']) tops.push({ id: '', name: 'No realm', parent: '' });
        var total = 0; tops.forEach(function (r) { size(r); total += r.w * r.h; });
        var rowW = Math.max(Math.sqrt(total) * 1.9, 8), x = 0, y = 0, rowH = 0;
        tops.forEach(function (r) { if (x > 0 && x + r.w > rowW) { x = 0; y += rowH + GAP; rowH = 0; } place(r, x, y, 0); x += r.w + GAP; rowH = Math.max(rowH, r.h); });
        A.edges.forEach(function (e) { var trust = e.kind === 'federates' || e.kind === 'provisions' || e.kind === 'issuesFor'; if (e.kind !== 'owns' && e.kind !== 'contains') link(e.from, e.to, e, { strong: trust, faint: !trust && !e.crossRealm }); });
        return { nodes: nodes, links: links, planes: planes, boxes: boxes, flat: 'plain', top: 3 * ZS };
      }
      /* reach: columns by distance from the selection */
      var sel = S.sel && S.byId[S.sel] ? S.sel : null;
      if (!sel) return { nodes: nodes, links: links, planes: planes, boxes: boxes, flat: 'plain', empty: true };
      var layer = Object.create(null), paths = [], sign = S.dir === 'out' ? 1 : -1;
      layer[sel] = 0;
      if (S.dir === 'out') reachOf(sel).nodes.forEach(function (n) { paths.push({ start: sel, path: n.path, info: n }); });
      else whoOf(sel).principals.forEach(function (p) { paths.push({ start: p.id, path: p.path, info: p }); });
      paths.forEach(function (p) {
        var seq = [p.start].concat(p.path.map(function (s) { return s.node; }));
        seq.forEach(function (id, i) { var dist = S.dir === 'out' ? i : seq.length - 1 - i; if (layer[id] === undefined || dist > layer[id]) layer[id] = dist; });
      });
      var colsOf = []; Object.keys(layer).forEach(function (id) { (colsOf[layer[id]] = colsOf[layer[id]] || []).push(id); });
      colsOf.forEach(function (col, i) { col.sort(function (a, b) { return PLANE_OF[S.byId[b].category] - PLANE_OF[S.byId[a].category]; }); col.forEach(function (id, j) { put(id, sign * i * 3.4, (j - (col.length - 1) / 2) * 1.45, PLANE_OF[S.byId[id].category] * 1.4); }); });
      var seenLink = Object.create(null);
      paths.forEach(function (p) {
        var prev = p.start;
        p.path.forEach(function (s) { var key = prev + '>' + s.node + '>' + s.edge; if (!seenLink[key]) { seenLink[key] = true; link(prev, s.node, S.edgeById[s.edge], { route: true, beyond: !p.info.entitled, cond: p.info.conditional }); } prev = s.node; });
      });
      return { nodes: nodes, links: links, planes: planes, boxes: boxes, flat: 'plain', info: paths };
    }

    /* ------------------------------------------------------------- draw */
    function project(p) {
      if (!S.three) return SC.flat === 'stack' ? { x: p.x, y: p.y + (3 - Math.round(p.z / 3.2)) * SC.step, d: 0 } : { x: p.x, y: p.y, d: 0 };
      var c = Math.cos(S.cam.yaw), s = Math.sin(S.cam.yaw), xr = p.x * c - p.y * s, yr = p.x * s + p.y * c, cp = Math.cos(S.cam.pitch), sp = Math.sin(S.cam.pitch);
      var dep = yr * sp + p.z * cp, up = p.z * sp - yr * cp, k = 60 / (60 + dep);
      return { x: xr * k, y: -up * k, d: dep };
    }
    function draw() {
      var graph = VIEWS.filter(function (v) { return v.id === S.view; })[0].graph;
      if (!graph || !S.A) return;
      var dpr = window.devicePixelRatio || 1, W = canvasWrap.clientWidth, H = canvasWrap.clientHeight;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var css = getComputedStyle(rootEl), ink = css.getPropertyValue('--ink').trim(), dim = css.getPropertyValue('--dim').trim(), line = css.getPropertyValue('--line').trim(), hot = css.getPropertyValue('--hot').trim(), bg = css.getPropertyValue('--bg').trim(), bad = css.getPropertyValue('--bad').trim();
      placed = [];
      if (SC.empty) { ctx.fillStyle = dim; ctx.font = '14px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Select a principal or a resource in Strata, Realms or Matrix, then come back here.', W / 2, H / 2); return; }
      /* fit */
      var pts = [], minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, top = SC.top || 0;
      SC.nodes.forEach(function (n) { pts.push(project(n)); });
      SC.planes.forEach(function (p) { [[p.x0, p.y0], [p.x1, p.y0], [p.x1, p.y1], [p.x0, p.y1]].forEach(function (c) { pts.push(project({ x: c[0], y: c[1], z: p.z })); }); });
      SC.boxes.forEach(function (b) { [0, top].forEach(function (z) { [[b.x0, b.y0], [b.x1, b.y1], [b.x1, b.y0], [b.x0, b.y1]].forEach(function (c) { pts.push(project({ x: c[0], y: c[1], z: z })); }); }); });
      pts.forEach(function (p) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
      var sc = Math.min((W - 90) / Math.max(maxX - minX, 1), (H - 80) / Math.max(maxY - minY, 1)) * S.cam.zoom, ox = W / 2 - (minX + maxX) / 2 * sc + S.cam.px, oy = H / 2 - (minY + maxY) / 2 * sc + S.cam.py + 6;
      function at(p) { var q = project(p); return { x: q.x * sc + ox, y: q.y * sc + oy, d: q.d }; }
      function poly(corners, z) { ctx.beginPath(); corners.forEach(function (c, i) { var q = at({ x: c[0], y: c[1], z: z }); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); ctx.closePath(); }
      ctx.lineJoin = 'round'; ctx.font = '11.5px system-ui,sans-serif';
      /* planes and realm boxes */
      SC.planes.slice().sort(function (a, b) { return S.three ? a.z - b.z : 0; }).forEach(function (p) {
        poly([[p.x0, p.y0], [p.x1, p.y0], [p.x1, p.y1], [p.x0, p.y1]], p.z); ctx.globalAlpha = S.three ? .5 : .35; ctx.fillStyle = line; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke();
        var q = at({ x: p.x0, y: S.three ? p.y1 : p.y0, z: p.z }); ctx.fillStyle = dim; ctx.textAlign = 'left'; ctx.fillText(p.label, q.x + 6, q.y + (S.three ? -6 : 14));
      });
      SC.boxes.forEach(function (b) {
        var c = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
        poly(c, 0); ctx.globalAlpha = .28; ctx.fillStyle = line; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = dim; ctx.lineWidth = 1; ctx.setLineDash(b.depth ? [4, 3] : []); ctx.stroke();
        if (S.three) { ctx.globalAlpha = .45; poly(c, top); ctx.stroke(); c.forEach(function (k) { var a = at({ x: k[0], y: k[1], z: 0 }), t = at({ x: k[0], y: k[1], z: top }); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(t.x, t.y); ctx.stroke(); }); ctx.globalAlpha = 1; }
        ctx.setLineDash([]);
      });
      /* links */
      var P = Object.create(null); SC.nodes.forEach(function (n) { P[n.id] = at(n); });
      var hl = S.hl, focus = S.sel && (S.byId[S.sel] ? S.sel : null), selEdge = S.sel && S.edgeById[S.sel] ? S.sel : null;
      SC.links.forEach(function (l) {
        var a = P[l.a], b = P[l.b], e = l.e, on = (hl && hl.e[e.id]) || selEdge === e.id, near = focus && (l.a === focus || l.b === focus);
        var quiet = (hl || focus) && !on && !near && !l.route;
        ctx.globalAlpha = e.state !== 'active' ? .25 : quiet ? .13 : l.faint ? .3 : e.kind === 'contains' ? .5 : .85;
        ctx.strokeStyle = on ? hot : l.beyond ? hot : e.effect === 'deny' ? bad : EDGE_COLOR[e.kind] || dim; ctx.lineWidth = on ? 3 : l.strong ? 2.4 : l.route ? 1.8 : 1.1;
        ctx.setLineDash(e.kind === 'provisions' ? [2, 4] : (e.conditionKinds.length || e.effect !== 'allow' || l.cond) ? [6, 4] : e.kind === 'contains' ? [1, 4] : []);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
        var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, tx = b.x - ux * 15, ty = b.y - uy * 15;
        if (e.kind !== 'contains' && len > 40) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - ux * 7 - uy * 3.5, ty - uy * 7 + ux * 3.5); ctx.lineTo(tx - ux * 7 + uy * 3.5, ty - uy * 7 - ux * 3.5); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); }
        if ((l.strong || on) && e.protocol && len > 70) { ctx.globalAlpha = 1; ctx.fillStyle = bg; var tw = ctx.measureText(e.protocol).width; ctx.fillRect((a.x + b.x) / 2 - tw / 2 - 3, (a.y + b.y) / 2 - 8, tw + 6, 14); ctx.fillStyle = '#5aa9ff'; ctx.textAlign = 'center'; ctx.fillText(e.protocol, (a.x + b.x) / 2, (a.y + b.y) / 2 + 3); }
      });
      ctx.globalAlpha = 1;
      /* nodes, far to near */
      var spacing = sc * 1.7, R = Math.max(7, Math.min(15, sc * .52));
      SC.nodes.slice().sort(function (a, b) { return P[b.id].d - P[a.id].d; }).forEach(function (o) {
        var p = P[o.id];
        if (o.realm) { var rb = SC.boxes.filter(function (b) { return b.id === o.id; })[0]; ctx.fillStyle = dim; ctx.textAlign = 'left'; ctx.font = '600 11.5px system-ui,sans-serif'; ctx.fillText(rb ? rb.label : o.id, p.x - 4, p.y + 3); ctx.font = '11.5px system-ui,sans-serif'; return; }
        var n = S.byId[o.id], on = (hl && hl.n[n.id]) || S.sel === n.id, quiet = hl && !on && !S.hover, col = COLOR[n.category];
        ctx.globalAlpha = n.removed ? .3 : quiet ? .35 : 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.2832); ctx.fillStyle = bg; ctx.fill(); ctx.globalAlpha *= .22; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = n.removed ? .3 : quiet ? .35 : 1;
        ctx.strokeStyle = on ? hot : col; ctx.lineWidth = on ? 2.6 : 1.3; ctx.stroke();
        if (n.crown) { ctx.beginPath(); ctx.arc(p.x, p.y, R + 3.5, 0, 6.2832); ctx.strokeStyle = '#e6c14a'; ctx.lineWidth = 1.4; ctx.stroke(); }
        if (n.federatedBy.length || n.provisionedBy.length) { ctx.beginPath(); ctx.arc(p.x + R * .8, p.y - R * .8, 3, 0, 6.2832); ctx.fillStyle = '#5aa9ff'; ctx.fill(); }
        var k = R * 1.25 / 24; ctx.save(); ctx.translate(p.x - 12 * k, p.y - 12 * k); ctx.scale(k, k); ctx.fillStyle = on ? hot : col; ctx.fill(icons[iconName(n)], 'evenodd'); ctx.restore();
        if (spacing > 62 || on || S.hover === n.id || SC.nodes.length < 26 || (n.crown && spacing > 34)) { var room = on || S.hover === n.id ? 40 : Math.max(7, Math.min(24, Math.floor(sc * 2.2 / 6.3))), t = n.name.length > room ? n.name.slice(0, room - 1) + '\u2026' : n.name; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = bg; ctx.strokeText(t, p.x, p.y + R + 13); ctx.fillStyle = on ? hot : ink; ctx.fillText(t, p.x, p.y + R + 13); }
        placed.push({ id: n.id, x: p.x, y: p.y, r: R + 4 });
      });
      ctx.globalAlpha = 1;
    }
    function hit(ev) { var r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, best = null, bd = 1e9; placed.forEach(function (p) { var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < p.r * p.r && d < bd) { bd = d; best = p.id; } }); return best; }
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (drag) { var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
        if (S.three && !e.shiftKey) { S.cam.yaw += dx * .008; S.cam.pitch = Math.max(.25, Math.min(1.5, S.cam.pitch + dy * .006)); } else { S.cam.px += dx; S.cam.py += dy; } draw(); return; }
      var id = hit(e); if (id !== S.hover) { S.hover = id; canvas.style.cursor = id ? 'pointer' : 'grab'; draw(); }
    });
    canvas.addEventListener('pointerup', function (e) { var was = drag; drag = null; if (was && was.moved < 5) { var id = hit(e); if (id) select(id); else if (S.sel || S.hl) { S.sel = null; S.hl = null; S.finding = null; render(); } } });
    canvas.addEventListener('wheel', function (e) { e.preventDefault(); S.cam.zoom = Math.max(.4, Math.min(8, S.cam.zoom * (e.deltaY < 0 ? 1.12 : .89))); draw(); }, { passive: false });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { draw(); }).observe(canvasWrap);

    /* ------------------------------------------------------------ panels */
    function nodeLink(id) { var n = S.byId[id]; return h('button', { class: 'wam-link', text: S.ix.name(id), on: { click: function () { if (n || S.edgeById[id]) select(id); } } }); }
    function chips(list) { return h('div', null, list.filter(Boolean).map(function (c) { return h('span', { class: 'wam-chip ' + (c[1] || ''), text: c[0] }); })); }
    function attrs(x) {
      var box = h('div');
      x.attributes.forEach(function (a) {
        if (a.name === 'exists' && a.status !== 'conflict') return;
        var row = h('div', { class: 'wam-attr' }, [h('b', { text: a.name }), h('span', { class: 'v', text: String(a.value) }), chips([[a.status === 'conflict' ? 'sources disagree' : a.status === 'adjudicated' ? 'decided by ' + a.author : a.status === 'agreed' ? 'agreed, ' + a.corroboration + ' independent' : 'one source', a.status === 'conflict' ? 'bad' : a.status === 'agreed' ? 'ok' : ''], a.stale && ['stale', 'warn']])]);
        a.claims.forEach(function (c) { row.appendChild(h('div', { class: 'wam-claim' }, [h('span', { text: c.feed + ': ' + c.value }), h('span', { class: c.stale ? 'stale' : '', text: Text.days(c.ageSeconds) + ' old' })])); });
        box.appendChild(row);
      });
      return box;
    }
    function routeBox(start, path) {
      var box = h('div'); box.appendChild(h('div', { class: 'wam-step' }, [nodeLink(start)]));
      path.forEach(function (s) { var e = S.edgeById[s.edge]; box.appendChild(h('div', { class: 'wam-step' }, [nodeLink(s.node), h('small', null, [h('button', { class: 'wam-link', text: e.kind + (e.resolved.length && e.kind === 'grants' ? ' (' + e.resolved.join(', ') + ')' : '') + (e.conditionKinds.length ? ' when ' + e.conditionKinds.join(', ') : ''), on: { click: function () { select(e.id); } } }), ' · ' + (e.sources.length ? e.sources.join(', ') : 'no source')])])); });
      return box;
    }
    function findingsFor(id) { return S.A.findings.filter(function (f) { return f.subject === id || f.nodes.indexOf(id) >= 0 || f.edges.indexOf(id) >= 0; }); }
    function findingRow(f) { return h('button', { class: 'wam-row' + (S.finding === f.id ? ' on' : ''), on: { click: function () { showFinding(f); } } }, [h('span', { class: 'wam-sev ' + f.severity }), h('b', { text: Text.KIND[f.kind] + '. ' }), Text.sentence(f, S.ix)]); }
    function showFinding(f) {
      S.finding = f.id; S.hl = { n: {}, e: {} }; f.nodes.forEach(function (n) { S.hl.n[n] = true; }); f.edges.forEach(function (e) { S.hl.e[e] = true; var x = S.edgeById[e]; if (x) { S.hl.n[x.from] = S.hl.n[x.to] = true; } }); f.path.forEach(function (s) { S.hl.n[s.node] = true; S.hl.e[s.edge] = true; });
      S.sel = S.byId[f.subject] || S.edgeById[f.subject] ? f.subject : f.nodes[0] || null; render();
    }
    function bundle() {
      var f = S.finding ? S.A.findings.filter(function (x) { return x.id === S.finding; })[0] : null, ids = [];
      function add(id) { if (id && ids.indexOf(id) < 0 && (S.byId[id] || S.edgeById[id])) ids.push(id); }
      if (f) { add(f.subject); f.nodes.forEach(add); f.edges.forEach(add); f.path.forEach(function (s) { add(s.edge); add(s.node); }); } else add(S.sel);
      return { schema: 'whoamami-provenance/1', dataset: (S.data.meta && S.data.meta.id) || '', asOf: S.A.asOf, engine: S.engine.name + ' ' + S.engine.version, exportedBy: 'whoamami ' + VERSION,
        finding: f ? Object.assign({ statement: Text.sentence(f, S.ix) }, f) : null, subjects: ids.map(function (id) { return S.engine.provenance(S.data, id); }) };
    }
    function sidePanel() {
      side.innerHTML = '';
      var A = S.A; if (!A) { side.textContent = 'No dataset loaded. Open or drop a dataset file.'; return; }
      var f = S.finding ? A.findings.filter(function (x) { return x.id === S.finding; })[0] : null;
      if (f) {
        side.appendChild(h('h4', { text: Text.PRINCIPLE[f.principle] + ' · ' + f.severity })); side.appendChild(h('div', null, [h('b', { text: Text.KIND[f.kind] + '. ' }), Text.sentence(f, S.ix)]));
        if (f.path.length) { side.appendChild(h('h4', { text: 'Route, with the source of each step' })); side.appendChild(routeBox(f.nodes[0], f.path)); }
        side.appendChild(h('div', { style: 'margin:10px 0' }, [h('button', { class: 'wam-btn', text: 'Show on the graph', on: { click: function () { setView('strata'); } } }), ' ', h('button', { class: 'wam-btn', text: 'Export evidence', on: { click: function () { download('whoamami-evidence-' + f.id + '.json', JSON.stringify(bundle(), null, 1), 'application/json'); } } })]));
      }
      var n = S.sel && S.byId[S.sel], e = S.sel && S.edgeById[S.sel];
      if (n) {
        side.appendChild(h('h3', null, [svgIcon(iconName(n)), n.name])); side.appendChild(h('div', { class: 'wam-sub', text: n.kind + (n.type ? ', ' + n.type : '') + (n.form ? ', ' + n.form : '') + (n.realm ? ' in ' + S.ix.name(n.realm) : '') + ' · ' + n.id }));
        side.appendChild(chips([n.crown && ['crown', 'warn'], n.removed && ['removed', 'bad'], !n.sources.length && ['no source', 'bad'], n.declared && !n.observed && ['declared only', 'warn'], n.observed && !n.declared && ['observed only', '']]
          .concat(n.federatedBy.map(function (x) { return ['signs in through ' + S.ix.name(x), 'fed']; })).concat(n.provisionedBy.map(function (x) { return ['provisioned by ' + S.ix.name(x), 'fed']; }))));
        side.appendChild(h('div', { style: 'margin:8px 0' }, [h('button', { class: 'wam-btn', text: 'What it reaches', on: { click: function () { S.dir = 'out'; S.finding = null; S.hl = null; setView('reach'); } } }), ' ', h('button', { class: 'wam-btn', text: 'Who reaches it', on: { click: function () { S.dir = 'in'; S.finding = null; S.hl = null; setView('reach'); } } }), ' ',
          h('button', { class: 'wam-btn', text: 'Provenance', on: { click: function () { setView('provenance'); } } })]));
        var pv = ((S.data.meta && S.data.meta.pivots) || []).concat(opts.pivots || []).filter(function (p) { return p && typeof p.template === 'string' && (p.template.indexOf('{ref}') < 0 || n.ref); });
        if (pv.length) side.appendChild(h('div', null, pv.map(function (p) { return h('a', { class: 'wam-link', style: 'margin-right:10px', target: '_blank', rel: 'noopener', href: p.template.replace('{ref}', encodeURIComponent(n.ref)).replace('{id}', encodeURIComponent(n.id)), text: (p.label || 'Open') + ' ↗' }); })));
        if (S.view === 'reach' || S.route) { var info = S.view === 'reach' ? (S.dir === 'out' ? reachOf(n.id) : whoOf(n.id)) : null; if (info) side.appendChild(h('div', { class: 'wam-note', text: S.dir === 'out' ? 'Reaches ' + info.summary.nodes + ' nodes: ' + info.summary.resources + ' resources, ' + info.summary.crown + ' crown; ' + info.summary.conditional + ' only under a condition; ' + info.summary.beyondEntitlement + ' beyond what was granted.' : info.principals.length + ' principals reach it.' })); }
        if (S.route && S.route.from === n.id) { side.appendChild(h('h4', { text: 'Route to ' + S.ix.name(S.route.to) })); side.appendChild(routeBox(n.id, S.route.path)); }
        var fs = findingsFor(n.id); if (fs.length) { side.appendChild(h('h4', { text: 'Findings (' + fs.length + ')' })); fs.slice(0, 12).forEach(function (x) { side.appendChild(findingRow(x)); }); }
        side.appendChild(h('h4', { text: 'What the sources say' })); side.appendChild(n.attributes.length ? attrs(n) : h('div', { class: 'wam-note', text: 'No source says anything about this.' }));
        var rel = A.edges.filter(function (x) { return x.from === n.id || x.to === n.id; });
        side.appendChild(h('h4', { text: 'Edges (' + rel.length + ')' })); rel.forEach(function (x) { side.appendChild(h('button', { class: 'wam-row', text: Text.describeEdge(x, S.ix), on: { click: function () { select(x.id); } } })); });
      } else if (e) {
        side.appendChild(h('h3', { text: e.kind })); side.appendChild(h('div', null, [nodeLink(e.from), ' → ', nodeLink(e.to)])); side.appendChild(h('div', { class: 'wam-sub', text: e.id + (e.basis ? ' · ' + e.basis : '') }));
        side.appendChild(chips([[e.state, e.state === 'active' ? 'ok' : 'bad'], e.kind === 'grants' && [e.effect, e.effect === 'allow' ? '' : 'bad'], e.assignment !== 'standing' && [e.assignment, 'warn'], e.usage !== 'unobserved' && ['usage: ' + e.usage, e.usage === 'used' ? 'ok' : 'warn'], e.inherit && ['inherited by contents', ''], e.crossRealm && ['crosses realms', 'warn'], e.protocol && [e.protocol, 'fed'], !e.sources.length && ['no source', 'bad']]));
        if (e.resolved.length) side.appendChild(h('div', { class: 'wam-attr' }, [h('b', { text: 'actions' }), h('span', { class: 'v', text: e.resolved.join(', ') })]));
        if (e.scheme) side.appendChild(h('div', { class: 'wam-attr' }, [h('b', { text: e.scheme }), h('span', { class: 'v', text: e.sets.concat(e.permissions).join(', ') })]));
        if (e.hazards.length) side.appendChild(h('div', { class: 'wam-attr' }, [h('b', { text: 'hazards' }), h('span', { class: 'v', text: Text.hazards(e.hazards) })]));
        if (e.unmapped.length) side.appendChild(h('div', { class: 'wam-attr' }, [h('b', { text: 'not in the scheme' }), h('span', { class: 'v', text: e.unmapped.join(', ') })]));
        e.conditions.forEach(function (c) { side.appendChild(h('div', { class: 'wam-attr' }, [h('b', { text: 'condition: ' + c.kind }), h('span', { class: 'v', text: (c.key ? c.key + ' ' + c.op + ' ' : '') + c.value })])); });
        if (e.validTo) side.appendChild(h('div', { class: 'wam-attr' }, [h('b', { text: 'valid to' }), h('span', { class: 'v', text: e.validTo })]));
        side.appendChild(h('div', { style: 'margin:8px 0' }, [h('button', { class: 'wam-btn', text: 'Provenance', on: { click: function () { setView('provenance'); } } })]));
        var fe = findingsFor(e.id); if (fe.length) { side.appendChild(h('h4', { text: 'Findings' })); fe.forEach(function (x) { side.appendChild(findingRow(x)); }); }
        side.appendChild(h('h4', { text: 'What the sources say' })); side.appendChild(e.attributes.length ? attrs(e) : h('div', { class: 'wam-note', text: 'No source says anything about this.' }));
      } else if (!f) {
        var s = A.summary, meta = S.data.meta || {};
        side.appendChild(h('h3', { text: meta.title || 'Dataset' })); if (meta.description) side.appendChild(h('div', { class: 'wam-sub', text: meta.description }));
        side.appendChild(h('div', { class: 'wam-note', text: 'As of ' + A.asOf + '. ' + s.principals + ' principals, ' + s.resources + ' resources (' + s.crown + ' crown), ' + s.activeEdges + ' active edges, ' + s.conditionalEdges + ' conditional.' }));
        side.appendChild(chips([[s.high + ' high', 'bad'], [s.medium + ' medium', 'warn'], [s.low + ' low', '']]));
        if (A.problems.length) { side.appendChild(h('h4', { text: 'Problems in the dataset' })); A.problems.forEach(function (p) { side.appendChild(h('div', { class: 'wam-claim' }, [h('span', { text: p.path }), h('span', { class: 'stale', text: p.message })])); }); }
        if (A.chokepoints.length) { side.appendChild(h('h4', { text: 'Edges most escalation paths depend on' })); A.chokepoints.slice(0, 6).forEach(function (c) { var x = S.edgeById[c.edge]; side.appendChild(h('button', { class: 'wam-row', on: { click: function () { select(x.id); } } }, [h('b', { text: c.paths + ' paths  ' }), Text.describeEdge(x, S.ix)])); }); }
        side.appendChild(h('h4', { text: 'Highest findings' })); A.findings.filter(function (x) { return x.severity === 'high'; }).slice(0, 8).forEach(function (x) { side.appendChild(findingRow(x)); });
        if (meta.disclaimer) side.appendChild(h('div', { class: 'wam-note', text: meta.disclaimer }));
      }
    }

    /* ------------------------------------------------------- documents */
    function docView() {
      doc.innerHTML = ''; var A = S.A; if (!A) return;
      if (S.view === 'matrix') {
        var M = memo('m|' + S.mode + '|' + S.block.join(','), function () { return S.engine.matrix(S.data, S.mode, S.block); });
        doc.appendChild(h('div', { class: 'wam-note', text: 'Strongest action each principal has on each resource: A administer, D delete, W write, X execute, U use, R read. Orange is access beyond what was granted. A dashed cell holds only under a condition. Select a cell for the route.' }));
        var head = h('tr', null, [h('th')].concat(M.columns.map(function (c) { return h('th', { class: 'col', text: S.ix.name(c) + (S.byId[c].crown ? ' ★' : '') }); })));
        var body = M.rows.map(function (r) {
          var by = Object.create(null); r.cells.forEach(function (c) { by[c.to] = c; });
          return h('tr', null, [h('th', { class: 'rowh', text: S.ix.name(r.id), on: { click: function () { select(r.id); } } })].concat(M.columns.map(function (c) {
            var cell = by[c]; if (!cell) return h('td');
            var beyond = !cell.entitled || cell.actions.some(function (a) { return cell.entitledActions.indexOf(a) < 0; });
            return h('td', { class: (beyond ? 'hot ' : '') + (cell.conditional ? 'cond' : ''), text: letter(cell.actions), title: cell.actions.join(', '), on: { click: function () {
              var hitNode = reachOf(r.id).nodes.filter(function (x) { return x.id === c; })[0]; S.finding = null; S.route = { from: r.id, to: c, path: hitNode ? hitNode.path : [] };
              S.hl = { n: {}, e: {} }; S.hl.n[r.id] = true; S.route.path.forEach(function (s) { S.hl.n[s.node] = true; S.hl.e[s.edge] = true; }); S.sel = r.id; sidePanel();
            } } });
          })));
        });
        doc.appendChild(h('table', { class: 'wam-mx' }, [h('thead', null, [head]), h('tbody', null, body)]));
      } else if (S.view === 'findings') {
        doc.appendChild(h('div', { style: 'margin-bottom:8px' }, [['', 'All'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']].map(function (s) { return h('button', { class: 'wam-btn' + (S.sev === s[0] ? ' on' : ''), style: 'margin-right:6px', text: s[1], on: { click: function () { S.sev = s[0]; docView(); } } }); })
          .concat([h('button', { class: 'wam-btn', text: 'Export CSV', on: { click: function () { download('whoamami-findings.csv', Text.findingsCsv(A, S.data.meta), 'text/csv'); } } })])));
        var groups = Object.create(null), order = [];
        A.findings.forEach(function (f) { if (S.sev && f.severity !== S.sev) return; if (!groups[f.principle]) { groups[f.principle] = []; order.push(f.principle); } groups[f.principle].push(f); });
        order.forEach(function (p) { doc.appendChild(h('h4', { text: Text.PRINCIPLE[p] + ' (' + groups[p].length + ')' })); groups[p].forEach(function (f) { doc.appendChild(findingRow(f)); }); });
        if (!order.length) doc.appendChild(h('div', { class: 'wam-note', text: 'Nothing found at this severity.' }));
      } else if (S.view === 'provenance') {
        if (!S.sel) { doc.appendChild(h('div', { class: 'wam-note', text: 'Select a node, an edge or a finding to see every claim behind it.' })); return; }
        var b = bundle();
        doc.appendChild(h('div', { style: 'margin-bottom:8px' }, [h('button', { class: 'wam-btn', text: 'Export this as JSON', on: { click: function () { download('whoamami-provenance.json', JSON.stringify(b, null, 1), 'application/json'); } } })]));
        if (b.finding) doc.appendChild(h('div', { class: 'wam-note', text: b.finding.statement }));
        b.subjects.forEach(function (p) {
          var x = S.edgeById[p.subject]; doc.appendChild(h('h4', { text: (x ? Text.describeEdge(x, S.ix) : S.ix.name(p.subject)) + '  <' + p.subject + '>' }));
          if (!p.attributes.length) { doc.appendChild(h('div', { class: 'wam-note', text: 'No source. Nothing in the dataset says where this came from.' })); return; }
          var rows = []; p.attributes.forEach(function (a) { a.claims.forEach(function (c, i) { var ev = c.evidence || {}; rows.push(h('tr', null, [h('td', { text: i ? '' : a.name }), h('td', { text: i ? '' : String(a.value) + (a.status === 'conflict' ? ' (disputed)' : a.status === 'adjudicated' ? ' (decided by ' + a.author + ')' : '') }), h('td', { text: c.feed }), h('td', { text: String(c.value) }), h('td', { text: c.observedAt + (c.stale ? ' (stale)' : '') }), h('td', { text: [ev.ref, ev.locator, ev.digest].filter(Boolean).join(' · ') })])); }); });
          doc.appendChild(h('table', null, [h('thead', null, [h('tr', null, ['Attribute', 'Shown', 'Feed', 'Feed says', 'Observed', 'Evidence'].map(function (t) { return h('th', { text: t }); }))]), h('tbody', null, rows)]));
          doc.appendChild(h('div', { class: 'wam-note', text: 'Feeds: ' + p.feeds.map(function (f) { return f.name + ' (' + f.class + (f.derivation === 'derived' ? ', derived from ' + f.roots.join(' + ') : '') + (f.observer ? '' : ', does not observe') + ')'; }).join('; ') }));
          p.adjudications.forEach(function (a) { doc.appendChild(h('div', { class: 'wam-note', text: 'Decision: ' + a.attribute + ' = ' + a.value + ', by ' + a.author + ' on ' + a.decidedAt + '. ' + a.note })); });
        });
      } else if (S.view === 'text') {
        var t = Text.forModel(A, S.data.meta);
        doc.appendChild(h('div', { style: 'margin-bottom:8px' }, [h('button', { class: 'wam-btn', text: 'Copy', on: { click: function () { if (navigator.clipboard) navigator.clipboard.writeText(t); } } }), ' ', h('button', { class: 'wam-btn', text: 'Download', on: { click: function () { download('whoamami.txt', t); } } })]));
        doc.appendChild(h('pre', { text: t }));
      } else if (S.view === 'schemes') {
        var used = Object.create(null), unmapped = [];
        A.edges.forEach(function (e) { if (e.scheme) used[e.scheme] = (used[e.scheme] || 0) + 1; e.unmapped.forEach(function (u) { unmapped.push(e.scheme + ': ' + u); }); });
        var own = Object.create(null); (current().schemes || []).forEach(function (s) { if (s && s.id) own[s.id] = s; });
        var ids = Object.keys(registry).concat(Object.keys(own).filter(function (k) { return !registry[k]; })).sort();
        doc.appendChild(h('div', { class: 'wam-note', text: 'A scheme turns a system\'s own permission names into the actions Whoamami reasons about. Schemes load as modules when a dataset names them; a dataset can extend one or bring its own.' }));
        doc.appendChild(h('table', null, [h('thead', null, [h('tr', null, ['Scheme', 'System', 'Models', 'Rules', 'Named sets', 'Edges using it', 'From'].map(function (t) { return h('th', { text: t }); }))]), h('tbody', null, ids.map(function (id) {
          var s = registry[id] || own[id], extra = registry[id] && own[id];
          return h('tr', null, [h('td', { text: id }), h('td', { text: s.name || '' }), h('td', { text: (s.models || []).join(', ') }), h('td', { text: String((s.rules || []).length + (extra ? (own[id].rules || []).length : 0)) }), h('td', { text: String((s.sets || []).length) }), h('td', { text: String(used[id] || 0) }), h('td', { text: extra ? 'module, extended by this dataset' : registry[id] ? 'module' : 'this dataset' })]);
        }))]));
        if (unmapped.length) { doc.appendChild(h('h4', { text: 'Permissions no rule matched' })); unmapped.forEach(function (u) { doc.appendChild(h('div', { class: 'wam-claim', text: u })); }); }
      }
    }

    /* -------------------------------------------------------------- flow */
    function render() {
      var v = VIEWS.filter(function (x) { return x.id === S.view; })[0];
      Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle('on', b.dataset.view === S.view); });
      b3.textContent = S.three ? '3D' : '2D'; b3.style.visibility = v.graph ? 'visible' : 'hidden';
      canvasWrap.style.display = v.graph ? '' : 'none'; doc.style.display = v.graph ? 'none' : '';
      engineLabel.className = 'wam-engine' + (S.fallback ? ' fallback' : ''); engineLabel.innerHTML = ''; if (S.engine) { engineLabel.appendChild(document.createTextNode('engine ')); engineLabel.appendChild(h('b', { text: S.engine.name })); engineLabel.appendChild(document.createTextNode(' ' + S.engine.version)); }
      optsBar.innerHTML = ''; optsBar.style.display = (S.view === 'reach' || S.view === 'matrix') && S.A ? '' : 'none';
      if (S.A && (S.view === 'reach' || S.view === 'matrix')) {
        var tgl = function (label, on, fn) { return h('button', { class: 'wam-btn' + (on ? ' on' : ''), text: label, on: { click: fn } }); };
        optsBar.appendChild(h('span', { text: 'Follow' })); optsBar.appendChild(tgl('what was granted', S.mode === 'entitled', function () { S.mode = 'entitled'; render(); })); optsBar.appendChild(tgl('everything attainable', S.mode === 'attainable', function () { S.mode = 'attainable'; render(); }));
        if (S.view === 'reach') { optsBar.appendChild(h('span', { text: '· Show' })); optsBar.appendChild(tgl('what it reaches', S.dir === 'out', function () { S.dir = 'out'; render(); })); optsBar.appendChild(tgl('who reaches it', S.dir === 'in', function () { S.dir = 'in'; render(); })); }
        var kinds = []; S.A.edges.forEach(function (e) { e.conditionKinds.forEach(function (k) { if (kinds.indexOf(k) < 0) kinds.push(k); }); });
        if (kinds.length) { optsBar.appendChild(h('span', { text: '· Treat as a barrier' })); kinds.forEach(function (k) { optsBar.appendChild(tgl(k, S.block.indexOf(k) >= 0, function () { var i = S.block.indexOf(k); if (i >= 0) S.block.splice(i, 1); else S.block.push(k); S.block.sort(); render(); })); }); }
      }
      hint.textContent = v.hint + (v.graph ? (S.three ? ' Drag to turn, shift-drag to move, scroll to zoom.' : ' Drag to move, scroll to zoom.') : '');
      legend.innerHTML = ''; [['identity', '#8f7fe0'], ['grant', '#9c9287'], ['credential', '#45c8b4'], ['runs as', '#e8743b'], ['federation, provisioning', '#5aa9ff']].forEach(function (l) { legend.appendChild(h('div', null, [h('i', { style: 'border-color:' + l[1] }), l[0]])); });
      legend.appendChild(h('div', null, [h('i', { style: 'border-top-style:dashed' }), 'conditional']));
      if (S.A && v.graph) { SC = scene(); draw(); } else docView();
      sidePanel();
      if (opts.onState) opts.onState({ dataset: S.data && S.data.meta ? S.data.meta.id : '', view: S.view, select: S.sel || '', mode: S.three ? '3d' : '2d' });
    }
    function setView(id) { VIEWS.forEach(function (v) { if (v.id === id) S.view = id; }); S.cam.px = S.cam.py = 0; S.cam.zoom = 1; render(); }
    function select(id) { if (!S.A || (!S.byId[id] && !S.edgeById[id])) return; S.sel = id; S.finding = null; S.route = null; S.hl = null; render(); }

    var app = { select: select, setView: setView, load: function (d) { S.list.push({ title: (d.meta && d.meta.title) || 'Dataset', data: d }); S.di = S.list.length - 1; return load(); },
      finding: function (id) { var f = S.A && S.A.findings.filter(function (x) { return x.id === id; })[0]; if (f) showFinding(f); }, evidence: bundle, get state() { return S; }, get analysis() { return S.A; }, ready: null };
    function begin(engine, fallback) { S.engine = engine; S.fallback = fallback; return load().then(function () { if (opts.select) select(opts.select); return app; }); }
    var useWasm = opts.wasmBytes && opts.engine !== 'javascript' && root.WhoamamiEngineWasm;
    app.ready = useWasm ? root.WhoamamiEngineWasm.create(opts.wasmBytes).then(function (e) { return begin(e, false); }, function () { return begin(root.WhoamamiEngineJS, true); }) : begin(root.WhoamamiEngineJS, opts.engine !== 'javascript' && !!root.WhoamamiEngineWasm);
    return app;
  }

  root.Whoamami = { version: VERSION, mount: mount, views: VIEWS.map(function (v) { return v.id; }), icons: ICONS, schemes: registry, registerScheme: registerScheme, loadSchemes: loadSchemes, schemeBase: '', schemeIds: [], logo: '' };
})(typeof self !== 'undefined' ? self : this);
