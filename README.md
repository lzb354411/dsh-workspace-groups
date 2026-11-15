> 本目录规则：`~/.dsh/AGENTS.md`（全局）；本 README 说明本项目自身。

# dsh-workspace-groups（DSH 侧栏工作区分组）

## 一、项目说明

给 DeepSeek Harness（DSH）侧栏的工作区列表加**自定义分组**：可以新建/重命名/删除「组」，把真实工作区拖进组里，组内与跨组都能拖动排序，组可以收起/展开并记住状态；还能在分组标题的「…」菜单里**直接新建工作区**（选文件夹 → 自动落进这个组），省掉"新建完再拖进去"这一步；官方原本的三视图、会话行菜单、搜索、置顶/归档/派生、快捷键等**一字不改地保留**。

给谁用：本机用户自己（不是多人协作工具）。为什么这么做：官方只提供「按工作区分区 / 按目录树嵌套 / 单列表」三种固定分组，无法自定义类别，也无法把不相关目录放进同一个类别。

**它是怎么实现的（一句话）**：官方 `@deepseek-ai/dsh-client-ui-workspace` 的**客户端半边**被取出来（MIT，逐字副本在 `src/upstream/`，当前基座 **官方 rc.5**），在它上面用**锚点式改动**加了一层分组，产物装成**同名副本包**（`fork/`，版本 `0.2.1-rc.5+wsg.1`）；再由本插件的组合补丁把**内置那一行停用**、让同名副本顶上。为什么必须这么绕：① 官方该条目被**9 个包 `inject`**，名字绝不能改；② `sidebar.workspaces` 的 5 个子槽位（会话行菜单等）**由官方 entry 独占声明**，别人不能重声明——只「遮蔽渲染」会丢功能。

## 二、怎么跑

**装进 DSH（系统级操作；本机已装）**：走下面「实装闭环」的第 2–4 步（产物 → `staging\` → 实装侧 `_packages\v1\` → 在 profile 里 `pnpm install`）。**不要**把开发区的路径写进 profile 的 `file:` 依赖 —— L3 场景规则明确禁止（生产加载路径必须指向实装侧 `~\.dsh\profiles\desktop\_packages\<版本>\`）。

**开发循环**：

```powershell
node tools\build-fork.mjs     # 锚点式合成 → fork\lib\client.js（锚点不命中即失败）
node test\run-tests.mjs       # 零依赖单测 + 产物断言（含反目标快照 J1）
# ① 只看效果（快，但会被下一次 pnpm 装载还原）：拷进 profile 的 node_modules → 刷新页面即可见
node tools\sync.mjs
# ② 正式生效（重启后仍在）：走下面的「实装闭环」，否则 DSH 一重启就回到 _packages 里的旧版本
```

**实装闭环（2026-11-01 起按 L3 场景规则；这是唯一"重启后仍在"的路径）**：

| 步 | 做什么 | 判据 |
|---|---|---|
| 1 | `node tools\build-fork.mjs` | 14 条锚点（核心 7 + 0.2.2 宿主适配 7）全命中、语法与两道标识符闸门通过 |
| 2 | 复制 `fork\lib\client.js` → `E:\2-agent-hub\02-dsh-dev\staging\v1\dsh-workspace-groups-fork\lib\client.js` | 字节数/SHA256 与产物一致 |
| 3 | 复制同一个文件 → `~\.dsh\profiles\desktop\_packages\v1\dsh-workspace-groups-fork\lib\client.js`（实装侧暂存包库 = 安装源） | 同上 |
| 4 | 在 `~\.dsh\profiles\desktop` 跑 `pnpm install` | node_modules 里的副本与上面两份逐字一致 |
| 5 | 重启 DSH 外壳 | `globalThis.__wsgForkLoaded === "0.2.1-rc.5+wsg.2"` 且 `__wsgGrouping.version === "wsg-grouping-3"` |

> ⚠ **2026-11-01 踩过的坑（别重演）**：只做第 ① 步（`sync.mjs` 写 `node_modules`）时，刷新页面确实立刻生效；但**DSH 重启时 pnpm 会按 profile 的 `file:` 依赖从 `_packages\v1\` 重新装载**，把 `node_modules` 里的改动整份还原 → 界面上的新功能"用着用着就没了"。所以任何要留下来的改动都必须走完 ②。
> ⚠ `staging\v1\dsh-workspace-groups-fork` 是**实装权威产物**：2026-11-01 由「运维-DSH全量体检」项目把它从 rc.2 基座**迁移到 rc.5**（宿主同期也是 rc.5）。本项目已在同日把 `src\upstream\` 换成官方 rc.5 副本（见 `src/upstream/README.md`），所以从本工程重跑构建**不会再**把它退回 rc.2。

**自测**：

```powershell
node tools\build-fork.mjs --selftest   # 不做任何改动时，产物必须与官方原文逐字节一致
node tools\build-fork.mjs --check      # 产物是否是最新的
node test\run-tests.mjs                # 分组层纯函数单测 + 产物静态断言
node test\host-state.test.mjs          # Host 半边存取逻辑（假 ctx + 临时目录）
```

**卸载 / 回滚（一键）**：双击 `rollback.bat`，它卸掉本插件 → 组合补丁随包消失 → **官方那一行自动恢复**，然后重启 DSH。整份恢复用安装前备份：`<备份根>\_backup\20261020-104056\<用户主目录>\.dsh\profiles\desktop\`。

**分组数据在哪**：`<DSH_HOME>\storages\workspace-groups.json`（人可读 JSON，UTF-8 无 BOM、两空格缩进；覆盖前自动留 `.bak-<时间戳>`，最多 5 份）。最坏情况只丢分组，工作区与会话不受影响。

## 三、开发计划与阶段

| 阶段 | 内容 | 状态 |
|---|---|---|
| 0 找依据 | 本机官方源码 + 官方/社区文档 → `REFERENCES.md` | 已完成 |
| 0 调研 | 两份只读测绘报告 `RECON-ui-workspace.md`、`RECON-client-loader.md` | 已完成 |
| 1 需求 | `SPEC.md`（F1–F13 + 不做什么） | 已完成（用户确认「行，就按这份做」） |
| 2 方案 | `PLAN.md`（选型代价、文件结构、T1–T14、风险登记） | 已完成 |
| 3 实现 | 探路（接管实测）→ 分组层（派生/渲染/收起/增删改/拖动）｜ `PROGRESS.md` 逐任务留痕 | 已完成 |
| 3.5 验证 | 分组层单测 + Host 单测 + **真机逐条验证 F1–F12** | 已完成 |
| 4 独立审查 | `REVIEW-1.md`（1 Critical + 4 Important + 6 Minor；拖动等价性穷举 1132 例 0 差异） | 已完成，修复中 |
| 5 验收 | `ACCEPTANCE.md` 对照 F1–F13 逐条 | 待做 |
| 6 交付 | 本 README + 双击入口 + 回滚 + commit | 待做 |
| 7 追加功能 | **F14**：分组「…」菜单里直接新建工作区（`SPEC.md` v2，2026-11-01） | 已实现 ｜ 构建闸门 + 58 项单测 + 19 项 Host 测通过、已同步；**待真机验收** |

## 四、Agent 须知

**1) 改动只写在 `src/`，产物不手改**
`fork/lib/client.js` 由 `tools/build-fork.mjs` 生成（官方逐字副本 + `src/patches/patches.mjs` 的锚点改动 + `src/grouping/*.pure.js`/`grouping.js` 的注入段）。**手改产物会在下次构建被覆盖**。

**2) 锚点式改动的纪律**
每条改动写 `{name, find, replace, count}`；锚点用官方原文（Tab 缩进、LF）；**不命中就构建失败**，绝不静默改错。官方升级后按报错提示逐条重新核对锚点与语义；构建里另有上游 SHA256 基线与被依赖标识符存在性断言（见 `tools/README.md`）。

**3) 七条容易踩的坑（都是实测/代码事实）**
- `core.autocrlf=true`：`src/`、`fork/`、`tools/` 下都有 `.gitattributes`（`* -text`）挡住 CRLF 改写，否则逐字副本与 SHA256 断言会崩。
- 本机 asar 解包要用 `tools/extract-upstream.mjs`（`%TEMP%\dsh-asar-study\asar-tool.mjs` 有 8 字节偏移 bug，只能用来 grep 片段）。
- **客户端半边改完刷新即可；Host 半边改完必须重启 DSH**（实测：同步后打路由仍 404）。
- 同名副本的解析归属已实测：从 `profiles\desktop\node_modules\dsh-workspace-groups\` 出发，`@deepseek-ai/dsh-client-ui-workspace` 解析到 profile 里那份（版本带 `+wsg.`），不是 app.asar 原件。
- `sync.mjs` 对 fork 目标有安全闸：目标版本没有 `+wsg.` 后缀（说明还是官方原件）时默认跳过，`--force` 才覆盖。
- 拖动「上半/下半」的语义：官方 `workspaceGroupHalf` 用的是**整个分组块容器**的中线；分组层给**组头行**用的是行自身的中线（落上半=组首、落下半=组尾）。**两者刻意不同，别照抄对方**。
- **官方 `WorkspacePickFlow` 不能直接借来当"新建并归组"的流程**（F14 的取舍依据，2026-11-01 实测读码）：① **语义不同** —— 它 pick 完会 `closeAddWorkspace(); startSession(workspaceId, …)`（"新建并进入新会话"），分组菜单要的是"新建并归入这个组"，不该顺手把用户带去别的会话；② **状态所有权不同** —— 它的 `open` 由 WorkspaceBrowser 的 `addRequested` 驱动（header 那个「＋」和快捷键都写它），借过来两个入口会互相污染开关状态。所以只借官方**槽位** `sidebar.workspaces.directoryFlow`，owner 端（open/busy/onPicked/onCancel/onError）自己写：取消 = 卸载组件。
  - **更正（2026-11-01，独立审查 REVIEW-2 的 M-4）**：本条早先写过"官方在 addOnly 下取消会自动重开"——该推演**不成立**（`openDirectoryFlow` 第一句就是 `onClose()`，会把 `addRequested` 清回 false，取消不会重开）。理由已按上面①②重写，别再引用旧结论。
  - 另外：occupant 的形态由外壳决定（当前 Windows 桌面是"原生文件夹对话框"那条，渲染 `return null`），所以承载一律 portal 到 `body`，别塞进列表行。

**4) 系统级改动与备份**
改 `~/.dsh/profiles/**` 属系统级操作。本项目的备份：`<备份根>\_backup\20261020-104056\`（安装前 profile）、`<备份根>\_backup\20261020-115438\`（拖动真机测试前的工作区登记）。**回滚方式**：双击 `rollback.bat`。

**5) 浏览器真机验证用的「跳板」（临时产物，不在仓库里）**
`%TEMP%\dsh-asar-study\jump.mjs`：读本机凭据里的「浏览器会话口令」，为浏览器签发会话 cookie 并跳到本机 DSH 界面，便于自动化只读/受控验证。**口令与 cookie 值只在内存中计算、不打印、不落盘**。用完请删掉该临时目录；如需作废旧口令，删除 `~/.dsh/.credentials.yaml` 里的 `client-connection/browser-session` 记录（DSH 下次启动会重新生成）。

## 五、下一步工作

- 等审查报告里的 Critical/Important 修完并**回归复跑**（含真机：改完立刻刷新不丢、多窗口不静默丢分组）。
- 写 `ACCEPTANCE.md`：对照 `SPEC.md` 的 F1–F13 逐条勾，每条贴「怎么验的 + 结果」。
- 交付收尾：临时产物清理清单交给用户确认；本地 commit；按需问是否 push（本机暂无远程）。
- 已知待办（审查 Minor，未修）：列表顶投放指示线在分组层丢失；`.bak` 同秒撞名；拖分组头时不再抑制原生拖入（推断）。

## 六、Git 仓库约定

本机 `git init`，远程仓库 `https://github.com/lzb354411/dsh-workspace-groups`（**公开**，默认分支 `main`，SSH 推送），**不走 PR**。提交信息中文一句话（`类型: 短述`）。本地 commit 免确认；**push 之外的对外动作（改可见性、建 PR、发版）一律先问用户**。提交前自查：无密钥、无 `%TEMP%` 临时产物、无备份文件。

## 七、相关信息

- 需求与验收判据：`SPEC.md`｜方案与风险：`PLAN.md`｜依据清单（12 条来源 + 实测记录）：`REFERENCES.md`
- 逐任务留痕：`PROGRESS.md`｜坑与事故：`NOTES.md`｜独立审查：`REVIEW-1.md`
- 宿主适配（2026-11-15，DSH 0.2.2-rc.3）：`ADAPT-0.2.2-rc.3.md`（根因、7 条补丁、验证记录、待办）
- 官方测绘：`RECON-ui-workspace.md`（官方代码结构与插点，带行号）、`RECON-client-loader.md`（客户端插件加载机制与外部位、槽位遮蔽规则）
- 关键官方依据：`docs/subsystems/slots.zh.md`（`single` 槽位渲染 priority 胜者；重复声明别人的 child 会激活失败）、`docs/subsystems/web-client.zh.md`
- 本机同类项目参照：`../dsh-desktop-restart-button`（最小插件形态：Host 半边 + Client 半边 + 组合补丁）、`../dsh-balance-widget-patch`
- DSH 版本：宿主 `0.2.2-rc.3`（desktop profile）；本项目的 fork **基座**仍是官方 `0.2.1-rc.5`（即 `src/upstream/` 与 `UPSTREAM_PIN`），
  产物版本标记 `0.2.1-rc.5+wsg.2`。2026-11-15 针对 0.2.2-rc.3 宿主补了 7 条适配锚点
  （`workspace.picker` 席位 / `Menu` 锚点 API / `leading` inline），详见 `ADAPT-0.2.2-rc.3.md`。
  2026-11-01 之前基座是 rc.2，那次升级由「运维-DSH全量体检」项目先做（见 `README` §二 的实装闭环说明）。
- **许可**：本项目以 **MIT** 发布（见 `LICENSE`）。其中 `src/upstream/`、`fork/` 基于 DeepSeek Harness 官方包 `@deepseek-ai/dsh-client-ui-workspace`（同为 MIT 许可），其许可证原文保留在 `fork/LICENSE`，来源、字节数与 SHA256 见 `src/upstream/README.md`。

## 整理说明（2026-10-25 工作区重组）
- 本项目由扁平化整理合并而来，主体来源：`03-DSH-plugins\dsh-workspace-groups`
- 并入内容：无（单一来源，未并入其他目录）
- 项目原名/历史名：`dsh-workspace-groups`
- 隐私与业务数据：本项目是 DSH 插件源码项目，不含真实业务或个人数据；`.gitignore` 为整理时统一生成的通用排除（依赖、缓存、编辑器、临时与凭据类文件）。
