# 验收记录（ACCEPTANCE）

> 当前版本：`0.1.0` ｜ 规格：`SPEC.md` v2 ｜ 更新：2026-12-09
> 证据分层：**实测** = 本轮命令或真机操作；**历史实测** = 2026-10-20 用户验收；**静态** = 源码、产物或打包检查；**未运行** = 不能据此宣称通过。

## 一、发布候选验证（0.1.0）

| 检查 | 命令或方法 | 结果 | 证据 |
|---|---|---|---|
| 上游逐字副本 | `node tools/build-fork.mjs --selftest` | 通过 | 232860 字节，SHA256 `bafd2d6eea2f82674cc0606bec13fc891e44b42fb2ac973f01cb32c735d4062f` |
| 锚点与语法 | `npm run build` | 通过 | 14/14 锚点命中，语法与两道标识符闸门通过 |
| 产物可复现 | `npm run check` | 通过 | 306223 字节，SHA256 `eef673fdb6515bb9f2d270aac7882d6c39179ce300253c32b0f4696bd9570964` |
| 构建检查失败语义 | `node test/build-check.test.mjs` | 通过 | 产物过期、缺失两种场景均非零退出 |
| 分组层单测 | `node test/run-tests.mjs` | 通过 | 65 项，0 失败 |
| Host 路由与存储 | `node test/host-state.test.mjs` | 通过 | 19 项，0 失败 |
| 发布装配 | `node test/release.test.mjs` | 通过 | manifest、归档目录、相对依赖、ZIP 均正确 |
| 插件静态标准 | `dsh-standards@1.6.12 --scope entry --entry-claim static` | 通过（无 FAIL/WARN） | 11/14 已评，DSC-03/11/14 为 not-run 或 NA，非 PASS |
| PowerShell 入口 | `pwsh -File .\install.ps1 -WhatIf`、`rollback.ps1 -WhatIf` | 通过 | 只打印计划，未写实装区 |
| 测试区 Host 运行 | 隔离测试区按归档安装后 `GET /dsh-workspace-groups/state` | 通过 | 200，返回 `{"version":1,"groups":[],"membership":{}}` |
| 测试区客户端装载 | 从 `/plugins/events` 取实际加载的 workspace 客户端 | 通过 | 306281 字节；`0.2.1-rc.5+wsg.3`、`wsg-grouping-3`、`WSG_renderTree` 均命中 |
| 测试区回滚 | `rollback.ps1` 后读 profile | 通过 | 插件依赖与 bundle 行均移除，profile 恢复只有官方两条 bundle |
| F14 真机点击 | 分组菜单新建工作区、取消、失败路径 | 未运行 | 自动化不跑 React 交互，需用户在界面上点 |
| 连续 3 天稳定性 | 用户实际使用 | 未运行 | 不能提前宣称通过 |

npm 分发实测结论（已放弃该渠道）：

| 尝试 | 结果 |
|---|---|
| npm alias 安装 fork | DSH 校验包根 `name` 必须等于官方名，alias 包名为 scoped 名 → 条目被丢弃 |
| `bundledDependencies` + pnpm | pnpm 不按 npm 语义使用内置依赖，安装后加载官方客户端 205077 字节，无 fork 标记 |

## 二、功能验收状态

| 编号 | 要求 | 当前结论 | 说明 |
|---|---|---|---|
| F1 | 默认分组视图 | 历史实测通过 | 2026-10-20 用户验收；本轮未重跑界面 |
| F2 | 新建组与空名提示 | 历史实测通过 | 提示由渲染期派生，带 `aria-invalid` |
| F3 | 重命名组，成员不变 | 历史实测通过 | — |
| F4 | 删除组只删组 | 历史实测通过 | 工作区与会话保留 |
| F5 | 收起/展开并记住 | 历史实测通过 | 视图状态存 localStorage |
| F6 | 组排序与取消拖动 | 历史实测通过 | — |
| F7 | 拖进组，会话跟随 | 历史实测通过 | — |
| F8 | 「移到分组」菜单 | 历史实测通过 | 与拖动共用归属写入 |
| F9 | 未分组兜底 | 历史实测通过 | 不可改名、不可删除 |
| F10 | 官方工作区操作保留 | 历史实测通过 | 新增、重命名、删除、排序 |
| F11 | 官方其他功能保留 | 历史实测通过 | 搜索、会话菜单、快捷键、三视图 |
| F12 | 同名与超长组名 | 历史实测通过 | 同名允许，超长裁剪并显示全名 title |
| F13 | 删除工作区不留残骸 | 历史实测通过 | 当前语义是渲染忽略悬空记录，**不做后台自动写回清洗** |
| F14 | 分组菜单直接新建工作区 | 代码与自动化通过，真机待验 | 14 条锚点、纯函数与结构锁通过；尚未在界面点击 |

## 三、独立审查处置

### REVIEW-1（2026-10-20）

1 Critical、4 Important、6 Minor 均已处置。Critical 采用焦点刷新与写回门控缩小并发覆盖窗口，并在 README 记录边界；I1–I4 已修；拖动等价性穷举 1132 例无差异。

### REVIEW-2（2026-11-01）

0 Critical、2 Important、6 Minor 均已处置。两条 Important 分别补了上游原文标识符闸门与反目标结构锁；M-1、M-2、M-3、M-6 已修；M-4 的错误设计理由已更正；M-5 按设计保留并注明。

### 发布前复核（2026-12-09）

- 修复 `build-fork --check` 在产物缺失或过期时仍返回 0 的问题。
- 修复 membership 的组 id 未 trim，导致有效归属被当残骸删除的问题。
- 移除 npm 包的 `private`、无效 `types`/`exports`；补 README、LICENSE、NOTICE、SECURITY、中英文 locale 与原创图标。
- 安装器改为实装侧 `_packages` 流程，先备份、失败恢复 profile 配置，并支持 `-WhatIf`。
- 收敛 `sync.mjs` 的 fork 安全闸，避免把官方原件误覆盖。
- 放弃 npm 分发，只提供 GitHub Release 归档（理由见第一节）。

## 四、已知边界

- 两个窗口同时编辑仍可能整份覆盖；焦点刷新只能缩小窗口，不能消除并发冲突。
- fork 基座为 rc.5，0.2.2 的新上下文菜单与部分行尾席位仍走旧 Slot 路径。
- 状态路由不是独立认证服务，只应在受信本地或受 DSH 访问控制保护的环境使用。
- 当前 desktop profile 未实装 0.1.0；安装后仍需重启并完成 F14 真机验收。

## 五、历史用户确认

2026-10-20 用户原话：「验收通过，删除临时产物，新建github仓库并推送远端，作废口令。」该确认对应当时的 F1–F13 版本，不代表 0.1.0 的 F14 与 rc.3 界面交互已经验收。
