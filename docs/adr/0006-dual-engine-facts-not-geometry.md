# ADR 0006: Two engines that compute facts; the shell computes geometry

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

The pattern from Tempora and Topoyaki is a JavaScript reference engine and a WebAssembly build
with one conformance suite. In Topoyaki the engines also compute layout, which doubled that work.

## Decision

1. **The JavaScript engine is the reference.** The Rust engine, compiled to WebAssembly, must give the same answers.
2. **The engines compute facts only:** validation, reconciliation, scheme resolution, reach, findings, provenance. **Layout lives in the shell.**
3. **One entry point:** a request object in, a result object out, as JSON. No state between calls.
4. **No dependencies in either engine.** The Rust engine has its own JSON reader and writer and a hand-written ABI (`whoamami_alloc`, `whoamami_run`, `whoamami_free`). The JSON reader began as Topoyaki's, by the same author.
5. **Exact comparison.** There are no coordinates, so nothing needs a tolerance. Strings are ordered by UTF-16 unit in both.
6. **The WebAssembly engine is the default in the page,** with automatic fallback, and the engine in use is always shown.

## Consequences

- 1,952 conformance checks pass across nine fixtures, including malformed input and a fixture that exercises every rule of the model.
- Measured on the build machine under Node 22: twenty analyses of the largest example took 139 ms in JavaScript and 99 ms in WebAssembly. The data crossing is still JSON both ways.
