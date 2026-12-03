---
name: topoyaki-whoamami
description: Use Topoyaki and Whoamami together on one environment. Use when asked to map systems and access side by side, to show an attack path on the system map and the access that makes it possible, to check whether a system-map entity is reachable by an identity, or to build one page or one export that feeds both libraries.
---

# Topoyaki and Whoamami together

**Topoyaki** answers what exists, where it sits, and where sources disagree about it.
**Whoamami** answers who can reach it, how, and who says so. They share no code. They work
together through three things you control: **one feed list, shared ids, and links**.

- Topoyaki: `https://github.com/cablepull/topoyaki` · contract `topoyaki: "1"`
- Whoamami: `https://github.com/cablepull/whoamami` · contract `whoamami: "1"`
- Load the `whoamami` skill for Whoamami's model, and Topoyaki's `docs/LLM-GUIDE.md` for its own.

## What goes where

| Thing | Topoyaki | Whoamami |
|---|---|---|
| Systems, workloads, instances, networks | `entities` | `nodes` of kind `resource`, only those access is granted on |
| Trust boundaries, accounts, zones | `boundaries` | `realms` |
| Users, groups, roles, service accounts, keys | `entities` on the identity layer | `nodes` with their real kind |
| "Talks to", "runs on", "replicates to" | `relationships` | not modelled |
| Membership, assumption, grants, held and stored credentials | free-text `relationships`, for display | typed `edges`, for reasoning |
| Federation, SCIM, directory sync | not modelled | `federates`, `provisions`, `issuesFor` |
| Configuration and posture attributes | `claims` | not needed |
| MFA, status, last sign-in, last use, rotation, review | `claims`, shown | `claims`, reasoned over |
| Attack path as observed | `flows` with techniques | not modelled |
| Attack path as possible | not modelled | `reach`, `who`, escalation findings |

## Rules

1. **One feed list.** Both contracts use the same feed shape and the same eight source classes. Write `feeds` once and put it in both datasets unchanged.
2. **One id per thing.** Use the same id in both datasets wherever a thing appears in both: `user:aiko`, `role:ci-deploy`, `bucket:exports`. Where ids must differ, set the Whoamami node's `ref` to the Topoyaki entity id.
3. **Boundaries and realms line up.** Give a realm the same id as the boundary it corresponds to. Whoamami may have realms Topoyaki has no box for (a directory, a tenant); that is fine.
4. **Same `meta.id` and `meta.asOf`.** The two pictures must describe the same moment.
5. **Same claims for shared attributes.** If both datasets carry `mfa` for a user, emit it from the same feed with the same time.
6. **Do not copy Topoyaki's identity relationships into Whoamami as they are.** `administers` and `can-access` are display words. Turn them into `grants` with real actions or native permissions, and add the edges Topoyaki had no place for.

## Linking the two pages

Whoamami draws a link for the selected node from `meta.pivots` (or the `pivots` start option):

```json
"pivots": [{ "label": "Open in Topoyaki", "template": "https://cablepull.github.io/topoyaki/app/#example=my-env&select={ref}" }]
```

`{ref}` is the node's `ref`; the link shows only for nodes that have one. `{id}` is the node id.
Both pages accept `#…&select=<id>&view=<view>` in the address, so a link in either direction is
just a URL:

- To Topoyaki: `…/topoyaki/app/#example=<meta.id>&select=<entity id>&view=layer`
- To Whoamami: `…/whoamami/app/#example=<meta.id>&select=<node id>&view=reach`

Topoyaki 0.1 has no pivot option of its own. To link from Topoyaki to Whoamami, host both in one
page (below) or add the link in the page that embeds Topoyaki, using `app.state` to read the
selection.

## One page, both libraries

```html
<!DOCTYPE html><meta charset="utf-8">
<style>html,body{margin:0;height:100%}.half{height:50vh}</style>
<div id="map" class="half"></div><div id="access" class="half"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/topoyaki@<topoyaki release commit>/dist/topoyaki.js"></script>
<script src="https://cdn.jsdelivr.net/gh/cablepull/whoamami@cd0dd84aaa0fa2aee3abb744ca51f2e55d7a6cc91a55737fadf9b24b6683f53c/dist/whoamami.js"></script>
<script>
  var feeds = [ /* written once */ ];
  var mapData = { topoyaki: '1', meta: { id: 'env', asOf: '2026-12-01T12:00:00Z' }, feeds: feeds /* … */ };
  var accessData = { whoamami: '1', meta: { id: 'env', asOf: '2026-12-01T12:00:00Z' }, feeds: feeds /* … */ };
  Promise.all([
    Topoyaki.start(document.getElementById('map'), { datasets: [{ title: 'Systems', data: mapData }], view: 'layer' }),
    Whoamami.start(document.getElementById('access'), { datasets: [{ title: 'Access', data: accessData }], view: 'reach',
      onState: function (s) { if (s.select && window.topo) window.topo.select(refOf(s.select)); } })
  ]).then(function (apps) { window.topo = apps[0]; window.who = apps[1]; });
  function refOf(id) { var n = accessData.nodes.filter(function (x) { return x.id === id; })[0]; return n ? (n.ref || n.id) : id; }
</script>
```

Pin each library to a full commit hash, never a branch. Whoamami lists its release commits in `RELEASES.md`. Topoyaki's `v0.1.0` tag was not on the CDN when this was checked on 2026-12-03, so take a commit hash from its repository. Selecting a node in Whoamami selects the same thing on the map. Each library keeps its own state;
nothing is shared but the ids.

## Questions the pair answers, and how

| Question | Do this |
|---|---|
| "This server is internet-facing. Who can administer it?" | Find it in Topoyaki; in Whoamami, `who(ds, id, 'admin', 'attainable')`. Report granted and attainable separately. |
| "This intrusion reached the pipeline. What could it have taken?" | Topoyaki's flow gives the entity each step happened at. For each, `reach(ds, id, 'attainable')` in Whoamami; report crown nodes and what was not granted. |
| "Which trust boundary does this access cross?" | Whoamami edges carry `crossRealm`; show the same crossing on Topoyaki's system map by selecting both ends. |
| "The CMDB lists an owner the directory disputes." | That is Topoyaki's discrepancy. In Whoamami, check whether the disputed owner also holds access (`reach`) and whether the service is an orphan. |
| "Is this path real or only possible?" | Possible: Whoamami route. Observed: Topoyaki flow step with `observedBy`. Say which you have. |

## Reporting

Keep the two kinds of statement apart: **observed** (Topoyaki: a source recorded it) and
**possible** (Whoamami: the access exists). Name the feeds behind each. Where the two datasets
disagree about the same thing, report it as a discrepancy and do not pick one.
