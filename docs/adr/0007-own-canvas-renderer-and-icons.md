# ADR 0007: Own canvas renderer for 2D and 3D, and an original icon set

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

The tool should use 2D and 3D for what each is good at, carry icons, and be includable in a
product the author licenses.

## Decision

1. **One renderer on a 2D canvas** with its own projection, depth ordering and picking. No runtime dependencies.
2. **3D carries one meaning per view:** in Strata and Reach the vertical axis is the kind of thing (principals, collections, trust, resources), so a route reads as a staircase; in Realms the realms are volumes and a crossing visibly leaves one.
3. **Every 3D view has a 2D form** of the same scene. Matrix, findings, provenance and text are documents, where exact reading matters.
4. **Icons are original to this project,** drawn as paths on a 24 by 24 grid, one per node kind plus data and compute. They ship in the bundle and as an SVG sprite. No third-party icon set is used.
5. **The project icon** was supplied by the author.

## Alternatives considered

- **WebGL, as in Topoyaki.** Not needed at this scale; canvas gives crisp icons and text and correct overlap by painter's order. Recorded in NEXT for large graphs.
- **An existing icon library.** Rejected: its licence would travel with the product.

## Consequences

- Very large graphs will need aggregation before they need a faster renderer.
