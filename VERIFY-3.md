# VERIFY-3.md —— rc.2 → rc.5 基座迁移的独立复核（锚点语义 + 实装一致性）

- 复核人：`verify-rc5`（独立复核员，未参与实现）
- 复核时间：2026-11-01
- 权限声明：**全程只读**。未修改任何源码、产物、配置、profile；未运行 `build-fork.mjs`（只跑 `--check`）、未跑 `sync.mjs`、未跑 `pnpm install`、未做任何 git 写。临时分析脚本只落在 `%TEMP%`（`wsg-verify-rc5*.mjs`）。

---

## 0. 一句话结论

**锚点语义仍等价**——rc.2→rc.5 的全部 14 处改动都落在距最近锚点 ≥169 行之外，7 条锚点与 2 个插点的 ±20 行窗口**逐字节相同**，且 rc.5 尾部 2581 行与 rc.2 完全一致；**实装一致性通过**——5 份 `lib/client.js` 副本 SHA256 全为 `c794a548…`（305262 B），版本号 `0.2.1-rc.5+wsg.1` 且 `file:` 指向实装侧，无 E1 违规。

---

## 1. 任务 A：锚点「语义等价」复核

### 1.1 方法与判定口径

| 步骤 | 做法 |
|---|---|
| 定位 | 用 `patches.mjs` 导出的 7 条 `find` 原文，在 rc.2 备份与 rc.5 两份文件里分别定位行号；多行 `find` 按整块逐行匹配 |
| 窗口 | 锚点所在行 ±20 行（各约 41 行） |
| 比对 | LCS 对齐（逐行增删），再叠加全文多重集差（找出「一行内容只在一侧出现」的完整集合） |
| 全文补充 | 全文混合偏移重同步对齐（窗口 900 行），得到全部改动 hunk 及其精确行号——用于证明窗口之外也没有 NP 语义相关改动 |
| 判定 | **等价** = 不影响注入代码语义；**需注意** = 语义有变但由官方预期承担/需人工确认；**危险** = 会使注入代码失效或行为错位 |

### 1.2 锚点差异表（核心结果）

| # | 锚点 / 插点 | find 首行（截断 120 字符） | rc.2 行号 | rc.5 行号 | 整块命中 | ±20 行窗口差异 | 判断 |
|---|---|---|---|---|---|---|---|
| ① | 探针插点 | `\t\treturn module.exports;` | L5351 | L5352 | 1 / 1 | **0 行** | 等价 |
| — | 分组层插点 | `\t\texports.apply = apply;` | L5349 | L5350 | 1 / 1 | **0 行** | 等价 |
| A | 拖动提交（2 行块） | `\t\t\t\tconst owner = parents.get(activeDrag.workspaceId);` + `const siblings = …` | L3124 | L3125 | 1 / 1 | **0 行** | 等价 |
| B | 顶层行渲染 | `\t\t\tconst groupRows = rootGroups.map((group) => renderGroup(group, 0));` | L3330 | L3331 | 1 / 1 | **0 行** | 等价 |
| C | 菜单数组 | `\t\t\tconst workspaceMenuItems = [{` | L1955 | L1956 | 1 / 1 | **0 行** | 等价 |
| D | 菜单分支 | `\t\t\t\t\t\t\t\tif (id !== "rename" && id !== "delete") return;` | L2005 | L2006 | 1 / 1 | **0 行** | 等价 |
| E1 | SessionTree 签名 | `onSessionRevealed, shortcuts }) {` | L3024 | L3025 | 1 / 1 | **0 行** | 等价 |
| E2 | 七 Tab 的 props | `\t\t\t\t\t\t\tworkspaces: orderedWorkspaces,` | L4001 | L4002 | 1 / 1 | **0 行** | 等价 |

> 结论：9 个定位点**全部命中 1 次**、行号整体 **+1**，且窗口内**没有任何一行差异**——不存在「锚点还在、周边语义被改」的情况。

### 1.3 rc.2 → rc.5 官方真实改动全清单（共 14 处 hunk，逐行对齐得出）

rc.2 = 5355 行 / rc.5 = 5356 行。**所有改动都集中在 rc.5 L1401–L2775**；rc.5 L2776–L5356（2581 行）与 rc.2 L2775–L5355 **逐行完全相同**。

| hunk | rc.2 行 | rc.5 行 | 改动行原文（截断 120 字符） | 性质 | 距最近锚点 | 判断 |
|---|---|---|---|---|---|---|
| 1 | L1401 | L1401 | `* @param reuse - preset for the reused or created blank; absent creates a fresh Session.` → 删去后半句 | 注释 | C：554 行 | 等价 |
| 2 | L1406 | L1406 | 删 `if (reuse === void 0) return this.sessions.create({ workspaceId });` | **逻辑** | C：550 行 | 等价（见注 1） |
| 3 | L1418 | L1417 | 新增 `/** Name the first reusable member blank; a requested preset also skips blanks listing another preset. */` | 注释 | C：538 行 | 等价 |
| 4 | L1423 | L1423 | 新增 `const listed = summary?.projectionValues?.agentPreset;`；复用判据追加 `&& (options.agentPreset === void 0 \|\| typeof listed !== "string" \|\| listed === options.agentPreset)` | **逻辑** | C：531 行 | 等价（见注 1） |
| 5 | L1502 | L1503 | `initializeDraft` 公式改为 `(draftOptions.whenDraftExists ?? (draftOptions.clearPreviousDraft === true ? "replace" : "keep")) === "replace"` | **逻辑** | C：452 行 | 等价（见注 1） |
| 6 | L1520 | L1521 | 删 `(draftOptions === void 0 ? this.openWorkspaceSession(target, void 0, void 0) : this.openWorkspace(target, initializeDraft ? (id) => {…} : void 0, agentPreset === void 0 ? {} : { agentPreset }))` → 统一为 `this.openWorkspace(target, initializeDraft ? (id) => {…} : void 0, agentPreset === void 0 ? {} : { agentPreset })` | **逻辑** | C：430 行 | 等价（见注 1） |
| 7 | L1740 | L1741 | `//#region \0dsh-css:D:\develop\dsh-harness-windows-x64\…Rows.module.css.mjs` → `D:\ci\runners\github\_work\deepseek-harness\…`；`css$3` 内 `.hIlkoa_*`（全量）→ `.wnFoaW_*` | CSS/构建路径 | C：213 行 | 等价（见注 2） |
| 8 | L1751 | L1752 | 35 行样式键映射 `"archived": "hIlkoa_archived"` … `"visuallyHidden": "hIlkoa_visuallyHidden"` → `wnFoaW_*`（**键名一个未变，只换哈希值**） | CSS 哈希 | C：169 行 | 等价（见注 2） |
| 9 | L2370 | L2371 | AnimatedRows：region 注释 + `css$2` `.UpTDga_exits` → `.RsIu1q_exits` | CSS/构建路径 | D：365 行 | 等价（见注 2） |
| 10 | L2380 | L2381 | `AnimatedRows_module_css_default = { "exits": "UpTDga_exits" }` → `RsIu1q_exits` | CSS 哈希 | D：375 行 | 等价（见注 2） |
| 11 | L2546 | L2547 | WorkspacePicker：region 注释 + `css$1` `.Pco_7G_*` → `.ZOVoma_*` | CSS/构建路径 | E1：476 行 | 等价（见注 2） |
| 12 | L2557 | L2558 | 3 行 `menuStatus / modalAction / modalError` → `ZOVoma_*` | CSS 哈希 | E1：464 行 | 等价（见注 2） |
| 13 | L2719 | L2720 | WorkspaceBrowser：region 注释 + `css` `._9lTDKa_*` → `.GAkraW_*`（含 `@keyframes _9lTDKa_wide-in` 等） | CSS/构建路径 | E1：303 行 | 等价（见注 2） |
| 14 | L2730 | L2731 | 45 行 `_9lTDKa_*` 映射 → `GAkraW_*`（键名不变） | CSS 哈希 | E1：249 行 | 等价（见注 2） |

**注 1（hunk 2/4/5/6）**：这是 rc.5 唯一的**真实行为改动**，位置在一个会话复用服务类里（用到 `this.sessions.create` / `this.sessions.binding` / `this.openWorkspace` / `this.prepareDraft`），距离最近锚点 430–554 行，**不在我们任何注入点的作用域内**。它改的是官方「新建会话时复用哪个空白成员 / 草稿冲突策略」，属官方功能演进；我们的 patch E2 只是把 `createWorkspace` 转发给 SessionTree，对此改动**无依赖、无耦合**。
⇒ 判定：**对我们等价**；仅需知晓「官方新建工作区/会话的空白复用与草稿策略在 rc.5 有变」——这是官方预期行为，不是我们基座迁移引入的问题。

**注 2（hunk 7–14）**：CSS 模块哈希前缀重写（`hIlkoa→wnFoaW`、`UpTDga→RsIu1q`、`Pco_7G→ZOVoma`、`_9lTDKa→GAkraW`）与 4 条 `\0dsh-css:` region 注释里的构建路径变更（`D:\develop\…` → `D:\ci\runners\…`），是官方重新构建/重新压缩所致。**样式对象的键名集合完全未变**（`"archived"`、`"groupSection"`… 两侧一一对应）。
反向核查（全项目扫描，排除 `src/upstream/`）：自有分组层（`src/grouping/*.js`、`*.pure.js`）与 `src/patches/patches.mjs` 中 **不含任何哈希字面量**（`hIlkoa / UpTDga / Pco_7G / _9lTDKa / wnFoaW / RsIu1q / ZOVoma / GAkraW` 均 0 命中）；仅 `NOTES.md`、`PROGRESS.md` 里留有历史记录 `_9lTDKa`（陈旧文档，不影响构建与运行，本次未改）。
⇒ 判定：**等价**。

### 1.4 两个插点（分组层 / 探针）上下文

| 插点 | rc.2 | rc.5 | ±20 行窗口 | 说明 |
|---|---|---|---|---|
| `\t\texports.apply = apply;`（分组层插入处） | L5349 | L5350 | 0 差异 | 位于「全文件逐行相同」的尾部区间内 |
| `\t\treturn module.exports;`（探针插入处） | L5351 | L5352 | 0 差异 | 同上，紧随 `exports.apply` 之后 |

两者所在区间（rc.5 L2776–L5356）**与 rc.2 完全一致**，故插点的上下文（缩进、前后语句、模块尾部结构）与 rc.2 逐字相同。

### 1.5 注入代码依赖的官方符号：出现次数 rc.2 vs rc.5 全等

| 符号 | rc.2 | rc.5 | | 符号 | rc.2 | rc.5 |
|---|---|---|---|---|---|---|
| `insertWorkspaceBefore` | 5 | 5 ✅ | | `renderSlot` | 22 | 22 ✅ |
| `commitWorkspaceDrag` | 3 | 3 ✅ | | `orderedWorkspaces` | 4 | 4 ✅ |
| `setWorkspaceDrag` | 7 | 7 ✅ | | `createWorkspace` | 12 | 12 ✅ |
| `workspaceDrag` | 19 | 19 ✅ | | `directoryFlowAvailable` | 2 | 2 ✅ |
| `nestWorkspaces` | 4 | 4 ✅ | | `setDirectoryBusy` | 3 | 3 ✅ |
| `rootGroups` | 4 | 4 ✅ | | `useDirectoryFlow` | 7 | 7 ✅ |
| `renderGroup` | 3 | 3 ✅ | | `onSessionRevealed` | 6 | 6 ✅ |
| `rowKeys` | 11 | 11 ✅ | | `shortcuts` | 17 | 17 ✅ |
| `workspaceReady` | 13 | 13 ✅ | | `activeDrag` | 14 | 14 ✅ |
| `workspaceMenuItems` | 2 | 2 ✅ | | `parents` | 23 | 23 ✅ |
| `module.exports` | 2 | 2 ✅ | | | | |

⇒ 21 个符号**无一改名、无一处增删**。

### 1.6 额外核查：注入标识符在 rc.5 里确实在作用域内（我主动加的）

| 注入名 | rc.5 位置 | 结论 |
|---|---|---|
| `workspaces / nestWorkspaces / workspaceReady / renderSlot / t / workspaceDrag / setWorkspaceDrag / rowKeys?` | SessionTree 签名 **L3023** | 均为 props ✅（签名尾部即 E1 锚点，原文与 rc.2 一致） |
| `commitWorkspaceDrag` | 局部 `const` **L3121** | 在 patch B 插点 L3331 之前 ✅ |
| `rootGroups` | 局部 `const` **L3150** | ✅ |
| `rowKeys` | 局部 `const` **L3152** | ✅ |
| `renderGroup` | 局部 `const` **L3153** | ✅ |
| `createWorkspace / directoryFlowAvailable / setDirectoryBusy / orderedWorkspaces` | WorkspaceBrowser 作用域（L3900–L4004） | 全部在 E2 插点作用域内 ✅ |

辅助证据：`node tools\build-fork.mjs --check` 的「闸门②b 标识符存在性」11 项全部 >0（`nestWorkspaces ×7`、`rowKeys ×17`、`setWorkspaceDrag ×9`、`commitWorkspaceDrag ×5`、`insertWorkspaceBefore ×9`、`deriveGroups ×2`、`rootGroups ×6`、`renderGroup ×5`、`createWorkspace ×15`、`directoryFlowAvailable ×4`、`renderSlot ×24`）。

### 1.7 上游基座与构建自校验

| 项 | 结果 |
|---|---|
| `src/upstream/ui-workspace.client.js`（rc.5） | 232860 B / SHA256 `bafd2d6eea2f82674cc0606bec13fc891e44b42fb2ac973f01cb32c735d4062f` ✅ 与交接所述 pin 一致 |
| `…client.js.bak-20261101-155616`（rc.2 备份） | 232747 B / SHA256 `4dd7f3c580f2316af8172ee4dc542b10e19b030e81f9242f4696e8139260dc17`（本报告全部 rc.2 侧结论均取自该备份） |
| `node tools\build-fork.mjs --check` | 退出码 **0**；7 条 patch 各「✓ 命中 1 次」+ 注入分组层命中 1 次；产物语法解析（node:vm）通过；合成结果 SHA = 现有产物 SHA ✅ |

---

## 2. 任务 B：实装一致性（逐字哈希）

### 2.1 `lib/client.js` 副本（任务要求核 4 处 + 我额外发现的第 5 处）

| # | 位置 | SHA256 | 字节 | F14/rc.5 标记 | 结论 |
|---|---|---|---|---|---|
| 1 | 项目产物 `fork\lib\client.js` | `c794a548724a221e1da96515adba6c671d3acb8c9aec69689fdc86ef0b230c80` | 305262 | 4/4 命中 | 一致 ✅ |
| 2 | `E:\2-agent-hub\02-dsh-dev\staging\v1\dsh-workspace-groups-fork\lib\client.js` | 同上 | 305262 | 4/4 命中 | 一致 ✅ |
| 3 | `…\profiles\desktop\node_modules\@deepseek-ai\dsh-client-ui-workspace\lib\client.js` | 同上 | 305262 | 4/4 命中 | 一致 ✅（**真正被加载的那一份**） |
| 4 | `…\profiles\desktop\_packages\v1\dsh-workspace-groups-fork\lib\client.js` | 同上 | 305262 | 4/4 命中 | 一致 ✅（**我额外发现的第 5 处**，pnpm 的真实安装源） |

标记逐项（全部副本均为「有」）：`id: "wsg-add"` ✅ ｜ `wsgPick` ✅ ｜ `const WSG_VERSION = "wsg-grouping-3"` ✅ ｜ `globalThis.__wsgForkLoaded = "0.2.1-rc.5+wsg.1"` ✅

### 2.2 版本号与 `file:` 指向

| 文件 | 关键字段 | 结论 |
|---|---|---|
| `node_modules\@deepseek-ai\dsh-client-ui-workspace\package.json` | `name=@deepseek-ai/dsh-client-ui-workspace`，`version=0.2.1-rc.5+wsg.1` | ✅ 与要求一致 |
| `_packages\v1\dsh-workspace-groups-fork\package.json` | `name=@deepseek-ai/dsh-client-ui-workspace`，`version=0.2.1-rc.5+wsg.1`，`deps={}` | ✅ 安装源版本正确 |
| `node_modules\dsh-workspace-groups\package.json` | `dependencies: {"@deepseek-ai/dsh-client-ui-workspace":"file:../dsh-workspace-groups-fork"}` | ✅ **相对路径**，不含 `E:\2-agent-hub\…`；install 时已解析为实装侧 `_packages\v1\dsh-workspace-groups-fork`（第 5 处副本），并由 pnpm 提升为 `node_modules\@deepseek-ai\dsh-client-ui-workspace` |
| `_packages\v1\dsh-workspace-groups\package.json` | 同上（`file:../dsh-workspace-groups-fork`） | ✅ 实装侧内部相对引用，目标目录存在 |
| `profiles\desktop\package.json` | `dsh-workspace-groups: file:C:/Users/14544/.dsh/profiles/desktop/_packages/v1/dsh-workspace-groups` | ✅ 指向实装侧 `_packages\v1\`，非开发区 |

### 2.3 加载路径拓扑（E1 反查）

| 目录 | Attributes / LinkType | 真实路径 | 结论 |
|---|---|---|---|
| `node_modules\dsh-workspace-groups` | Directory / 空（无 ReparsePoint） | 自身 | ✅ 实体拷贝，非链接 |
| `node_modules\@deepseek-ai\dsh-client-ui-workspace` | Directory / 空 | 自身 | ✅ 实体拷贝 |
| `node_modules\.pnpm` | 存在，**无** `*workspace-groups*` 条目 | — | 说明本包是直装实体目录，符合 L3「三域隔离」要求 |

⇒ 生产加载路径不是 Junction / 符号链接指向 `E:\2-agent-hub`，**E1 无违规**。

---

## 3. 我没核到的边界（诚实清单）

1. **未做运行时验证**：全程静态比对。没有真正启动/重启 DSH 外壳，没有在界面上点过组菜单「＋ 新建工作区…」、没有真正拖拽过分组，因此「rc.5 下界面行为与 rc.2 一致」是**推断**（依据：锚点窗口逐字相同 + 依赖符号次数全等 + 构建闸门通过），不是实测。
2. **未复核自有分组层逻辑本身**：`src/grouping/*.js` 约 71 KB 的实现正确性（分组算法、落盘、拖动换算）不在本次「基座迁移」范围，我没读它的业务逻辑，只核了它与官方哈希/服务方法的耦合面。
3. **CSS 耦合只做了「无哈希字面量」反查**：我证明了自有层不含旧/新哈希字面量，但**没有逐条枚举**自有层对官方 `styles.*` 键名的全部访问点。键名集合在 rc.2/rc.5 完全一致（表 1.3 hunk 7–14 已证），据此推断安全。
4. **未验证插件是否真的被 DSH 加载**：未读 `.plugin-manager/logs/pnpm.log`，未核 `cordis.patch.yml` 与 profile 的 bundle 注册；「跑的是我们这份代码」我只证明了**文件内容与探针标记到位**，没证明**探针真的被触发**。
5. **未从 asar 重新解包复算**：rc.5 的 SHA 我是对 `src/upstream/ui-workspace.client.js` 现算的，与交接所述 asar 取出的 SHA 一致；但 asar 本体我没有再解包比对一次（属重复劳动，故未做）。
6. **未核 staging/deploy 侧**：`deploy\`（deploy.sh / rollback.sh / PREVIOUS）与 `staging\v1` 清单是否需要同步更新，不在本次两处交付点的核对范围内，我没看。
7. **陈旧文档未改**（只读约束下有意不动）：`NOTES.md` / `PROGRESS.md` 里仍留有 rc.2 时代的旧哈希 `_9lTDKa` 字样，属历史记录，不影响构建与运行。
8. **窗口口径说明**：±20 行是任务指定窗口；为防「窗口外 21 行处被改」，我额外做了全文 hunk 对齐，覆盖到 L2775 为止的所有改动——因此**窗口外风险已被全文比对覆盖**，本报告结论不依赖 ±20 这个边界值。

---

## 附：本次只读操作留痕

| 操作 | 说明 |
|---|---|
| `node tools\build-fork.mjs --check` | 只校验不写产物，退出码 0（输出末尾自证「--check：只校验不写文件」「现有产物与本次合成结果一致」） |
| `%TEMP%\wsg-verify-rc5.mjs` | 锚点定位 + ±20 窗口 LCS + 多重集差 + 4 处哈希与标记 |
| `%TEMP%\wsg-verify-rc5b.mjs` | 符号次数 rc2/rc5 对照 + 自有层哈希字面量反查 + 解析链拓扑 |
| `%TEMP%\wsg-verify-rc5c.mjs` | 全文混合偏移 hunk 对齐（14 处）+ 逐 hunk 距锚点距离 |
| 未触碰 | 任何源码 / 产物 / 配置 / profile / git 写 / 凭据文件 |
