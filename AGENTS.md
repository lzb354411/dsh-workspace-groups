# 插件-侧栏工作区分组-202610 — 项目规则（L3 项目级）

> 场景：`02-dsh-dev` ｜ 场景根：`E:\2-agent-hub\02-dsh-dev`
> 本文件自包含：DSH 只加载 cwd 下的 `AGENTS.md`，不向上查找。
> 上级：`~/.dsh/AGENTS.md`（G0 全局，安全底线不可覆盖）。

## 1. 工作规则

- 先读 `README.md` 和本文件，再开工。
- 文件放对应区域：文档进 `docs/`，源码与工作文件进 `dev/`，交付产物进 `out/`。
- 开工先确认目标与完成判据；能直接做就直接做。
- 完成前跑通验证；不用“看起来没问题”代替验证。
- 同一问题修 3 次未过 → 停止，记录现场并报告。

## 2. 文件区域

| 区域 | 放什么 |
|---|---|
| `docs/` | 文档、说明、调研、决策记录 |
| `dev/` | 源码、脚本、配置、测试、工作文件 |
| `out/` | 交付产物（给人看的最终结果） |
| `HANDOFF.md` | 交接记录（上下文将满或用户要求交接时写） |

- 存量项目可能没有这些目录：按需创建，不强制迁移、不预建空目录。

## 3. 本场景特例

- 结构补充：插件 / 技能 / 预设包在 `dev/` 下按各自技术栈生长；构建产物进 `out/`。
- 开发区与实装区隔离：开发区 `E:\2-agent-hub\02-dsh-dev`；实装区 `C:\Users\14544\.dsh\`，运行工具链在 `~\.dsh\tools\`，实装侧暂存包库在 `~\.dsh\profiles\desktop\_packages\<版本>\`，实装副本 `~\.dsh\profiles\desktop\node_modules\` 是唯一运行真相。实装或改配置前先问用户。
- 实装闭环（四步缺一不算完成）：构建到 `out/` → 复制到 `~\.dsh\profiles\desktop\_packages\<版本>\` → 改 `~\.dsh\profiles\desktop\package.json` 的 `file:` 指向 `_packages\<版本>\` → 在 profile 目录 `pnpm install` 后重启外壳。完成判据：重启后新功能在界面可见。
- 产物规则：`out/` 只放可安装的包，不放源码与 `node_modules`。
- 禁止事项：手工复制文件进 `node_modules\`；`file:` 指向 `E:\2-agent-hub\...` 或归档区；技能配置写死盘符路径；`package.json` 留 BOM（改完必须去 BOM，否则 `pnpm` 无法解析）。
- 排障入口：插件装了不生效查 `~\.dsh\profiles\desktop\.plugin-manager\logs\`；技能不生效查 `~\.agents\skills\`；预设看不到查 `package.json` 的 `dsh.profile.bundles`。
- Git 忽略（本场景额外）：`*.log`、`.pnpm-store/`。
- 项目要点：开发与实装分离、重启后界面可见才算完成、改 JSON 去 BOM。

## 4. 记忆更新

- 出现新的要求、重点、约定、坑 → 更新本文件或 `docs/` 下项目记忆文件。
- 更新前先读现有内容；只增改必要条目，保持简短。

## 5. 收尾

- 报告：完成项、未完成项、验证结果、风险、产物绝对路径。
- 上下文将满或用户要求交接 → 写 `HANDOFF.md`：当前目标、已完成、下一步、走不通的路。
