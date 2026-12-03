# ADR 0008: Federation and provisioning as edges, with realm-wide targets

- **Status:** Accepted; release 0.1.
- **Date:** 2026-12-03
- **Decided by:** Mehmet Yilmaz (cablepull)

## Context

Who an identity is, and that it exists at all, usually comes from somewhere else: an identity
provider signs it in, a directory or SCIM client creates it. Control of that somewhere is control
of the identity.

## Decision

1. **`federates`** runs from an authority to what accepts its word; **`provisions`** from a source to what it creates and maintains. Both carry a `protocol`.
2. **Either may target a realm.** Federating to a realm covers every principal in it; provisioning a realm covers its principals and groups.
3. **Each node reports `federatedBy` and `provisionedBy`.**
4. **In attainable reach,** controlling an authority means controlling what it issues, federates and provisions; a provisioning identity controls what it provisions.
5. **A local or manually provisioned account inside a federated or provisioned realm is a finding.**
6. **Permissions that change who a realm trusts carry the hazard `federation`** in every scheme that has them.

## Consequences

- A federated realm with one compromised identity provider shows every principal in it as attainable. That is the point.
- Protocol is descriptive. The engine does not model assertion contents or attribute mapping.
