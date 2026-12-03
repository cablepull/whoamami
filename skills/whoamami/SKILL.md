---
name: whoamami
description: Build, check and read access and identity graphs with the Whoamami library. Use when asked who can reach what, to map permissions, roles, groups, credentials, federation or SCIM provisioning, to find privilege escalation paths, or to produce a Whoamami dataset or page from IAM, directory, cloud or audit data.
---

# Whoamami

Whoamami is a browser library that answers "who can reach what, how, and who says so". You give
it one JSON dataset. It gives back findings, routes and provenance, and draws them. It collects
nothing.

- Library: `https://cdn.jsdelivr.net/gh/cablepull/whoamami@ea731013131ed246e45e5cd415d5c0279d24bfcf5d7b26283b0274117cd6f797/dist/whoamami.js`
- A release is a commit. Pin the full commit hash from `RELEASES.md` or `docs/releases.json`; never a branch.
- Contract: `docs/INPUT-CONTRACT.md` · Vocabulary: `docs/ONTOLOGY.md`, `docs/ontology.json` · Schemes: `docs/SCHEMES.md`
- Repository: `https://github.com/cablepull/whoamami`

## The model in ten lines

1. **Nodes** have a `kind`: `human`, `service`, `agent`, `device`, `external`, `anonymous` (principals); `group`, `role`; `credential`; `authority`; `resource`.
2. **Edges point the way access flows**, from the one who gains to what is gained.
3. `memberOf`, `assumes`, `holds` → `authenticatesAs`, and `grants` are what was **granted**.
4. `stores`, `runsAs`, `issuesFor`, `federates`, `provisions` are how granted access **becomes more**.
5. A grant has `effect` (`allow`, `deny`, `limit`), and either `actions` (`read`, `write`, `execute`, `delete`, `use`, `admin`) or native `permissions` and `sets` with a `scheme`.
6. **Conditions** (`mfa`, `approval`, `network`, `attribute` …) are carried, never evaluated.
7. **Realms** are trust boundaries. A grant, `federates` or `provisions` may point from or to a realm.
8. **Claims** say which feed asserted what, when, with an evidence pointer. Nothing is a fact without one.
9. **Crown** nodes are what matters. Escalation is measured against them.
10. **Entitled** reach is what was granted. **Attainable** reach is what that can be turned into.

## Workflow

1. **List the feeds** first: one per kind of data, with its true `class`. Derived tools list `upstream`.
2. **Emit nodes and edges from each feed, and one `exists` claim per feed for each.** Add `evidence.ref` pointing at the source record.
3. **Carry native permissions.** Put the system's own names in `permissions` or `sets` and name the `scheme`. Do not translate them yourself.
4. **Mark the crown.** Ask what the environment exists to protect if nobody has said.
5. **Add usage and lifecycle claims** where a feed has them: `lastUsed`, `lastAuth`, `mfa`, `status`, `rotatedAt`, `reviewedAt`.
6. **Run the engine and read `problems` before anything else.** Fix every one.
7. **Read `findings`, then check the routes that matter with `reach` and `who`.**
8. **Report with sources.** Say which feed stands behind each step. Say "disputed" and "one source" where that is the case.

## Check a dataset (Node)

```js
const E = require('./src/engine.js');
const S = require('./src/schemes-node.cjs');
const ds = S.attach(dataset);                    // adds the scheme modules the edges name
const a = E.analyze(ds);
console.log(a.problems);                         // must be empty
console.log(a.summary, a.edges.filter((e) => e.unmapped.length).map((e) => [e.id, e.unmapped]));
console.log(E.reach(ds, 'user:someone', 'attainable').nodes.filter((n) => !n.entitled));
console.log(E.who(ds, 'db:crown', 'write', 'attainable', ['mfa']).principals);
```

## Make a page

```html
<!DOCTYPE html><meta charset="utf-8">
<style>html,body{margin:0;height:100%}#app{height:100vh}</style>
<div id="app"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/whoamami@ea731013131ed246e45e5cd415d5c0279d24bfcf5d7b26283b0274117cd6f797/dist/whoamami.js"></script>
<script>
  var dataset = { /* contract */ };
  Whoamami.start(document.getElementById('app'), {
    datasets: [{ title: dataset.meta.title, data: dataset }],
    view: 'findings'        // strata, realms, reach, matrix, findings, provenance, text, schemes
  }).then(function (app) { app.finding('f1'); });
</script>
```

- Scheme modules load by themselves from `schemes/` beside the library.
- **For a page that must work offline**, inline `dist/whoamami.js` and `dist/schemes/all.js` in `<script>` tags, or start from `dist/whoamami.html`.
- `app.select(id)`, `app.setView(id)`, `app.finding(id)`, `app.evidence()`, `app.analysis`.

## Rules that prevent the common mistakes

1. **Direction.** `user → group` (`memberOf`), `user → role` (`assumes`), `role → resource` (`grants`), `store → credential` (`stores`), `credential → identity` (`authenticatesAs`), `workload → identity` (`runsAs`), `authority → identity` (`issuesFor`), `provider → realm` (`federates`), `source → realm` (`provisions`).
2. **Do not merge sources.** One claim per feed. If the register says removed and the system says present, emit both; the disagreement is a finding.
3. **Do not pre-compute effective access.** Emit group membership, role assumption and the grants as they are configured. The engine does the closure.
4. **Do not flatten a deny into the absence of an allow.** Emit the deny. Organization guardrails are a deny or limit whose `from` is the realm.
5. **A condition belongs on the edge it guards.** "Admin only with MFA" is the `assumes` or `grants` edge with `conditions: [{ "kind": "mfa" }]`. Eligible and just-in-time access use `assignment`.
6. **Where a secret sits is an edge.** `stores` from the vault, pipeline, host or config store to the credential, then `authenticatesAs`.
7. **Model the workload identity.** A function, pod, VM or pipeline that acts as a role is `runsAs`.
8. **Model the identity provider.** `federates` to the realms that sign in through it, `provisions` for SCIM, directory sync or HR-driven creation. Mark local accounts with the claim `federation: "local"`.
9. **Times are `YYYY-MM-DDTHH:MM:SSZ`.** Nothing else parses.
10. **Never invent a permission name.** Copy it from the source. If no rule matches, it appears under `unmapped`; add a rule in the dataset's `schemes` and say what you checked it against.

## Extend a scheme in the dataset

```json
"schemes": [{ "id": "aws-iam", "rules": [{ "match": "newservice:DoRiskyThing", "actions": ["admin"], "hazard": "managePermissions" }] },
            { "id": "my-app", "name": "My application", "models": ["RBAC"], "rules": [{ "match": "Approver", "actions": ["read", "approve"] }], "sets": [] }]
```

Same `id` extends the module and is tried first. A new `id` is a new scheme. First match wins;
`*` is a wildcard; `\\*` is a literal star.

## Read the results

| Field | Meaning | How to report it |
|---|---|---|
| `findings[].severity`, `principle`, `kind` | what broke which principle | lead with high; group by principle |
| `findings[].path` | the route, as `{ edge, node }` steps | name each step and the feed behind its edge |
| `nodes[].conditional` in `reach` | holds only if a condition is met | "reachable if MFA and approval are satisfied" |
| `nodes[].entitled: false` | nobody granted this | "attainable, not granted" |
| `edges[].hazards` | why a permission matters | use the plain meaning from `docs/ontology.json` |
| `edges[].usage` | `used`, `dormant`, `never`, `unobserved` | never say "unused" for `unobserved` |
| attribute `status: "conflict"` | feeds disagree | say who claims what, and how old each claim is |
| `chokepoints` | edges most escalation routes use | recommend these first: one fix, many routes |

A route is a witness that access is possible. It is not a claim that it was used.

## Exports

- **Evidence** (`whoamami-provenance/1`): a finding with every claim behind every step. `app.evidence()` or the Export evidence button.
- **Findings CSV** (`whoamami-findings/1`).
- **Attributed text**: `Whoamami.text.forModel(app.analysis, dataset.meta)`. Each line names its feeds. DISPUTED and STALE are marked.
