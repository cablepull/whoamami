# Whoamami for language models

The working instructions are the skill: [../skills/whoamami/SKILL.md](../skills/whoamami/SKILL.md).
To use it with Topoyaki: [../skills/topoyaki-whoamami/SKILL.md](../skills/topoyaki-whoamami/SKILL.md).

This page is the short reference.

## What it is

A browser front end that answers who can reach what, how, and who says so. It collects nothing.
You give it one JSON dataset.

## The whole API

```js
Whoamami.start(element, { datasets: [{ title, data }], dataset, view, select, mode, engine, schemes, schemeBase, pivots, onState })  // resolves to app
app.select(id); app.setView(view); app.finding(id); app.load(dataset); app.evidence(); app.analysis; app.state
Whoamami.registerScheme(definition); Whoamami.loadSchemes(ids, base); Whoamami.schemes; Whoamami.icons
Whoamami.engineJS.analyze(ds) | .reach(ds, from, mode, block) | .who(ds, to, action, mode, block) | .matrix(ds, mode, block) | .provenance(ds, subject)
Whoamami.text.forModel(analysis, meta) | .findingsCsv(analysis, meta) | .sentence(finding, Whoamami.text.index(analysis))
```

Views: `strata`, `realms`, `reach`, `matrix`, `findings`, `provenance`, `text`, `schemes`.
Modes of reach: `entitled`, `attainable`. `block`: condition kinds to treat as barriers.

## Where to look

| Need | File |
|---|---|
| The dataset format | [INPUT-CONTRACT.md](INPUT-CONTRACT.md), [dataset.schema.json](dataset.schema.json) |
| Every term and rule | [ONTOLOGY.md](ONTOLOGY.md), [ontology.json](ontology.json) |
| Every permission scheme | [SCHEMES.md](SCHEMES.md), [schemes/index.json](schemes/index.json) |
| How it works | [INTERACTIONS.md](INTERACTIONS.md) |
| Why it is this way | [adr](adr/README.md) |
| Four complete datasets | [../examples/data](../examples/data) |
