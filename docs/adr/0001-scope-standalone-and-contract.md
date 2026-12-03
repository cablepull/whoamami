# ADR 0001: Standalone front end for access and identity, fed by an input contract

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

Topoyaki maps what exists and where sources disagree. Its `path` operation treats every
relationship as the same kind of hop, cannot answer "everything this identity can reach", and
carries entitlements as attribute values, not edges. Access needs its own model.

## Decision

1. **Whoamami is its own repository and runs fully standalone.** It shares no code with Topoyaki
   or Tempora.
2. **Front end only.** It collects, stores and queries nothing. It reads one dataset in contract
   `whoamami: "1"`.
3. **Tool-agnostic.** Sources are feeds with a class; systems' own permission names are handled by
   schemes (ADR 0004), not by code per vendor.
4. **The feed shape and the eight source classes are the same as Topoyaki's**, so one export can
   serve both, and so a combined page is a matter of ids (ADR 0009).
5. **The engine reports every problem in a dataset at once** and still works with the rest.

## Alternatives considered

- **A module inside Topoyaki.** Rejected by the author: it must stand alone. Pairing is done by a skill and shared ids.
- **Evaluate raw policy documents in the engine.** Rejected: it ties the engine to specific providers. Feeds supply grants; schemes translate names.

## Consequences

- Policy languages with logic the contract cannot express (arbitrary condition expressions) arrive flattened, as grants with conditions. What is lost must be said in `basis`.
- The dataset is the only interface, so its documentation and schema are part of the product.
