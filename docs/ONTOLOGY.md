# Ontology

The concepts Whoamami works in, how they relate, and the fixed vocabularies. The machine-readable
vocabulary is [ontology.json](ontology.json), generated from the engine at build time so it cannot
drift from the code. Every permission scheme is listed in [SCHEMES.md](SCHEMES.md), generated from
the scheme files. The diagrams are in [INTERACTIONS.md](INTERACTIONS.md).

A term is added here in the same change that introduces it.

## 1. Core concepts

| Concept | Definition | Identified by |
|---|---|---|
| **Dataset** | One JSON document describing who can reach what at one moment (`meta.asOf`). | `meta.id` |
| **Feed** | One stream of data from one tool. The unit of trust. | `id` |
| **Source class** | What kind of witness a feed is. Fixed list, below. Shared with Topoyaki. | name |
| **Realm** | A trust boundary that identities and things live in. Realms nest. | `id` |
| **Node** | A principal, a collection, a credential, an authority or a resource. | `id` |
| **Principal** | A node that acts: human, service, agent, device, external, anonymous. | `id` |
| **Actor** | Whatever a search is currently acting as: a principal, a role, or a group it has taken over. | node id |
| **Edge** | A directed link along which access flows. Twelve kinds, below. | `id` |
| **Grant** | An edge of kind `grants`: an effect, some actions, a target. | `id` |
| **Action** | What a grant allows, in Whoamami's terms: read, write, execute, delete, use, admin, or a free string. | name |
| **Permission** | What a grant allows, in the source system's own terms. Resolved to actions by a scheme. | scheme + name |
| **Scheme** | The mapping from one system's permissions to actions: ordered rules, named sets, hazards. | `id` |
| **Hazard** | A mark on a permission that opens a route to more access. | name |
| **Condition** | A requirement on an edge: MFA, network, approval, an attribute rule. Carried, not evaluated. | kind |
| **Claim** | One feed asserting one value for one attribute of one node or edge at one time. | subject, attribute, feed, time |
| **Evidence** | A pointer from a claim back to the record it came from. | `ref` |
| **Adjudication** | A person's decision on an attribute. | subject, attribute, time |
| **Duty** | Two sets of access one principal should not hold together. | `id` |
| **Reach** | What a starting node can get to, with the route to each thing. | from, mode |
| **Route** | An ordered list of steps, each an edge and the node it arrives at. | |
| **Finding** | A place where the access breaks a principle. Nineteen kinds, below. | `f1`, `f2`, … |
| **Choke point** | An edge that many escalation routes pass through. | edge id |
| **Engine** | Pure computation over a dataset. Two builds, one behaviour. | name, version |
| **View** | One way of drawing or listing the analysed dataset. | `id` |

## 2. Node kinds

| Kind | Category | Plane in Strata |
|---|---|---|
| `human`, `service`, `agent`, `device`, `external`, `anonymous` | principal | 3, top |
| `group`, `role` | collection | 2 |
| `credential`, `authority` | trust | 1 |
| `resource` | resource | 0, bottom |

## 3. Edge kinds and what following them means

| Edge | Followed when | Granted, or only attainable |
|---|---|---|
| `memberOf` | The actor counts as each of its groups, nested. | granted |
| `assumes` | The actor, or any group or realm it belongs to, may act as the target. | granted |
| `holds` → `authenticatesAs` | The actor holds a credential and so is the identity it authenticates as. | granted |
| `grants` (allow) | The actor gets the actions on the target, less denies, within limits. | granted |
| grant of `write` or `admin` on a **group** | The actor can add itself, so it acts as the group. | attainable |
| grant of `use`, `write` or `admin` on a **role or principal** | The actor can take it over. | attainable |
| grant of `read`, `use` or `admin` on a **credential** → `authenticatesAs` | The actor can use the credential. | attainable |
| grant of `read` or `admin` on a resource or authority → `stores` → `authenticatesAs` | The actor can read the stored credential and use it. | attainable |
| grant of `execute`, `write` or `admin` on a resource → `runsAs` | The actor can run code as the workload's identity. | attainable |
| grant of `write` or `admin` on an **authority** → `issuesFor`, `federates`, `provisions` | The actor controls what the authority vouches for. | attainable |
| `federates` to a realm | Controlling the source means becoming any principal in that realm. | attainable |
| `provisions` to a realm | Controlling the source means controlling every group in that realm. | attainable |
| `provisions` from a principal | A provisioning identity controls what it provisions. | attainable |
| `contains` | Carries a grant with `inherit` down the hierarchy. | |
| `owns` | Never followed. Accountability only. | |

**Entitled** reach follows the granted rows. **Attainable** reach follows all of them. The
difference between the two is what nobody decided to allow.

## 4. Effects

| Effect | From the actor, its group or its realm | From a realm the actor is outside |
|---|---|---|
| `allow` | The actions are granted. | Does not apply. |
| `deny` | The actions are removed. Removing any action also removes `admin`. | A guardrail: removed for everyone, on the listed targets inside that realm. |
| `limit` | A boundary: the actor can do nothing outside its limits, anywhere. | A guardrail: a cap on the listed targets inside that realm. |

A `deny` or `limit` that carries conditions is ignored.

## 5. Access-control models, and how each is written down

| Model | In a dataset |
|---|---|
| **RBAC**, role-based | Roles and groups are nodes. Assignment is `memberOf` or `assumes`. What the role allows is a `grants` edge from the role, often through a scheme's named set. |
| **ABAC**, attribute-based | A `grants` or `assumes` edge with `conditions` of kind `attribute`, each with `key`, `op` and `value`. The condition is carried and reported; "treat as a barrier" removes the edge from a search. |
| **PBAC**, policy-based | As RBAC plus `effect`: `deny` and `limit` grants express explicit denies, permission boundaries and organization guardrails. `basis` names the policy. |
| **ACL**, access-control list | One `grants` edge per entry, from the trustee to the object. |
| **DAC**, discretionary | `owns` records the owner. The owner's ability to change permissions is a `grants` edge with a hazard such as `managePermissions` (POSIX `owner`, Windows `WRITE_DAC`). |
| **MAC**, mandatory | Labels are claims (`classification`). The rule that enforces them is a `limit` or `deny` guardrail from the realm. |
| **ReBAC**, relationship-based | The relationship is the edge: `memberOf`, `contains` with `inherit`, `owns`. A grant from a group or to a container reaches through them. |
| **Capability-based** | The capability is a `credential`. Holding it is `holds`; what it unlocks is `authenticatesAs` and the grants of that identity. Linux capabilities and Windows privileges are schemes. |
| **Just-in-time and privileged access** | `assignment`: `eligible`, `jit`, `breakGlass`, with `validFrom` and `validTo`. |

## 6. Federation and provisioning

| Concept | In a dataset |
|---|---|
| **Identity provider, token service, certificate authority, workload identity issuer** | A node of kind `authority`; `type` says which. |
| **Federation trust** | `federates` from the authority to what accepts its word: another authority, a realm, or one identity. `protocol` names how. |
| **Issuing one identity** | `issuesFor` from the authority to the role or principal. |
| **Provisioning** (SCIM, directory sync, HR-driven, just-in-time) | `provisions` from the source to a realm, a group or an identity. `protocol` names how. |
| **Who signs a principal in, and who provisions it** | Derived per node: `federatedBy` and `provisionedBy`, from the edges above and the realm the node is in. |
| **A local account inside a federated or provisioned realm** | The claim `federation: "local"` or `provisioning: "manual"`. Reported as a finding, because it sits outside the lifecycle the realm relies on. |
| **Permission to change who a realm trusts** | The hazard `federation` on a permission, in every scheme that has one. |

Protocols the engine knows by name (others are accepted as text): `saml`, `oidc`,
`ws-federation`, `kerberos`, `ldap`, `x509`, `workload-identity`, `oauth`, `scim`, `just-in-time`,
`directory-sync`, `hr-driven`, `manual`.

## 7. Permission schemes

A scheme is one JSON file in [../ontology/schemes](../ontology/schemes):

```json
{ "id": "aws-iam", "name": "…", "vendor": "…", "models": ["RBAC", "ABAC"], "grammar": "service:Action", "caseInsensitive": true,
  "reference": [{ "title": "…", "url": "…" }], "verified": "what was checked, against what",
  "rules": [{ "match": "iam:PassRole", "actions": ["use"], "hazard": "passRole" }, { "match": "*:Get*", "actions": ["read"] }],
  "sets":  [{ "name": "AdministratorAccess", "permissions": ["*"] }, { "name": "ReadOnlyAccess", "actions": ["read"] }] }
```

- **Rules are tried in order; the first match wins.** `*` matches any run of characters. `\*` is a
  literal star, for permissions that are themselves wildcards (`s3:*`).
- **A named set** is either a list of permissions resolved through the rules, or actions given outright.
- **Schemes are modules.** Only `crud` is built into the engines. The rest load on demand: the
  page fetches `schemes/<id>.js` when a dataset names a scheme; the single-file build carries them all.
- **Three ways to extend:** add a file to `ontology/schemes` and rebuild; put a scheme in the
  dataset's `schemes`; or pass `schemes` when the page starts. A dataset scheme with an existing
  `id` extends that module, and its rules are tried first.
- **What "verified" means** is stated per scheme and collected in
  [../ontology/VERIFICATION.md](../ontology/VERIFICATION.md). Rules cover a system's permissions by
  pattern; no scheme claims to list every permission.

The full list, with every rule count, named set and hazard, is in [SCHEMES.md](SCHEMES.md).

## 8. Hazards

A hazard says why a permission matters more than its action suggests. The grouping is Whoamami's
own; no vendor publishes it.

| Hazard | Meaning |
|---|---|
| `passRole` | Can hand a role to a service. |
| `assumeIdentity` | Can act as another identity. |
| `managePermissions` | Can change who has access. |
| `grantAccess` | Can grant access to this one thing. |
| `createCredential` | Can mint credentials for an identity. |
| `resetCredential` | Can reset someone's credentials. |
| `readSecret`, `replicateSecrets` | Can read secrets; can pull them in bulk. |
| `runCode`, `runCodeAsRole` | Can run code here; can run code as another identity. |
| `federation` | Can change who a realm trusts. |
| `takeOver`, `takeOwnership`, `addSelf` | Can take over the object; take ownership; add itself. |
| `bypassAccessControl`, `broadCapability` | Skips access checks; very broad capability. |
| `disableLogging`, `weakenAuthentication` | Can turn off logging; can weaken sign-in requirements. |
| `privilegedRole`, `longLivedToken`, `noReauthentication` | A role the vendor labels privileged; a refresh token; no password prompt. |

A dataset scheme may introduce its own (the plant example adds `changeLogic` and `bypassSafety`).

## 9. Source classes and authority

Same eight classes as Topoyaki. Which class is believed first depends on the attribute:

| Attributes | Order |
|---|---|
| `mfa`, `status`, `lastAuth`, `privileged`, `createdAt`, `rotatedAt`, `expiresAt`, `strength` | identity and access, control plane, runtime sensor, event store, derived analyzer, declared record |
| `owner`, `employment`, `manager`, `department`, `approvedBy`, `reviewedAt`, `justification`, `classification`, `criticality`, `purpose` | declared record, identity and access, control plane, runtime sensor, event store, derived analyzer |
| `lastUsed`, `useCount` | event store, runtime sensor, identity and access, control plane, derived analyzer, declared record |
| anything else, including `exists` | control plane, identity and access, runtime sensor, event store, derived analyzer, declared record |

**Status** of an attribute: `single`, `agreed`, `conflict`, `adjudicated`. **Corroboration** is
the number of independent groups among the feeds asserting the shown value; two feeds are
independent only if their roots do not overlap and they do not share a mechanism. **Stale**: the
claim is older than its feed's refresh interval.

## 10. Derived properties

| Property | Of | Rule |
|---|---|---|
| state | edge | `removed` (it or an end does not exist), `expired`, `pending`, else `active`. Only active edges are followed. |
| usage | edge | from `lastUsed`: `used`, `dormant`, `never`; no claim: `unobserved` |
| resolved | edge | the actions after the scheme has resolved permissions and sets |
| crossRealm | edge | its ends have different top-level realms |
| conditional | a reached node | reachable, but not without crossing an edge that carries a condition |
| entitled | a reached node | reachable by granted edges alone |
| becomes | a reached node | the start can act as it |
| federatedBy, provisionedBy | node | see section 6 |
| declared, observed | node, edge | some declared-record feed has a claim on it; some observing feed does |

## 11. Findings, by the principle they break

| Principle | Finding | Raised when |
|---|---|---|
| Least exposure | `publicAccess` | an anonymous principal is granted anything on a resource |
| | `externalAccess` | an external principal is granted a crown resource, or write, delete or admin on any resource |
| Privilege escalation | `escalationPath` | a principal can attain write, execute, delete or admin on a crown node, or take it over, without being granted it |
| | `hazardousPermission` | an allow grant carries a hazard |
| Zero standing privilege | `standingPrivilege` | a human has admin on a crown node with no condition anywhere on the route |
| Least privilege | `broadGrant` | a wildcard, or admin that inherits down a container |
| | `unusedPrivilege` | write, delete or admin that is dormant or was never used |
| Separation of duties | `sodViolation` | one principal is granted both sides of a duty |
| Strong authentication | `weakAuthentication` | a human or external principal without MFA reaches a crown node or holds admin |
| Credential hygiene | `exposedCredential` | a stored credential can be read by principals that do not hold it |
| | `sharedCredential` | more than one principal holds it |
| | `staleCredential` | not rotated within `credentialMaxAgeDays` |
| Identity lifecycle | `lifecycleMismatch` | gone in one feed, active in another, and still has access |
| | `dormantIdentity` | has not signed in within `dormantDays`, and still has access |
| | `localAccount` | a local or manually provisioned account in a federated or provisioned realm |
| Accountability | `orphanIdentity` | a service or agent with no owner |
| Access review | `reviewOverdue` | last reviewed longer ago than `reviewDays` |
| Provenance | `sourceConflict` | feeds disagree on an attribute |
| | `unsourced` | a node or edge with no claim behind it |

Every finding carries its subject, the nodes and edges involved, the route where there is one,
and a `detail` object. The sentence shown in the page is built from those by `src/text.js`.

## 12. Views

| View | Kind | In 3D | In 2D |
|---|---|---|---|
| Strata | graph | four stacked planes; a route climbs or descends through them | four bands |
| Realms | graph | realms as volumes, planes inside each | nested boxes |
| Reach | graph | columns by distance, lifted by plane | columns by distance |
| Matrix | document | | principals against resources |
| Findings | document | | by principle |
| Provenance | document | | every claim behind the selection |
| For a model | document | | attributed text |
| Schemes | document | | the modules in use |

## 13. Names that are free text

Node `type` and `form`, realm `kind`, edge `mode`, `basis` and `protocol`, condition kinds outside
the list, attribute names outside the reserved ones, and actions outside the six are not
controlled. A dataset uses the words its environment uses.
