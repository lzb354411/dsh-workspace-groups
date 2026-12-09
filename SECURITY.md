# Security

## Supported version

`0.1.0`

## Security boundary

This project is intended for a trusted local DeepSeek Harness desktop profile. It registers one same-origin JSON route at `/dsh-workspace-groups/state`. Reads return the current group state; writes require the `x-dsh-workspace-groups: 1` header and a validated body. The header blocks cross-site simple requests but is not a substitute for authentication.

Do not expose the Harness web server to an untrusted network. If DSH is reachable through a reverse proxy or remote-access plugin, protect it with the access controls provided by that layer.

The plugin does not send workspace or group data to a third-party service. Group state is stored at `<DSH_HOME>/storages/workspace-groups.json`; backups use the `.bak-*` suffix and are limited to five files.

## Reporting

Report a suspected vulnerability through the repository's GitHub Security Advisory page:

https://github.com/lzb354411/dsh-workspace-groups/security/advisories/new
