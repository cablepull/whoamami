/*! whoamami text: sentences for findings, and the dataset as attributed text for a language model. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WhoamamiText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PRINCIPLE = { leastExposure: 'Least exposure', privilegeEscalation: 'Privilege escalation', zeroStandingPrivilege: 'Zero standing privilege', leastPrivilege: 'Least privilege', separationOfDuties: 'Separation of duties',
    strongAuthentication: 'Strong authentication', credentialHygiene: 'Credential hygiene', lifecycle: 'Identity lifecycle', accountability: 'Accountability', accessReview: 'Access review', provenance: 'Provenance' };
  var KIND = { publicAccess: 'Public access', externalAccess: 'External access', escalationPath: 'Escalation path', hazardousPermission: 'Hazardous permission', standingPrivilege: 'Standing privilege', broadGrant: 'Broad grant',
    unusedPrivilege: 'Unused privilege', sodViolation: 'Conflicting duties', weakAuthentication: 'Weak authentication', exposedCredential: 'Exposed credential', sharedCredential: 'Shared credential', staleCredential: 'Stale credential',
    lifecycleMismatch: 'Lifecycle mismatch', dormantIdentity: 'Dormant identity', localAccount: 'Local account', orphanIdentity: 'No owner', reviewOverdue: 'Review overdue', sourceConflict: 'Sources disagree', unsourced: 'No source' };
  var HAZARD = { passRole: 'can hand a role to a service', assumeIdentity: 'can act as another identity', managePermissions: 'can change who has access', grantAccess: 'can grant access to this', createCredential: 'can mint credentials',
    readSecret: 'can read secrets', runCode: 'can run code here', runCodeAsRole: 'can run code as another identity', federation: 'can change who this realm trusts', disableLogging: 'can turn off logging', takeOver: 'can take over the object',
    takeOwnership: 'can take ownership', resetCredential: 'can reset credentials', replicateSecrets: 'can replicate secrets', bypassAccessControl: 'bypasses access checks', broadCapability: 'very broad capability', addSelf: 'can add itself',
    privilegedRole: 'role the vendor labels privileged', longLivedToken: 'long-lived token', noReauthentication: 'no password prompt', weakenAuthentication: 'can weaken sign-in requirements', changeLogic: 'can change control logic', bypassSafety: 'can bypass a safety function' };

  function index(analysis) {
    var names = Object.create(null), edges = Object.create(null);
    analysis.nodes.forEach(function (n) { names[n.id] = n.name; });
    analysis.realms.forEach(function (r) { names[r.id] = r.name; });
    analysis.edges.forEach(function (e) { edges[e.id] = e; });
    return { name: function (id) { return names[id] || id; }, edge: function (id) { return edges[id]; } };
  }
  function days(seconds) { var d = Math.floor(seconds / 86400); return d >= 2 ? d + ' days' : Math.max(1, Math.floor(seconds / 3600)) + ' h'; }
  function hazards(list) { return list.map(function (h) { return HAZARD[h] || h; }).join('; '); }
  function route(f, ix) { return f.path.map(function (s) { return ix.name(s.node); }).join(' → '); }

  /* One sentence per finding. ix comes from index(analysis). */
  function sentence(f, ix) {
    var d = f.detail || {}, a = ix.name(f.nodes[0] || f.subject), b = ix.name(f.nodes[1] || ''), e = f.edges[0] ? ix.edge(f.edges[0]) : null;
    switch (f.kind) {
      case 'publicAccess': return 'Anyone can ' + d.actions.join(', ') + ' ' + b + '.';
      case 'externalAccess': return a + ', an outside party, can ' + d.actions.join(', ') + ' ' + b + '.';
      case 'escalationPath': return a + ' can ' + (d.takesOver ? 'take over ' : 'gain ' + d.gained.join(', ') + ' on ') + ix.name(d.target) + ' in ' + d.hops + ' steps, though none of it was granted: ' + route(f, ix) + '.';
      case 'hazardousPermission': return ix.name(e.from) + ' holds a hazardous permission on ' + ix.name(e.to) + ': ' + hazards(d.hazards) + '.';
      case 'standingPrivilege': return a + ' has standing administrative access to ' + ix.name(d.target) + ' with no condition on it.';
      case 'broadGrant': return ix.name(e.from) + ' is granted ' + (d.wildcard ? 'everything' : 'administration') + ' on ' + ix.name(e.to) + (d.contained ? ', which carries down to ' + d.contained + ' contained item(s)' : '') + '.';
      case 'unusedPrivilege': return ix.name(e.from) + ' can change ' + ix.name(e.to) + ' but ' + (d.usage === 'never' ? 'has never used that access' : 'last used that access on ' + d.lastUsed.slice(0, 10)) + '.';
      case 'sodViolation': return a + ' can do both halves of "' + d.name + '".';
      case 'weakAuthentication': return a + ' signs in without multi-factor authentication and reaches ' + ix.name(d.target) + '.';
      case 'exposedCredential': return ix.name(f.subject) + ' is stored where ' + d.readers + ' identit' + (d.readers === 1 ? 'y that does' : 'ies that do') + ' not hold it can read it.';
      case 'sharedCredential': return ix.name(f.subject) + ' is held by ' + d.holders + ' identities, so its use cannot be attributed to one.';
      case 'staleCredential': return ix.name(f.subject) + ' has not been rotated in ' + d.days + ' days.';
      case 'lifecycleMismatch': return a + ' is recorded as gone in one source and active in another, and still has ' + d.access + ' access edge(s).';
      case 'dormantIdentity': return a + (d.lastAuth === 'never' ? ' has never signed in' : ' last signed in on ' + d.lastAuth.slice(0, 10)) + ' and still has ' + d.access + ' access edge(s).';
      case 'localAccount': return a + ' is a local account in a realm that ' + ix.name(d.expected) + ' is meant to ' + (d.federation === 'local' ? 'sign in' : 'provision') + ', so it sits outside that lifecycle.';
      case 'orphanIdentity': return a + ' has no owner on record.';
      case 'reviewOverdue': return 'The access from ' + ix.name(e.from) + ' to ' + ix.name(e.to) + ' was last reviewed ' + d.days + ' days ago.';
      case 'sourceConflict': return d.sources + ' sources disagree about "' + d.attribute + '" of ' + (e ? ix.name(e.from) + ' → ' + ix.name(e.to) : a) + '; shown: ' + d.shown + '.';
      case 'unsourced': return (e ? 'The ' + e.kind + ' edge from ' + ix.name(e.from) + ' to ' + ix.name(e.to) : a) + ' has no source behind it.';
      default: return f.kind;
    }
  }

  function describeEdge(e, ix) {
    var what = e.kind === 'grants' ? (e.effect === 'allow' ? 'has ' : e.effect === 'deny' ? 'is denied ' : 'is limited to ') + (e.resolved.join(', ') || 'nothing') + ' on' : e.kind;
    var s = ix.name(e.from) + ' ' + what + ' ' + ix.name(e.to);
    if (e.protocol) s += ' over ' + e.protocol;
    if (e.conditionKinds.length) s += ' when ' + e.conditionKinds.join(' and ');
    if (e.state !== 'active') s += ' (' + e.state + ')';
    return s;
  }
  function sources(x) { return x.sources.length ? ' [' + x.sources.join(', ') + ']' : ' [NO SOURCE]'; }

  /* The dataset as text in which every statement names its sources. */
  function forModel(analysis, meta) {
    var ix = index(analysis), L = [], s = analysis.summary;
    L.push('# ' + ((meta && meta.title) || 'Access and identity') + ' (as of ' + analysis.asOf + ')');
    if (meta && meta.disclaimer) L.push(meta.disclaimer);
    L.push('', s.nodes + ' nodes (' + s.principals + ' principals, ' + s.resources + ' resources, ' + s.crown + ' crown), ' + s.activeEdges + ' active edges of ' + s.edges + ', ' + s.findings + ' findings (' + s.high + ' high, ' + s.medium + ' medium, ' + s.low + ' low).');
    L.push('Square brackets name the feeds behind a statement. DISPUTED means the feeds disagree. STALE means the feed is overdue. Engine ' + analysis.version + '.');
    if (analysis.problems.length) { L.push('', '## Problems in the dataset'); analysis.problems.forEach(function (p) { L.push('- ' + p.level + ' at ' + p.path + ': ' + p.message); }); }
    L.push('', '## Findings');
    analysis.findings.forEach(function (f) { L.push('- ' + f.id + ' ' + f.severity.toUpperCase() + ' ' + (PRINCIPLE[f.principle] || f.principle) + ' / ' + (KIND[f.kind] || f.kind) + ': ' + sentence(f, ix)); });
    if (analysis.chokepoints.length) { L.push('', '## Edges most escalation paths depend on'); analysis.chokepoints.forEach(function (c) { var e = ix.edge(c.edge); L.push('- ' + c.paths + ' paths: ' + describeEdge(e, ix) + sources(e)); }); }
    L.push('', '## Identities and resources');
    analysis.nodes.forEach(function (n) {
      var bits = [n.kind + (n.type ? ' (' + n.type + ')' : '')]; if (n.realm) bits.push('in ' + ix.name(n.realm)); if (n.crown) bits.push('CROWN'); if (n.removed) bits.push('REMOVED');
      if (n.federatedBy.length) bits.push('signs in through ' + n.federatedBy.map(ix.name).join(', ')); if (n.provisionedBy.length) bits.push('provisioned by ' + n.provisionedBy.map(ix.name).join(', '));
      L.push('- ' + n.name + ' <' + n.id + '>: ' + bits.join('; ') + sources(n));
      n.attributes.forEach(function (a) {
        if (a.name === 'exists') return;
        L.push('    ' + a.name + ' = ' + a.value + ' [' + (a.status === 'conflict' ? 'DISPUTED; ' : a.status === 'adjudicated' ? 'decided by ' + a.author + '; ' : '') + a.claims.map(function (c) { return c.feed + ' says ' + c.value + ', ' + days(c.ageSeconds) + ' old' + (c.stale ? ', STALE' : ''); }).join('; ') + ']');
      });
    });
    L.push('', '## Access edges');
    analysis.edges.forEach(function (e) {
      if (e.kind === 'contains' || e.kind === 'owns') return;
      var extra = [];
      if (e.permissions.length || e.sets.length) extra.push(e.scheme + ': ' + e.sets.concat(e.permissions).join(', '));
      if (e.hazards.length) extra.push('hazards: ' + hazards(e.hazards)); if (e.unmapped.length) extra.push('unmapped: ' + e.unmapped.join(', '));
      if (e.assignment !== 'standing') extra.push(e.assignment); if (e.usage !== 'unobserved') extra.push('usage ' + e.usage);
      L.push('- ' + describeEdge(e, ix) + (extra.length ? ' {' + extra.join('; ') + '}' : '') + sources(e) + ' <' + e.id + '>');
    });
    return L.join('\n') + '\n';
  }

  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v === undefined || v === null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n') + '\n'; }
  /* Findings as CSV, schema whoamami-findings/1. */
  function findingsCsv(analysis, meta) {
    var ix = index(analysis), rows = [['schema', 'dataset', 'as_of', 'engine', 'finding', 'severity', 'principle', 'kind', 'subject', 'subject_name', 'statement', 'path', 'edges', 'sources']];
    analysis.findings.forEach(function (f) {
      var src = [];
      f.edges.concat(f.path.map(function (s) { return s.edge; })).forEach(function (id) { var e = ix.edge(id); if (e) e.sources.forEach(function (x) { if (src.indexOf(x) < 0) src.push(x); }); });
      rows.push(['whoamami-findings/1', (meta && meta.id) || '', analysis.asOf, analysis.version, f.id, f.severity, f.principle, f.kind, f.subject, ix.name(f.subject), sentence(f, ix), f.path.map(function (s) { return s.node; }).join(' > '), f.edges.concat(f.path.map(function (s) { return s.edge; })).join(' '), src.join(' ')]);
    });
    return csv(rows);
  }
  return { PRINCIPLE: PRINCIPLE, KIND: KIND, HAZARD: HAZARD, index: index, sentence: sentence, describeEdge: describeEdge, forModel: forModel, findingsCsv: findingsCsv, hazards: hazards, days: days };
});
