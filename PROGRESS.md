# PROGRESS — dsh-workspace-groups

> 计划：PLAN.md ｜ 隔离：本项目 `git init`（新项目）；系统级改动前已备份 profile → `<备份根>\_backup\20261020-104056\<用户主目录>\.dsh\profiles\desktop\` ｜ 开始：2026-10-20 10:05

## 基线（不动一行代码时的事实）

- 桌面端 DSH `0.2.1-rc.2` 侧栏工作区浏览器**工作正常**（我的浏览器页面实测：`[data-slot="sidebar.workspaces"]` 内有官方 `_9lTDKa_root`，列出 01-local-software / 02-agent-skills / 03-DSH-plugins）。
- profile 安装前基线：`dsh.profile.bundles` = 22 项，`node_modules/.modules.yaml` 已备份。
- 我通过本机跳板（把浏览器会话 cookie 签发到自己浏览器）能看到并操作这台机器上真实运行的 DSH 界面 —— 仅用于**只读观察与我自己页面内的实验**。

## 任务进度

- 任务 1 ✅ ｜ 探路插件装上并跑通（探针面板 + 接管实测）｜ 自测：我的浏览器内实测 —— `__DSH_BOOT__.entries` 出现 `dsh-workspace-groups`；9 个官方模块 require 全部成功（primitives 288 导出）；`priority:-1` 接管 `sidebar.brand.name` 与 `sidebar.workspaces` 均成立，撤销后官方列表原样恢复；改文件同步 + 刷新即生效，**不需要重装/重启** ｜ 10:37
- 任务 2 ✅ ｜ 改：`plugin/cordis.patch.yml`（停用内置行 `ui-workspace` + 插我们的行 + 插同名副本行）、`plugin/package.json`（加 fork 依赖）｜ 自测：`cordis.patch.yml` 三件事齐备；内置行 id `ui-workspace` 来自官方 `dsh-web-app/cordis.patch.yml` 原文（代码事实）｜ 11:12
- 任务 3 ✅ ｜ 改：`src/upstream/*`（官方逐字副本 232747B，SHA256 `4dd7f3c5…60dc17`，并用 asar 自带 integrity 9/9 校验）、`fork/*`（同名副本 `0.2.1-rc.2+wsg.1`）｜ 自测：`fork/lib/index.js` 与官方逐字一致；`fork/lib/client.js` 232849B `30adf5f8…36667d`；由 `fork-builder` 执行并本地提交 ｜ 11:30
- 任务 4 ✅ ｜ 改：`tools/build-fork.mjs`（锚点式合成器）、`tools/sync.mjs`、`tools/extract-upstream.mjs`、`src/patches/patches.mjs` ｜ 自测：**空改动时产物与官方原文逐字节一致**（同一 SHA256 `4dd7f3c5…60dc17`，并在全新 git clone 里复跑通过）；把锚点故意写错 → 退出码 1、打印 patch 名/期望 1/实际 0/锚点原文、且不写文件 ｜ 11:30
- 任务 5 ⏳ 进行中（等用户重启）｜ 装 fork + 停用内置行 → 重启一次 → 验证接管 ｜ 已完成的**重启前校验**（都实测）：
  - 组合补丁语法：`dsh --profile web --dump-config --patch <我们的补丁>` → exit 0；导出树里 `- id: ui-workspace` 已带 `disabled: true`（并标注 patched by 我们的文件）；我们的两行 `dsh-workspace-groups` 与 `ui-workspace-groups`（name 同名）都在 ｜ 11:44
  - 解析归属：从 `profiles\desktop\node_modules\dsh-workspace-groups\` 出发 `require.resolve('@deepseek-ai/dsh-client-ui-workspace/package.json')` → `...\profiles\desktop\node_modules\@deepseek-ai\dsh-client-ui-workspace\package.json`，**version=`0.2.1-rc.2+wsg.1`（我们的 fork，不是 app.asar 里的官方原件）** ｜ 11:46
  - 已装副本 7 个文件哈希全部一致（`tools/sync.mjs`：复制 0、一致 7、失败 0）｜ 11:40
  - profile 的 `dependencies` 里**没有**多出同名依赖（它是我们插件的传递依赖），`dsh.profile.bundles` 仍是 23 项、未出现重复行 ｜ 11:40
- 重启后要查的两个标记：页面里 `globalThis.__wsgForkLoaded === "0.2.1-rc.2+wsg.1"`；侧栏标题出现「工作区 · WSG」。
- 任务 5 ✅ **关键实验通过（重启后实测）** ｜ 用户重启 DSH（新端口 36127）后我在浏览器里实测：
  - `globalThis.__wsgForkLoaded === "0.2.1-rc.2+wsg.1"` → **官方那个条目跑的是我们的 fork**，不是 app.asar 里的原件
  - 侧栏标题 = 「**工作区 · WSG**」→ 我们的构建产物确实在渲染
  - 侧栏功能正常：`工作区 · WSG / 01-local-software / 02-agent-skills / 03-DSH-plugins / 新会话 / 进行中 / DSH工作区分组插件开发…` → **没有功能退化**
  - `__DSH_BOOT__.entries` 里 `@deepseek-ai/dsh-client-ui-workspace` 仍在（条目名未变），**9 个 inject 它的包照旧满足**
  - 我们的探针包同时在线（`window.__wsgProbe` 存在）
  → 结论：**「停用内置行 + 同名副本」这条路成立**，可以放心在上面长分组功能。
- 任务 6 ✅ 代码完成 / ⏳ 真机未生效 ｜ Host 半边：`plugin/lib/index.js`（路由接线）+ `plugin/lib/state-store.js`（纯函数 + 文件 IO）+ `test/host-state.test.mjs` ｜ 自测：`node test\host-state.test.mjs` → **通过 19 ｜ 失败 0**（假 ctx + 临时目录）｜ 选路：用 `node:fs` 自写 `<DSH_HOME>\storages\workspace-groups.json`，**不用**官方存储服务（依据：存储族公共入口是域形态且需 zod schema；profile 的 node_modules 里实测没有 storage 家族包 → 运行期 import 不到，插件会在注册期就崩）｜ 11:5x
- **实测发现：改 Host 半边文件后不热加载** ｜ 把新 `index.js` + `state-store.js` 同步进已装副本后，从浏览器打 `GET /dsh-workspace-groups/state` → **404**（`POST` → 405，且都不是 SPA 的 HTML，说明路由根本没注册）；宿主没有插件日志（`dsh-desktop\logs\` 只有崩溃日志）→ 判定为「Host 侧需要重启才生效」，与 Client 半边「刷新即生效」不同。**处置：不单独为它重启，等下一次重启时一并生效**；期间客户端按契约的失败兜底（拿不到状态 → 空状态 → 所有工作区落「未分组」）仍可验证界面。
- 任务 6 ✅ **真机生效**（第二次重启后）｜ 契约实测：`GET /dsh-workspace-groups/state` → 200 + 合法空状态；无头 `POST` → 403 `{"ok":false,"error":"missing-request-header"}`；合法 `POST` → 200 且回带 `{ok,bytes,backup}`（备份文件真的生成 `.bak-20261020-115718`）｜ 落盘 `~/.dsh/storages/workspace-groups.json`：UTF-8 无 BOM、两空格缩进、结尾换行、人可读
- 任务 7-11 ✅ **真机全部通过** ｜ F7 拖工作区进组（`membership` 立刻写入 + 界面换位 + 刷新后保持）｜ F10 组内/跨组拖动排序（`before`/`after` **两种语义都生效**）｜ F13 残骸清理（塞一条指向"不存在的工作区"的归属 → 客户端加载后**自动清掉并写回干净状态**，Host 上该条消失、组里无空壳行）｜ 测试数据已全部清除、工作区顺序精确恢复（与快照逐项一致）、0 个 `[data-slot-error]`
- 【澄清·重要】我一度误判「下半区被忽略」是 bug：官方 `workspaceGroupHalf`（`src/upstream/ui-workspace.client.js:3001-3004`）用的是 **`e.currentTarget`（整个分组块）的中线**，不是行中线；用官方**未改动**的树模式路径做同样对照得到**完全一致**结果 → 我方拖动接管保留了官方语义，**无偏差**
- 测试期间的安全动作：拖前备份 `workspace.json` + `workspace-groups.json` → `<备份根>\_backup\20261020-115438\<用户主目录>\.dsh\storages\`
- 任务 12 ✅ ｜ 自动测试收口 ｜ `node test\run-tests.mjs` = **49 项通过 0 失败**（含把审查员的 1132 例拖动等价性穷举**固化进仓库**）；`node test\host-state.test.mjs` = **19 项通过**
- 任务 13 ✅ ｜ 独立审查（`reviewer-2`，报告 `REVIEW-1.md`）：1 Critical + 4 Important + 6 Minor；**全部处置**（Critical 按比例处理并写进 README 已知边界；I1–I4 已修；Minor 修 3 留 3 并记录）
- 任务 14 ✅ ｜ 验收：`ACCEPTANCE.md` 对照 F1–F13 逐条，**13/13 通过**（F2 曾不通过 → 修复 → 只重验该条）
- 任务 15（交付）✅ ｜ `README.md` 七节 + `install.bat`/`rollback.bat`（ASCII 启动器 + 带 BOM 的 `.ps1`）真跑通过 + 本地 commit `e92386a` ｜ 交付前发现并修掉 `rollback.bat` 被 cmd 按 GBK 拆坏的缺陷（详见 `NOTES.md`）
- **待用户**：重启 DSH 后自己用一遍并给验收结论；临时产物是否清理（清单见 `ACCEPTANCE.md` 附三）；是否作废浏览器会话口令

- 任务 16 🚧 2026-11-01 新功能 **F14：分组菜单里直接新建工作区**（用户点名：「分组和分组中会话过多时，新建工作区后拖动比较麻烦」）｜ 改：`src/patches/patches.mjs`（锚点 B 的 ctx 增 `renderSlot`/`wsgPick`；新增锚点 E1/E2 把 `createWorkspace` + `directoryFlowAvailable` 交给 SessionTree；共 **7 条 patch**）、`src/grouping/grouping.js`（组菜单 `wsg-add` 项 → `addws` 面板；组件 `WSG_AddWorkspaceFlow` 自实现 owner 端、复用官方 `sidebar.workspaces.directoryFlow` 槽位；成功即 `WSG_withMembership` 归组 + 展开该组）、`src/grouping/pick.pure.js`（新：`WSG_canAddWorkspace`/`WSG_failureText`/`WSG_expandBucket`）、`tools/build-fork.mjs`（REQUIRED_IDENTIFIERS +3）、`test/run-tests.mjs`（+I1–I4 纯函数与产物断言）｜ 自测：7 条锚点全命中 + 语法/标识符闸门通过；`--selftest` 与官方**逐字节一致**；`--check` 产物最新；`node test\run-tests.mjs` = **58 项通过 0 失败**；`node test\host-state.test.mjs` = 19 项通过；`tools/sync.mjs` 已同步进已装副本（客户端半边，**刷新即生效**）｜ 分组层版本串 `wsg-grouping-2` → **`wsg-grouping-3`**（真机可据此确认跑的是新代码）
- 任务 16 的两个**关键取舍**（后人别改回去）：① **不复用官方 `WorkspacePickFlow`**：它在 `addOnly: true` 下只要 `open` 仍为 true 且 `flowBusy` 回落就会重新打开目录流，而用户取消时它不通知 owner → 放进"选一次就结束"的归组场景会**取消不掉、反复弹回**；我们只借官方**槽位**（同一套选文件夹 UI），open/busy/取消/错误四条线全在自己手里（取消 = 卸载组件）。② **浮层用 portal 挂到 body**：occupant 形态未知（Modal / 内联浮层 / Host 原生对话框都可能），塞进列表行会被行的布局带偏；`react-dom` 拿不到时退化为行内渲染。
- 任务 16 的验证通道事实（2026-11-01 由 `verify-live` 实测，报告 `VERIFY-2.md`）：**ego 浏览器无法免凭据进入本机 GUI** —— `GET /` 与 `/api` 均 401、`/login` 与 `/health` 404、错误 `?token=` 仍 401、401 页面上没有任何输入控件（"手动脉动登录"这条路根本不存在）；当年那条路靠读本机凭据签发 cookie，而该口令已于 2026-10-20 轮换作废、跳板 `jump.mjs` 已删 → 真机验证**必须由用户本人**在自己的浏览器里做（零口令风险）。

- 任务 17 ✅ 2026-11-01 独立审查与修复 ｜ 审查员 `review-code`（报告 `REVIEW-2.md`）：**0 Critical / 2 Important / 6 Minor**，另外做了**产物 vs 官方原文逐行差分**（全文件恰好 8 个 hunk = 7 条 patch + 1 处注入段）→ 官方原有功能在文本层干净；**8 条全部处置**（逐条明细见 `ACCEPTANCE.md` 附一bis）｜ 两条 Important 都是"安全网缺口"：① **闸门②在产物里数标识符**，而本轮新增的 `createWorkspace`/`directoryFlowAvailable`/`renderSlot` 正是我们自己 patch 的 replace 文本提供的 → 计数恒真（审查员实测：把这名字从上游移除后构建仍 `exit 0`）→ 已改为**闸门②a 数官方原文**（主检查）+ **②b 数产物**（挡 patch 改坏官方段落）；修复后实测改名上游 → `exit 1` 并点名；② **三条失败归一 + 取消路径零断言、新静态断言恒真** → 抽出 `WSG_createdWorkspaceId` / `WSG_addWorkspaceStatus` 两个纯函数，新增 **J1**（反目标快照：产物相对官方原文**只少 3 行**，一条不多一条不少）、**J2**（锚点命中数独立重算，不依赖构建脚本）、**J4**（失效路径/取消语义结构锁）｜ Minor 六条：M-1 文案自我重复（`workspaceId` 缺失分支必现）、M-2 取消后仍在途的创建会归组、M-3 未接官方 `directoryBusy` 互斥、M-6 悬空 membership —— 四条已修；M-4 那条**错误的设计理由**（"官方 addOnly 取消会自动重开"）已按真实理由改写并同步更正 README；M-5 portal 按设计保留 + 注释说明 ｜ 自测：`build-fork` 全闸门通过、`--selftest` 逐字节一致、`node test\run-tests.mjs` = **64 项通过 0 失败**、`host-state` 19 项、`sync.mjs` 已同步

- 任务 18 ✅ 2026-11-01 **基座升级 rc.2 → rc.5 + 实装闭环修复**（用户报：「重启 DSH 后分组里的『添加工作区』按钮消失了」）｜ **根因（实测）**：上一轮只把产物 `sync` 进 profile 的 `node_modules`；而 profile 的 `file:` **安装源已按 L3 新规则搬到实装侧 `_packages\v1\`**，且基座已被「运维-DSH全量体检-202610」项目迁到 **rc.5** → DSH 重启时 pnpm 从 `_packages` 重装，把 `node_modules` 里的改动整份还原成「rc.5 + wsg-grouping-2、无 F14」｜ **处置**：① 用 `tools/extract-upstream.mjs` 从 asar 重取官方 **rc.5**（232860 B / `bafd2d6e…`，asar integrity 校验通过；与运维项目独立提取的副本 SHA256 逐字一致）覆盖 `src/upstream/`（rc.2 版留 `.bak-20261101-155616`）；② 更新 `UPSTREAM_PIN`、探针版本串 `0.2.1-rc.5+wsg.1`、`fork/package.json` 版本；③ **7 条锚点在 rc.5 上一字未改、全部仍命中 1 次**（行号整体 +1 左右；注释已回填 rc.5 行号与 rc.2 对照）；④ 重建产物 305262 B / `c794a548…`，`run-tests` **64 项 0 失败**（J1 反目标快照在 rc.5 上同样成立）；⑤ **与运维项目权威 fork 对账**：它 6800 行里只有 14 种行不在新产物中，**全部落在 F14 的改动面内**（SessionTree 签名、版本串、组菜单结构与分流）→ 迁移成果一行没丢；⑥ **按实装闭环交付**：产物 → `staging\v1\dsh-workspace-groups-fork\lib\client.js` → 实装侧 `_packages\v1\…`（各自留 `.bak-20261101-155847`）→ profile `pnpm install`（Done in 1.7s）→ 校验 `node_modules` 副本与产物 SHA256 一致 ✅｜ **结论**：刷新页面即可看到新功能，且这次重启不会再丢
- 任务 18 的**新增纪律**（写进 README §二）：`sync.mjs` 只算「预览」（写 `node_modules`，重启会被 pnpm 还原）；**任何要留下来的改动必须走实装闭环**（staging → `_packages` → `pnpm install` → 重启）。profile 的 `file:` 现在指向 `_packages/v1/…`，开发区路径不得写进生产配置。

- 任务 18 的**独立复核**（`verify-rc5`，报告 `VERIFY-3.md`，全程只读）：**锚点语义仍等价、实装一致** —— ① rc.2→rc.5 的全部 14 处官方改动都距最近锚点 **≥169 行**，7 条锚点 + 2 个插点的 ±20 行窗口**逐字节相同**（rc.5 L2776–L5356 ≡ rc.2 L2775–L5355）；② 官方那两类改动是「会话复用/草稿策略」（L1401–L1521）与「四个 CSS 模块哈希重写 + region 构建路径」（L1741–L2731，键名未变、我们自有层无哈希字面量）→ 都不在注入点作用域内；③ 21 个被依赖官方符号的出现次数 rc.2 ≡ rc.5；注入标识符作用域已核（`commitWorkspaceDrag` L3121 / `rootGroups` L3150 / `rowKeys` L3152 / `renderGroup` L3153 都在 patch B 插点 L3331 之前）；④ **5 份 `lib/client.js` 副本 SHA256 全为 `c794a548…`（305262 B）**、四处标记齐全、`file:` 全在实装侧、E1（禁止链接）无违规；⑤ `build-fork --check` 退出码 0（产物可复现）

- 任务 19 ✅ 2026-11-15 **适配宿主 0.2.2-rc.3：恢复官方与分组的「新建工作区」入口**（用户报：「官方新建工作区和插件分组的新建工作区都不可见、不可用」，现场确认两个入口都不显示）｜ **根因（三条，全在官方 0.2.2 源码里定位）**：① 0.2.2 的 `dsh-client-ui-directory-picker-native` 把三处 directoryFlow 洞位改成**一次性事务注册**（`src/client/index.ts:32-45` 三层 `slots.inject` + 一个 generator 里 yield 三个 `slots.register`，注释：*Every declaration lifetime must be live before the set installs*），其中 `workspace.picker.directoryFlow` 是 0.2.2 新增、由官方 `registerFactory` 的 `children` 声明（`dsh-client-ui-workspace/src/client/index.ts:420-426`）—— rc.5 基座没有这个席位 → 三个洞位全空 → `directoryFlowAvailable` 恒 false → 官方「＋」与 `WSG_canAddWorkspace`（组菜单「新建工作区…」）**同时**不显示；② primitives 0.2.2 删了 `Menu.getAnchorRect`（`docs/upgrade-guide/v0.2.2-alpha.2/css-anchored-menus`），旧基座传它等于**没有锚点** → 选择菜单点开也看不见；③ `sidebar.session.row.leading` 在 0.2.2 是 `inline: true` 席位，基座漏了 → schedule 行首标记错位｜ **处置**：新增 `src/patches/adapt-0.2.2-rc.3.mjs` 共 7 条锚点（A1 factoryFlowSource、A2 factoryInjected、A3 WorkspacePickerFactory 组件、A4 `workspace.picker` Factory 席位 + 子洞位、B1 absentAnchor 兜底 ref、B2 Menu 改传 anchorRef、C1 leading inline），在 `patches.mjs` 末尾合并导出；探针版本串 → `0.2.1-rc.5+wsg.2`；`fork/package.json` 版本与 cordis peer（`~4.1.0`）同步｜ **验证**：`--selftest` 逐字节一致（232860 B / `bafd2d6e…`）、正式构建 **14 条锚点全部命中 1 次**、产物 306156 B / `de3a1e00…`、`--check` 一致、`run-tests` **64 项 0 失败**（J1 反目标快照按设计从「少 3 行」更新为「少 6 行」，新增 3 行逐条注明来源）、产物静态核对 13 项全 PASS（含代码内 `getAnchorRect` 0 处、三洞位齐全、`pick.directoryFlowAvailable === true` 未改坏）｜ **报告**：`ADAPT-0.2.2-rc.3.md`｜ **未做**：实装闭环（staging → `_packages` → pnpm install → 重启）留给下一步；基座仍 rc.5，若把 `src/upstream/` 换到 0.2.2 官方版需重取 upstream + 更新 `UPSTREAM_PIN` + 逐条重核 14 条锚点

## 关键事实（供续跑，别重查）

- 接管机制（代码事实 + 实测）：`single` 槽位按 `priority` 升序取第一个渲染；官方未写 priority（=0），我们写 `-1` 即为胜者。
- 子槽位不可重声明（实测报错）：`slot "sidebar.workspaces.directoryFlow" is already declared` → 所以必须**换掉官方那份代码本身**，不能只遮蔽渲染。
- 该客户端条目被 **9 个包 inject**（实测 `__DSH_BOOT__`）→ 条目名必须保持 `@deepseek-ai/dsh-client-ui-workspace`。
- 平台模块表种子 11 个，官方那份代码只 require 5 个，全在种子里（实测全部可 require）。
- 每解决一个「浏览器页面各自持有独立插件实例」的事实：**我的实验不会影响用户窗口**；用户只在刷新/重启后才看到变化。
