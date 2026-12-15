# @deepseek-ai/dsh-client-ui-workspace (workspace-groups fork)

This package contains the modified DeepSeek Harness workspace sidebar client used by `@lzb354411/dsh-workspace-groups`.

It is not meant to be published or installed directly. The parent package bundles it under the official module name because DSH validates the package root name when resolving client entries.

## Upstream

- Package: `@deepseek-ai/dsh-client-ui-workspace`
- Version: `0.3.0-rc.2`（客户端 `lib/client.js` 与 rc.1 相同；Node 半边 `lib/index.js` 为 rc.2 版）
- Source: https://github.com/deepseek-ai/deepseek-harness
- License: MIT, see `LICENSE`

The upstream client is preserved byte-for-byte under `src/upstream/` in the repository. `tools/build-fork.mjs` applies the recorded anchors in `src/patches/` and injects `src/grouping/` to produce `lib/client.js`.

## Compatibility

Targets the DSH `0.3.0-rc.2` line. The fork version is `0.3.0-rc.2+wsg.5`.
