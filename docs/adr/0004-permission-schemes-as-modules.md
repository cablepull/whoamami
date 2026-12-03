# ADR 0004: Native permissions resolved by rule-based schemes, loaded as modules

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

The author wants the permission sets of the cloud providers, Linux, Windows and common enterprise
software modelled, expandable, and loadable on demand. The large providers publish tens of
thousands of permissions and change them weekly.

## Decision

1. **A scheme is data:** ordered glob rules from native permission to actions, named sets, and hazards. One JSON file per system in `ontology/schemes`.
2. **Common, stable and dangerous permissions are named outright.** The rest are covered by pattern.
3. **A grant may carry native permissions and named sets.** The engine resolves them and keeps both.
4. **Hazards** mark permissions that open a route: assume identity, manage permissions, federation and the rest. The grouping is Whoamami's own.
5. **Schemes are modules.** Only `crud` is built into the engines. Each other scheme ships as `schemes/<id>.json` and `schemes/<id>.js`; the page loads the script when a dataset names the scheme. The single-file build carries all of them.
6. **Three ways to extend:** a file in the repository, a scheme in the dataset, a scheme passed at start. Same id extends; the newer rules are tried first.
7. **Nothing is claimed that was not checked.** Each scheme states what was verified against which reference. `ontology/tools/verify.mjs` repeats the checks and reports coverage.

## Alternatives considered

- **Ship every permission of every provider.** Rejected: megabytes of data that is stale within a week, under other parties' terms.
- **Hard-code vendors in the engine.** Rejected: breaks the tool-agnostic intent and doubles the work across two engines.

## Consequences

- Release 0.1 has 22 schemes. Measured: the AWS rules put 95.8% of 23,222 published actions in AWS's own access level; every Azure operation ends in one of the four suffixes the rules use; 62.5% of GCP permissions and 88.6% of Yandex roles match a specific rule and the rest fall to a default of write.
- A default of write over-states some read-only permissions. The default is visible in the Schemes view through the rule that matched.
- Huawei Cloud and others are not included because they were not verified.
