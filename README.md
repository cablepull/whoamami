<img src="docs/img/icon-192.png" width="96" height="96" alt="" align="right">

# whoamami

Access and identity graphs for security data. *whoami*, the question every shell answers; the
rest is umami.

Whoamami shows who can reach what, how, and who says so. It reads one dataset that describes
identities, groups, roles, credentials, authorities, resources and the edges between them, and it
separates what was **granted** from what that access can be **turned into**. It is a front end
only: it collects, stores and queries nothing.

**Live examples: https://cablepull.github.io/whoamami/** (served from the CDN, pinned to the release commit)

**Status:** release 0.1.1. See [RELEASES.md](RELEASES.md).

## Try it

- Open [dist/whoamami.html](dist/whoamami.html) from disk. One file, no server, no network.
- Or on GitHub Pages: https://cablepull.github.io/whoamami/app/
- Or from the CDN, pinned to the commit that is the release (see [docs/RELEASING.md](docs/RELEASING.md)):

```html
<div id="app" style="height:100vh"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/whoamami@ea731013131ed246e45e5cd415d5c0279d24bfcf5d7b26283b0274117cd6f797/dist/whoamami.js"></script>
<script>
  Whoamami.start(document.getElementById('app'), { datasets: [{ title: 'Mine', data: myDataset }] });
</script>
```

## What it shows

- **Strata.** Principals above, groups and roles, credentials and authorities, resources below. In 3D a route is a staircase; in 2D, four bands.
- **Realms.** Trust boundaries as boxes; in 3D, as volumes. Federation and provisioning are drawn thick, with their protocol.
- **Reach.** Select anything: what it reaches, or who reaches it, column by column. Orange is access nobody granted. Dashed holds only under a condition. Name the conditions to treat as barriers.
- **Matrix.** Every principal against every resource, with the strongest action.
- **Findings.** Nineteen kinds, grouped by the principle they break: least privilege, zero standing privilege, separation of duties, strong authentication, credential hygiene, lifecycle, accountability, access review, least exposure, privilege escalation, provenance.
- **Provenance.** Every claim behind a node, an edge, or every step of a finding: the feed, the time, the evidence pointer, and the feeds that feed stands on. Exports as JSON.
- **For a model.** The same data as text in which every statement names its sources.
- **Schemes.** The permission vocabularies in use, and any permission no rule matched.

## Intents

1. **Answer who can reach what**, from data handed to the page.
2. **Separate granted from attainable.** The difference is what nobody decided to allow.
3. **Cover the breadth of access control:** role-based, attribute-based, policy-based, lists, discretionary, mandatory, relationship-based, capabilities, just-in-time.
4. **Speak each system's own permission names** through schemes that load as modules and can be extended.
5. **Show how identities federate and how they are provisioned.**
6. **Keep full provenance.** Every node and edge stands on claims; every finding exports its evidence.
7. **Presume no source perfect.** Feeds disagree, and the disagreement is shown.
8. **Serve language models and people** from the same data.
9. **Use 2D and 3D for what each is good at.**
10. **Run anywhere a browser does:** GitHub Pages, a CDN, or one page opened from a file.
11. **Stand alone,** and pair with [Topoyaki](https://github.com/cablepull/topoyaki) by shared ids when both are present.

## Permission schemes

Twenty-two modules: AWS IAM, Azure RBAC, Microsoft Entra roles, Microsoft Graph, Google Cloud IAM,
Alibaba Cloud RAM, Tencent Cloud CAM, Oracle Cloud policy verbs, IBM Cloud IAM, Yandex Cloud IAM,
Kubernetes RBAC, POSIX modes, Linux capabilities, sudoers, Windows file rights, Windows privileges,
Active Directory rights, GitHub, PostgreSQL, HashiCorp Vault, OpenID Connect scopes, and a generic
create-read-update-delete vocabulary. Each says what it was checked against in
[ontology/VERIFICATION.md](ontology/VERIFICATION.md). They cover permissions by rule and do not
list every permission. A dataset can extend any of them or bring its own.

## Documentation

| | |
|---|---|
| [skills/whoamami/SKILL.md](skills/whoamami/SKILL.md) | For language models: get the most out of the library |
| [skills/topoyaki-whoamami/SKILL.md](skills/topoyaki-whoamami/SKILL.md) | For language models: use it with Topoyaki |
| [docs/INPUT-CONTRACT.md](docs/INPUT-CONTRACT.md) | The dataset format, and [the schema](docs/dataset.schema.json) |
| [docs/ONTOLOGY.md](docs/ONTOLOGY.md) | Every concept, rule and vocabulary, and [as JSON](docs/ontology.json) |
| [docs/SCHEMES.md](docs/SCHEMES.md) | Every permission scheme |
| [docs/INTERACTIONS.md](docs/INTERACTIONS.md) | How it works, in UML (Mermaid) |
| [docs/LLM-GUIDE.md](docs/LLM-GUIDE.md) | The whole API on one page |
| [docs/adr](docs/adr/README.md) | Decision records |
| [docs/NEXT.md](docs/NEXT.md) | Notes for the next version |

## Build and test

No dependencies. Node 22 and, for the WebAssembly engine, Rust with the `wasm32-unknown-unknown`
target.

```
node examples/generate.mjs           # regenerate the example datasets
npm run wasm                         # compile the WebAssembly engine
node build.mjs                       # dist/, the scheme modules and the published pages
node test/conformance.mjs            # both engines against the record
node ontology/tools/verify.mjs DIR   # check the schemes against published references
```

The examples are contrived. Any similarity to real companies is coincidental. Similarities to how
real access drifts and how real intrusions move are intended.

## License

[PolyForm Noncommercial License 1.0.0](LICENSE). Copyright (c) 2026 Mehmet Yilmaz. This is not an
open source license as the Open Source Initiative defines the term, because it restricts
commercial use. For commercial licensing, contact the author.

Permission and role names in the schemes belong to their vendors; see
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
