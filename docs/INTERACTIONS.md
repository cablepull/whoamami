# Interactions

How Whoamami works, in UML. The diagrams are Mermaid and are tracked with the code. Where a
diagram and the code differ, the code is right and the diagram is a bug.

## 1. Where it sits

```mermaid
flowchart LR
  subgraph sources [Sources, by class]
    cp[Control plane] ~~~ iam[Identity and access] ~~~ ev[Event store] ~~~ rec[Declared record]
  end
  sources -->|exports, one claim per feed| ds[(Dataset JSON\nwhoamami: 1)]
  mods[(Scheme modules\nschemes/id.js)] -.->|loaded when a dataset names one| page
  ds --> page[Whoamami page]
  page --> people[People: graphs, matrix, findings]
  page --> models[Language models: attributed text, JSON]
  page -.->|pivot link by shared id| topo[Topoyaki]
```

## 2. Parts

```mermaid
classDiagram
  class Shell { mount(element, options) select(id) setView(id) load(dataset) evidence() }
  class Renderer { scene() project(point) draw() hit(event) }
  class Text { sentence(finding) forModel(analysis) findingsCsv(analysis) }
  class Engine { <<interface>> analyze(ds) reach(ds, from, mode, block) who(ds, to, action, mode, block) matrix(ds, mode, block) provenance(ds, subject) }
  class EngineJS { reference }
  class EngineWasm { Rust, same answers }
  class SchemeRegistry { registerScheme(def) loadSchemes(ids, base) }
  Shell --> Renderer
  Shell --> Text
  Shell --> Engine
  Shell --> SchemeRegistry
  Engine <|.. EngineJS
  Engine <|.. EngineWasm
```

## 3. The model

```mermaid
classDiagram
  class Feed { id class derivation upstream mechanism refreshSeconds }
  class Realm { id kind parent }
  class Node { id kind realm type crown ref }
  class Edge { id kind from to effect actions scheme permissions sets conditions assignment validFrom validTo protocol }
  class Claim { subject attribute value feed observedAt evidence }
  class Adjudication { subject attribute value author decidedAt }
  class Scheme { id rules sets }
  class Duty { id a b }
  Realm "0..1" <-- "*" Realm : parent
  Node "*" --> "0..1" Realm : in
  Edge "*" --> "1" Node : from, or a realm
  Edge "*" --> "1" Node : to, or a realm
  Edge "*" --> "0..1" Scheme : resolves permissions through
  Claim "*" --> "1" Feed : asserted by
  Claim "*" --> "1" Node : about a node or an edge
  Adjudication "*" --> "1" Node : overrules claims on
  Duty "*" --> "*" Node : names targets
```

## 4. Loading a dataset

```mermaid
sequenceDiagram
  participant P as Page
  participant S as Shell
  participant R as Scheme registry
  participant E as Engine
  P->>S: start(element, { datasets })
  S->>S: instantiate the WebAssembly engine, or fall back to JavaScript
  S->>R: which schemes do the edges name?
  alt not registered yet
    R->>P: add script schemes/id.js
    P-->>R: registerScheme(definition)
  end
  S->>E: analyze(dataset + scheme modules + the dataset's own schemes)
  E-->>S: nodes, edges, findings, choke points, problems
  S->>P: draw the view, fill the side panel
```

## 5. One search

```mermaid
flowchart TD
  start([start node]) --> q{next actor,\nnearest first}
  q -->|none left| done([seen, actor, bits per node])
  q --> subj[Who it counts as:\nitself, nested groups, realm chain]
  subj --> ass[assumes edges: act as the role]
  ass --> hold[holds then authenticatesAs: act as that identity]
  hold --> gr[grants: allow, less deny, within limit,\nguardrails of the target's realm]
  gr --> att{attainable\nmode?}
  att -->|no| q
  att -->|yes| hop[What the access makes possible:\ntake over groups, roles, principals;\nread stored credentials; run as the workload;\ncontrol what an authority issues, federates, provisions]
  hop --> q
```

Each question runs three searches: everything reachable, the part that needs no condition, and
the part that was granted. A node is *conditional* if only the first finds it, and *beyond
entitlement* if the third does not.

## 6. From a finding to its evidence

```mermaid
sequenceDiagram
  participant U as Analyst
  participant S as Shell
  participant E as Engine
  U->>S: select finding f7
  S->>S: highlight its nodes, edges and route
  U->>S: Export evidence
  loop each node and edge on the route
    S->>E: provenance(subject)
    E-->>S: claims, feeds, the feeds those stand on, decisions
  end
  S-->>U: whoamami-provenance/1 JSON: the finding, its statement, every claim with its evidence pointer
```

## 7. States of an edge

```mermaid
stateDiagram-v2
  [*] --> active
  active --> pending: validFrom is after asOf
  active --> expired: validTo is before asOf
  active --> removed: the winning feed says exists is false,\nor an end is removed
  note right of active: only active edges are followed
```
