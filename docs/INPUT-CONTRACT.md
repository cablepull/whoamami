# The input contract (`whoamami: "1"`)

Whoamami is a front end. It draws and reasons over one JSON document, a *dataset*, that something
else produced. This page says what goes in that document. The schema is in
[dataset.schema.json](dataset.schema.json); the vocabulary is in [ONTOLOGY.md](ONTOLOGY.md); four
complete datasets are in [../examples/data](../examples/data).

The engine reports every problem it finds in a dataset at once, with a path to each, and still
works with what it can.

## Shape

```json
{
  "whoamami": "1",
  "meta": { "id": "my-env", "title": "My environment", "asOf": "2026-12-01T12:00:00Z" },
  "feeds": [], "realms": [], "nodes": [], "edges": [],
  "claims": [], "adjudications": [], "duties": [], "schemes": []
}
```

Only `whoamami` and `meta.asOf` are required. Times are UTC in exactly this form:
`YYYY-MM-DDTHH:MM:SSZ`. Ids are strings and must be unique across realms, nodes and edges.

## `meta`

| Field | Meaning |
|---|---|
| `asOf` | The moment the dataset describes. Ages, expiry and staleness are measured from it. |
| `id`, `title`, `description`, `disclaimer` | Shown in the page and in exports. |
| `dormantDays` | An identity or a grant unused for longer than this is dormant. Default 90. |
| `credentialMaxAgeDays` | A credential not rotated for longer than this is stale. Default 90. |
| `reviewDays` | Access last reviewed longer ago than this is overdue. Default 180. |
| `pivots` | Links out for a selected node: `[{ "label": "Open in Topoyaki", "template": "https://…#select={ref}" }]`. `{id}` is the node id; `{ref}` is the node's `ref`, and the link shows only when the node has one. |

## `feeds`: who is speaking

A feed is one stream of data from one tool. The shape and the eight source classes are the same
as Topoyaki's, so one feed list serves both.

| Field | Meaning |
|---|---|
| `id`, `name` | Identity and display name. |
| `class` | `controlPlane`, `identityAndAccess`, `runtimeSensor`, `eventStore`, `derivedAnalyzer`, `declaredRecord`, `humanAdjudication` or `referenceKnowledge`. |
| `derivation`, `upstream` | `derived` with the feeds it reads, when the feed computes its data from other feeds. |
| `mechanism` | How it collects. Two feeds with the same label are not independent. |
| `refreshSeconds` | How often it is expected to report. Drives staleness. Absent or `0`: never stale. |
| `collector`, `version` | What produced the export, for the provenance record. |

## `realms`: where identities and things live

A realm is a trust boundary: a directory, a tenant, an organization, an account, a network zone.
`{ id, name, kind, parent }`. Realms nest through `parent`.

## `nodes`: who and what

`{ id, kind, name, realm, type, form, crown, ref }`.

| `kind` | What it is |
|---|---|
| `human`, `service`, `agent`, `device`, `external`, `anonymous` | Principals: things that act. `external` is an outside party; `anonymous` is anyone at all. |
| `group`, `role` | Collections: membership, and identities that are assumed. |
| `credential` | A password, key, token or certificate. `form` says which. |
| `authority` | Something that vouches for identities: an identity provider, a certificate authority, a token issuer, a provisioning source. |
| `resource` | Anything access is granted on. `type` is free text. |

`crown: true` marks what matters most; escalation and standing privilege are measured against
crown nodes. `ref` is the id of the same thing in another tool, for pivots.

## `edges`: how access flows

`{ id, kind, from, to, … }`. An edge points the way access flows: from the one who gains to what
is gained.

| `kind` | From → to | Meaning |
|---|---|---|
| `memberOf` | principal or group → group | Membership. Groups nest. |
| `assumes` | principal, group, role or realm → role or principal | May act as. `mode` is free text (`assume`, `impersonate`, `runs as`). |
| `grants` | principal, group, role or realm → any node | A permission. See below. |
| `holds` | principal → credential | Has the credential. |
| `stores` | resource or authority → credential | The credential sits here. Whoever can read the store can read it. |
| `authenticatesAs` | credential → principal or role | Presenting the credential makes you this identity. |
| `runsAs` | resource → principal or role | The workload acts as this identity. Whoever can run code on it can too. |
| `issuesFor` | authority → principal or role | The authority can mint this identity. Whoever controls it can become it. |
| `federates` | authority → authority, principal, role or **realm** | The target accepts this authority's word for who someone is. `protocol`: `saml`, `oidc`, `ws-federation`, `kerberos`, `workload-identity`, `x509`. |
| `provisions` | authority or principal → group, principal, role, authority or **realm** | The source creates and maintains identities and memberships there. `protocol`: `scim`, `just-in-time`, `directory-sync`, `hr-driven`, `manual`. |
| `contains` | resource or authority → node | Hierarchy. A grant with `inherit: true` reaches what its target contains. |
| `owns` | principal or group → any node | Accountability. Confers no access. |

Fields any edge may carry:

| Field | Meaning |
|---|---|
| `conditions` | `[{ kind, key, op, value }]`. `kind` is one of `mfa`, `network`, `device`, `time`, `approval`, `activation`, `breakGlass`, `attribute`, `session`, `location`, `risk`, or your own. `key`, `op`, `value` carry an attribute rule (`department` `equals` `finance`). Conditions are carried and reported, not evaluated. |
| `assignment` | `standing` (default), `eligible`, `jit` or `breakGlass`. The last three count as conditions (`activation`, `breakGlass`). |
| `validFrom`, `validTo` | Outside this window the edge is `pending` or `expired` and is not followed. |
| `protocol`, `mode`, `basis` | Free text shown with the edge. `basis` says where the edge comes from (`bucket policy`, `role trust policy`). |

### Grants

```json
{ "id": "g1", "kind": "grants", "from": "role:deploy", "to": "acct:prod",
  "scheme": "aws-iam", "permissions": ["ecs:UpdateService", "iam:PassRole"], "sets": ["ReadOnlyAccess"],
  "actions": ["read"], "effect": "allow", "inherit": true }
```

- **`actions`** are Whoamami's own: `read`, `write`, `execute`, `delete`, `use`, `admin`. `*` and
  `admin` mean all of them. Any other string is kept as a free action and compared literally.
- **`scheme`, `permissions`, `sets`** carry the system's own permission names. The engine resolves
  them to actions through the named scheme (see [ONTOLOGY.md](ONTOLOGY.md#7-permission-schemes)).
  A permission no rule matches is kept as a free action and listed under `unmapped`.
- **`effect`**: `allow`, `deny` or `limit`.
  - A `deny` removes the action from whoever it is attached to. Denying one action also removes `admin`.
  - A `limit` attached to an actor, one of its groups, or its realm is a boundary: that actor can do nothing outside its limits, anywhere.
  - A `deny` or `limit` whose `from` is a realm the actor is *not* in is a guardrail: it binds only the listed targets inside that realm, whoever is asking.
  - A `deny` or `limit` that carries conditions is ignored. Write "allowed only with MFA" as an `allow` with the condition.
- **`from` a realm** on an `allow` means everyone in that realm.
- **`inherit: true`** applies the grant to everything the target `contains`, all the way down.

## `claims`: who says what, and when

```json
{ "subject": "g1", "attribute": "lastUsed", "value": "2026-11-30T09:12:00Z",
  "feed": "audit-log", "observedAt": "2026-12-01T11:46:00Z",
  "method": "query", "evidence": { "ref": "audit-log://query/8841", "locator": "row 12", "digest": "sha256:…", "collectedAt": "2026-12-01T11:46:02Z" } }
```

- `subject` is a node id or an edge id. `value` is a string, a number or a boolean.
- A feed that only knows a thing exists claims `"attribute": "exists", "value": true`. A feed
  that says it is gone claims `false`.
- Feeds never overwrite each other. For each attribute, the latest claim from each feed counts.
- `evidence` is carried through to every export untouched. It is how a finding traces back to a
  record in the source system.
- **A node or edge with no claim at all is reported as having no source.**

Reserved attributes:

| Attribute | On | Meaning |
|---|---|---|
| `exists` | anything | `false` from the winning feed removes the node or edge. |
| `lastUsed` | edges | A time, or `"never"`. Gives `used`, `dormant`, `never`; absent is `unobserved`. |
| `reviewedAt` | edges | When the access was last certified. |
| `lastAuth` | principals | A time, or `"never"`. |
| `mfa` | principals | `false` or `"none"` counts as no multi-factor authentication. |
| `status` | principals | `active` or `enabled` from one feed against `terminated` or `offboarded` from another is a lifecycle mismatch. |
| `federation`, `provisioning` | principals | `"local"` and `"manual"` mark an account outside the single sign-on or provisioning its realm is under. |
| `createdAt`, `rotatedAt` | credentials | Drive credential age. |
| `owner` | services, agents | An owner on record, as an alternative to an `owns` edge. |

## `adjudications`: what a person decided

`{ subject, attribute, value, author, decidedAt, note }`. A decision becomes the shown value. The
claims it overrules stay visible.

## `duties`: what one person should not hold together

```json
{ "id": "d1", "name": "Create a payment and approve it",
  "a": [{ "to": "app:payments", "action": "write" }], "b": [{ "to": "app:payments", "action": "approve" }] }
```

A principal who is granted any item of `a` and any item of `b` breaks the duty.

## `schemes`: permission vocabularies the dataset brings

An array of scheme definitions in the same form as the modules in
[../ontology/schemes](../ontology/schemes). A scheme with a new `id` is added. A scheme whose `id`
matches a module extends it: the dataset's rules are tried first and its named sets win.

## What comes back

The engine answers five requests, each `{ "op": …, "dataset": … }`:

| `op` | Also takes | Returns |
|---|---|---|
| `analyze` | | problems; nodes and edges with reconciled attributes, resolved actions, federation and provisioning; findings; choke points; a summary |
| `reach` | `from`, `mode`, `block` | everything `from` can reach, each with its depth, actions, the route, whether it holds only under a condition, and whether it was granted |
| `who` | `to`, `action`, `mode`, `block` | every principal that reaches `to`, with the same details |
| `matrix` | `mode`, `block` | principals against resources and authorities |
| `provenance` | `subject` | every claim behind a node or edge, the feeds that made them, and the feeds those stand on |

`mode` is `entitled` (follow only what was granted on purpose: membership, assumption, held
credentials, grants) or `attainable` (the default: also follow what that access makes possible).
`block` lists condition kinds to treat as barriers, for example `["mfa", "approval"]`.

Both engines give the same answers. The conformance suite in [../test](../test) holds them to it.
