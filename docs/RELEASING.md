# Releasing and CDN use

## A release is a commit

Whoamami versions the way Tempora does: **the commit hash is the release.** Tags cannot be assumed
to exist, and jsDelivr serves any commit of a public repository. Every release is listed with its
full commit hash in [../RELEASES.md](../RELEASES.md) and [releases.json](releases.json).

## Using Whoamami from the CDN

```html
<div id="app" style="height:100vh"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/whoamami@ea731013131ed246e45e5cd415d5c0279d24bfcf5d7b26283b0274117cd6f797/dist/whoamami.js"></script>
<script>
  Whoamami.start(document.getElementById('app'), { datasets: [{ title: 'Mine', data: myDataset }] });
</script>
```

| Need | File, under the pinned commit |
|---|---|
| The library: both engines and the shell | `dist/whoamami.js` |
| One permission scheme | `dist/schemes/<id>.js` (loaded for you when a dataset names it) or `dist/schemes/<id>.json` |
| Every scheme in one file, for offline pages | `dist/schemes/all.js` |
| The list of schemes | `dist/schemes/index.json` |
| Everything in one page | `dist/whoamami.html` |
| The WebAssembly engine alone | `dist/whoamami-engine.wasm` (already embedded in the library) |
| Node icons | `dist/whoamami-icons.svg` |

Things to know:

- **The repository must be public.** jsDelivr's GitHub endpoint does not serve private repositories.
- **Pin the full commit hash**, never a branch. A full hash is immutable; `@main` is cached and may lag by hours. This repository uses SHA-256 object names, so the full hash is 64 characters. When this was checked on 2026-12-03, jsDelivr served the full hash and the seven-character short form, and refused a 40-character prefix.
- **Schemes load from the same commit.** The library finds `schemes/` beside its own script, so a pinned library loads pinned schemes.
- **A served commit is permanent.** jsDelivr keeps what it has served. A bad release is replaced by a new one, not by changing an old one.
- **Content security policy.** A strict policy needs `script-src` for `cdn.jsdelivr.net`, and `'wasm-unsafe-eval'` for the WebAssembly engine. Without the latter the page runs on the JavaScript engine with the same results.

## Cutting a release

1. `node examples/generate.mjs` if the examples changed.
2. `npm run wasm` if anything under `wasm/` or `ontology/schemes/crud.json` changed. The binary is committed on purpose so the CDN can serve it.
3. Bump the version in `package.json`, `wasm/Cargo.toml`, `build.mjs`, `src/shell.js`, `src/engine.js` and `wasm/src/lib.rs`.
4. `node build.mjs`, then `node test/conformance.mjs --update` and `node test/conformance.mjs`. Both engines must agree.
5. Commit and push. **That commit is the release.** Note its full hash.
6. In a second commit, record it: add the version to the top of `docs/releases.json` with the full hash, add it to the table and the notes in `RELEASES.md`, and replace the pinned hash in `README.md`, `llms.txt`, this file and the two skills. Run `node build.mjs` so `docs/llms.txt` follows, then commit and push. `docs/examples/cdn.html` reads `releases.json` when it opens, so it follows by itself.
7. Check `https://cdn.jsdelivr.net/gh/cablepull/whoamami@<commit>/dist/whoamami.js` loads, and open `docs/examples/cdn.html` on the site.

The record always trails the release by one commit, because a commit cannot contain its own hash.

## The project site

GitHub Pages serves `docs/` on `main`. `docs/.nojekyll` makes Pages serve files as they are.

| Page | What it is |
|---|---|
| `index.html` | The project page |
| `app/` | The single-file app, with every scheme and the examples inside |
| `examples/modular.html` | The library as Pages serves it, with schemes loaded on demand from `schemes/` |
| `examples/cdn.html` | The examples from the CDN: library, schemes and data from the newest release in `releases.json`. `?v=<version>` shows that release. The project page's examples link here. |
