# What the permission schemes were checked against

Run on 2026-12-02 and 2026-12-03 with `node ontology/tools/verify.mjs <folder>`, where the folder
holds the reference files listed below. Every check passed. The tool exits non-zero if one fails,
so it can be re-run whenever a scheme changes.

A scheme covers a system's permissions by rule. **No scheme lists every permission**, and the
figures below say how far the rules go.

## Results

| Scheme | Check | Result |
|---|---|---|
| `aws-iam` | Every action named outright exists in the published list | pass |
| `aws-iam` | Rules scored against AWS's own access level for each action | 23,252 published actions. Of the 23,222 with a known level, 95.8% land in the same level (read, write, or permissions management). 8,415 fall to the default rule (write). Disagreements: 244 read counted as write, 137 write as read, 272 permissions management as write, 236 write as permissions management, 43 and 35 between read and permissions management. |
| `gcp-iam` | Every permission named outright exists | pass |
| `gcp-iam` | Coverage | 10,129 published permissions; 62.5% matched by a specific rule; 3,801 fall to the default (write). Google publishes no access level to score against. |
| `gcp-iam` | Named predefined roles exist | pass |
| `azure-rbac` | Every operation named outright exists | pass |
| `azure-rbac` | Every published operation ends in read, write, delete or action | 23,289 operations, none end otherwise |
| `azure-rbac` | Built-in role definitions match the published ones | 5 of 5 (Owner, Contributor, Reader, User Access Administrator, Role Based Access Control Administrator) |
| `entra-roles` | Role names exist; privileged label taken from the reference | 23 role names found, reference dated 2026-11-03 |
| `microsoft-graph` | Every permission named outright exists | 26 found among 1,038 published |
| `oidc-scopes` | Scope names appear in the specification | 6 of 6 |
| `yandex-cloud` | Every role named outright exists | pass |
| `yandex-cloud` | Coverage | 728 role definitions; 88.6% matched by a specific rule; 83 fall to the default (write) |
| `linux-capabilities` | Capability names appear in the kernel header | 41 of 41 |
| `windows-privileges` | Privilege names appear in the reference | 36 of 36 |
| `windows-file` | File access right constants appear in the reference | 17 of 17 |
| `active-directory` | Right names and extended right names appear in the references | 19 of 19 and 25 of 25 |
| `postgresql` | Privilege keywords appear in the documentation source | 15 of 15 |
| `vault` | Capabilities appear in the documentation source | 10 of 10 |
| `kubernetes-rbac` | Verbs and special verbs appear in the documentation source | 12 of 12 |
| `github` | Role names appear in the documentation source | 5 of 5 |

## Checked by reading, not by the tool

| Scheme | What was read | When |
|---|---|---|
| `alibaba-ram` | The RAM authorization reference: all `ram:` actions named in the scheme, `sts:AssumeRole`, and each action's access level. System policy names from Alibaba Cloud documentation. | 2026-12-02 |
| `tencent-cam` | Preset policy names and the `service:Action` form, from Tencent Cloud documentation. | 2026-12-02 |
| `oci-policy` | The four verbs, their order, and the family resource-type names, from the policy reference. | 2026-12-02 |
| `ibm-cloud-iam` | The four platform management roles and three service access roles. | 2026-12-02 |

## Not checked for this release

These are from stable knowledge of the platforms and are labelled so in each scheme's `verified` text:

- `windows-file`: generic and standard access rights (`GENERIC_ALL`, `WRITE_DAC`, `WRITE_OWNER`, `READ_CONTROL`) and the simple permission names (`FullControl`, `Modify`, `ReadAndExecute`).
- `postgresql`: role attributes (`SUPERUSER`, `CREATEROLE`, `BYPASSRLS`, `REPLICATION`, `CREATEDB`).
- `oci-policy`: the individual IAM and secret resource-type names used in the hazard rules.
- `posix-mode`, `sudoers`: standard syntax.
- `alibaba-ram`, `tencent-cam`: the verb rules beyond the named actions are not scored against a full action list.
- `aws-iam`: the named sets `PowerUserAccess`, `ReadOnlyAccess` and `SecurityAudit` are reduced to actions from knowledge of what those managed policies are for, not from their policy documents.

Which permissions carry which **hazard** is Whoamami's own judgement throughout. No vendor publishes it.

Not included at all, because nothing was verified: Huawei Cloud, DigitalOcean, and SaaS products
beyond GitHub and Microsoft Graph.

## Reference files

| File the tool expects | Source |
|---|---|
| `aws.json` | `aws/iam_definition.json` from github.com/iann0036/iam-dataset (MIT), which aggregates the AWS Service Authorization Reference |
| `gcp.json`, `gcproles.json` | `gcp/permissions.json`, `gcp/predefined_roles.json` from the same dataset |
| `azops.json`, `azroles.json` | `azure/provider-operations.json`, `azure/built-in-roles.json` from the same dataset |
| `entra.md` | `docs/identity/role-based-access-control/permissions-reference.md` from github.com/MicrosoftDocs/entra-docs |
| `graph.md` | `concepts/permissions-reference.md` from github.com/microsoftgraph/microsoft-graph-docs-contrib |
| `oidc.txt` | openid.net/specs/openid-connect-core-1_0.txt |
| `yc-roles.txt` | one line per file under `en/_roles` in github.com/yandex-cloud/docs, path separators as dots |
| `cap.h` | `include/uapi/linux/capability.h` from github.com/torvalds/linux |
| `winpriv.md`, `ntfs.md`, `adrights.md` | `SecAuthZ/privilege-constants.md`, `FileIO/file-access-rights-constants.md`, `ADSchema/extended-rights.md` from github.com/MicrosoftDocs/win32 |
| `adenum.md` | `xml/System.DirectoryServices/ActiveDirectoryRights.xml` from github.com/dotnet/dotnet-api-docs |
| `pg.sgml` | `doc/src/sgml/ddl.sgml` from github.com/postgres/postgres |
| `vault.mdx` | the Vault policies concept page from github.com/hashicorp/web-unified-docs |
| `k8s.md`, `k8srbac.md` | the authorization and RBAC reference pages from github.com/kubernetes/website |
| `ghroles.md` | the repository roles page from github.com/github/docs |

None of these files is shipped. They are read to check the schemes and are not copied into them.
