# Permission schemes

One JSON file per system in [schemes](schemes). The format and the rules for matching are in
[../docs/ONTOLOGY.md](../docs/ONTOLOGY.md#7-permission-schemes). The generated list of all of
them is [../docs/SCHEMES.md](../docs/SCHEMES.md). What was checked is in [VERIFICATION.md](VERIFICATION.md).

## Add or change a scheme

1. Add or edit `schemes/<id>.json`. Put rules for specific permissions before patterns; the first match wins.
2. Write the `verified` text honestly: what you checked, against what, and what you did not check.
3. If there is a published list to check against, add a check to [tools/verify.mjs](tools/verify.mjs).
4. `node build.mjs` regenerates the modules under `dist/schemes` and `docs/schemes`, the embedded core, and `docs/SCHEMES.md`.
5. `node test/conformance.mjs --update` if an example uses the scheme, then run it without `--update`.

To extend a scheme for one dataset only, put the rules in the dataset's `schemes` instead.
