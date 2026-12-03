# ADR 0003: Two kinds of reach: what was granted, and what that makes possible

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

An access review asks what someone was given. An attacker asks what that can be turned into. One
graph answers both only if the two kinds of step are kept apart.

## Decision

1. **Entitled reach** follows membership, assumption, held credentials and grants.
2. **Attainable reach** also follows what a grant makes possible: taking over a group, role or principal; reading a stored credential; running as a workload's identity; controlling what an authority issues, federates or provisions.
3. **Every question runs three searches** from the same start: attainable (or entitled) with the chosen barriers, the same with every conditional edge removed, and entitled. From these come `conditional` and `entitled` for each node.
4. **The route is recorded per action.** The route shown to a node is the route to its strongest action, not the first contact.
5. **Escalation is defined against crown nodes:** attainable write, execute, delete or admin, or takeover, that was not granted.
6. **Choke points** are the edges the most escalation routes pass through.
7. **Searches go nearest first**, with ties broken by discovery order, so both engines return the same route.

## Alternatives considered

- **One reach with a flag per edge.** Rejected: "beyond entitlement" is a property of the result, not of an edge.
- **All shortest paths, or edge dominance.** Rejected for now: far more computation for a ranking that the route count already gives.

## Consequences

- A route is a witness, not a proof that no shorter one exists.
- Intended delegation that passes through `runsAs` shows as beyond entitlement unless it is also written as a grant. The plant example does this for the operator console.
