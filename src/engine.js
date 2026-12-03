/*! whoamami engine (JavaScript reference). Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
/* Pure computation over one dataset. No DOM, no state between calls. The WebAssembly engine must give the same answers. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./catalog.js'));
  else root.WhoamamiEngineJS = factory(root.WhoamamiCatalog || []);
})(typeof self !== 'undefined' ? self : this, function (CATALOG) {
  'use strict';
  var ENGINE_VERSION = '0.1.0';

  var CLASSES = ['controlPlane', 'identityAndAccess', 'runtimeSensor', 'eventStore', 'derivedAnalyzer', 'declaredRecord', 'humanAdjudication', 'referenceKnowledge'];
  var ORDER_DEFAULT = ['controlPlane', 'identityAndAccess', 'runtimeSensor', 'eventStore', 'derivedAnalyzer', 'declaredRecord'];
  var ORDER_IDENTITY = ['identityAndAccess', 'controlPlane', 'runtimeSensor', 'eventStore', 'derivedAnalyzer', 'declaredRecord'];
  var ORDER_DECLARED = ['declaredRecord', 'identityAndAccess', 'controlPlane', 'runtimeSensor', 'eventStore', 'derivedAnalyzer'];
  var ORDER_USAGE = ['eventStore', 'runtimeSensor', 'identityAndAccess', 'controlPlane', 'derivedAnalyzer', 'declaredRecord'];
  var ATTR_IDENTITY = ['mfa', 'status', 'lastAuth', 'privileged', 'createdAt', 'rotatedAt', 'expiresAt', 'strength'];
  var ATTR_DECLARED = ['owner', 'employment', 'manager', 'department', 'approvedBy', 'reviewedAt', 'justification', 'classification', 'criticality', 'purpose'];
  var ATTR_USAGE = ['lastUsed', 'useCount'];
  var PRINCIPALS = ['human', 'service', 'agent', 'device', 'external', 'anonymous'];
  var NODE_KINDS = ['human', 'service', 'agent', 'device', 'external', 'anonymous', 'group', 'role', 'credential', 'authority', 'resource'];
  var EDGE_KINDS = ['memberOf', 'assumes', 'grants', 'holds', 'stores', 'authenticatesAs', 'runsAs', 'issuesFor', 'federates', 'provisions', 'contains', 'owns'];
  var EFFECTS = ['allow', 'deny', 'limit'];
  var ASSIGNMENTS = ['standing', 'eligible', 'jit', 'breakGlass'];
  var CONDITIONS = ['mfa', 'network', 'device', 'time', 'approval', 'activation', 'breakGlass', 'attribute', 'session', 'location', 'risk'];
  var ACTIONS = ['read', 'write', 'execute', 'delete', 'use', 'admin'];
  var A_READ = 1, A_WRITE = 2, A_EXEC = 4, A_USE = 16, A_ADMIN = 32, A_ALL = 63, A_HARM = 46;
  var PROTOCOLS = ['saml', 'oidc', 'ws-federation', 'kerberos', 'ldap', 'x509', 'workload-identity', 'oauth', 'scim', 'just-in-time', 'directory-sync', 'hr-driven', 'manual'];
  var FINDINGS = [
    ['publicAccess', 'leastExposure', 'high'], ['externalAccess', 'leastExposure', 'medium'], ['escalationPath', 'privilegeEscalation', 'high'], ['hazardousPermission', 'privilegeEscalation', 'medium'],
    ['standingPrivilege', 'zeroStandingPrivilege', 'medium'], ['broadGrant', 'leastPrivilege', 'medium'], ['unusedPrivilege', 'leastPrivilege', 'medium'],
    ['sodViolation', 'separationOfDuties', 'high'], ['weakAuthentication', 'strongAuthentication', 'high'], ['exposedCredential', 'credentialHygiene', 'high'],
    ['sharedCredential', 'credentialHygiene', 'medium'], ['staleCredential', 'credentialHygiene', 'low'], ['lifecycleMismatch', 'lifecycle', 'high'],
    ['dormantIdentity', 'lifecycle', 'low'], ['localAccount', 'lifecycle', 'medium'], ['orphanIdentity', 'accountability', 'medium'], ['reviewOverdue', 'accessReview', 'low'],
    ['sourceConflict', 'provenance', 'medium'], ['unsourced', 'provenance', 'low']
  ];

  function has(list, x) { return list.indexOf(x) >= 0; }
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return typeof v === 'string' ? v : ''; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) && v >= 0 ? v : d; }
  function lk(map, v) { return typeof v === 'string' ? map[v] : undefined; }
  function scalar(v) { return typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)); }
  function categoryOf(kind) { return has(PRINCIPALS, kind) ? 'principal' : (kind === 'group' || kind === 'role') ? 'collection' : kind === 'resource' ? 'resource' : 'trust'; }

  /* 'YYYY-MM-DDTHH:MM:SSZ' to seconds since 1970, or -1. Exactly this form; nothing else parses. */
  function parseTime(s) {
    if (typeof s !== 'string' || s.length !== 20) return -1;
    var pat = 'dddd-dd-ddTdd:dd:ddZ', i, c;
    for (i = 0; i < 20; i++) { c = s.charCodeAt(i); if (pat[i] === 'd' ? (c < 48 || c > 57) : s[i] !== pat[i]) return -1; }
    function n(a, b) { var v = 0; for (var k = a; k < b; k++) v = v * 10 + (s.charCodeAt(k) - 48); return v; }
    var y = n(0, 4), m = n(5, 7), d = n(8, 10), hh = n(11, 13), mm = n(14, 16), ss = n(17, 19);
    if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) return -1;
    var yy = m <= 2 ? y - 1 : y, era = Math.floor(yy / 400), yoe = yy - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return (era * 146097 + doe - 719468) * 86400 + hh * 3600 + mm * 60 + ss;
  }

  /* Glob over a permission name. '*' matches any run of characters; '\\*' is a literal star. */
  function glob(pattern, text, fold) {
    var P = [], i, c;
    for (i = 0; i < pattern.length; i++) {
      c = pattern.charCodeAt(i);
      if (c === 92 && i + 1 < pattern.length) { P.push(lower(pattern.charCodeAt(++i), fold)); continue; }
      P.push(c === 42 ? -1 : lower(c, fold));
    }
    var T = []; for (i = 0; i < text.length; i++) T.push(lower(text.charCodeAt(i), fold));
    var p = 0, t = 0, star = -1, mark = 0;
    while (t < T.length) {
      if (p < P.length && P[p] === -1) { star = p++; mark = t; }
      else if (p < P.length && P[p] === T[t]) { p++; t++; }
      else if (star >= 0) { p = star + 1; t = ++mark; }
      else return false;
    }
    while (p < P.length && P[p] === -1) p++;
    return p === P.length;
  }
  function lower(c, fold) { return fold && c >= 65 && c <= 90 ? c + 32 : c; }
  function strings(v) { return arr(v).filter(function (x) { return typeof x === 'string' && x !== ''; }); }
  function readScheme(s) {
    return { id: s.id, fold: s.caseInsensitive === true, hasFold: typeof s.caseInsensitive === 'boolean',
      rules: arr(s.rules).filter(function (r) { return isObj(r) && typeof r.match === 'string'; }).map(function (r) { return { match: r.match, actions: strings(r.actions), hazard: str(r.hazard) }; }),
      sets: arr(s.sets).filter(function (x) { return isObj(x) && str(x.name); }).map(function (x) { return { name: x.name, permissions: strings(x.permissions), actions: Array.isArray(x.actions) ? strings(x.actions) : null, hazards: strings(x.hazards) }; }) };
  }
  /* Built-in schemes, extended by the dataset's own: its rules are tried first, its sets win by name. */
  function schemeTable(ds) {
    var table = Object.create(null);
    arr(CATALOG).forEach(function (s) { if (isObj(s) && str(s.id)) table[s.id] = readScheme(s); });
    arr(ds.schemes).forEach(function (s) {
      if (!isObj(s) || !str(s.id)) return;
      var mine = readScheme(s), base = table[s.id];
      if (base) { mine.rules = mine.rules.concat(base.rules); mine.sets = mine.sets.concat(base.sets); if (!mine.hasFold) mine.fold = base.fold; }
      table[s.id] = mine;
    });
    return table;
  }

  function authority(attribute) {
    if (has(ATTR_IDENTITY, attribute)) return ORDER_IDENTITY;
    if (has(ATTR_DECLARED, attribute)) return ORDER_DECLARED;
    if (has(ATTR_USAGE, attribute)) return ORDER_USAGE;
    return ORDER_DEFAULT;
  }

  /* ------------------------------------------------------------------ prepare */

  function prepare(ds) {
    var c = { problems: [], ok: false, asOf: -1, asOfText: '', feeds: [], feedIx: Object.create(null), realms: [], realmIx: Object.create(null),
      nodes: [], nodeIx: Object.create(null), edges: [], edgeIx: Object.create(null), duties: [], dormant: 90 * 86400, credMax: 90 * 86400, review: 180 * 86400 };
    function problem(level, path, message) { c.problems.push({ level: level, path: path, message: message }); }
    if (!isObj(ds)) { problem('error', '', 'not a dataset'); return c; }
    if (ds.whoamami !== '1') { problem('error', 'whoamami', 'unsupported version'); return c; }
    var meta = isObj(ds.meta) ? ds.meta : {};
    c.asOf = parseTime(meta.asOf); c.asOfText = str(meta.asOf);
    if (c.asOf < 0) { problem('error', 'meta.asOf', 'bad time'); return c; }
    c.ok = true;
    c.dormant = num(meta.dormantDays, 90) * 86400; c.credMax = num(meta.credentialMaxAgeDays, 90) * 86400; c.review = num(meta.reviewDays, 180) * 86400;
    var i, j, x, id, taken = Object.create(null), schemes = schemeTable(ds);

    arr(ds.feeds).forEach(function (f, i) {
      var p = 'feeds[' + i + ']';
      if (!isObj(f) || !str(f.id)) { problem('error', p, 'missing id'); return; }
      if (c.feedIx[f.id] !== undefined) { problem('error', p, 'duplicate id'); return; }
      if (!has(CLASSES, f.class)) { problem('error', p + '.class', 'unknown class'); return; }
      c.feedIx[f.id] = c.feeds.length;
      c.feeds.push({ id: f.id, name: str(f.name) || f.id, class: f.class, derivation: f.derivation === 'derived' ? 'derived' : 'direct',
        upstream: arr(f.upstream).filter(function (u) { return typeof u === 'string'; }), mechanism: str(f.mechanism), refresh: num(f.refreshSeconds, 0),
        collector: str(f.collector), version: str(f.version), roots: [], observer: false });
    });
    c.feeds.forEach(function (f, fi) {
      var seen = Object.create(null), roots = [], stack = [fi];
      while (stack.length) {
        var k = stack.pop(); if (seen[k]) continue; seen[k] = true;
        var g = c.feeds[k], ups = [];
        for (j = 0; j < g.upstream.length; j++) { x = c.feedIx[g.upstream[j]]; if (x !== undefined) ups.push(x); }
        if (g.derivation !== 'derived' || !ups.length) roots.push(k); else for (j = 0; j < ups.length; j++) stack.push(ups[j]);
      }
      roots.sort(function (a, b) { return a - b; }); f.rootIx = roots; f.roots = roots.map(function (k) { return c.feeds[k].id; });
      var silent = ['declaredRecord', 'humanAdjudication', 'referenceKnowledge'];
      f.observer = !has(silent, f.class) && !(f.derivation === 'derived' && roots.every(function (k) { return has(silent, c.feeds[k].class); }) && roots.indexOf(fi) < 0);
    });

    arr(ds.realms).forEach(function (r, i) {
      var p = 'realms[' + i + ']';
      if (!isObj(r) || !str(r.id)) { problem('error', p, 'missing id'); return; }
      if (taken[r.id]) { problem('error', p, 'duplicate id'); return; }
      taken[r.id] = true; c.realmIx[r.id] = c.realms.length;
      c.realms.push({ id: r.id, name: str(r.name) || r.id, kind: str(r.kind), parent: str(r.parent), depth: 0 });
    });
    c.realms.forEach(function (r, i) {
      if (r.parent && c.realmIx[r.parent] === undefined) { problem('warning', 'realms[' + i + '].parent', 'unknown reference'); r.parent = ''; }
    });
    c.realms.forEach(function (r) { var d = 0, p = r.parent, guard = 0; while (p && guard++ < 64) { d++; p = c.realms[c.realmIx[p]].parent; } r.depth = d; });

    arr(ds.nodes).forEach(function (n, i) {
      var p = 'nodes[' + i + ']';
      if (!isObj(n) || !str(n.id)) { problem('error', p, 'missing id'); return; }
      if (taken[n.id]) { problem('error', p, 'duplicate id'); return; }
      if (!has(NODE_KINDS, n.kind)) { problem('error', p + '.kind', 'unknown kind'); return; }
      var realm = str(n.realm);
      if (realm && c.realmIx[realm] === undefined) { problem('warning', p + '.realm', 'unknown reference'); realm = ''; }
      taken[n.id] = true; c.nodeIx[n.id] = c.nodes.length;
      c.nodes.push({ id: n.id, kind: n.kind, name: str(n.name) || n.id, realm: realm, type: str(n.type), form: str(n.form), crown: n.crown === true, ref: str(n.ref),
        principal: has(PRINCIPALS, n.kind), removed: false, claims: [], adj: [] });
    });

    arr(ds.edges).forEach(function (e, i) {
      var p = 'edges[' + i + ']';
      if (!isObj(e) || !str(e.id)) { problem('error', p, 'missing id'); return; }
      if (taken[e.id]) { problem('error', p, 'duplicate id'); return; }
      if (!has(EDGE_KINDS, e.kind)) { problem('error', p + '.kind', 'unknown kind'); return; }
      var from = lk(c.nodeIx, e.from), to = lk(c.nodeIx, e.to), fromRealm = '';
      if (from === undefined && (e.kind === 'grants' || e.kind === 'assumes') && typeof e.from === 'string' && c.realmIx[e.from] !== undefined) { from = -1; fromRealm = e.from; }
      var toRealm = '';
      if (to === undefined && (e.kind === 'federates' || e.kind === 'provisions') && typeof e.to === 'string' && c.realmIx[e.to] !== undefined) { to = -1; toRealm = e.to; }
      if (from === undefined || to === undefined || (to < 0 && from < 0)) { problem('error', p, 'unknown reference'); return; }
      var effect = e.effect === undefined ? 'allow' : e.effect;
      if (!has(EFFECTS, effect)) { problem('error', p + '.effect', 'bad value'); return; }
      var assignment = e.assignment === undefined ? 'standing' : e.assignment;
      if (!has(ASSIGNMENTS, assignment)) { problem('error', p + '.assignment', 'bad value'); return; }
      var vf = -1, vt = -1;
      if (e.validFrom !== undefined) { vf = parseTime(e.validFrom); if (vf < 0) { problem('error', p + '.validFrom', 'bad time'); return; } }
      if (e.validTo !== undefined) { vt = parseTime(e.validTo); if (vt < 0) { problem('error', p + '.validTo', 'bad time'); return; } }
      var mask = 0, free = [], acts = [];
      function grant(a) { if (a === '*' || a === 'admin') mask |= A_ALL; else if (has(ACTIONS, a)) mask |= 1 << ACTIONS.indexOf(a); else if (!has(free, a)) free.push(a); }
      arr(e.actions).forEach(function (a) { if (typeof a !== 'string' || !a || has(acts, a)) return; acts.push(a); grant(a); });
      /* native permissions and named permission sets, resolved through the edge's scheme */
      var scheme = str(e.scheme), perms = strings(e.permissions), sets = strings(e.sets), hazards = [], unmapped = [], sc = scheme ? schemes[scheme] : null;
      if (scheme && !sc) problem('warning', p + '.scheme', 'unknown scheme');
      var todo = [];
      sets.forEach(function (name) {
        var found = null;
        if (sc) for (var k = 0; k < sc.sets.length && !found; k++) if (sc.sets[k].name === name) found = sc.sets[k];
        if (!found) { if (!has(unmapped, name)) unmapped.push(name); return; }
        found.hazards.forEach(function (h) { if (!has(hazards, h)) hazards.push(h); });
        if (found.actions) found.actions.forEach(grant); else found.permissions.forEach(function (q) { todo.push(q); });
      });
      perms.forEach(function (q) { todo.push(q); });
      todo.forEach(function (q) {
        var rule = null;
        if (sc) for (var k = 0; k < sc.rules.length && !rule; k++) if (glob(sc.rules[k].match, q, sc.fold)) rule = sc.rules[k];
        if (!rule) { if (!has(unmapped, q)) unmapped.push(q); grant(q); return; }
        rule.actions.forEach(grant); if (rule.hazard && !has(hazards, rule.hazard)) hazards.push(rule.hazard);
      });
      var resolved = []; for (var b = 0; b < 6; b++) if (mask & (1 << b)) resolved.push(ACTIONS[b]);
      resolved = resolved.concat(free);
      var conds = [], kinds = [];
      arr(e.conditions).forEach(function (k) {
        if (!isObj(k) || !str(k.kind)) return;
        conds.push({ kind: k.kind, key: str(k.key), op: str(k.op), value: scalar(k.value) ? k.value : '' }); if (!has(kinds, k.kind)) kinds.push(k.kind);
      });
      if ((assignment === 'eligible' || assignment === 'jit') && !has(kinds, 'activation')) kinds.push('activation');
      if (assignment === 'breakGlass' && !has(kinds, 'breakGlass')) kinds.push('breakGlass');
      taken[e.id] = true; c.edgeIx[e.id] = c.edges.length;
      c.edges.push({ id: e.id, kind: e.kind, from: from, fromRealm: fromRealm, to: to, toRealm: toRealm, protocol: str(e.protocol), actions: acts, mask: mask, wild: has(acts, '*') || has(perms, '*'), free: free, effect: effect,
        scheme: scheme, permissions: perms, sets: sets, hazards: hazards, unmapped: unmapped, resolved: resolved, inherit: e.inherit === true,
        conditions: conds, kinds: kinds, assignment: assignment, mode: str(e.mode), basis: str(e.basis), validFrom: str(e.validFrom), validTo: str(e.validTo), vf: vf, vt: vt,
        state: 'active', usage: 'unobserved', claims: [], adj: [] });
    });

    function subject(sid) { var k = lk(c.nodeIx, sid); if (k !== undefined) return c.nodes[k]; k = lk(c.edgeIx, sid); return k !== undefined ? c.edges[k] : null; }
    arr(ds.claims).forEach(function (cl, i) {
      var p = 'claims[' + i + ']';
      if (!isObj(cl) || !str(cl.attribute)) { problem('error', p, 'bad value'); return; }
      var s = subject(cl.subject), f = lk(c.feedIx, cl.feed);
      if (!s || f === undefined) { problem('error', p, 'unknown reference'); return; }
      if (!scalar(cl.value)) { problem('error', p + '.value', 'bad value'); return; }
      var t = parseTime(cl.observedAt);
      if (t < 0) { problem('error', p + '.observedAt', 'bad time'); return; }
      var ev = null;
      if (isObj(cl.evidence)) ev = { ref: str(cl.evidence.ref), locator: str(cl.evidence.locator), digest: str(cl.evidence.digest), collectedAt: str(cl.evidence.collectedAt) };
      s.claims.push({ attribute: cl.attribute, value: cl.value, feed: f, time: t, observedAt: cl.observedAt, evidence: ev, method: str(cl.method) });
    });
    arr(ds.adjudications).forEach(function (a, i) {
      var p = 'adjudications[' + i + ']';
      if (!isObj(a) || !str(a.attribute) || !scalar(a.value)) { problem('error', p, 'bad value'); return; }
      var s = subject(a.subject);
      if (!s) { problem('error', p, 'unknown reference'); return; }
      var t = parseTime(a.decidedAt);
      if (t < 0) { problem('error', p + '.decidedAt', 'bad time'); return; }
      s.adj.push({ attribute: a.attribute, value: a.value, author: str(a.author), time: t, decidedAt: a.decidedAt, note: str(a.note) });
    });
    arr(ds.duties).forEach(function (d, i) {
      var p = 'duties[' + i + ']';
      if (!isObj(d) || !str(d.id)) { problem('error', p, 'missing id'); return; }
      function side(list) {
        var out = [];
        arr(list).forEach(function (it) { if (isObj(it) && lk(c.nodeIx, it.to) !== undefined && str(it.action)) out.push({ to: c.nodeIx[it.to], action: it.action }); });
        return out;
      }
      var a = side(d.a), b = side(d.b);
      if (!a.length || !b.length) { problem('error', p, 'unknown reference'); return; }
      c.duties.push({ id: d.id, name: str(d.name) || d.id, a: a, b: b });
    });

    c.nodes.forEach(function (n) { n.attrs = resolve(c, n); if (shown(n, 'exists') === false) n.removed = true; });
    c.edges.forEach(function (e) {
      e.attrs = resolve(c, e);
      if (shown(e, 'exists') === false || (e.from >= 0 && c.nodes[e.from].removed) || (e.to >= 0 && c.nodes[e.to].removed)) e.state = 'removed';
      else if (e.vt >= 0 && e.vt < c.asOf) e.state = 'expired';
      else if (e.vf >= 0 && e.vf > c.asOf) e.state = 'pending';
      var lu = shown(e, 'lastUsed');
      if (lu === 'never') e.usage = 'never';
      else if (lu !== undefined) { var t = parseTime(lu); if (t >= 0) e.usage = c.asOf - t > c.dormant ? 'dormant' : 'used'; }
    });

    /* indexes over active edges, in dataset order */
    c.out = c.nodes.map(function () { return []; }); c.inc = c.nodes.map(function () { return []; }); c.fromRealm = Object.create(null); c.guards = [];
    c.edges.forEach(function (e, ei) {
      if (e.state !== 'active') return;
      if (e.from < 0 && e.kind === 'grants' && e.effect !== 'allow') c.guards.push(ei);
      if (e.from >= 0) c.out[e.from].push(ei); else (c.fromRealm[e.fromRealm] = c.fromRealm[e.fromRealm] || []).push(ei);
      if (e.to >= 0) c.inc[e.to].push(ei);
    });
    /* how each identity gets here: which authority vouches for it, and what provisions it */
    c.nodes.forEach(function (n) { n.federatedBy = []; n.provisionedBy = []; });
    c.edges.forEach(function (e) {
      if (e.state !== 'active' || e.from < 0 || (e.kind !== 'issuesFor' && e.kind !== 'federates' && e.kind !== 'provisions')) return;
      var src = c.nodes[e.from].id, key = e.kind === 'provisions' ? 'provisionedBy' : 'federatedBy';
      c.nodes.forEach(function (n, k) {
        var hit = e.to >= 0 ? k === e.to && c.nodes[k].kind !== 'authority' : inRealm(c, k, e.toRealm) && (n.principal || (e.kind === 'provisions' && n.kind === 'group')) && n.kind !== 'anonymous';
        if (hit && !has(n[key], src)) n[key].push(src);
      });
    });
    return c;
  }

  function shown(s, name) { for (var i = 0; i < s.attrs.length; i++) if (s.attrs[i].name === name) return s.attrs[i].value; return undefined; }
  function same(a, b) { return typeof a === typeof b && a === b; }

  /* Reconcile the claims on one subject: latest per feed, shown value by authority, status, corroboration. */
  function resolve(c, s) {
    var names = [], out = [], i;
    for (i = 0; i < s.claims.length; i++) if (!has(names, s.claims[i].attribute)) names.push(s.claims[i].attribute);
    for (i = 0; i < s.adj.length; i++) if (!has(names, s.adj[i].attribute)) names.push(s.adj[i].attribute);
    names.forEach(function (name) {
      var latest = [], k, cl;
      for (k = 0; k < s.claims.length; k++) {
        cl = s.claims[k]; if (cl.attribute !== name) continue;
        var at = -1; for (var q = 0; q < latest.length; q++) if (latest[q].feed === cl.feed) at = q;
        if (at < 0) latest.push(cl); else if (cl.time >= latest[at].time) latest[at] = cl;
      }
      latest.sort(function (a, b) { return a.feed - b.feed; });
      var adj = null;
      for (k = 0; k < s.adj.length; k++) if (s.adj[k].attribute === name && (!adj || s.adj[k].time >= adj.time)) adj = s.adj[k];
      var order = authority(name), best = null, bestRank = 99;
      for (k = 0; k < latest.length; k++) {
        var rank = order.indexOf(c.feeds[latest[k].feed].class); if (rank < 0) rank = 50;
        if (!best || rank < bestRank || (rank === bestRank && latest[k].time > best.time)) { best = latest[k]; bestRank = rank; }
      }
      var value = adj ? adj.value : best.value, status = 'single';
      if (adj) status = 'adjudicated';
      else if (latest.length > 1) { status = 'agreed'; for (k = 1; k < latest.length; k++) if (!same(latest[k].value, latest[0].value)) status = 'conflict'; }
      /* corroboration: independent groups among the feeds asserting the shown value */
      var asserting = latest.filter(function (x) { return same(x.value, value); }).map(function (x) { return x.feed; });
      var parent = asserting.map(function (_, k) { return k; });
      function find(a) { while (parent[a] !== a) a = parent[a]; return a; }
      for (var a = 0; a < asserting.length; a++) for (var b = a + 1; b < asserting.length; b++) {
        var fa = c.feeds[asserting[a]], fb = c.feeds[asserting[b]];
        var linked = fa.mechanism !== '' && fa.mechanism === fb.mechanism;
        for (k = 0; !linked && k < fa.rootIx.length; k++) if (fb.rootIx.indexOf(fa.rootIx[k]) >= 0) linked = true;
        if (linked) { var ra = find(a), rb = find(b); if (ra !== rb) parent[rb < ra ? ra : rb] = rb < ra ? rb : ra; }
      }
      var groups = 0; for (k = 0; k < asserting.length; k++) if (find(k) === k) groups++;
      function staleClaim(x) { var r = c.feeds[x.feed].refresh; return r > 0 && c.asOf - x.time > r; }
      out.push({ name: name, value: value, status: status, corroboration: groups, stale: !adj && !!best && staleClaim(best), by: adj ? '' : c.feeds[best.feed].id,
        author: adj ? adj.author : '', decidedAt: adj ? adj.decidedAt : '', note: adj ? adj.note : '',
        claims: latest.map(function (x) {
          var o = { feed: c.feeds[x.feed].id, value: x.value, observedAt: x.observedAt, ageSeconds: c.asOf - x.time, stale: staleClaim(x) };
          if (x.method) o.method = x.method; if (x.evidence) o.evidence = x.evidence; return o;
        }) });
    });
    return out;
  }

  /* ------------------------------------------------------------------- search */

  /* What one starting node can reach. attainable=false follows only what was granted on purpose
     (membership, assumption, held credentials, grants); true also follows what that access makes
     possible (control of identities, stored credentials, workload identities, issuing authorities,
     federation and provisioning). blocked(edge) removes edges.
     Returns, per node: seen (first contact), actor (acting as it), bits (first route to each action). */
  function search(c, start, attainable, blocked) {
    var N = c.nodes.length, seen = new Array(N), actor = new Array(N), bits = new Array(N), accMask = new Array(N), accFree = new Array(N), seq = 0, i;
    for (i = 0; i < N; i++) { seen[i] = null; actor[i] = null; bits[i] = null; accMask[i] = 0; accFree[i] = null; }
    function touch(t, a, steps, depth) { if (!seen[t] || depth < seen[t].depth) seen[t] = { actor: a, steps: steps, depth: depth }; }
    function setBit(t, b, a, steps, depth) {
      touch(t, a, steps, depth); accMask[t] |= 1 << b;
      var row = bits[t] || (bits[t] = [null, null, null, null, null, null]);
      if (!row[b] || depth < row[b].depth) row[b] = { actor: a, steps: steps, depth: depth };
    }
    function addActor(t, a, steps, depth) {
      touch(t, a, steps, depth);
      if (!actor[t] || (!actor[t].done && depth < actor[t].depth)) actor[t] = { actor: a, steps: steps, depth: depth, done: false, seq: seq++ };
    }
    function usable(ei) { return !blocked(c.edges[ei]); }
    function addFree(t, list) { if (!list.length) return; var cur = accFree[t] || (accFree[t] = []); for (var k = 0; k < list.length; k++) if (!has(cur, list[k])) cur.push(list[k]); }
    addActor(start, -1, [], 0);
    for (;;) {
      var A = -1;
      for (i = 0; i < N; i++) if (actor[i] && !actor[i].done && (A < 0 || actor[i].depth < actor[A].depth || (actor[i].depth === actor[A].depth && actor[i].seq < actor[A].seq))) A = i;
      if (A < 0) break;
      actor[A].done = true;
      var d = actor[A].depth, k, e, ei, s, ruled = Object.create(null);
      /* 1. who the actor counts as: itself, its groups (nested), its realm and the realms above */
      var subjects = [{ node: A, key: c.nodes[A].id, steps: [] }], inSubj = Object.create(null); inSubj[A] = true;
      for (s = 0; s < subjects.length; s++) {
        var cur = subjects[s];
        for (k = 0; k < c.out[cur.node].length; k++) {
          ei = c.out[cur.node][k]; e = c.edges[ei];
          if (e.kind !== 'memberOf' || !usable(ei) || inSubj[e.to] || c.nodes[e.to].kind !== 'group') continue;
          inSubj[e.to] = true;
          var gs = cur.steps.concat([[ei, e.to]]);
          subjects.push({ node: e.to, key: c.nodes[e.to].id, steps: gs }); touch(e.to, A, gs, d + gs.length);
        }
      }
      var realm = c.nodes[A].realm, guard = 0;
      while (realm && guard++ < 64) { subjects.push({ node: -1, key: realm, steps: [] }); realm = c.realms[c.realmIx[realm]].parent; }
      /* 2. roles it may assume */
      for (s = 0; s < subjects.length; s++) {
        var list = edgesOf(subjects[s]);
        for (k = 0; k < list.length; k++) {
          ei = list[k]; e = c.edges[ei];
          if (e.kind !== 'assumes' || !usable(ei)) continue;
          var rs = subjects[s].steps.concat([[ei, e.to]]); addActor(e.to, A, rs, d + rs.length);
        }
      }
      /* 3. credentials it holds, and who they authenticate as */
      for (k = 0; k < c.out[A].length; k++) {
        ei = c.out[A][k]; e = c.edges[ei];
        if (e.kind !== 'holds' || !usable(ei)) continue;
        setBit(e.to, 4, A, [[ei, e.to]], d + 1);
        follow(e.to, 'authenticatesAs', [[ei, e.to]]);
      }
      /* 4. grants: allow, less deny, within limit */
      var T = Object.create(null), order = [], hasLimit = false, chain = Object.create(null);
      for (s = 0; s < subjects.length; s++) {
        if (subjects[s].node < 0) chain[subjects[s].key] = true;
        var gl = edgesOf(subjects[s]);
        for (k = 0; k < gl.length; k++) {
          ei = gl[k]; e = c.edges[ei];
          if (e.kind !== 'grants') continue;
          if (e.effect === 'allow' ? !usable(ei) : e.kinds.length > 0) continue;
          if (e.effect === 'limit') hasLimit = true;
          apply(e, ei, subjects[s].steps, '');
        }
      }
      /* guardrails: a realm's deny or limit binds everything inside that realm, whoever is asking */
      for (k = 0; k < c.guards.length; k++) { e = c.edges[c.guards[k]]; if (!chain[e.fromRealm] && !e.kinds.length) apply(e, c.guards[k], [], e.fromRealm); }
      function apply(e, ei, steps, onlyRealm) {
        var targets = [e.to], q, w;
        if (e.inherit) for (q = 0; q < targets.length; q++) {
          var kids = c.out[targets[q]];
          for (w = 0; w < kids.length; w++) { var ce = c.edges[kids[w]]; if (ce.kind === 'contains' && targets.indexOf(ce.to) < 0) targets.push(ce.to); }
        }
        for (q = 0; q < targets.length; q++) {
          var t = targets[q], rec = T[t];
          if (onlyRealm && !inRealm(c, t, onlyRealm)) continue;
          if (!rec) { rec = T[t] = { allow: 0, allowFree: [], deny: 0, denyFree: [], limit: 0, limitFree: [], limited: false, grants: [] }; order.push(t); }
          if (e.effect === 'allow') { rec.allow |= e.mask; rec.grants.push({ edge: ei, steps: steps, mask: e.mask, free: e.free }); for (w = 0; w < e.free.length; w++) if (!has(rec.allowFree, e.free[w])) rec.allowFree.push(e.free[w]); }
          else if (e.effect === 'deny') { rec.deny |= e.mask; for (w = 0; w < e.free.length; w++) rec.denyFree.push(e.free[w]); }
          else { rec.limit |= e.mask; if (onlyRealm) rec.limited = true; for (w = 0; w < e.free.length; w++) rec.limitFree.push(e.free[w]); }
        }
      }
      for (var oi = 0; oi < order.length; oi++) {
        var tt = order[oi], r = T[tt];
        if (!r.grants.length) continue;
        var eff = r.allow & ~r.deny, denyAll = (r.deny & A_ADMIN) !== 0, limitAll = (r.limit & A_ADMIN) !== 0, lim = hasLimit || r.limited;
        if (r.allow & r.deny) eff &= ~A_ADMIN;
        if (lim && !limitAll) { if (eff & ~r.limit) eff &= ~A_ADMIN; eff &= r.limit; }
        var effFree = [];
        for (k = 0; k < r.allowFree.length; k++) { var fr = r.allowFree[k]; if (!denyAll && !has(r.denyFree, fr) && (!lim || limitAll || has(r.limitFree, fr))) effFree.push(fr); }
        if (!eff && !effFree.length) continue;
        var g0 = pick(r, eff, effFree, A_ALL), st = g0.steps.concat([[g0.edge, tt]]);
        touch(tt, A, st, d + st.length); addFree(tt, effFree);
        for (var b = 0; b < 6; b++) if (eff & (1 << b)) { var gb = pick(r, eff, effFree, 1 << b), sb = gb.steps.concat([[gb.edge, tt]]); setBit(tt, b, A, sb, d + sb.length); }
        if (!attainable) continue;
        var kind = c.nodes[tt].kind, G1;
        var takeover = kind === 'group' ? (A_WRITE | A_ADMIN) : (kind === 'role' || has(PRINCIPALS, kind)) ? (A_USE | A_WRITE | A_ADMIN) : 0;
        if (takeover && (G1 = pick(r, eff, effFree, takeover))) { var s1 = G1.steps.concat([[G1.edge, tt]]); addActor(tt, A, s1, d + s1.length); }
        if (kind === 'credential' && (G1 = pick(r, eff, effFree, A_READ | A_USE | A_ADMIN))) follow(tt, 'authenticatesAs', G1.steps.concat([[G1.edge, tt]]));
        if ((kind === 'resource' || kind === 'authority') && (G1 = pick(r, eff, effFree, A_READ | A_ADMIN))) {
          var base = G1.steps.concat([[G1.edge, tt]]);
          for (k = 0; k < c.out[tt].length; k++) {
            ei = c.out[tt][k]; e = c.edges[ei];
            if (e.kind !== 'stores' || !usable(ei)) continue;
            var cs = base.concat([[ei, e.to]]); setBit(e.to, 0, A, cs, d + cs.length);
            follow(e.to, 'authenticatesAs', cs);
          }
        }
        if (kind === 'resource' && (G1 = pick(r, eff, effFree, A_EXEC | A_WRITE | A_ADMIN))) follow(tt, 'runsAs', G1.steps.concat([[G1.edge, tt]]));
        if (kind === 'authority' && (G1 = pick(r, eff, effFree, A_WRITE | A_ADMIN))) rule(tt, G1.steps.concat([[G1.edge, tt]]));
      }
      /* 5. what the actor itself provisions or vouches for */
      if (attainable) rule(A, []);

      function edgesOf(sub) { return sub.node >= 0 ? c.out[sub.node] : (c.fromRealm[sub.key] || []); }
      function follow(fromNode, edgeKind, steps) {
        for (var z = 0; z < c.out[fromNode].length; z++) {
          var fi = c.out[fromNode][z], fe = c.edges[fi];
          if (fe.kind !== edgeKind || !usable(fi)) continue;
          var ns = steps.concat([[fi, fe.to]]); addActor(fe.to, A, ns, d + ns.length);
        }
      }
      /* Controlling x (an authority, or a provisioning identity): everything it issues, federates to, or provisions. */
      function rule(x, steps) {
        if (ruled[x]) return; ruled[x] = true;
        for (var z = 0; z < c.out[x].length; z++) {
          var fi = c.out[x][z], fe = c.edges[fi], ns, m;
          if (!usable(fi)) continue;
          if (fe.kind === 'issuesFor' && c.nodes[x].kind === 'authority') { ns = steps.concat([[fi, fe.to]]); addActor(fe.to, A, ns, d + ns.length); }
          if (fe.kind !== 'federates' && fe.kind !== 'provisions') continue;
          if (fe.to >= 0) {
            ns = steps.concat([[fi, fe.to]]);
            if (c.nodes[fe.to].kind === 'authority') { touch(fe.to, A, ns, d + ns.length); rule(fe.to, ns); }
            else if (c.nodes[fe.to].kind === 'group' || c.nodes[fe.to].kind === 'role' || c.nodes[fe.to].principal) addActor(fe.to, A, ns, d + ns.length);
          } else for (m = 0; m < N; m++) {
            var mn = c.nodes[m];
            if (!inRealm(c, m, fe.toRealm) || m === A) continue;
            if (fe.kind === 'federates' ? (mn.principal && mn.kind !== 'anonymous') : mn.kind === 'group') { ns = steps.concat([[fi, m]]); addActor(m, A, ns, d + ns.length); }
          }
        }
      }
    }
    return { seen: seen, actor: actor, bits: bits, accMask: accMask, accFree: accFree };
  }
  function pick(r, eff, effFree, need) {
    for (var g = 0; g < r.grants.length; g++) {
      var G = r.grants[g];
      if (G.mask & eff & need) return G;
      if (need === A_ALL) for (var z = 0; z < G.free.length; z++) if (has(effFree, G.free[z])) return G;
    }
    return null;
  }
  function inRealm(c, nodeIx, realmId) { var r = c.nodes[nodeIx].realm, g = 0; while (r && g++ < 64) { if (r === realmId) return true; r = c.realms[c.realmIx[r]].parent; } return false; }

  function strictBlock(e) { return e.kinds.length > 0; }
  function looseBlock(block) { return function (e) { for (var i = 0; i < e.kinds.length; i++) if (has(block, e.kinds[i])) return true; return false; }; }
  /* The route to show for a node: as an actor if it can be taken over, else the route to its strongest action. */
  function best(res, t) {
    if (res.actor[t]) return res.actor[t];
    if (res.bits[t]) for (var b = 5; b >= 0; b--) if (res.bits[t][b]) return res.bits[t][b];
    return res.seen[t];
  }
  function rawSteps(res, ent) {
    var out = [], guard = 0;
    while (ent && guard++ < 4096) { for (var i = ent.steps.length - 1; i >= 0; i--) out.push(ent.steps[i]); ent = ent.actor >= 0 ? res.actor[ent.actor] : null; }
    return out.reverse();
  }
  function pathOf(c, res, ent) { return rawSteps(res, ent).map(function (s) { return { edge: c.edges[s[0]].id, node: c.nodes[s[1]].id }; }); }
  function cmp16(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function maskActions(m) { var out = []; for (var i = 0; i < 6; i++) if (m & (1 << i)) out.push(ACTIONS[i]); return out; }
  function actionsOf(res, t) { return maskActions(res.accMask[t]).concat((res.accFree[t] || []).slice().sort(cmp16)); }
  function hasAction(res, t, action) {
    if (action === '*' || action === 'admin') return (res.accMask[t] & A_ADMIN) !== 0;
    var k = ACTIONS.indexOf(action);
    return k >= 0 ? (res.accMask[t] & (1 << k)) !== 0 : ((res.accMask[t] & A_ADMIN) !== 0 || has(res.accFree[t] || [], action));
  }
  /* The three searches every question needs: everything reachable, the part needing no condition, and the granted part. */
  function passes(c, start, attainable, block) {
    var main = search(c, start, attainable, looseBlock(block));
    return { main: main, strict: search(c, start, attainable, strictBlock), ent: attainable ? search(c, start, false, looseBlock(block)) : main };
  }
  function entry(c, p, t) {
    var unconditional = !!p.strict.seen[t], res = unconditional ? p.strict : p.main, ent = best(res, t);
    return { id: c.nodes[t].id, depth: ent.depth, actions: actionsOf(p.main, t), entitledActions: p.ent.seen[t] ? actionsOf(p.ent, t) : [],
      becomes: !!p.main.actor[t], conditional: !unconditional, entitled: !!p.ent.seen[t], path: pathOf(c, res, ent) };
  }
  function blockList(v) { return arr(v).filter(function (x) { return typeof x === 'string'; }); }

  function reach(ds, from, mode, block) {
    var c = prepare(ds), attainable = mode !== 'entitled';
    var out = { version: ENGINE_VERSION, from: str(from), mode: attainable ? 'attainable' : 'entitled', found: false, nodes: [], edges: [],
      summary: { nodes: 0, resources: 0, crown: 0, conditional: 0, beyondEntitlement: 0 } };
    var s = c.ok ? lk(c.nodeIx, from) : undefined;
    if (s === undefined) return out;
    var p = passes(c, s, attainable, blockList(block)), used = Object.create(null);
    for (var t = 0; t < c.nodes.length; t++) {
      if (t === s || !p.main.seen[t]) continue;
      var en = entry(c, p, t); out.nodes.push(en);
      en.path.forEach(function (st) { used[st.edge] = true; });
      out.summary.nodes++; if (c.nodes[t].kind === 'resource') out.summary.resources++; if (c.nodes[t].crown) out.summary.crown++;
      if (en.conditional) out.summary.conditional++; if (!en.entitled) out.summary.beyondEntitlement++;
    }
    out.nodes.sort(function (a, b) { return a.depth - b.depth || c.nodeIx[a.id] - c.nodeIx[b.id]; });
    c.edges.forEach(function (e) { if (used[e.id]) out.edges.push(e.id); });
    out.found = true;
    return out;
  }

  function who(ds, to, action, mode, block) {
    var c = prepare(ds), attainable = mode !== 'entitled', act = str(action);
    var out = { version: ENGINE_VERSION, to: str(to), action: act, mode: attainable ? 'attainable' : 'entitled', found: false, principals: [], edges: [] };
    var t = c.ok ? lk(c.nodeIx, to) : undefined;
    if (t === undefined) return out;
    var bl = blockList(block), used = Object.create(null);
    c.nodes.forEach(function (n, s) {
      if (!n.principal || n.removed || s === t) return;
      var p = passes(c, s, attainable, bl);
      if (!p.main.seen[t]) return;
      if (act && !hasAction(p.main, t, act) && !p.main.actor[t]) return;
      var en = entry(c, p, t); en.id = n.id; out.principals.push(en);
      en.path.forEach(function (st) { used[st.edge] = true; });
    });
    out.principals.sort(function (a, b) { return a.depth - b.depth || c.nodeIx[a.id] - c.nodeIx[b.id]; });
    c.edges.forEach(function (e) { if (used[e.id]) out.edges.push(e.id); });
    out.found = true;
    return out;
  }

  function matrix(ds, mode, block) {
    var c = prepare(ds), attainable = mode !== 'entitled', bl = blockList(block);
    var out = { version: ENGINE_VERSION, mode: attainable ? 'attainable' : 'entitled', columns: [], rows: [] };
    if (!c.ok) return out;
    var cols = [];
    c.nodes.forEach(function (n, i) { if ((n.kind === 'resource' || n.kind === 'authority') && !n.removed) { cols.push(i); out.columns.push(n.id); } });
    c.nodes.forEach(function (n, s) {
      if (!n.principal || n.removed) return;
      var p = passes(c, s, attainable, bl), cells = [];
      cols.forEach(function (t) {
        if (!p.main.seen[t]) return;
        cells.push({ to: c.nodes[t].id, actions: actionsOf(p.main, t), entitledActions: p.ent.seen[t] ? actionsOf(p.ent, t) : [], conditional: !p.strict.seen[t], entitled: !!p.ent.seen[t] });
      });
      out.rows.push({ id: n.id, cells: cells });
    });
    return out;
  }

  /* ------------------------------------------------------------------ analyze */

  function attrsOut(s) {
    return s.attrs.map(function (a) {
      var o = { name: a.name, value: a.value, status: a.status, corroboration: a.corroboration, stale: a.stale, by: a.by, claims: a.claims };
      if (a.status === 'adjudicated') { o.author = a.author; o.decidedAt = a.decidedAt; o.note = a.note; }
      return o;
    });
  }
  function sourcesOf(c, s) {
    var ix = [];
    s.claims.forEach(function (cl) { if (ix.indexOf(cl.feed) < 0) ix.push(cl.feed); });
    ix.sort(function (a, b) { return a - b; });
    return ix;
  }

  function analyze(ds) {
    var c = prepare(ds);
    var out = { version: ENGINE_VERSION, asOf: c.asOfText, problems: c.problems, feeds: [], realms: [], nodes: [], edges: [], findings: [], chokepoints: [],
      summary: { nodes: 0, principals: 0, resources: 0, crown: 0, edges: 0, activeEdges: 0, conditionalEdges: 0, findings: 0, high: 0, medium: 0, low: 0 } };
    if (!c.ok) return out;
    out.feeds = c.feeds.map(function (f) { return { id: f.id, name: f.name, class: f.class, derivation: f.derivation, mechanism: f.mechanism, refreshSeconds: f.refresh, collector: f.collector, version: f.version, roots: f.roots, observer: f.observer }; });
    out.realms = c.realms.map(function (r) { return { id: r.id, name: r.name, kind: r.kind, parent: r.parent, depth: r.depth }; });
    function rootRealm(n) { var r = n.realm, g = 0; while (r && c.realms[c.realmIx[r]].parent && g++ < 64) r = c.realms[c.realmIx[r]].parent; return r; }
    function flags(s) {
      var ix = sourcesOf(c, s), declared = false, observed = false;
      ix.forEach(function (k) { if (c.feeds[k].class === 'declaredRecord') declared = true; if (c.feeds[k].observer) observed = true; });
      return { sources: ix.map(function (k) { return c.feeds[k].id; }), declared: declared, observed: observed };
    }
    c.nodes.forEach(function (n, i) {
      var f = flags(n), owners = [];
      c.inc[i].forEach(function (ei) { var e = c.edges[ei]; if (e.kind === 'owns' && e.from >= 0) owners.push(c.nodes[e.from].id); });
      out.nodes.push({ id: n.id, kind: n.kind, category: categoryOf(n.kind), name: n.name, realm: n.realm, type: n.type, form: n.form, crown: n.crown, ref: n.ref, removed: n.removed,
        federatedBy: n.federatedBy, provisionedBy: n.provisionedBy,
        owners: owners, sources: f.sources, declared: f.declared, observed: f.observed, attributes: attrsOut(n) });
      out.summary.nodes++; if (n.principal) out.summary.principals++; if (n.kind === 'resource') out.summary.resources++; if (n.crown) out.summary.crown++;
    });
    c.edges.forEach(function (e) {
      var f = flags(e), cross = e.from >= 0 && e.to >= 0 && rootRealm(c.nodes[e.from]) !== rootRealm(c.nodes[e.to]);
      out.edges.push({ id: e.id, kind: e.kind, from: e.from >= 0 ? c.nodes[e.from].id : e.fromRealm, to: e.to >= 0 ? c.nodes[e.to].id : e.toRealm, protocol: e.protocol, actions: e.actions, resolved: e.resolved,
        scheme: e.scheme, permissions: e.permissions, sets: e.sets, hazards: e.hazards, unmapped: e.unmapped, effect: e.effect, inherit: e.inherit,
        conditions: e.conditions, conditionKinds: e.kinds, assignment: e.assignment, mode: e.mode, basis: e.basis, validFrom: e.validFrom, validTo: e.validTo, state: e.state, usage: e.usage,
        crossRealm: cross, sources: f.sources, declared: f.declared, observed: f.observed, attributes: attrsOut(e) });
      out.summary.edges++; if (e.state === 'active') { out.summary.activeEdges++; if (e.kinds.length) out.summary.conditionalEdges++; }
    });

    /* one set of searches per principal */
    var P = [];
    c.nodes.forEach(function (n, s) {
      if (!n.principal || n.removed) return;
      P.push({ s: s, entL: search(c, s, false, looseBlock([])), entS: search(c, s, false, strictBlock), attL: search(c, s, true, looseBlock([])) });
    });
    var found = Object.create(null);
    FINDINGS.forEach(function (f) { found[f[0]] = []; });
    function add(kind, subject, nodes, edges, path, detail) { found[kind].push({ subject: subject, nodes: nodes, edges: edges, path: path, detail: detail }); }
    function nid(i) { return c.nodes[i].id; }
    function harmful(m) { return (m & (A_WRITE | 8 | A_ADMIN)) !== 0; }
    var edgeCount = c.edges.map(function () { return 0; });

    P.forEach(function (p) {
      var n = c.nodes[p.s], t;
      for (t = 0; t < c.nodes.length; t++) {
        if (t === p.s) continue;
        var T = c.nodes[t];
        if (n.kind === 'anonymous' && T.kind === 'resource' && p.entL.seen[t]) add('publicAccess', T.id, [n.id, T.id], [], pathOf(c, p.entL, best(p.entL, t)), { actions: actionsOf(p.entL, t) });
        if (n.kind === 'external' && T.kind === 'resource' && p.entL.seen[t] && (T.crown || harmful(p.entL.accMask[t]))) add('externalAccess', T.id, [n.id, T.id], [], pathOf(c, p.entL, best(p.entL, t)), { actions: actionsOf(p.entL, t) });
        if (T.crown && p.attL.seen[t]) {
          /* escalation: a harmful action on a crown node, or taking it over, that was never granted */
          var gained = p.attL.accMask[t] & A_HARM & ~p.entL.accMask[t], takes = !!p.attL.actor[t] && !p.entL.actor[t], route = null;
          if (takes) route = p.attL.actor[t];
          else if (gained) for (var hb = 5; hb >= 0 && !route; hb--) if (gained & (1 << hb)) route = p.attL.bits[t][hb];
          if (route) {
            add('escalationPath', n.id, [n.id, T.id], [], pathOf(c, p.attL, route), { target: T.id, hops: route.depth, gained: maskActions(gained), takesOver: takes });
            var seenEdge = Object.create(null);
            rawSteps(p.attL, route).forEach(function (st) { if (!seenEdge[st[0]]) { seenEdge[st[0]] = true; edgeCount[st[0]]++; } });
          }
        }
        if (n.kind === 'human' && T.crown && p.entS.seen[t] && (p.entS.accMask[t] & A_ADMIN)) add('standingPrivilege', n.id, [n.id, T.id], [], pathOf(c, p.entS, p.entS.bits[t][5]), { target: T.id });
      }
      c.duties.forEach(function (duty) {
        function side(list) { for (var k = 0; k < list.length; k++) if (p.entL.seen[list[k].to] && hasAction(p.entL, list[k].to, list[k].action)) return list[k]; return null; }
        var a = side(duty.a), b = side(duty.b);
        if (a && b && n.kind !== 'anonymous') add('sodViolation', n.id, [n.id, nid(a.to), nid(b.to)], [], pathOf(c, p.entL, best(p.entL, a.to)).concat(pathOf(c, p.entL, best(p.entL, b.to))), { duty: duty.id, name: duty.name, a: nid(a.to), b: nid(b.to) });
      });
      var mfa = shown(n, 'mfa');
      if ((n.kind === 'human' || n.kind === 'external') && (mfa === false || mfa === 'none')) {
        var worst = -1;
        for (t = 0; t < c.nodes.length; t++) if (t !== p.s && p.entL.seen[t] && (c.nodes[t].crown || (p.entL.accMask[t] & A_ADMIN)) && (worst < 0 || (c.nodes[t].crown && !c.nodes[worst].crown))) worst = t;
        if (worst >= 0) add('weakAuthentication', n.id, [n.id, nid(worst)], [], pathOf(c, p.entL, best(p.entL, worst)), { target: nid(worst) });
      }
    });

    c.edges.forEach(function (e) {
      if (e.state !== 'active') return;
      var from = e.from >= 0 ? nid(e.from) : e.fromRealm, to = e.to >= 0 ? nid(e.to) : e.toRealm;
      if (e.kind === 'grants' && e.effect === 'allow') {
        var kids = 0; if (e.to >= 0) c.out[e.to].forEach(function (k) { if (c.edges[k].kind === 'contains') kids++; });
        if (e.wild || ((e.mask & A_ADMIN) && e.inherit && kids > 0)) add('broadGrant', e.id, [from, to], [e.id], [], { wildcard: e.wild, inherits: e.inherit, contained: kids });
        if (e.hazards.length) add('hazardousPermission', e.id, [from, to], [e.id], [], { hazards: e.hazards, scheme: e.scheme });
        if ((e.usage === 'dormant' || e.usage === 'never') && harmful(e.mask)) add('unusedPrivilege', e.id, [from, to], [e.id], [], { usage: e.usage, lastUsed: String(shown(e, 'lastUsed')) });
      }
      var rv = shown(e, 'reviewedAt');
      if (rv !== undefined && (e.kind === 'memberOf' || e.kind === 'assumes' || (e.kind === 'grants' && e.effect === 'allow'))) {
        var rt = parseTime(rv);
        if (rt >= 0 && c.asOf - rt > c.review) add('reviewOverdue', e.id, [from, to], [e.id], [], { reviewedAt: rv, days: Math.floor((c.asOf - rt) / 86400) });
      }
    });

    c.nodes.forEach(function (n, i) {
      if (n.removed) return;
      var k, e;
      if (n.kind === 'credential') {
        var holders = [], stores = [], storeEdges = [];
        c.inc[i].forEach(function (ei) { e = c.edges[ei]; if (e.kind === 'holds' && holders.indexOf(nid(e.from)) < 0) holders.push(nid(e.from)); if (e.kind === 'stores') { stores.push(nid(e.from)); storeEdges.push(e.id); } });
        if (stores.length) {
          var readers = [];
          P.forEach(function (p) { if (holders.indexOf(nid(p.s)) < 0 && p.attL.seen[i] && (p.attL.accMask[i] & (A_READ | A_ADMIN))) readers.push(nid(p.s)); });
          if (readers.length) add('exposedCredential', n.id, [n.id].concat(stores), storeEdges, [], { readers: readers.length, first: readers[0] });
        }
        if (holders.length > 1) add('sharedCredential', n.id, [n.id].concat(holders), [], [], { holders: holders.length });
        var born = shown(n, 'rotatedAt'); if (born === undefined) born = shown(n, 'createdAt');
        var bt = parseTime(born);
        if (bt >= 0 && c.asOf - bt > c.credMax) add('staleCredential', n.id, [n.id], [], [], { since: born, days: Math.floor((c.asOf - bt) / 86400) });
      }
      if (n.principal && n.kind !== 'anonymous') {
        var st = null, active = false, gone = false;
        for (k = 0; k < n.attrs.length; k++) if (n.attrs[k].name === 'status') st = n.attrs[k];
        if (st) st.claims.forEach(function (cl) { if (cl.value === 'active' || cl.value === 'enabled') active = true; if (cl.value === 'terminated' || cl.value === 'offboarded') gone = true; });
        var live = 0; c.out[i].forEach(function (ei) { if (c.edges[ei].kind !== 'owns') live++; });
        if (active && gone && live) add('lifecycleMismatch', n.id, [n.id], [], [], { access: live });
        var la = shown(n, 'lastAuth');
        if (la !== undefined && live) { var lt = parseTime(la); if (la === 'never' || (lt >= 0 && c.asOf - lt > c.dormant)) add('dormantIdentity', n.id, [n.id], [], [], { lastAuth: String(la), access: live }); }
        var fed = shown(n, 'federation'), prov = shown(n, 'provisioning');
        if (live && ((fed === 'local' && n.federatedBy.length) || (prov === 'manual' && n.provisionedBy.length)))
          add('localAccount', n.id, [n.id], [], [], { federation: fed === undefined ? '' : String(fed), provisioning: prov === undefined ? '' : String(prov), expected: fed === 'local' && n.federatedBy.length ? n.federatedBy[0] : n.provisionedBy[0] });
      }
      if (n.kind === 'service' || n.kind === 'agent') {
        var owned = shown(n, 'owner') !== undefined;
        c.inc[i].forEach(function (ei) { if (c.edges[ei].kind === 'owns') owned = true; });
        if (!owned) add('orphanIdentity', n.id, [n.id], [], [], {});
      }
    });
    function provenanceFindings(s, isEdge) {
      var nodes = isEdge ? [] : [s.id], edges = isEdge ? [s.id] : [];
      if (!s.claims.length && !s.adj.length) add('unsourced', s.id, nodes, edges, [], {});
      s.attrs.forEach(function (a) { if (a.status === 'conflict') add('sourceConflict', s.id, nodes, edges, [], { attribute: a.name, shown: String(a.value), sources: a.claims.length }); });
    }
    c.nodes.forEach(function (n) { provenanceFindings(n, false); });
    c.edges.forEach(function (e) { provenanceFindings(e, true); });

    FINDINGS.forEach(function (f) {
      found[f[0]].forEach(function (x) {
        out.findings.push({ id: 'f' + (out.findings.length + 1), kind: f[0], principle: f[1], severity: f[2], subject: x.subject, nodes: x.nodes, edges: x.edges, path: x.path, detail: x.detail });
        out.summary.findings++; out.summary[f[2]]++;
      });
    });
    var chokes = [];
    c.edges.forEach(function (e, ei) { if (edgeCount[ei] > 1) chokes.push({ edge: e.id, paths: edgeCount[ei], ix: ei }); });
    chokes.sort(function (a, b) { return b.paths - a.paths || a.ix - b.ix; });
    out.chokepoints = chokes.slice(0, 12).map(function (x) { return { edge: x.edge, paths: x.paths }; });
    return out;
  }

  /* --------------------------------------------------------------- provenance */

  /* Everything behind one node or edge: each claim, the feed that made it, and the feeds that feed stands on. */
  function provenance(ds, subject) {
    var c = prepare(ds), out = { version: ENGINE_VERSION, subject: str(subject), found: false, kind: '', attributes: [], feeds: [], adjudications: [] };
    if (!c.ok) return out;
    var s = null;
    if (lk(c.nodeIx, subject) !== undefined) { s = c.nodes[c.nodeIx[subject]]; out.kind = 'node'; }
    else if (lk(c.edgeIx, subject) !== undefined) { s = c.edges[c.edgeIx[subject]]; out.kind = 'edge'; }
    if (!s) return out;
    out.found = true; out.attributes = attrsOut(s);
    var need = Object.create(null), list = sourcesOf(c, s);
    for (var i = 0; i < list.length; i++) {
      var k = list[i]; if (need[k]) continue; need[k] = true;
      c.feeds[k].upstream.forEach(function (u) { var x = c.feedIx[u]; if (x !== undefined && !need[x]) list.push(x); });
    }
    c.feeds.forEach(function (f, k) {
      if (need[k]) out.feeds.push({ id: f.id, name: f.name, class: f.class, derivation: f.derivation, upstream: f.upstream, roots: f.roots, mechanism: f.mechanism, collector: f.collector, version: f.version, observer: f.observer, direct: sourcesOf(c, s).indexOf(k) >= 0 });
    });
    out.adjudications = s.adj.map(function (a) { return { attribute: a.attribute, value: a.value, author: a.author, decidedAt: a.decidedAt, note: a.note }; });
    return out;
  }

  function run(request) {
    var ds = request && request.dataset;
    switch (request && request.op) {
      case 'analyze': return analyze(ds);
      case 'reach': return reach(ds, request.from, request.mode, request.block);
      case 'who': return who(ds, request.to, request.action, request.mode, request.block);
      case 'matrix': return matrix(ds, request.mode, request.block);
      case 'provenance': return provenance(ds, request.subject);
      default: return { version: ENGINE_VERSION, error: 'unknown op' };
    }
  }

  var vocabulary = {
    sourceClasses: CLASSES, nodeKinds: NODE_KINDS, principalKinds: PRINCIPALS, edgeKinds: EDGE_KINDS, effects: EFFECTS, assignments: ASSIGNMENTS, conditionKinds: CONDITIONS, actions: ACTIONS,
    authority: { default: ORDER_DEFAULT, identityFirst: { attributes: ATTR_IDENTITY, order: ORDER_IDENTITY }, declaredFirst: { attributes: ATTR_DECLARED, order: ORDER_DECLARED }, usageFirst: { attributes: ATTR_USAGE, order: ORDER_USAGE } },
    reservedAttributes: ['exists', 'lastUsed', 'lastAuth', 'mfa', 'status', 'createdAt', 'rotatedAt', 'reviewedAt', 'owner', 'federation', 'provisioning'], protocols: PROTOCOLS,
    findings: FINDINGS.map(function (f) { return { kind: f[0], principle: f[1], severity: f[2] }; }),
    schemes: arr(CATALOG).map(function (s) { return { id: s.id, rules: arr(s.rules).length, sets: arr(s.sets).length }; }),
    modes: ['entitled', 'attainable'], operations: ['analyze', 'reach', 'who', 'matrix', 'provenance'], defaults: { dormantDays: 90, credentialMaxAgeDays: 90, reviewDays: 180 }
  };
  return { name: 'JavaScript', version: ENGINE_VERSION, vocabulary: vocabulary, run: run, analyze: analyze, parseTime: parseTime, glob: glob,
    resolvePermission: function (schemeId, permission, extra) {
      var sc = schemeTable({ schemes: extra })[schemeId];
      if (sc) for (var k = 0; k < sc.rules.length; k++) if (glob(sc.rules[k].match, permission, sc.fold)) return sc.rules[k];
      return null;
    },
    reach: function (ds, from, mode, block) { return reach(ds, from, mode, block); },
    who: function (ds, to, action, mode, block) { return who(ds, to, action, mode, block); },
    matrix: function (ds, mode, block) { return matrix(ds, mode, block); },
    provenance: function (ds, subject) { return provenance(ds, subject); } };
});
