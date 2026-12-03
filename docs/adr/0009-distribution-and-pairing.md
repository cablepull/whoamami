# ADR 0009: Single file, GitHub Pages, CDN; paired with Topoyaki by shared ids, not shared code

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

It must run from GitHub Pages and as one page opened from the file system, and work with Topoyaki
when both are present without either depending on the other.

## Decision

1. **`dist/whoamami.html`** holds everything: both engines, every scheme, the examples. No network.
2. **`dist/whoamami.js`** is the library: both engines and the shell, with schemes loaded on demand from `schemes/` beside it.
3. **GitHub Pages serves `docs/`:** the single-file app, a modular page that loads schemes on demand from Pages itself, and a page pinned to the CDN release.
4. **Deep links:** `#example=…&view=…&select=…&mode=2d&engine=javascript&finding=…`.
5. **Pairing is by id.** A node's `ref` is the id of the same thing in Topoyaki; `meta.pivots` or the `pivots` option turns it into a link. Whoamami accepts `select` in its own hash, so the link works in both directions wherever the other side offers one.
6. **Two skills** teach a language model to use Whoamami alone and with Topoyaki.

## Consequences

- Topoyaki has no pivot option of its own yet, so the link back is a matter for a Topoyaki release or a host page. The combination skill says how.
