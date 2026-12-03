# ADR 0005: Every node and edge stands on claims; every finding exports its evidence

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

A finding nobody can trace back to a source record is an opinion. Sources also disagree about
access: the register says a grant was removed, the system still has it.

## Decision

1. **Claims, not facts.** Each feed asserts values with a time. Nothing is merged before the engine sees it.
2. **Existence is a claim.** A feed says a node or edge exists, or that it is gone.
3. **A node or edge with no claim is itself a finding** (`unsourced`).
4. **Each claim may carry evidence:** a reference, a locator, a digest and a collection time. It is passed through untouched.
5. **Authority by source class per attribute,** corroboration by independent feeds, staleness by refresh interval, and decisions by people, as in Topoyaki's model and with the same class names.
6. **`provenance(subject)`** returns the claims, the feeds, and the feeds those were derived from.
7. **Evidence export** (`whoamami-provenance/1`): a finding, its statement, and the provenance of every node and edge on its route. Findings also export as CSV (`whoamami-findings/1`).
8. **The engine and its version are named in every export.**

## Consequences

- Datasets are larger: one claim per node and edge per feed at least.
- The engine does not compute digests. A digest is as trustworthy as the feed that supplied it.
