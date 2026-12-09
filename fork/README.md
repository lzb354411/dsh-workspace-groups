# @deepseek-ai/dsh-client-ui-workspace (workspace-groups fork)

This package contains the modified DeepSeek Harness workspace sidebar client used by `@lzb354411/dsh-workspace-groups`.

It is not meant to be published or installed directly. The parent package bundles it under the official module name because DSH validates the package root name when resolving client entries.

## Upstream

- Package: `@deepseek-ai/dsh-client-ui-workspace`
- Version: `0.2.1-rc.5`
- Source: https://github.com/deepseek-ai/deepseek-harness
- License: MIT, see `LICENSE`

The upstream client is preserved byte-for-byte under `src/upstream/` in the repository. `tools/build-fork.mjs` applies the recorded anchors in `src/patches/` and injects `src/grouping/` to produce `lib/client.js`.

## Compatibility

Targets the DSH `0.2.2` line, including `0.2.2-rc.3`. The fork version is `0.2.1-rc.5+wsg.3`.
