# ADR 0002: Twelve edge kinds, six actions, three effects; conditions carried, not evaluated

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

Access is described differently by every system. The model has to hold role-based, attribute-based,
list-based, discretionary, mandatory, relationship-based and capability-based control without
becoming any one of them.

## Decision

1. **Eleven node kinds** in four categories: principals, collections, trust (credentials and authorities), resources.
2. **Twelve edge kinds**, each pointing the way access flows. Their meaning when followed is fixed and tabulated in the ontology.
3. **Six actions:** read, write, execute, delete, use, admin. Anything else is a free action, kept and compared literally. `admin` and `*` cover everything.
4. **Three effects:** allow, deny, limit. Deny wins. A limit from the actor's side is a boundary on everything; a deny or limit from a realm the actor is outside is a guardrail on that realm's contents.
5. **Conditions are carried, not evaluated.** The engine cannot know whether MFA will be satisfied. It reports what holds only under a condition, and lets the analyst name condition kinds to treat as barriers.
6. **Time is an edge property:** `validFrom`, `validTo`, and `assignment` (standing, eligible, just-in-time, break-glass).

## Alternatives considered

- **Free-text relationship types, as in Topoyaki.** Rejected: reach cannot be computed over edges whose meaning is unknown.
- **Evaluate conditions against a supplied context.** Deferred: it needs a context model per provider. Recorded in NEXT.
- **Conditional denies.** Ignored for now and documented, because "deny unless" is an allow with a condition.

## Consequences

- A condition-heavy environment shows many conditional results. The barrier toggles are how an analyst reads them.
- Actions are coarse on purpose. The native permission is kept beside them, with its hazard.
