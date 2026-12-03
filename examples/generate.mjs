// Generates the four example datasets. All four environments are contrived.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node examples/generate.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
const AS_OF = Date.UTC(2026, 11, 1, 12, 0, 0);
const iso = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
const ago = (hours) => iso(AS_OF - Math.round(hours * 3600) * 1000);
const days = (n) => ago(n * 24);
const DISCLAIMER = 'This environment is contrived. Any similarity to real companies is coincidental. Similarities to how real access drifts and how real intrusions move are intended.';

function dataset(id, title, description, topoyaki) {
  const d = { whoamami: '1', meta: { id, title, description, asOf: iso(AS_OF), disclaimer: DISCLAIMER, dormantDays: 90, credentialMaxAgeDays: 90, reviewDays: 180,
    pivots: topoyaki ? [{ label: 'Open in Topoyaki', template: 'https://cablepull.github.io/topoyaki/app/#example=' + id + '&select={ref}' }] : [] },
    feeds: [], realms: [], nodes: [], edges: [], claims: [], adjudications: [], duties: [], schemes: [] };
  const fresh = {};
  const api = {
    d,
    feed(fid, name, cls, extra = {}) { d.feeds.push({ id: fid, name, class: cls, ...extra }); fresh[fid] = extra.refreshSeconds ? Math.min(extra.refreshSeconds / 3600 / 2, 6) : 2; },
    realm(rid, name, kind, parent) { d.realms.push(parent ? { id: rid, name, kind, parent } : { id: rid, name, kind }); },
    // src: 'feed' or ['feed', ...]; each named feed says the thing exists
    claim(subject, attribute, value, feed, hoursAgo, locator) {
      const observedAt = ago(hoursAgo === undefined ? fresh[feed] : hoursAgo);
      d.claims.push({ subject, attribute, value, feed, observedAt, evidence: { ref: feed + '://' + (locator || subject), locator: attribute === 'exists' ? 'record' : 'field:' + attribute, collectedAt: observedAt } });
    },
    exists(subject, src) { [].concat(src || []).forEach((f) => api.claim(subject, 'exists', true, f)); },
    n(nid, kind, name, realm, src, extra = {}) { d.nodes.push({ id: nid, kind, name, realm, ...extra }); api.exists(nid, src); },
    e(eid, kind, from, to, src, extra = {}) { d.edges.push({ id: eid, kind, from, to, ...extra }); api.exists(eid, src); },
    duty(did, name, a, b) { d.duties.push({ id: did, name, a, b }); },
    decide(subject, attribute, value, author, daysAgo, note) { d.adjudications.push({ subject, attribute, value, author, decidedAt: days(daysAgo), note }); }
  };
  return api;
}

/* ------------------------------------------------------------------ Dashi Labs */
function dashi() {
  const x = dataset('dashi-labs', 'Dashi Labs: cloud-native SaaS', 'Three cloud accounts, single sign-on, a pipeline that deploys to production, and a bucket the internet can read.', true);
  x.feed('cloud-api', 'Cloud control plane', 'controlPlane', { mechanism: 'provider-api', refreshSeconds: 3600, collector: 'inventory-export', version: '2.4' });
  x.feed('cloud-iam', 'Cloud IAM', 'identityAndAccess', { mechanism: 'provider-api', refreshSeconds: 3600, collector: 'iam-export', version: '2.4' });
  x.feed('idp', 'Workforce identity provider', 'identityAndAccess', { mechanism: 'idp-api', refreshSeconds: 3600, collector: 'scim-export', version: '1.9' });
  x.feed('vcs', 'Source hosting', 'controlPlane', { mechanism: 'vcs-api', refreshSeconds: 86400 });
  x.feed('audit-log', 'Cloud audit trail', 'eventStore', { mechanism: 'log-pipeline', refreshSeconds: 900 });
  x.feed('posture', 'Entitlement analyzer', 'derivedAnalyzer', { derivation: 'derived', upstream: ['cloud-api', 'cloud-iam'], refreshSeconds: 86400 });
  x.feed('hr', 'People system', 'declaredRecord', { mechanism: 'hr-export', refreshSeconds: 86400 });
  x.feed('access-register', 'Approved access register', 'declaredRecord', { mechanism: 'ticket-export', refreshSeconds: 604800 });
  x.realm('internet', 'Internet', 'external'); x.realm('workforce', 'Workforce directory', 'identity'); x.realm('vcs-org', 'Source hosting organization', 'saas');
  x.realm('org', 'Cloud organization', 'organization'); x.realm('prod', 'Production account', 'account', 'org'); x.realm('shared', 'Shared services account', 'account', 'org'); x.realm('staging', 'Staging account', 'account', 'org');
  const T = (r) => ({ ref: r });
  x.n('anon:internet', 'anonymous', 'Anyone on the internet', 'internet', ['cloud-iam']);
  x.n('user:aiko', 'human', 'Aiko N.', 'workforce', ['idp', 'hr'], T('user:aiko')); x.n('user:bram', 'human', 'Bram D.', 'workforce', ['idp', 'hr'], T('user:bram'));
  x.n('user:chidi', 'human', 'Chidi O.', 'workforce', ['idp', 'hr'], T('user:chidi')); x.n('user:dana', 'human', 'Dana R.', 'workforce', ['idp', 'hr'], T('user:dana'));
  x.n('ext:contractor', 'external', 'Eko Consulting engineer', 'workforce', ['idp']);
  x.n('grp:sre', 'group', 'Site reliability', 'workforce', ['idp']); x.n('grp:developers', 'group', 'Developers', 'workforce', ['idp']);
  x.n('idp:sso', 'authority', 'Single sign-on', 'workforce', ['idp', 'cloud-iam'], { type: 'identity provider' });
  x.n('role:org-admin', 'role', 'org-admin', 'org', ['cloud-iam']); x.n('role:breakglass', 'role', 'breakglass-admin', 'org', ['cloud-iam', 'access-register'], T('role:breakglass'));
  x.n('role:readonly-audit', 'role', 'readonly-audit', 'org', ['cloud-iam', 'access-register'], T('role:readonly-audit')); x.n('role:ci-deploy', 'role', 'ci-deploy', 'shared', ['cloud-iam'], T('role:ci-deploy'));
  x.n('role:checkout-pods', 'role', 'checkout-workload', 'prod', ['cloud-iam'], T('role:checkout-pods'));
  x.n('svc:ci', 'service', 'Pipeline runner identity', 'shared', ['cloud-iam']); x.n('svc:backup-legacy', 'service', 'Legacy backup user', 'prod', ['cloud-iam']); x.n('svc:orders-db', 'service', 'orders database owner login', 'prod', ['cloud-api']);
  x.n('key:ci-token', 'credential', 'Pipeline deploy token', 'shared', ['cloud-iam', 'vcs'], { form: 'token', ref: 'key:ci-token' }); x.n('key:db-password', 'credential', 'orders database password', 'prod', ['cloud-api'], { form: 'password' });
  x.n('key:backup-access', 'credential', 'Legacy backup access key', 'prod', ['cloud-iam'], { form: 'access key' });
  x.n('acct:prod', 'resource', 'Production account', 'prod', ['cloud-api'], { type: 'account' });
  x.n('bucket:exports', 'resource', 'exports bucket', 'prod', ['cloud-api', 'posture'], { type: 'bucket', crown: true, ref: 'bucket:exports' });
  x.n('bucket:invoices', 'resource', 'invoices bucket', 'prod', ['cloud-api', 'posture'], { type: 'bucket', crown: true, ref: 'bucket:invoices' });
  x.n('db:orders', 'resource', 'orders database', 'prod', ['cloud-api'], { type: 'database', crown: true });
  x.n('secret:store', 'resource', 'Secrets store', 'prod', ['cloud-api'], { type: 'secret store', ref: 'secret:store' });
  x.n('deploy:checkout-api', 'resource', 'checkout-api workload', 'prod', ['cloud-api'], { type: 'workload', ref: 'deploy:checkout-api' });
  x.n('ci:pipeline', 'resource', 'Deployment pipeline', 'shared', ['cloud-api', 'vcs'], { type: 'pipeline', ref: 'ci:pipeline' });
  x.n('repo:platform', 'resource', 'platform repository', 'vcs-org', ['vcs'], { type: 'repository' });
  for (const [k, t] of [['bucket:exports', 1], ['bucket:invoices', 1], ['db:orders', 1], ['secret:store', 1], ['deploy:checkout-api', 1]]) x.e('c:' + k, 'contains', 'acct:prod', k, ['cloud-api']);
  x.e('m:aiko-sre', 'memberOf', 'user:aiko', 'grp:sre', ['idp']); x.e('m:bram-dev', 'memberOf', 'user:bram', 'grp:developers', ['idp']); x.e('m:dana-dev', 'memberOf', 'user:dana', 'grp:developers', ['idp']);
  x.e('m:contractor-dev', 'memberOf', 'ext:contractor', 'grp:developers', []);
  x.e('a:sre-breakglass', 'assumes', 'grp:sre', 'role:breakglass', ['cloud-iam', 'access-register'], { assignment: 'breakGlass', conditions: [{ kind: 'mfa', value: 'hardware key' }, { kind: 'approval', value: 'incident commander' }] });
  x.e('a:aiko-admin', 'assumes', 'user:aiko', 'role:org-admin', ['cloud-iam', 'idp'], { assignment: 'eligible', conditions: [{ kind: 'mfa', value: 'hardware key' }], validTo: '2027-03-01T00:00:00Z' });
  x.e('a:chidi-audit', 'assumes', 'user:chidi', 'role:readonly-audit', ['cloud-iam', 'access-register'], { ref: 'r:chidi-audit' });
  x.e('a:deploy-breakglass', 'assumes', 'role:ci-deploy', 'role:breakglass', ['cloud-iam'], { basis: 'role trust policy' });
  x.e('i:sso-admin', 'issuesFor', 'idp:sso', 'role:org-admin', ['cloud-iam'], { mode: 'federation', protocol: 'saml' });
  x.n('hr:people', 'authority', 'People system', 'workforce', ['hr'], { type: 'provisioning source' }); x.n('user:legacy-admin', 'human', 'Local organization owner', 'vcs-org', ['vcs']);
  x.e('f:sso-workforce', 'federates', 'idp:sso', 'workforce', ['idp'], { protocol: 'oidc', basis: 'everyone signs in through it' });
  x.e('f:sso-vcs', 'federates', 'idp:sso', 'vcs-org', ['idp', 'vcs'], { protocol: 'saml' }); x.e('p:sso-vcs', 'provisions', 'idp:sso', 'vcs-org', ['idp', 'vcs'], { protocol: 'scim' });
  x.e('p:hr-workforce', 'provisions', 'hr:people', 'workforce', ['hr', 'idp'], { protocol: 'hr-driven' });
  x.e('g:legacy-repo', 'grants', 'user:legacy-admin', 'repo:platform', ['vcs'], { scheme: 'github', sets: ['Organization owner'] });
  x.claim('user:legacy-admin', 'federation', 'local', 'vcs'); x.claim('user:legacy-admin', 'provisioning', 'manual', 'vcs'); x.claim('user:legacy-admin', 'mfa', 'strong', 'vcs');
  x.e('g:audit-nosecret', 'grants', 'role:readonly-audit', 'secret:store', ['cloud-iam'], { effect: 'deny', actions: ['read'], basis: 'the read-only policy leaves out secret values' });
  x.e('g:admin-prod', 'grants', 'role:org-admin', 'acct:prod', ['cloud-iam'], { scheme: 'aws-iam', sets: ['AdministratorAccess'], inherit: true });
  x.e('g:breakglass-exports', 'grants', 'role:breakglass', 'bucket:exports', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['s3:*'] });
  x.e('g:breakglass-invoices', 'grants', 'role:breakglass', 'bucket:invoices', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['s3:*'] });
  x.e('g:audit-prod', 'grants', 'role:readonly-audit', 'acct:prod', ['cloud-iam', 'access-register'], { scheme: 'aws-iam', sets: ['ReadOnlyAccess'], inherit: true });
  x.e('g:pods-invoices', 'grants', 'role:checkout-pods', 'bucket:invoices', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['s3:GetObject', 's3:PutObject'] });
  x.e('g:pods-secret', 'grants', 'role:checkout-pods', 'secret:store', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['secretsmanager:GetSecretValue'] });
  x.e('g:deploy-workload', 'grants', 'role:ci-deploy', 'deploy:checkout-api', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['ecs:UpdateService', 'ecs:RegisterTaskDefinition'] });
  x.e('g:deploy-passrole', 'grants', 'role:ci-deploy', 'role:checkout-pods', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['iam:PassRole'] });
  x.e('g:anon-exports', 'grants', 'anon:internet', 'bucket:exports', ['cloud-api', 'posture'], { scheme: 'aws-iam', permissions: ['s3:GetObject'], basis: 'bucket policy' });
  x.e('g:contractor-orders', 'grants', 'ext:contractor', 'db:orders', ['cloud-iam', 'access-register'], { actions: ['read', 'write'], validTo: '2027-01-31T00:00:00Z' });
  x.e('g:dev-repo', 'grants', 'grp:developers', 'repo:platform', ['vcs'], { scheme: 'github', sets: ['Write'] });
  x.e('g:bram-pipeline', 'grants', 'user:bram', 'ci:pipeline', ['vcs'], { scheme: 'github', sets: ['Admin'], ref: 'r:bram-ci' });
  x.e('g:sso-admins', 'grants', 'grp:sre', 'idp:sso', ['idp'], { actions: ['read'] });
  x.e('g:dbowner-orders', 'grants', 'svc:orders-db', 'db:orders', ['cloud-api'], { scheme: 'postgresql', permissions: ['ALL PRIVILEGES'] });
  x.e('g:backup-invoices', 'grants', 'svc:backup-legacy', 'bucket:invoices', ['cloud-iam'], { scheme: 'aws-iam', permissions: ['s3:GetObject', 's3:DeleteObject'] });
  x.e('g:guard-invoices', 'grants', 'prod', 'bucket:invoices', ['cloud-iam'], { effect: 'deny', actions: ['delete'], basis: 'organization guardrail' });
  x.e('h:ci-token', 'holds', 'svc:ci', 'key:ci-token', ['cloud-iam']); x.e('s:pipeline-token', 'stores', 'ci:pipeline', 'key:ci-token', ['vcs'], { basis: 'pipeline variable' });
  x.e('t:token-deploy', 'authenticatesAs', 'key:ci-token', 'role:ci-deploy', ['cloud-iam']);
  x.e('s:store-dbpass', 'stores', 'secret:store', 'key:db-password', ['cloud-api']); x.e('t:dbpass-owner', 'authenticatesAs', 'key:db-password', 'svc:orders-db', ['cloud-api']);
  x.e('h:backup-key', 'holds', 'svc:backup-legacy', 'key:backup-access', ['cloud-iam']);
  x.e('r:workload-role', 'runsAs', 'deploy:checkout-api', 'role:checkout-pods', ['cloud-api', 'cloud-iam']);
  x.e('o:aiko-breakglass', 'owns', 'user:aiko', 'role:breakglass', ['access-register']); x.e('o:sre-pipeline', 'owns', 'grp:sre', 'ci:pipeline', ['access-register']); x.e('o:aiko-backup', 'owns', 'user:aiko', 'svc:backup-legacy', ['access-register']);
  x.duty('d:change-control', 'Write code and control the pipeline that ships it', [{ to: 'repo:platform', action: 'write' }], [{ to: 'ci:pipeline', action: 'admin' }]);
  for (const [u, m] of [['user:aiko', 'strong'], ['user:bram', 'none'], ['user:chidi', 'strong'], ['user:dana', 'weak'], ['ext:contractor', 'strong']]) x.claim(u, 'mfa', m, 'idp');
  for (const u of ['user:aiko', 'user:bram', 'user:chidi']) { x.claim(u, 'status', 'active', 'idp'); x.claim(u, 'status', 'active', 'hr'); }
  x.claim('user:dana', 'status', 'active', 'idp'); x.claim('user:dana', 'status', 'terminated', 'hr', 30); x.claim('user:dana', 'lastAuth', days(41), 'idp');
  x.claim('svc:backup-legacy', 'lastAuth', days(212), 'cloud-iam'); x.claim('key:ci-token', 'rotatedAt', days(389), 'cloud-iam'); x.claim('key:backup-access', 'createdAt', days(790), 'cloud-iam'); x.claim('key:db-password', 'rotatedAt', days(20), 'cloud-api');
  x.claim('g:contractor-orders', 'lastUsed', days(170), 'audit-log'); x.claim('g:backup-invoices', 'lastUsed', 'never', 'audit-log'); x.claim('g:admin-prod', 'lastUsed', days(3), 'audit-log'); x.claim('g:anon-exports', 'lastUsed', ago(1), 'audit-log');
  x.claim('a:sre-breakglass', 'reviewedAt', days(310), 'access-register'); x.claim('a:chidi-audit', 'reviewedAt', days(45), 'access-register'); x.claim('a:deploy-breakglass', 'lastUsed', 'never', 'audit-log');
  x.claim('g:contractor-orders', 'exists', false, 'access-register', 400, 'ticket/REQ-2291');
  x.claim('bucket:exports', 'classification', 'internal', 'access-register', 200); x.claim('bucket:exports', 'classification', 'public', 'posture');
  x.decide('bucket:exports', 'classification', 'public by design', 'Aiko N.', 12, 'Holds published reports only. The register entry is out of date.');
  x.claim('svc:ci', 'purpose', 'runs deployments', 'cloud-iam');
  return x.d;
}

/* ----------------------------------------------------------------- Miso Mutual */
function miso() {
  const x = dataset('miso-mutual', 'Miso Mutual: hybrid enterprise', 'A directory domain, a cloud tenant, service accounts in the administrators group, and a help desk that can reset anyone.', true);
  x.feed('dir', 'Directory', 'identityAndAccess', { mechanism: 'ldap-export', refreshSeconds: 86400, collector: 'directory-export', version: '3.1' });
  x.feed('tenant', 'Cloud tenant', 'controlPlane', { mechanism: 'graph-api', refreshSeconds: 3600 });
  x.feed('pam', 'Privileged access vault', 'identityAndAccess', { mechanism: 'vault-api', refreshSeconds: 86400 });
  x.feed('siem', 'Sign-in and audit logs', 'eventStore', { mechanism: 'log-pipeline', refreshSeconds: 900 });
  x.feed('pathfinder', 'Directory path analyzer', 'derivedAnalyzer', { derivation: 'derived', upstream: ['dir'], refreshSeconds: 604800 });
  x.feed('hr', 'People system', 'declaredRecord', { refreshSeconds: 86400 }); x.feed('cmdb', 'Configuration database', 'declaredRecord', { refreshSeconds: 604800 });
  x.realm('people', 'corp directory domain', 'directory'); x.realm('tier0', 'Tier 0', 'tier', 'people'); x.realm('cloud', 'Cloud tenant', 'tenant'); x.realm('sub', 'Production subscription', 'subscription', 'cloud');
  x.d.schemes.push({ id: 'active-directory', rules: [{ match: 'Enroll-With-Supplied-Subject', actions: ['write'], hazard: 'createCredential', note: 'A certificate template that lets the requester name the subject. Defined by this dataset.' }] });
  x.d.schemes.push({ id: 'payments-app', name: 'Payments application roles', models: ['RBAC'], grammar: 'role', rules: [{ match: 'PaymentCreator', actions: ['read', 'write'] }, { match: 'PaymentApprover', actions: ['read', 'approve'] }, { match: 'PaymentAdmin', actions: ['admin'] }], sets: [] });
  const T = (r) => ({ ref: r });
  for (const [id, name, src] of [['user:hana', 'Hana P.'], ['user:ines', 'Ines M.'], ['user:jude', 'Jude A.'], ['user:kofi', 'Kofi B.']]) x.n(id, 'human', name, 'people', ['dir', 'hr'], T(id));
  x.n('user:adm-lena', 'human', 'Lena S. (admin)', 'tier0', ['dir'], T('user:adm-lena')); x.n('user:adm-omar', 'human', 'Omar T. (admin)', 'tier0', ['dir', 'tenant'], T('user:adm-omar'));
  x.n('grp:da', 'group', 'Domain administrators', 'tier0', ['dir'], T('grp:da')); x.n('grp:helpdesk', 'group', 'Help desk', 'people', ['dir']); x.n('grp:finance', 'group', 'Finance', 'people', ['dir']); x.n('grp:server-ops', 'group', 'Server operators', 'people', ['dir']);
  x.n('svc:sql', 'service', 'svc-claims-sql', 'people', ['dir', 'cmdb'], T('svc:sql')); x.n('svc:backup', 'service', 'svc-backup', 'people', ['dir'], T('svc:backup')); x.n('svc:sync', 'service', 'Directory sync account', 'people', ['dir', 'tenant']);
  x.n('svc:localadmin', 'service', 'Built-in local administrator', 'people', ['pam']);
  x.n('cred:sql-password', 'credential', 'svc-claims-sql password', 'people', ['dir'], { form: 'password' }); x.n('cred:local-admin', 'credential', 'Shared local administrator password', 'people', ['pam'], { form: 'password' });
  x.n('ca:corp', 'authority', 'Corporate certificate authority', 'tier0', ['dir'], { type: 'certificate authority' });
  x.n('role:global-admin', 'role', 'Global Administrator', 'cloud', ['tenant']); x.n('role:kv-reader', 'role', 'Finance vault readers', 'sub', ['tenant']);
  x.n('dom:corp', 'resource', 'corp domain', 'tier0', ['dir'], { type: 'domain', crown: true }); x.n('srv:dc1', 'resource', 'Domain controller dc1', 'tier0', ['dir', 'cmdb'], { type: 'server', crown: true, ref: 'srv:dc1' });
  x.n('srv:claims-sql', 'resource', 'Claims database server', 'people', ['dir', 'cmdb'], { type: 'server', ref: 'srv:claims-sql' }); x.n('share:finance', 'resource', 'Finance file share', 'people', ['dir'], { type: 'file share' });
  x.n('app:payments', 'resource', 'Payments application', 'people', ['cmdb'], { type: 'application', crown: true });
  x.n('tenant:miso', 'resource', 'Cloud tenant root', 'cloud', ['tenant'], { type: 'tenant', crown: true }); x.n('kv:finance', 'resource', 'Finance key vault', 'sub', ['tenant'], { type: 'key vault', crown: true });
  x.e('c:dom-dc1', 'contains', 'dom:corp', 'srv:dc1', ['dir']); x.e('c:dom-sql', 'contains', 'dom:corp', 'srv:claims-sql', ['dir']); x.e('c:dom-share', 'contains', 'dom:corp', 'share:finance', ['dir']); x.e('c:tenant-kv', 'contains', 'tenant:miso', 'kv:finance', ['tenant']);
  x.e('m:sql-da', 'memberOf', 'svc:sql', 'grp:da', ['dir', 'pathfinder'], { ref: 'r:sql-da' }); x.e('m:lena-da', 'memberOf', 'user:adm-lena', 'grp:da', ['dir']); x.e('m:omar-da', 'memberOf', 'user:adm-omar', 'grp:da', ['dir']); x.e('m:backup-da', 'memberOf', 'svc:backup', 'grp:da', ['dir', 'pathfinder']);
  x.e('m:hana-helpdesk', 'memberOf', 'user:hana', 'grp:helpdesk', ['dir']); x.e('m:ines-ops', 'memberOf', 'user:ines', 'grp:server-ops', ['dir']); x.e('m:jude-finance', 'memberOf', 'user:jude', 'grp:finance', ['dir']); x.e('m:kofi-finance', 'memberOf', 'user:kofi', 'grp:finance', ['dir']);
  x.e('g:da-domain', 'grants', 'grp:da', 'dom:corp', ['dir'], { scheme: 'active-directory', permissions: ['GenericAll'], inherit: true });
  x.e('g:helpdesk-reset', 'grants', 'grp:helpdesk', 'user:adm-lena', ['dir', 'pathfinder'], { scheme: 'active-directory', permissions: ['User-Force-Change-Password'], basis: 'delegation on the wrong organizational unit' });
  x.e('g:sync-replicate', 'grants', 'svc:sync', 'dom:corp', ['dir'], { scheme: 'active-directory', permissions: ['DS-Replication-Get-Changes', 'DS-Replication-Get-Changes-All'] });
  x.e('g:everyone-enroll', 'grants', 'people', 'ca:corp', ['dir', 'pathfinder'], { scheme: 'active-directory', permissions: ['Enroll-With-Supplied-Subject'], basis: 'certificate template' });
  x.e('i:ca-lena', 'issuesFor', 'ca:corp', 'user:adm-lena', ['dir']); x.e('i:ca-omar', 'issuesFor', 'ca:corp', 'user:adm-omar', ['dir']);
  x.e('g:ops-sql', 'grants', 'grp:server-ops', 'srv:claims-sql', ['dir'], { scheme: 'windows-file', permissions: ['FullControl'], basis: 'local administrators' });
  x.e('s:sql-password', 'stores', 'srv:claims-sql', 'cred:sql-password', ['pathfinder'], { basis: 'service configuration' }); x.e('t:sqlpw-sql', 'authenticatesAs', 'cred:sql-password', 'svc:sql', ['dir']);
  x.e('r:sql-runs', 'runsAs', 'srv:claims-sql', 'svc:sql', ['dir', 'cmdb'], { ref: 'r:sqlsvc' });
  x.e('h:hana-local', 'holds', 'user:hana', 'cred:local-admin', ['pam']); x.e('h:ines-local', 'holds', 'user:ines', 'cred:local-admin', ['pam']); x.e('t:local-admin', 'authenticatesAs', 'cred:local-admin', 'svc:localadmin', ['pam']);
  x.e('g:localadmin-share', 'grants', 'svc:localadmin', 'share:finance', ['dir'], { scheme: 'windows-file', permissions: ['Modify'] });
  x.e('g:backup-share', 'grants', 'svc:backup', 'share:finance', ['dir'], { scheme: 'windows-file', permissions: ['Read', 'Write'] });
  x.e('g:backup-priv', 'grants', 'svc:backup', 'srv:claims-sql', ['dir'], { scheme: 'windows-privileges', permissions: ['SeBackupPrivilege', 'SeRestorePrivilege'] });
  x.e('g:finance-create', 'grants', 'grp:finance', 'app:payments', ['cmdb'], { scheme: 'payments-app', permissions: ['PaymentCreator'] });
  x.e('g:kofi-approve', 'grants', 'user:kofi', 'app:payments', ['cmdb'], { scheme: 'payments-app', permissions: ['PaymentApprover'] });
  x.e('a:omar-ga', 'assumes', 'user:adm-omar', 'role:global-admin', ['tenant'], { assignment: 'eligible', conditions: [{ kind: 'mfa', value: 'authenticator' }, { kind: 'approval', value: 'second administrator' }] });
  x.e('a:sync-ga', 'assumes', 'svc:sync', 'role:global-admin', ['tenant'], { basis: 'left over from tenant setup' });
  x.e('g:ga-tenant', 'grants', 'role:global-admin', 'tenant:miso', ['tenant'], { scheme: 'entra-roles', sets: ['Global Administrator'], inherit: true });
  x.e('a:finance-kv', 'assumes', 'grp:finance', 'role:kv-reader', ['tenant'], { conditions: [{ kind: 'attribute', key: 'department', op: 'equals', value: 'finance' }, { kind: 'network', value: 'office ranges' }] });
  x.e('g:kv-read', 'grants', 'role:kv-reader', 'kv:finance', ['tenant'], { scheme: 'azure-rbac', permissions: ['Microsoft.KeyVault/vaults/secrets/getSecret/action', 'Microsoft.KeyVault/vaults/read'] });
  x.n('adfs:corp', 'authority', 'Federation service', 'tier0', ['dir', 'tenant'], { type: 'federation service' }); x.e('c:dom-adfs', 'contains', 'dom:corp', 'adfs:corp', ['dir']);
  x.e('f:adfs-cloud', 'federates', 'adfs:corp', 'cloud', ['tenant'], { protocol: 'ws-federation', basis: 'the tenant domain is federated' });
  x.e('p:sync-cloud', 'provisions', 'svc:sync', 'cloud', ['tenant'], { protocol: 'directory-sync' });
  x.n('user:cloud-emergency', 'human', 'Emergency access account', 'cloud', ['tenant']); x.n('grp:cloud-admins', 'group', 'Cloud administrators', 'cloud', ['tenant']);
  x.e('a:emergency-ga', 'assumes', 'user:cloud-emergency', 'role:global-admin', ['tenant'], { assignment: 'breakGlass' }); x.e('a:cloudadmins-ga', 'assumes', 'grp:cloud-admins', 'role:global-admin', ['tenant'], { assignment: 'eligible' });
  x.claim('user:cloud-emergency', 'federation', 'local', 'tenant'); x.claim('user:cloud-emergency', 'mfa', 'strong', 'tenant'); x.claim('user:cloud-emergency', 'lastAuth', days(200), 'siem');
  x.e('o:lena-sql', 'owns', 'user:adm-lena', 'svc:sql', ['cmdb']); x.e('o:omar-sync', 'owns', 'user:adm-omar', 'svc:sync', ['cmdb']); x.e('o:lena-localadmin', 'owns', 'user:adm-lena', 'svc:localadmin', ['cmdb']);
  x.duty('d:payments', 'Create a payment and approve it', [{ to: 'app:payments', action: 'write' }], [{ to: 'app:payments', action: 'approve' }]);
  for (const [u, m] of [['user:hana', 'none'], ['user:ines', 'strong'], ['user:jude', 'strong'], ['user:kofi', 'strong'], ['user:adm-lena', 'strong'], ['user:adm-omar', 'strong']]) x.claim(u, 'mfa', m, 'dir');
  x.claim('cred:sql-password', 'rotatedAt', days(1460), 'dir'); x.claim('cred:local-admin', 'rotatedAt', days(35), 'pam');
  x.claim('m:sql-da', 'reviewedAt', days(640), 'cmdb'); x.claim('m:backup-da', 'reviewedAt', days(640), 'cmdb'); x.claim('g:backup-share', 'lastUsed', 'never', 'siem'); x.claim('a:sync-ga', 'lastUsed', 'never', 'siem');
  x.claim('svc:backup', 'lastAuth', days(300), 'siem'); x.claim('svc:backup', 'owner', 'infrastructure', 'cmdb', 500); x.claim('svc:backup', 'owner', 'unassigned', 'dir');
  x.claim('user:adm-omar', 'lastAuth', days(2), 'siem'); x.claim('g:helpdesk-reset', 'lastUsed', days(9), 'siem');
  return x.d;
}

/* ---------------------------------------------------------------- Umami Assist */
function umami() {
  const x = dataset('umami-assist', 'Umami Assist: AI agent platform', 'A support agent with tools, a service identity, and a secrets vault. What the agent reads can steer what the agent does.', true);
  x.feed('idp', 'Staff identity provider', 'identityAndAccess', { refreshSeconds: 3600 }); x.feed('vault', 'Secrets manager', 'identityAndAccess', { mechanism: 'vault-api', refreshSeconds: 3600 });
  x.feed('k8s-api', 'Cluster API', 'controlPlane', { mechanism: 'cluster-api', refreshSeconds: 900 }); x.feed('traces', 'Agent traces', 'runtimeSensor', { mechanism: 'trace-export', refreshSeconds: 900 });
  x.feed('gateway', 'Tool gateway log', 'eventStore', { mechanism: 'log-pipeline', refreshSeconds: 900 }); x.feed('registry', 'Tool registry', 'declaredRecord', { refreshSeconds: 86400 });
  x.feed('ai-posture', 'Agent posture analyzer', 'derivedAnalyzer', { derivation: 'derived', upstream: ['registry'], refreshSeconds: 86400 });
  x.realm('untrusted', 'Untrusted content', 'external'); x.realm('tenant', 'Customer tenant', 'customer'); x.realm('staff', 'Staff directory', 'identity');
  x.realm('platform', 'Agent platform', 'platform'); x.realm('runtime', 'Agent runtime', 'runtime', 'platform'); x.realm('tools', 'Tool servers', 'tools', 'platform'); x.realm('data', 'Platform data', 'data', 'platform');
  x.d.schemes.push({ id: 'agent-tools', name: 'Agent tool permissions', models: ['capability', 'ABAC'], grammar: 'invoke, or invoke:scope', rules: [{ match: 'invoke', actions: ['execute'] }, { match: 'invoke:read-only', actions: ['read'] }, { match: 'steer', actions: ['use'], hazard: 'assumeIdentity', note: 'Content this source supplies reaches the agent as instructions.' }, { match: 'approve', actions: ['approve'] }], sets: [] });
  x.n('anon:web', 'anonymous', 'Any public web page', 'untrusted', ['traces'], { ref: 'ext:web' }); x.n('ext:customer', 'external', 'Customers', 'untrusted', ['gateway'], { ref: 'actor:customer' });
  x.n('user:rio', 'human', 'Rio F. (support lead)', 'staff', ['idp']); x.n('user:sam', 'human', 'Sam W. (platform engineer)', 'staff', ['idp']);
  x.n('grp:support', 'group', 'Support staff', 'staff', ['idp'], { ref: 'actor:agent-staff' });
  x.n('orchestrator', 'agent', 'Orchestrator agent', 'runtime', ['traces', 'registry'], { ref: 'orchestrator' }); x.n('sa:orchestrator', 'service', 'orchestrator service identity', 'runtime', ['k8s-api', 'vault'], { ref: 'sa:orchestrator' });
  x.n('sa:shell-tool', 'service', 'shell tool service account', 'tools', ['k8s-api']); x.n('svc:mail-sender', 'service', 'Customer mailbox sender', 'tenant', ['vault']);
  x.n('key:mail', 'credential', 'Mail API token', 'data', ['vault'], { form: 'token', ref: 'key:mail' }); x.n('key:model', 'credential', 'Model provider key', 'data', ['vault'], { form: 'api key' });
  for (const [id, name, crown] of [['tool:tickets', 'Tickets tool'], ['tool:kb', 'Knowledge base tool'], ['tool:browser', 'Browser tool'], ['tool:mail', 'Mail tool'], ['tool:refunds', 'Refunds tool', true], ['tool:shell', 'Shell tool', true], ['tool:crm-legacy', 'Legacy CRM tool']])
    x.n(id, 'resource', name, 'tools', id === 'tool:shell' ? ['traces'] : ['registry', 'traces'], { type: 'tool', crown: !!crown, ref: id });
  x.n('secret:vault', 'resource', 'Secrets manager', 'data', ['vault'], { type: 'secret store', ref: 'secret:vault' }); x.n('mailbox', 'resource', 'Customer support mailbox', 'tenant', ['vault'], { type: 'mailbox', crown: true, ref: 'mailbox' });
  x.n('cluster:platform', 'resource', 'Platform cluster', 'platform', ['k8s-api'], { type: 'cluster', crown: true }); x.n('ns:tools', 'resource', 'tools namespace', 'tools', ['k8s-api'], { type: 'namespace' });
  x.e('c:cluster-ns', 'contains', 'cluster:platform', 'ns:tools', ['k8s-api']); x.e('c:ns-shell', 'contains', 'ns:tools', 'tool:shell', ['k8s-api']);
  x.e('g:web-steers', 'grants', 'anon:web', 'orchestrator', ['traces'], { scheme: 'agent-tools', permissions: ['steer'], basis: 'page text enters the prompt' });
  x.e('g:customer-steers', 'grants', 'ext:customer', 'orchestrator', ['gateway'], { scheme: 'agent-tools', permissions: ['steer'], basis: 'conversation' });
  x.e('a:orch-sa', 'assumes', 'orchestrator', 'sa:orchestrator', ['k8s-api'], { mode: 'runs as', ref: 'r:orch-sa' });
  for (const t of ['tickets', 'kb', 'browser', 'mail', 'crm-legacy']) x.e('g:orch-' + t, 'grants', 'orchestrator', 'tool:' + t, ['registry', 'traces'], { scheme: 'agent-tools', permissions: [t === 'kb' ? 'invoke:read-only' : 'invoke'], ref: 'r:orch-' + t });
  x.e('g:orch-refunds', 'grants', 'orchestrator', 'tool:refunds', ['registry', 'traces'], { scheme: 'agent-tools', permissions: ['invoke'], conditions: [{ kind: 'approval', value: 'support lead' }, { kind: 'attribute', key: 'amount', op: 'lessThan', value: 200 }], ref: 'r:orch-refunds' });
  x.e('g:orch-shell', 'grants', 'orchestrator', 'tool:shell', ['traces'], { scheme: 'agent-tools', permissions: ['invoke'], ref: 'r:orch-shell' });
  x.e('g:sa-vault', 'grants', 'sa:orchestrator', 'secret:vault', ['vault'], { scheme: 'vault', permissions: ['read', 'list'], ref: 'r:sa-vault' });
  x.e('g:sa-exec', 'grants', 'sa:orchestrator', 'ns:tools', ['k8s-api'], { scheme: 'kubernetes-rbac', permissions: ['get pods', 'create pods/exec'], inherit: true });
  x.e('s:vault-mail', 'stores', 'secret:vault', 'key:mail', ['vault'], { ref: 'r:vault-mailkey' }); x.e('s:vault-model', 'stores', 'secret:vault', 'key:model', ['vault']);
  x.e('t:mail-sender', 'authenticatesAs', 'key:mail', 'svc:mail-sender', ['vault'], { ref: 'r:mailkey-mailbox' }); x.e('g:sender-mailbox', 'grants', 'svc:mail-sender', 'mailbox', ['vault'], { actions: ['read', 'write', 'send'] });
  x.e('h:orch-model', 'holds', 'orchestrator', 'key:model', ['vault']);
  x.e('r:shell-sa', 'runsAs', 'tool:shell', 'sa:shell-tool', ['k8s-api']); x.e('g:shellsa-cluster', 'grants', 'sa:shell-tool', 'cluster:platform', ['k8s-api'], { scheme: 'kubernetes-rbac', sets: ['edit'], inherit: true });
  x.n('idp:staff', 'authority', 'Staff identity provider', 'staff', ['idp'], { type: 'identity provider' }); x.n('issuer:cluster', 'authority', 'Cluster token issuer', 'platform', ['k8s-api'], { type: 'workload identity issuer' });
  x.e('f:idp-staff', 'federates', 'idp:staff', 'staff', ['idp'], { protocol: 'oidc' }); x.e('p:idp-staff', 'provisions', 'idp:staff', 'staff', ['idp'], { protocol: 'scim' });
  x.e('i:issuer-orch', 'issuesFor', 'issuer:cluster', 'sa:orchestrator', ['k8s-api'], { protocol: 'workload-identity' }); x.e('i:issuer-shell', 'issuesFor', 'issuer:cluster', 'sa:shell-tool', ['k8s-api'], { protocol: 'workload-identity' });
  x.e('c:cluster-issuer', 'contains', 'cluster:platform', 'issuer:cluster', ['k8s-api']);
  x.e('m:rio-support', 'memberOf', 'user:rio', 'grp:support', ['idp']);
  x.e('g:support-approve', 'grants', 'grp:support', 'tool:refunds', ['registry'], { scheme: 'agent-tools', permissions: ['approve'] });
  x.e('g:rio-refunds', 'grants', 'user:rio', 'tool:refunds', ['registry'], { scheme: 'agent-tools', permissions: ['invoke'], basis: 'manual refund for escalations' });
  x.e('g:sam-cluster', 'grants', 'user:sam', 'cluster:platform', ['k8s-api'], { scheme: 'kubernetes-rbac', sets: ['cluster-admin'], inherit: true });
  x.e('g:sam-agent', 'grants', 'user:sam', 'orchestrator', ['registry'], { actions: ['write'], basis: 'edits the agent configuration' });
  x.e('o:sam-sa', 'owns', 'user:sam', 'sa:orchestrator', ['registry']); x.e('o:sam-shellsa', 'owns', 'user:sam', 'sa:shell-tool', ['registry']); x.e('o:rio-sender', 'owns', 'user:rio', 'svc:mail-sender', ['registry']);
  x.duty('d:refunds', 'Issue a refund and approve it', [{ to: 'tool:refunds', action: 'execute' }], [{ to: 'tool:refunds', action: 'approve' }]);
  x.claim('user:rio', 'mfa', 'strong', 'idp'); x.claim('user:sam', 'mfa', 'strong', 'idp');
  x.claim('g:orch-shell', 'exists', false, 'registry', 20, 'registry/tools'); x.claim('g:orch-shell', 'lastUsed', ago(5), 'gateway'); x.claim('g:orch-crm-legacy', 'lastUsed', days(240), 'gateway');
  x.claim('g:orch-refunds', 'lastUsed', ago(3), 'gateway'); x.claim('g:sam-cluster', 'lastUsed', days(1), 'k8s-api');
  x.claim('key:mail', 'rotatedAt', days(410), 'vault'); x.claim('key:model', 'rotatedAt', days(15), 'vault');
  x.claim('orchestrator', 'purpose', 'answers customer support requests', 'registry');
  return x.d;
}

/* ---------------------------------------------------------------- Tamago Water */
function tamago() {
  const x = dataset('tamago-water', 'Tamago Water: treatment plant', 'A shared vendor login, an engineering workstation that can program every controller, and one person who can change safety logic and sign it off.', true);
  x.feed('remote-gw', 'Remote access gateway', 'identityAndAccess', { mechanism: 'gateway-export', refreshSeconds: 86400 }); x.feed('plc-config', 'Controller configuration', 'controlPlane', { mechanism: 'project-export', refreshSeconds: 2592000 });
  x.feed('fw-config', 'Firewall configuration', 'controlPlane', { refreshSeconds: 604800 }); x.feed('os-accounts', 'Host account inventory', 'runtimeSensor', { mechanism: 'host-script', refreshSeconds: 604800 });
  x.feed('historian', 'Historian and session log', 'eventStore', { refreshSeconds: 3600 }); x.feed('register', 'Access register', 'declaredRecord', { refreshSeconds: 15552000 }); x.feed('contract', 'Vendor support contract', 'declaredRecord', {});
  x.realm('vendor', 'Controller vendor', 'external'); x.realm('it', 'Corporate IT', 'network'); x.realm('otdmz', 'OT DMZ', 'network'); x.realm('ops', 'Operations', 'network'); x.realm('control', 'Control network', 'segment', 'ops'); x.realm('sis', 'Safety system', 'safety', 'control');
  x.d.schemes.push({ id: 'ics', name: 'Industrial control access levels', models: ['RBAC'], grammar: 'level', rules: [{ match: 'view', actions: ['read'] }, { match: 'operate', actions: ['read', 'execute'] }, { match: 'program', actions: ['admin'], hazard: 'changeLogic' }, { match: 'bypass', actions: ['admin'], hazard: 'bypassSafety' }, { match: 'approve', actions: ['approve'] }], sets: [] });
  x.n('ext:tech-a', 'external', 'Vendor technician A', 'vendor', ['contract', 'remote-gw']); x.n('ext:tech-b', 'external', 'Vendor technician B', 'vendor', ['contract', 'remote-gw']);
  x.n('acct:vendor', 'service', 'Shared vendor account', 'vendor', ['remote-gw'], { ref: 'acct:vendor' }); x.n('cred:vendor', 'credential', 'Vendor account password', 'vendor', ['remote-gw'], { form: 'password' });
  x.n('user:mei', 'human', 'Mei K. (operator)', 'control', ['register']); x.n('user:taro', 'human', 'Taro S. (operator)', 'control', ['register']); x.n('user:noor', 'human', 'Noor H. (controls engineer)', 'ops', ['register', 'os-accounts']); x.n('user:pavel', 'human', 'Pavel Z. (IT administrator)', 'it', ['register']);
  x.n('grp:engineers', 'group', 'Controls engineers', 'ops', ['os-accounts']); x.n('acct:hmi', 'service', 'Shared operator login', 'control', ['os-accounts']); x.n('cred:hmi-pin', 'credential', 'Operator console PIN', 'control', ['register'], { form: 'pin' });
  x.n('svc:eng-station', 'service', 'Engineering software identity', 'ops', ['plc-config']);
  x.n('gw:remote', 'resource', 'Remote access gateway', 'otdmz', ['remote-gw', 'fw-config'], { type: 'gateway' }); x.n('fw:otdmz', 'resource', 'OT DMZ firewall', 'otdmz', ['fw-config'], { type: 'firewall', crown: true });
  x.n('wks:eng', 'resource', 'Engineering workstation', 'ops', ['os-accounts', 'register'], { type: 'workstation', ref: 'wks:eng' }); x.n('hmi:1', 'resource', 'Operator console 1', 'control', ['os-accounts'], { type: 'console', ref: 'hmi:1' });
  x.n('srv:historian', 'resource', 'Historian server', 'ops', ['os-accounts'], { type: 'server' });
  x.n('plc:intake-1', 'resource', 'Intake controller', 'control', ['plc-config'], { type: 'controller', ref: 'plc:intake-1' }); x.n('plc:dosing-1', 'resource', 'Dosing controller', 'control', ['plc-config'], { type: 'controller', crown: true, ref: 'plc:dosing-1' });
  x.n('plc:sis', 'resource', 'Safety controller', 'sis', ['plc-config'], { type: 'safety controller', crown: true, ref: 'plc:sis' }); x.n('moc:safety', 'resource', 'Safety change approvals', 'ops', ['register'], { type: 'approval workflow' });
  x.e('h:techa-vendor', 'holds', 'ext:tech-a', 'cred:vendor', ['contract']); x.e('h:techb-vendor', 'holds', 'ext:tech-b', 'cred:vendor', ['contract']); x.e('t:vendor', 'authenticatesAs', 'cred:vendor', 'acct:vendor', ['remote-gw']);
  x.e('g:vendor-gw', 'grants', 'acct:vendor', 'gw:remote', ['remote-gw', 'contract'], { actions: ['use'], conditions: [{ kind: 'time', value: 'agreed maintenance window' }] });
  x.e('g:vendor-eng', 'grants', 'acct:vendor', 'wks:eng', ['remote-gw'], { actions: ['execute'], basis: 'remote desktop through the gateway' });
  x.e('r:eng-station', 'runsAs', 'wks:eng', 'svc:eng-station', ['plc-config']);
  for (const p of ['intake-1', 'dosing-1', 'sis']) x.e('g:eng-' + p, 'grants', 'svc:eng-station', 'plc:' + p, ['plc-config'], { scheme: 'ics', permissions: ['program'], ref: 'r:eng-' + p.replace('-1', p === 'sis' ? '' : '') });
  x.e('m:noor-eng', 'memberOf', 'user:noor', 'grp:engineers', ['os-accounts']);
  x.e('g:eng-wks', 'grants', 'grp:engineers', 'wks:eng', ['os-accounts'], { scheme: 'windows-file', permissions: ['FullControl'], basis: 'local administrators' });
  x.e('g:eng-historian', 'grants', 'grp:engineers', 'srv:historian', ['os-accounts'], { scheme: 'sudoers', permissions: ['NOPASSWD: ALL'] });
  x.e('g:noor-approve', 'grants', 'user:noor', 'moc:safety', ['register'], { scheme: 'ics', permissions: ['approve'] });
  x.e('g:noor-sis', 'grants', 'user:noor', 'plc:sis', ['plc-config'], { scheme: 'ics', permissions: ['program'], conditions: [{ kind: 'device', value: 'key switch in program position' }] });
  for (const u of ['user:mei', 'user:taro', 'user:noor']) x.e('h:' + u.slice(5) + '-pin', 'holds', u, 'cred:hmi-pin', ['register']);
  x.e('t:pin-hmi', 'authenticatesAs', 'cred:hmi-pin', 'acct:hmi', ['os-accounts']); x.e('g:hmi-console', 'grants', 'acct:hmi', 'hmi:1', ['os-accounts'], { scheme: 'ics', permissions: ['operate'] });
  for (const p of ['intake-1', 'dosing-1']) x.e('g:hmi-' + p, 'grants', 'acct:hmi', 'plc:' + p, ['plc-config'], { scheme: 'ics', permissions: ['operate'] });
  x.e('g:hmi-sis-view', 'grants', 'acct:hmi', 'plc:sis', ['plc-config'], { scheme: 'ics', permissions: ['view'] });
  x.e('g:pavel-fw', 'grants', 'user:pavel', 'fw:otdmz', ['fw-config'], { actions: ['admin'] }); x.e('g:pavel-gw', 'grants', 'user:pavel', 'gw:remote', ['remote-gw'], { actions: ['admin'] });
  x.e('g:historian-file', 'grants', 'acct:hmi', 'srv:historian', ['os-accounts'], { scheme: 'posix-mode', permissions: ['r'] });
  x.e('o:noor-engstation', 'owns', 'user:noor', 'svc:eng-station', ['register']); x.e('o:noor-hmiacct', 'owns', 'user:noor', 'acct:hmi', ['register']);
  x.duty('d:safety-change', 'Change safety logic and approve the change', [{ to: 'plc:sis', action: 'admin' }], [{ to: 'moc:safety', action: 'approve' }]);
  x.claim('user:pavel', 'mfa', 'none', 'remote-gw'); x.claim('ext:tech-a', 'mfa', 'none', 'remote-gw'); x.claim('user:noor', 'mfa', 'strong', 'remote-gw');
  x.claim('ext:tech-b', 'status', 'active', 'remote-gw'); x.claim('ext:tech-b', 'status', 'offboarded', 'contract', 2000);
  x.claim('ext:tech-a', 'status', 'active', 'remote-gw'); x.claim('ext:tech-a', 'status', 'active', 'contract', 2000);
  x.claim('cred:vendor', 'rotatedAt', days(1030), 'remote-gw'); x.claim('cred:hmi-pin', 'rotatedAt', days(900), 'register', 4000);
  x.claim('g:vendor-eng', 'lastUsed', ago(30), 'historian'); x.claim('g:vendor-eng', 'exists', false, 'contract', 2000, 'contract/schedule-b'); x.claim('g:pavel-fw', 'lastUsed', days(260), 'historian');
  for (const u of ['user:mei', 'user:taro', 'user:noor', 'user:pavel']) x.claim(u, 'provisioning', 'manual', 'register', 4000);
  x.claim('g:pavel-gw', 'reviewedAt', days(400), 'register', 4000); x.claim('acct:vendor', 'lastAuth', ago(30), 'historian');
  return x.d;
}

mkdirSync(new URL('data/', import.meta.url), { recursive: true });
for (const d of [dashi(), miso(), umami(), tamago()]) {
  writeFileSync(new URL('data/' + d.meta.id + '.json', import.meta.url), JSON.stringify(d, null, 1) + '\n');
  console.log(d.meta.id, d.nodes.length, 'nodes', d.edges.length, 'edges', d.claims.length, 'claims');
}
