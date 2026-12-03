# Next

Notes for the next version. Nothing here is decided.

## Model
- Evaluate conditions against a supplied context (who, from where, with which factors), instead of only carrying them.
- Conditional denies.
- Time: a scrubber that moves "as of", so expiry and pending access can be watched.
- Session and token lifetime as properties of a route.
- A diff between two datasets: access added, removed, and newly attainable.

## Engine
- Keep the dataset inside the WebAssembly module between calls, to stop paying for the JSON crossing on every request.
- All shortest routes, and edge dominance, as an alternative to counting routes for choke points.
- "What if": remove an edge and report which findings close.

## Views
- Aggregation for large graphs: collapse a group, a role or a realm into one node with a count.
- A federation view of its own: authorities and realms only.
- A WebGL renderer when graphs outgrow the canvas.
- Per-view image export.

## Schemes
- Huawei Cloud, DigitalOcean, Okta, Google Workspace, Salesforce, Snowflake, ServiceNow: each needs a reference to verify against first.
- Score the Alibaba and Tencent verb rules against full action lists.
- Check the AWS managed policy reductions against the policy documents.
- A way for a scheme to say that a permission needs a second permission to matter (`iam:PassRole` with a service's create action).

## Data in
- Example exporters for one feed of each source class.
- A command-line validator.

## With Topoyaki
- A pivot option in Topoyaki, so the link works from the map as well as to it.
