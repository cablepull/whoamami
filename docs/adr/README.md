# Architecture decision records

One file per decision that shapes the tool and would be expensive to reverse. Each records the
context, what was decided, what was rejected and why, and what follows from it. A decision is not
edited after it is accepted; a later decision supersedes it and says so.

| No. | Decision | Status | Date |
|---|---|---|---|
| [0001](0001-scope-standalone-and-contract.md) | Standalone front end for access and identity, fed by an input contract | Accepted; built in release 0.1 | 2026-12-03 |
| [0002](0002-access-model.md) | Twelve edge kinds, six actions, three effects; conditions carried, not evaluated | Accepted; built in release 0.1 | 2026-12-03 |
| [0003](0003-entitled-and-attainable.md) | Two kinds of reach: what was granted, and what that makes possible | Accepted; built in release 0.1 | 2026-12-03 |
| [0004](0004-permission-schemes-as-modules.md) | Native permissions resolved by rule-based schemes, loaded as modules | Accepted; built in release 0.1 | 2026-12-03 |
| [0005](0005-provenance.md) | Every node and edge stands on claims; every finding exports its evidence | Accepted; built in release 0.1 | 2026-12-03 |
| [0006](0006-dual-engine-facts-not-geometry.md) | Two engines that compute facts; the shell computes geometry | Accepted; built in release 0.1 | 2026-12-03 |
| [0007](0007-own-canvas-renderer-and-icons.md) | Own canvas renderer for 2D and 3D, and an original icon set | Accepted; built in release 0.1 | 2026-12-03 |
| [0008](0008-federation-and-provisioning.md) | Federation and provisioning as edges, with realm-wide targets | Accepted; built in release 0.1 | 2026-12-03 |
| [0009](0009-distribution-and-pairing.md) | Single file, GitHub Pages, CDN; paired with Topoyaki by shared ids, not shared code | Accepted; built in release 0.1 | 2026-12-03 |

The diagrams for all of these are in [../INTERACTIONS.md](../INTERACTIONS.md). The vocabulary is
in [../ONTOLOGY.md](../ONTOLOGY.md) and is updated with each change.
