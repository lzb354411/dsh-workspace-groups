# ADAPT-0.3.0-rc.2 —— 宿主升级到 DSH 0.3.0-rc.2（2026-12-15）

> 一句话：宿主从 **0.3.0-rc.1** 升到 **0.3.0-rc.2**。本轮只发现一处插件面变化——官方
> `@deepseek-ai/dsh-client-ui-workspace` 的 **Node 半边**（`lib/index.js`）新增了 `Config`
> （`recentViewLimit`，`.volatile()`）；客户端产物 `lib/client.js` 与 rc.1 **逐字节相同**。
> 因此适配 = 把 fork 的 Node 半边同步成 rc.2 版本 + 版本号/声明/探针升到 rc.2，客户端补丁一条不用改。

## 一、事实（本轮逐项核对）

| 项 | 值 | 证据 |
|---|---|---|
| 宿主版本 | `0.3.0-rc.2` | `DeepSeek Harness.exe` FileVersion；`dsh.cmd --version` 输出 `0.3.0-rc.2` |
| 官方包版本 | `@deepseek-ai/dsh-client-ui-workspace@0.3.0-rc.2` | asar 内 `package.json` |
| 官方 `lib/client.js` | 269615 B，SHA256 `73c9ba05842d2f8334469a4a8f50659d48663e103e282126bdc0cf8d45785706` | 与 `src/upstream/ui-workspace.client.js`（rc.1 副本）**逐字节一致** |
| 官方 `lib/index.js` | 638 B，SHA256 `8162209687aaaeac7a976011fac027dc838acb6453e3bff515dd4d5f9474108e` | rc.1 为 453 B 空 `apply`；rc.2 新增 `Config` |
| 实装 fork（已装） | `0.3.0-rc.1+wsg.4`，`lib/client.js` 348583 B 与仓库产物一致 | live `node_modules/@deepseek-ai/dsh-client-ui-workspace` |
| 实装插件（已装） | `@lzb354411/dsh-workspace-groups@0.2.0`，`engines.dsh=^0.3.0-rc.1` | live `node_modules/@lzb354411/dsh-workspace-groups/package.json` |

## 二、为什么现在会“不匹配”

1. **兼容判定本身不拒载**：0.3.0-rc.2 的 `dsh-app-boot` 用
   `semver.satisfies(runtimeVersion, range, { includePrerelease: true })` 判定 `engines.dsh`；
   `^0.3.0-rc.1` 匹配 `0.3.0-rc.2`（已用 semver 实测 `true`）。所以只放宽范围不会修好任何东西。
2. **真正缺的是 Node 半边的 rc.2 变更**：rc.2 官方 `ui-workspace/lib/index.js` 导出了
   `Config = z.object({ recentViewLimit: z.natural().default(10).volatile() })`；客户端 `apply(ctx, config)`
   读 `config.recentViewLimit`。我们的 fork 的 `lib/index.js` 还是 rc.1 的空 `apply`（不带 `Config`），
   于是同一负载的客户端读不到 rc.2 期望的 `Config` 字段（`config.recentViewLimit` 为 `undefined`），
   而且 rc.2 宿主给该行做 volatile 配置投影时也没有声明可投影。
3. **客户端零差异**：rc.2 的 `lib/client.js` 与 `src/upstream/ui-workspace.client.js` 逐字节相同，
   所有补丁锚点（①、A–E2、适配 A、插点）在 rc.2 里命中次数与 rc.1 完全一致（构建期闸门逐条验证）。

## 三、改法（最小改动）

| 文件 | 改动 |
|---|---|
| `fork/lib/index.js` | 换成 rc.2 官方 Node 半边（带 `Config`）；**去掉了 asar 重写留下的首行 `ap` 噪声**（官方 raw `apimport…` 无法解析，我们的副本为合法 `import…`） |
| `src/upstream/ui-workspace.client.js` | 从 rc.2 asar 重取（内容不变，哈希 pin 不变） |
| `src/upstream/ui-workspace.index.js` | 从 rc.2 asar 重取（638 B） |
| `src/patches/patches.mjs` | 探针 `__wsgForkLoaded` 从 `0.3.0-rc.1+wsg.4` → `0.3.0-rc.2+wsg.5` |
| `plugin/package.json`、`fork/package.json` | `engines.dsh` / peer / fork `version` 升到 `^0.3.0-rc.2` / `0.3.0-rc.2+wsg.5` |
| `tools/build-fork.mjs` | `UPSTREAM_PIN.version` → `0.3.0-rc.2`（哈希/字节不变） |
| 测试 | 更新版本串断言 |

**不改**：`src/patches/` 的 8 条锚点与适配、`src/grouping/`、`plugin/cordis.patch.yml`、安装/归档脚本。

## 四、验证

```powershell
node tools\extract-upstream.mjs "C:\Users\14544\AppData\Local\Programs\DeepSeek Harness\resources\app.asar" src\upstream
node tools\build-fork.mjs --selftest   # 空改动仍与官方原文逐字节一致
node tools\build-fork.mjs              # 全部锚点命中 1 次
node test\run-tests.mjs && node test\host-state.test.mjs && node test\build-check.test.mjs && node test\release.test.mjs
```

（实装区为 C 盘，按规则需用户确认后另行执行。）

## 五、备注

- rc.2 的 asar 产物仍有打包重写痕：`lib/client.js` 首行 `>`；`package.json` 首行多一个 `}` 且末尾丢一个 `}`；
  某些 `lib/index.js` 首行带 2–3 字节噪声（如 `apimport`），**不能直接放进 fork 运行**——fork 的副本已剥掉该噪声。
- rc.2 的官方包新增 `Config` 是唯一插件面变更；0.3.0-rc.2 的升级指南只有 cua-native-cleanup（与 UI 无关），
  0.3.0-rc.1 的升级指南是 cua-bundle-retired（与工作区分组无关）。
