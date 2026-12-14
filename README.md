# dsh-workspace-groups

给 DeepSeek Harness（DSH）侧栏的工作区列表加自定义分组。可以新建、重命名、删除和排序分组，把工作区拖进组或跨组移动，也可以从分组菜单直接新建工作区。工作区、会话和官方操作仍由 DSH 管理。

当前开发版本：`0.2.0`（对应 DSH `0.3.0-rc.1`）。上一个发布版本是 `0.1.0`，见 [GitHub Release v0.1.0](https://github.com/lzb354411/dsh-workspace-groups/releases/tag/v0.1.0)。fork 运行标记为 `0.3.0-rc.1+wsg.4`。

## 安装

需要 DSH **`0.3.0-rc.1` 线**（`engines.dsh = "^0.3.0-rc.1"`，不再支持 `0.2.x` 宿主）、Node `>=24.22.3`，以及 PowerShell 7（`pwsh`）用于运行安装器与打包脚本。

下载 GitHub Release（或本轮 `out/` 下）的 `dsh-workspace-groups-0.2.0.zip`，解压后双击 `install.bat`。脚本会：

1. 备份 profile 配置和已有目标包。
2. 把插件与 fork 复制到 `~\.dsh\profiles\desktop\_packages\0.2.0\`。
3. 把插件依赖改为实装侧相对路径 `file:../dsh-workspace-groups-fork`。
4. 更新 profile 的 bundle 与 dependency，运行 `pnpm install --config.auto-install-peers=false`。

安装器支持 `-WhatIf`，只查看计划，不写实装区：

```powershell
pwsh -NoProfile -File .\install.ps1 -WhatIf
```

开发区路径不会写进 profile。`tools/sync.mjs` 只用于开发预览，刷新页面可见，但重启后可能被 `_packages` 中的旧版本还原。

**验收状态**：`0.2.0` 已通过自动化测试（65 + 19 + 2 项）、构建闸门与打包检查，并做了两项不依赖浏览器的运行期核对（见 `ADAPT-0.3.0-rc.1.md` 第四节）。**尚未完成**：真机确认（重启后侧栏是否出现「＋ 新建分组」、`__wsgForkLoaded` 是否为 `0.3.0-rc.1+wsg.4`）；`0.2.1-rc.5+wsg.3` 之上的历史验收结论见 `ACCEPTANCE.md`。

## 使用

1. 侧栏顶部点「＋ 新建分组」。
2. 把工作区拖到组头，或从工作区「…」菜单选「移到分组…」。
3. 点组名左侧箭头收起或展开；组头「…」可重命名、删除组，也可「＋ 新建工作区…」。
4. 切到官方「按工作区 / 按工作区树 / 单列表」视图时，显示官方列表。

## 数据与回滚

分组状态保存在 `<DSH_HOME>\storages\workspace-groups.json`。覆盖前自动保留最多 5 份 `.bak-*`，文件是 UTF-8 无 BOM、两空格缩进的 JSON。

卸载不会删除工作区、会话或分组数据文件：

```powershell
dsh plugin --profile desktop remove @lzb354411/dsh-workspace-groups
```

使用归档安装时，也可双击 `rollback.bat`。脚本只移除 profile 中的插件注册并运行 `pnpm install`，保留 `_packages` 和分组数据，便于恢复。两种方式都需要重启 DSH 才能恢复官方列表。

## 开发与验证

```powershell
npm run build     # 锚点式构建 fork/lib/client.js
npm run check     # 只校验；产物缺失或过期时非零退出
npm test          # 分组单测、Host 测试、构建检查、发布装配检查
npm run package   # 生成 out/ 下的 GitHub Release ZIP，不执行发布
```

构建链：

```text
src/upstream/（官方 0.3.0-rc.1 逐字副本，压缩产物）
+ src/patches/（7 条核心锚点 + 1 条 0.3.0-rc.1 适配）
+ src/grouping/（分组层）
→ tools/build-fork.mjs
→ fork/lib/client.js
```

`npm run package` 生成的归档同时包含 `dsh-workspace-groups/` 与 `dsh-workspace-groups-fork/`，安装器按 `file:` 相对依赖装入实装侧。

**为什么不发 npm**：DSH 解析客户端条目时会校验包根 `package.json.name` 必须等于官方模块名 `@deepseek-ai/dsh-client-ui-workspace`，而 npm 不允许在该作用域发布。改用 npm alias 或 `bundledDependencies` 后，`pnpm` 安装得到的仍是官方客户端；实测两次 tarball 安装都只加载到官方客户端（205077 字节、无 fork 标记），因此 npm 渠道不可用，只提供归档安装。

## 兼容与已知边界

- 目标宿主为 DSH `0.3.0-rc.1` 线。fork 基座就是官方 `0.3.0-rc.1` 的客户端产物，0.2.2 时代的
  `workspace.picker` 席位、`Menu.anchorRef`、行首 `inline` 三条适配已由官方自带并删除，详见 `ADAPT-0.3.0-rc.1.md`。
- 官方 0.3.0 的工作区行「…」走 `ctx.contextMenus` 上下文菜单；分组项由分组层拼进同一份菜单清单。
- 只支持单层分组，不做多设备或多人同步。
- 两个窗口同时编辑时仍采用整份状态写回。重新获得焦点会刷新 Host 状态，但极短时间内的并发覆盖无法完全避免。
- 状态路由只供 DSH 页面同源调用，并带自定义请求头。不要把 DSH Web 服务暴露到不受信网络，详见 `SECURITY.md`。

## 文档

| 文件 | 内容 |
|---|---|
| `SPEC.md` | 功能需求与边界 |
| `PLAN.md` | 历史实施方案 |
| `PROGRESS.md` | 开发时间线与当前快照 |
| `ACCEPTANCE.md` | 历史验收与发布候选验证 |
| `ADAPT-0.3.0-rc.1.md` | 本轮宿主适配根因与补丁（0.3.0-rc.1） |
| `ADAPT-0.2.2-rc.3.md` | 上一轮宿主适配记录（fork 仍以 0.2.1-rc.5 为基座的时期） |
| `REVIEW-1.md`、`REVIEW-2.md` | 独立审查与处置 |
| `VERIFY-2.md`、`VERIFY-3.md` | 真机通道与基座迁移复核 |
| `NOTES.md` | 决策、事故与排障留痕 |
| `SECURITY.md` | 安全边界与报告方式 |

## 许可

本项目以 MIT 发布，见 `LICENSE`。`src/upstream/` 与 `fork/` 包含 DeepSeek Harness 官方 `@deepseek-ai/dsh-client-ui-workspace` 的 MIT 派生代码，版权与许可证原文保留在 `fork/LICENSE`，来源见 `src/upstream/README.md` 与 `NOTICE.md`。
