# Releases

Every feature, by release, keyed to the commit that shipped it.

## 0.1.0 (2026-12-03)

Tag `v0.1.0`. The first build.

**Contract and engine**
- Input contract `whoamami: "1"`, with a JSON schema and a validator that reports every problem with its path.
- Eleven node kinds, twelve edge kinds, six actions and free actions, three effects (allow, deny, limit), realm guardrails, inheritance through containment.
- Conditions, eligible and just-in-time and break-glass assignment, validity windows.
- Two kinds of reach, entitled and attainable, each with the route to every node, whether it holds only under a condition, and whether it was granted. Condition kinds can be treated as barriers.
- `who` (who reaches this), `matrix` (principals against resources), `provenance` (every claim behind a subject).
- Nineteen kinds of finding across eleven principles, and choke points.
- Federation and provisioning: `federates`, `provisions`, `issuesFor`, with realm-wide targets and protocols; `federatedBy` and `provisionedBy` per node; local accounts flagged.
- Claims model shared with Topoyaki: per-feed claims, authority by source class per attribute, corroboration over independent feeds, staleness, decisions by people. Evidence pointers carried through.
- Two engines with one interface: JavaScript (reference) and Rust compiled to WebAssembly, with no dependencies. A conformance suite: 9 fixtures, 1,952 checks, compared exactly.

**Permission schemes**
- 22 schemes as modules, 788 rules and 76 named sets, loaded on demand; `crud` built in.
- Extension by file, by dataset, or at start.
- A verification tool, and a record of what each scheme was checked against.

**Front end**
- Own canvas renderer, 2D and 3D, no runtime dependencies. An original icon set, also shipped as an SVG sprite.
- Eight views: Strata, Realms, Reach, Matrix, Findings, Provenance, For a model, Schemes.
- Details for any node or edge: every claim, its source, its age, its status; resolved actions, native permissions and hazards; federation and provisioning.
- Exports: evidence for a finding as JSON (`whoamami-provenance/1`), findings as CSV (`whoamami-findings/1`), attributed text.
- Open or drop a dataset file. Deep links: `#example=…&view=…&select=…&mode=2d&engine=javascript&finding=…`. Pivot links to other tools by `ref`.
- Runs as one file opened from disk, from GitHub Pages with schemes loaded on demand, and from a CDN. Automatic fallback to the JavaScript engine. Light and dark. Works at phone width.

**For language models**
- Two skills: using the library, and using it with Topoyaki. `llms.txt`, a one-page API guide, the ontology as JSON.

**Examples** (all contrived)
- Dashi Labs: cloud-native SaaS. Miso Mutual: hybrid enterprise. Umami Assist: AI agent platform. Tamago Water: treatment plant. They use the same ids as Topoyaki's examples of the same names where the same thing appears in both.

**Known limits**
- Conditions are carried, not evaluated. Conditional denies are ignored.
- A route is a witness, not proof that no shorter one exists.
- Scheme rules default to write for a permission no specific rule matches.
- No aggregation: large graphs will be crowded.
