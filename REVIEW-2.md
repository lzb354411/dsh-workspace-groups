# REVIEW-2：组菜单「＋ 新建工作区…」（2026-11-01 新增功能）独立代码审查

> 审查员：review-code（独立于实现者 T1）｜日期：2026-11-01
> 审查对象：`src/patches/patches.mjs`、`src/grouping/grouping.js`、`src/grouping/pick.pure.js`、`tools/build-fork.mjs`、`test/run-tests.mjs`、产物 `fork/lib/client.js`
> 硬约束遵守情况：只新建本文件；未跑 `build-fork.mjs`（无 `--check` 之外的形式）、未跑 `sync.mjs`、未做任何 git 写、未写 `~/.dsh`。所有实验产物落在 `$env:TEMP`。

---

## 1. 结论

**可以发，但没有「零风险」那么干净：0 个 Critical、2 个 Important、6 个 Minor。** 两条独立结论支撑「能发」：① 反目标（SPEC F11）在**文本层**是干净的 —— 我把产物与官方原文做了逐行差分，全文件**只有 8 个 hunk**（7 条 patch 各一处 + 1 处注入段），官方自己的「＋ 添加工作区」链路（`WorkspacePickFlow`、`addOnly: true`、`onPick → closeAddWorkspace(); startSession(...)`）、工作区行菜单、拖动、搜索、tree/flat 两条渲染路径**一字未动**；② 失效路径的四条出口（同步抛错 / Promise reject / 返回值没有 workspaceId / 用户取消）都落到可读错误或真正卸载，**不存在「卡在正在创建」**（取消按钮无条件渲染）。两个 Important 都不影响「今天这一版能不能用」，但都指向**本轮新增代码的安全网是空的**：闸门②对本次新增的三个标识符（`createWorkspace` / `directoryFlowAvailable` / `renderSlot`）**永远通过**（上游改名后构建照样成功，产物运行期 ReferenceError），而这三条失效路径**零自动化断言**。建议至少先补这两条再实装；6 条 Minor 可排期。

| 严重度 | 条数 | 是否阻塞发布 |
|---|---|---|
| Critical | 0 | — |
| Important | 2 | 不阻塞「本版可用」，但阻塞「下一次官方升级时的静默失败防护」与「失效路径回归」 |
| Minor | 6 | 不阻塞 |

---

## 2. 发现清单（按严重度降序）

### I-1 [Important] 闸门②对本次新增的三个标识符是自我满足的：上游把它们改名/删掉，构建仍会成功

**位置**：`tools/build-fork.mjs:117-131`（新增的三条 `REQUIRED_IDENTIFIERS`）、`tools/build-fork.mjs:327-346`（`assertRequiredIdentifiers`，计数对象是 `productText`，`codeText = stripComments(productText)`，`hits = codeText.split(item.name).length - 1`）；对照位置 `src/patches/patches.mjs:103-110`（E2 的 replace 文本里就写着 `createWorkspace,` / `directoryFlowAvailable`）、`src/patches/patches.mjs:72`（B 的 replace 里就写着 `renderSlot,`）

**为什么是问题**：闸门②宣称拦住「官方把名字改名了 → 运行期 ReferenceError 白屏」。但它在**产物**里数名字，而产物的这些名字是**我们自己插进去的**（patch 的 `replace` 文本 + 注入的 `grouping.js`）。于是计数永远 ≥1：改名后 E1/E2 的 `find` 照样命中（`onSessionRevealed, shortcuts }) {` 与 7 Tab 的 `workspaces: orderedWorkspaces,` 都不含这三个名字），闸门不响、`node:vm` 语法闸门也查不出标识符存在性 —— 构建"成功"，产物在 `WorkspaceBrowser` 渲染时抛 `ReferenceError: createWorkspace is not defined`。失败面：`WorkspaceBrowser` 本身是 `sidebar.workspaces` 槽位的 occupant，被 `guarded(...)`（app.asar 的 slots 实现里 `kind === "single"` 分支）包在槽位错误边界里，所以表现是**侧栏工作区区域的槽位渲染失败占位**（`data-slot-error`）而不是整个 App 白屏 —— 但用户看到的仍然是一个没有工作区列表的侧栏。

**怎么证实/复现**（三条命令，全部只读、`--check` 不写产物；临时上游写在 `$env:TEMP`）：

```
# 把某个名字从官方原文里**彻底**移除（含子串，保证 0 残留），再用它当上游跑构建
node -e "const fs=require('fs');const s=fs.readFileSync('src/upstream/ui-workspace.client.js','utf8');fs.writeFileSync(process.env.TEMP+'/u-createWorkspace.js', s.split('createWorkspace').join('wspCreate2'))"
node tools\build-fork.mjs --upstream="$env:TEMP/u-createWorkspace.js" --allow-upstream-drift --check   # → exit 0（没拦住）
```

实测结果（7 个名字各跑一次）：

| 上游把该名字彻底移除 | 构建退出码 | 闸门② |
|---|---|---|
| `createWorkspace`（本轮新增） | **0** | ✗ 没拦住 |
| `directoryFlowAvailable`（本轮新增） | **0** | ✗ 没拦住 |
| `renderSlot`（本轮新增） | **0** | ✗ 没拦住 |
| `nestWorkspaces` | 0 | ✗ 没拦住 |
| `insertWorkspaceBefore` | 0 | ✗ 没拦住 |
| `rowKeys` | 0 | ✗ 没拦住 |
| `deriveGroups`（唯一只出现在官方真代码里的名字） | **1** | ✓ 拦住并打印缺失清单 |

即：11 条清单里只有 `deriveGroups` 一条是真的在挡人。**特别注意**：本轮新增的三条恰好全在真空里，而它们正是 E1/E2 新增的运行时依赖 —— 这次改动把闸门②的覆盖缺口从 6 条扩到了 9 条。

**建议怎么改**：把计数对象从「产物」换成「上游原文」。对「官方定义、我们引用」的名字（`nestWorkspaces`/`rowKeys`/`setWorkspaceDrag`/`commitWorkspaceDrag`/`insertWorkspaceBefore`/`rootGroups`/`renderGroup`/`createWorkspace`/`directoryFlowAvailable`/`renderSlot`），`codeText.split(...)` 应作用在 `stripComments(upstreamText)` 上；只有 `deriveGroups` 这种"只在注释里引用"的可以留在产物上（或者干脆也换成上游原文，语义更准）。若担心"锚点命中但语义已变"，那是闸门①（pin）的职责，不要让闸门②兼职。改完后用上面那张表当回归用例（至少 `deriveGroups` 仍拦住、另外 6 条也应拦住）。

---

### I-2 [Important] 本轮新增的三条失效路径与取消路径零自动化覆盖；新增的产物静态断言是恒真的

**位置**：`test/run-tests.mjs:631-637`（I4）、`test/run-tests.mjs:677-689`（产物静态断言）、实现位置 `src/grouping/grouping.js:570-605`（`onPicked` 的三条失败归一 + `onCancel`）

**为什么是问题**：审查重点第 3 条（失效路径）的代码全部住在 `WSG_AddWorkspaceFlow` 里面（`grouping.js:561-631`），而 I1–I4 只测了三个纯函数：`WSG_canAddWorkspace` / `WSG_failureText` / `WSG_expandBucket`，加上 I4 把 F8 早就有的 `WSG_withMembership + hostValidate` 又走了一遍。真正会出事的三条分支 —— ① `createWorkspace` 同步抛错（`grouping.js:574-581`）、② Promise reject（`:592-596`）、③ resolve 出来的对象没有 `workspaceId`（`:584-589`）、④ 取消是否真的卸载（`:598-600` + `:999-1019` 的挂载条件）—— **一条断言都没有**。更糟的是新增的静态断言本身是恒真的：`built.includes("createWorkspace,") && built.includes("directoryFlowAvailable")`（`:680`）、`built.includes("renderSlot,") && built.includes("wsgPick,")`（`:681`）断言的正是我们上一条 patch 刚插进去的字面量，删掉实现也只会在别处报错，不会在这条上暴露。反目标那三条（`:691-693`）同理：它们只证明"官方那几句还在"，不能证明"官方其它地方一个字没改"。

**怎么证实/复现**：`node test\run-tests.mjs`（58 项通过）之后，**把 `src/grouping/grouping.js:574-596` 整段 `try/catch + Promise.resolve(...).then(...)` 换成 `pick.createWorkspace({ path }); props.onCreated("x")`（不改任何别的地方），再跑 `node test\run-tests.mjs`** → 仍然全绿（因为那些断言只查字符串是否出现，且 I1–I4 不碰这段代码）。注意：这个实验要临时改源码，属于本审查被禁止的操作，所以我在本审查里**没有做**，只做了静态定位；复现方案已写明，可由实现者在自己分支上验证。

**建议怎么改**：
1. 把 `onPicked` 的"结果归一"抽成 `pick.pure.js` 里的纯函数，例如
   `WSG_addWorkspaceOutcome(created) -> {ok:true, workspaceId} | {ok:false, reason}`，让三条失败分支变成可 `import` 的单测对象（和 I1/I2 同样的手法）。
2. 给 `WSG_failureText` 补一条"渲染期拼接后的完整文案"断言（见 M-1 那个重复文案 bug —— 这条断言现在写下去就会红，正好抓 bug）。
3. 静态断言从"字符串是否出现"升级为"锚点命中数与 hunk 数"：构建日志已经打印每条 patch 的命中数，把 `compose()` 的 `applied` 做一次快照断言；再加一条**反目标硬断言**：`compose(upstream, patches)` 与 `upstream` 的逐行差分必须恰好是 8 个 hunk，且每个 hunk 的行内容与预期清单逐字相等（我这次是手工做的，脚本见本文第 3 节第 5 条，可直接搬进测试）。

---

### M-1 [Minor] 失败提示会自我重复：「创建工作区失败：创建工作区失败」

**位置**：`src/grouping/grouping.js:611`（`text.createFailed + "：" + message`）配合 `src/grouping/grouping.js:587`（`setMessage(text.createFailed)`）与 `:594`（`WSG_failureText(reason, text.createFailed)`）

**为什么是问题**：`message` 在"拿不到 workspaceId"分支被**显式设成** `text.createFailed`（`:587`），在 `onError`/reject 分支里当 reason 为空时也会被 `WSG_failureText` 归一成同一个兜底串（`pick.pure.js:25-29`）；渲染期又无条件把 `text.createFailed + "："` 拼在它前面（`:611`）。于是用户看到的是 `创建工作区失败：创建工作区失败`（英文 `Could not create the workspace：Could not create the workspace`）。`:584-589`（resolve 值没有 `workspaceId`）这条分支是**必然**走到重复的，不是理论边界。

**怎么证实/复现**：
```
node -e "import('./src/grouping/pick.pure.js').then(m=>{const s=m.WSG_failureText('', '创建工作区失败');console.log('createFailed + ： + ' + s)})"
# → 创建工作区失败：创建工作区失败
```
（`WSG_failureText('', fallback) === fallback` 已被 `test/run-tests.mjs:613` 钉住；`grouping.js:587` 直接把 fallback 塞进 message。）

**建议怎么改**：让 message 只承载"原因"，不承载"标题"。例如 `:587` 改成 `setMessage("")`，`:611` 改成 `text.createFailed + (message === null || message === "" ? "" : "：" + message)`；`WSG_failureText` 的 fallback 入参改传空串，或让 `:594` 传 `text.createFailed` 但渲染期做一次"message 已含前缀就不再拼"的判断。

---

### M-2 [Minor] 用户点了「取消」之后，正在创建的工作区**仍然**会被归组（且代码注释把它描述成"完全拆解"）

**位置**：`src/grouping/grouping.js:582-596`（成功回调无 `alive` 守卫）、`:598-600`（`onCancel → props.onClose()`）、`:713-728`（注释「取消 = 卸载本组件」在 `:557`）

**为什么是问题**：`onPicked` 里 `setPhase("creating")` 之后，取消按钮（`:622-627`）仍然可点 —— 点下去 `props.onClose()` → `setUi(null)` → `WSG_AddWorkspaceFlow` 卸载。但 `Promise.resolve(created).then(...)`（`:582-596`）里**没有**"组件还活着吗"的检查，回调照样执行 `props.onCreated(workspaceId)` → `finishAddWorkspace` → 写 membership + 展开该组（`:719-728`）。对照官方 `NativeDirectoryFlow`（app.asar）里专门有 `const alive = useRef(true)` + `if (!alive.current) return;` —— 我们的 owner 端少了这份对称守卫。行为上"工作区确实已在 Host 上创建，顺手归到用户选的那个组"未必更差，但（a）与注释承诺的语义不一致，（b）用户以为取消了却看到界面动了，属于静默行为。

**怎么证实/复现**：静态可读出（`:582-596` 无 alive 判断）；运行期可这样看：让 `createWorkspace` 慢一点（真实首次创建会写目录索引，本身就有延时），点「＋ 新建工作区…」→ 选文件夹 → 在状态变成"正在创建工作区…"时点「取消」→ 创建成功后该工作区仍出现在目标组里、且组被展开。

**建议怎么改**：二选一并写进注释：① 加 `const alive = react.useRef(true)` + `useEffect(() => () => { alive.current = false; }, [])`，成功回调里 `if (!alive.current) return;`（与官方 occupant 对称，"取消"就是取消）；② 保留现行为，但把 `:557` 的注释改成"取消只收面板，已发起的创建结果仍会归组"。我倾向 ①，因为 `closeUi` 同时也被成功路径调用，语义更干净。

---

### M-3 [Minor] 目录流 occupant 会被渲染第二个实例，且我们没接入官方的"正在选目录"互斥通道

**位置**：`src/grouping/grouping.js:606`（`props.renderSlot("sidebar.workspaces.directoryFlow", owner)`）、`:1008-1014`（把 `WSG_AddWorkspaceFlow` 挂进行数组）、`src/patches/patches.mjs:103-110`（E2 只传了 `createWorkspace`/`directoryFlowAvailable`，没传 `setDirectoryBusy`）；官方侧 `src/upstream/ui-workspace.client.js:2672`（`renderDirectoryFlow(flowOwner)` 无条件渲染）、`:3509`（`WorkspaceBrowser` 的 props 里本来就有 `setDirectoryBusy`）、`:5208`（`setDirectoryBusy: shortcutControls.directoryBusy`）、`:43-54` + `:90`（`workspace.add` 快捷键只被 `directoryBusy` 挡住）

**为什么是问题**：槽位 `sidebar.workspaces.directoryFlow` 是 `kind: "single"`，但 app.asar 里 slots 的 `single` 分支只做 `host.entriesOfSlot(slotKey)[0]` 然后 `guarded(entry, ...)`，**不禁止从两处渲染**。于是同一时刻最多有两个 occupant 实例：官方的（`WorkspacePickFlow` 里那个）与我们的。实际 occupant 是 `directory-picker-native` 的 `NativeDirectoryFlow`（`useEffect(..., [open, pick])` + `armed` ref，`return null`），它只认 `props.open`；而桌面外壳的 `pick()` 在主进程里是**按窗口去重**的：

```
installDesktopDirectoryPicker: const existing = pending.get(window); if (existing !== void 0) return existing;
… dialog.showOpenDialog(window, { properties: ["openDirectory","createDirectory"] })
```

也就是说：**两个 owner 会拿到同一份选择结果**，各自 `createWorkspace` 一次 —— 同一个文件夹会建出两个工作区（一个归入我们的组、一个被官方 `onPick` 拿去 `startSession`）。**可达性我判定为"当前不可达"**：`dialog.showOpenDialog(window, …)` 是窗口模态，对话框在时鼠标键盘都进不到侧栏，所以无法在我们的面板打开期间再去点官方「＋」或按 `workspace.add`。但这只是**平台行为在兜底**，代码层面没有任何防护；web 外壳走 `uiWorkspace.pickDirectory()`（Host 端 RPC，"Open the Host-native directory picker"），模态性我没有验证。另外官方还有一条硬防护（`:90` 的 `directoryBusy`）被我们绕过了 —— 我们不调 `setDirectoryBusy`，所以官方那条闸门对我们这个流程一无所知。

**怎么证实/复现**：静态：app.asar 里 `kind === "single"` 分支、`NativeDirectoryFlow`、`installDesktopDirectoryPicker` 三处源码（我在本文第 3 节列了扫描方式）。运行期（若想证伪"不可达"）：在非模态选择器的外壳里开我们的面板，再点官方「＋」→ 一次选择应触发两次 `createWorkspace`。

**建议怎么改**：把 `setDirectoryBusy` 一并经 E2/`wsgPick` 传进来，在 `WSG_AddWorkspaceFlow` 挂载期间 `setDirectoryBusy(true)`、卸载时 `setDirectoryBusy(false)`（`grouping.js:564` 旁边加一个 `react.useEffect`）。这样官方快捷键路径的 `addReason()` 就会正确报"正在选择或添加工作区"，与官方 picker 行为一致。代价是 E2 的 `replace` 多加一个名字（锚点面积不变）。

---

### M-4 [Minor] 「官方 WorkspacePickFlow 在 addOnly 下取消会自动重开」这条设计理由，从代码路径看**不成立**

**位置**：`src/grouping/grouping.js:551-560`（注释：`只要 open 仍为 true 且 flowBusy 回落就会重新打开目录流…而用户取消时只关内部浮层、不通知 owner`）；官方侧 `src/upstream/ui-workspace.client.js:2612-2617`（`openDirectoryFlow` 第一句就是 `onClose()`）、`:2620-2627`（`open && addIsTheOnlyEntry && !flowBusy` 那个 effect，条件在 `:2621`）、`:3936-3942`（sidebar 的 `onClose: () => closeAddWorkspace()`）、`:49-54` + `:5207`（`closeAdd` 会把 `addRequested` 置回 false）

**为什么是问题**：这不是功能 bug（自研 owner 本身没问题，而且它顺手避开了官方"失败后只能重试同一个 flow"的形态），但它是一条**会被后人当依据的错误结论**。把路径摊开：`addRequested=true` → `open=true` → effect 触发 `openDirectoryFlow()` → **它自己先调 `onClose()`**（`:2613`，即 `closeAddWorkspace()` → `addRequested=false`）→ 再 `setFlowOpen(true)`。所以取消时 `open` 已经是 `false`，`setFlowOpen(false)` 让 effect 重跑也只会命中 `open === false` 分支 —— **不会重开**。注释里描述的现象在 sidebar 这条用法上不成立。

**怎么证实/复现**：读上面 4 处行即可（静态推演，**我没有跑 React**，见第 4 节边界）。想真机证实：在未装本插件的官方版本里点侧栏「＋」→ 在弹出的文件夹窗口里取消 → 观察是否自动重开（预期：不重开，面板彻底关闭）。

**建议怎么改**：把 `:551-560` 的理由改成真实理由 ——「我们需要'选一次就归组'，且不想让官方 `onPick` 去 `startSession`；官方 flow 的 `open` 语义由 owner 的 `addRequested` 驱动，我们借过来会互相污染」。或者补一句「本条为 2026-11-01 静态推演，未真机验证」。

---

### M-5 [Minor] portal 机制对现网 occupant 是空操作，且宿主 div 永不摘除

**位置**：`src/grouping/grouping.js:517-532`（`WSG_ensurePortalHost`）、`:534-547`（`WSG_portal` 惰性 `require("react-dom")`）、`:628`（`flow === null ? null : host === null ? flow : WSG_portal(flow, host)`）、`:564`（`useState(WSG_ensurePortalHost)` 惰性初始化）

**为什么是问题**：`WSG_ensurePortalHost` 会在 `document.body` 上建一个 `data-wsg-portal="directory-flow"` 的空 div 并**永不摘除**；而现网 occupant 是 `NativeDirectoryFlow`，它 `return null` —— 所以这块 portal 在真实环境下渲染的是"一个空的 portal"，`require("react-dom")` 成功与否都不改变任何可见结果，属于**当下零收益的复杂度**（将来若换成 `-browse` 组合的应用内浏览对话框才有意义）。**没有发现泄漏或重复创建**：`WSG_ensurePortalHost` 有 `WSG_portalHost.isConnected === true` 早退，StrictMode 双调用也只会复用同一个宿主；`WSG_portal` 在 `require` 抛错后把 `WSG_reactDom` 置成 `void 0`，之后不再重试（`void 0 !== null`），也不会每帧抛错。

**怎么证实/复现**：`grouping.js:519-532` 的 `isConnected` 早退 + app.asar 里 `NativeDirectoryFlow` 的 `return null`（见第 3 节）。运行期：打开一次「＋ 新建工作区…」后在控制台执行
`document.querySelectorAll('[data-wsg-portal]').length` → 恒为 1（脚本里我写的是 `querySelectorAll`）；`document.querySelector('[data-wsg-portal]').childElementCount` → 0。

**建议怎么改**：要么补一行注释说明"为将来的应用内浏览 occupant 预留、当前 occupant 渲染 null"，要么直接删掉 portal 与 `WSG_ensurePortalHost`，退化成 `flow` 行内渲染（`host === null` 那条分支就是行内渲染，现网等价）。

---

### M-6 [Minor] 面板打开期间目标分组消失（跨标签页/窗口刷新）会写出指向不存在组的 membership，并留下一个永不清理的收起键

**位置**：`src/grouping/grouping.js:719-728`（`finishAddWorkspace`：`WSG_commit(WSG_withMembership(WSG_state(), workspaceId, groupId))` + `WSG_expandBucket`）、`src/grouping/project.pure.js:167-176`（`WSG_withMembership` 不校验 groupId 是否存在）；不构成数据风险的依据：`plugin/lib/state-store.js:66-69`（Host 明确"不检查 membership 指向的组是否存在"，悬空是合法数据）、`src/grouping/project.pure.js:109-114`（渲染期丢弃指向不存在组的记录）、`src/grouping/sync.pure.js:30-33`（`WSG_isHostAcceptable` 只校验 membership 的值是字符串）

**为什么是问题**：单窗口 UI 上删组必须先离开 `addws` 面板（`ui` 是单一状态，删组走 `ui.kind === "confirm"`，`grouping.js:1030-1061`），所以正常操作走不到；但 `WSG_refreshFromHost`（`:401-413`，focus / visibilitychange 触发）会用 Host 上的状态整份覆盖本地，**另一个标签页删掉该组**就会命中。此时 `finishAddWorkspace` 写出的 membership 指向已不存在的组：Host **不会** 400（`:66-69` 明确允许），渲染期被 `project.pure.js:111` 丢掉，所以工作区会正确地落在「未分组」—— **不会丢数据、不会白屏**，唯一残留是 `WSG_expandBucket` 往 localStorage 里加了一个永远没人读的 `collapsed[已删组id]` 键（量级 = 删过的组数）。结论：**不需要为它改写入逻辑**，只值得收口收起键。

**怎么证实/复现**：读上述 5 处行即可确定"不会 400、不会丢整份写入"。运行期复现：A 窗口打开某组的「＋ 新建工作区…」并停在选文件夹窗口 → B 窗口删掉该组 → 回 A 完成选择 → 该工作区出现在「未分组」，控制台无 400，`localStorage.getItem('dsh.workspace.groups.view.v1')` 里多出一个已删组的键。

**建议怎么改**：可选，优先级最低。若要收口：`finishAddWorkspace` 里先 `if (WSG_findGroup(WSG_state().groups, groupId) === void 0) { closeUi(); return; }`（工作区已在 Host 上创建，不归组而已）；或者什么都不改，把上面这段结论写进 `:719-728` 的注释，免得后人误判为 bug。

---

## 3. 我实际核过的证据

### 1) 允许跑的三条命令（全部退出码 0）

| 命令 | 结果 |
|---|---|
| `node tools\build-fork.mjs --check` | 闸门①pin 一致（232747 字节 / SHA256 `4dd7f3c5…dc17`）；**7 条 patch + 1 条注入全部"命中 1 次"**；`node:vm` 语法通过；闸门② 11/11 存在；产物 `fork/lib/client.js` 301417 字节 SHA256 `8a7233bc…4de4be`，**与现有产物一致 → 产物是最新的** |
| `node test\run-tests.mjs` | `结果：58 项通过，0 项失败` |
| `node test\host-state.test.mjs` | `结果：通过 19 ｜ 失败 0` |

### 2) 锚点纪律（E1/E2 唯一性 + 缩进）—— 脚本数官方原文命中次数

| 锚点 | 命中 | 位置 |
|---|---|---|
| `onSessionRevealed, shortcuts }) {`（E1） | **1** | 官方 L3024 = SessionTree 签名尾部 ✓ |
| 7 Tab + `workspaces: orderedWorkspaces,`（E2） | **1** | 官方 L4001，实测该行**恰好 7 个 Tab**（`"\t\t\t\t\t\t\tworkspaces: orderedWorkspaces,"`），L4000 是 `renderSlot,` ✓ |
| 8 Tab 版本（假锚点对照） | 0 | 不会误命中 |
| A / B / C / D / `\t\texports.apply = apply;` / `\t\treturn module.exports;` | 各 **1** | 与 `patches.mjs:17-23` 的锚点核实注释一致 |
| `function SessionTree({` / `jsx)(SessionTree, {` | 各 **1** | SessionTree 只有一处定义、一处调用 → `wsgPick` 一定被传到 ✓ |

产物侧：`fork/lib/client.js:3025` = `onSessionRevealed, shortcuts, wsgPick }) {`；`fork/lib/client.js:4020` = `wsgPick: {`（7 Tab 块）。E1/E2 的 `find` 都不含新增标识符 → 「锚点还在但官方把 `createWorkspace` 改名了」会静默通过（= I-1 的机制）。

### 3) React 规则（hooks 无条件调用）—— 静态可判定，已判定

- `WSG_renderTree` 在 `SessionTree` 渲染期被**无条件**调用一次（官方 L3330 → 产物里的 `const groupRows = WSG.renderTree({`）。脚本扫描 SessionTree 函数体（官方 L3024–L3354）里 `groupRows` 之前（L3024–L3329）**没有任何 3-Tab 层级的 `return`** → 每次渲染都会走到，内部 4 个 hook（`useSyncExternalStore` + 2×`useState` + `useEffect`）顺序恒定，`!isWorkspaceMode` 的提前返回在 hook 之后（`grouping.js:704-707`）。
- `WSG_AddWorkspaceFlow`（`grouping.js:561-631`）：3 个 `useState` 全在函数顶部、无条件（`:562-564`）；它是以**模块级稳定函数引用**交给 `jsx()` 的（`:1008`），不会每次渲染换组件类型；它以按键 `wsg:group:<bucketKey>:addws` 挂在 `rows` 里，官方 `AnimatedRows.render`（L2525-2543）只是 `children: this.props.children` 直通、`rowKeys` 只用于动画簿记（L2386-2388、L2408），不会因为行数变化把它重挂 → **不存在"每次渲染重挂 → occupant 反复 pick()"的路径**。
- `renderSlot` 在组件渲染期调用是官方既有用法（官方 L2154、L2672、L4000）；`require("react-dom")` 在 `WSG_portal` 里、不在渲染关键路径上，失败即退化为行内渲染（`:545`）。

### 4) 反目标（SPEC F11）逐行核对：产物 vs 官方原文 = **恰好 8 个 hunk**

我写了一个 O(ND) 行级差分脚本比对 `src/upstream/ui-workspace.client.js`（5355 行）与 `fork/lib/client.js`（7043 行），结果 8 个 hunk，与"7 条 patch + 1 条注入段"一一对应：

| hunk | 内容 | 官方对应位置 |
|---|---|---|
| 1 | `const workspaceMenuItems = [...WSG.moveMenuItems(group.workspaceId, t), {` | L1955 |
| 2 | 插入 `if (WSG.moveSelect(id, group.workspaceId)) return;` | L2005 之前 |
| 3 | SessionTree 签名尾部 `, wsgPick` | L3024（只多了这一个名字） |
| 4 | 插入 `if (!nestWorkspaces) { WSG.commitWorkspaceDrop(...); return; }` | L3124 之前 |
| 5 | `const groupRows = WSG.renderTree({ … renderSlot, wsgPick, t });` | L3330 |
| 6 | 插入 `wsgPick: { createWorkspace, directoryFlowAvailable },` | L4001 之后 |
| 7 | 注入分组层（1665 行） | L5349 `exports.apply = apply;` 之前 |
| 8 | 插入 `globalThis.__wsgForkLoaded = "0.2.1-rc.2+wsg.1"` 探针 | L5351 |

**除这 5 处被替换的官方行 + 3 处纯插入外，官方文件一个字节都没动。** 具体到审查重点第 1 条的四个点名对象：
- 官方自己的「＋ 添加工作区」链路：`WorkspacePickFlow`（L2569-2697）、`addOnly: true`（L3933）、`onBusyChange: setDirectoryBusy`（L3934）、`onPick: (workspaceId) => { closeAddWorkspace(); startSession(workspaceId, { clearPreviousDraft: false }); }`（L3936-3939）、头部的 `directoryFlowAvailable && <Tooltip>…requestAddWorkspace()`（L3907-3923）→ **全部不在任何 hunk 里，一字未改**。
- 官方目录流 occupant 的渲染点 L2672 `renderDirectoryFlow(flowOwner)` → 未改（我们的第二个实例是**新增**渲染点，不是改它）。
- 工作区行菜单：只被 F8 的 `WSG_moveMenuItems` 前置（hunk 1/2，本轮未动）。
- 拖动、搜索、FlatList、tree 模式：无 hunk。

### 5) 失效路径逐条走查（代码级）

| 失效场景 | 代码路径 | 结论 |
|---|---|---|
| 同步抛错 | `grouping.js:574-581` try/catch → `setPhase("failed")` + `WSG_failureText` | ✓ 不卡"正在创建" |
| Promise reject | `:592-596` | ✓ 同上（文案缺陷见 M-1） |
| resolve 值无 `workspaceId` | `:584-589` → `setPhase("failed")` + `createFailed` | ✓ 同上（文案重复见 M-1） |
| `pick` 本身为 undefined | `:575` `pick.createWorkspace` 抛 TypeError → 被同一 try 接住 | ✓ |
| 用户取消 | `:598-600` → `props.onClose()` → `setUi(null)` → `:999-1019` 挂载条件不再成立 → 组件卸载 → occupant 的 `alive.current=false`，迟到的 pick 结果被丢弃 | ✓ 真卸载（官方 `NativeDirectoryFlow` 的 `alive` 保证迟到回调被忽略） |
| 卡在"正在创建" | `createWorkspace` 永不 settle 时 `phase` 一直是 `creating`，但 `:622-627` 的「取消」按钮**无条件渲染** | ✓ 用户一定能退出（无超时，见下） |
| 连续创建第二个 | 成功后 `finishAddWorkspace → closeUi()` 卸载；用户再点一次 → 新的 occupant 实例（`armed=false`）→ 再 pick | ✓ |
| 目录流槽位无 occupant | `WSG_canAddWorkspace` 要求 `directoryFlowAvailable === true`（`pick.pure.js:18-22`），菜单项不显示；官方「＋」同源判据 | ✓ 但**中途** occupant 消失时面板仍开着（`ui` 不由 `canAddWorkspace` 驱动），只剩「取消」可点 → 可退出，属可接受 |

### 6) 数据安全

- **「自动写回清洗结果」没有复活**：`WSG_commit(...)` 的全部调用点都是用户动作（`commitWorkspaceDrop` / `moveSelect` / `submitGroupName` / `commitGroupDrag` / 删组确认 / `finishAddWorkspace`），产物里也没有 `WSG_commit(projected.state)`（`stripLineComments` 后断言通过，`test/run-tests.mjs:695`）。
- `finishAddWorkspace` 用 `WSG_state()` / `WSG_getSnapshot()` **现取**而不是渲染期闭包里的 `state`/`snapshot`（`grouping.js:719-726`）→ 选文件夹期间用户在别处的改动不会被旧快照覆盖。这个取舍是对的。
- 写入形状 Host 一定收：新 membership 的值是 `bucket.id`（非空字符串），`WSG_isHostAcceptable`（`sync.pure.js:30-33`）与 Host `validateState`（`state-store.js:101-109`）两边都只要求字符串 → 不会被 400 整份退掉。
- 唯一"脏"写入是悬空的 groupId（M-6），Host 明确允许。

### 7) app.asar（外部只读）扫描 —— 用于判定 occupant 行为

扫描方式：`node` 以 8 MB 分块读 `resources/app.asar` 做 ASCII 字节查找并打印上下文（只读；脚本落在 `$env:TEMP`）。命中并读到的关键实现：

- `sidebar.workspaces.directoryFlow` 共 13 处命中；occupant 注册者是 `directory-picker-native`：`const desktop = globalThis.__DSH_DIRECTORY_PICKER__; const pick = desktop === void 0 ? () => ctx.uiWorkspace.pickDirectory() : () => desktop.pick();`，把 `NativeDirectoryFlow` 同时注册进 `conversation.hero.workspace.directoryFlow` 与 `sidebar.workspaces.directoryFlow`。
- `NativeDirectoryFlow(props)`：`const { open, pick } = props;` + `armed`/`outcome`/`alive` 三个 ref，`useEffect(..., [open, pick])` 里 `pick().then(path => path === null ? onCancel() : onPicked(path), reason => onError(...))`，`return null`。
- `installDesktopDirectoryPicker`：`pending.get(window)` 去重后 `dialog.showOpenDialog(window, { properties: ["openDirectory","createDirectory"] })`。
- slots 渲染器：`if (spec.kind === "single") { const entry = host.entriesOfSlot(slotKey)[0]; … return guarded(entry, entryKeyOf(entry)); }` → 同一 single 槽位可被多处渲染，无二次渲染保护。
- `UiWorkspaceService.pickDirectory()`：`await this.directoryPicker.pick()`，描述为 "Open the Host-native directory picker."

### 8) 读完的文件/行段

`src/grouping/grouping.js`（全 1115 行）、`pick.pure.js`（全 44 行）、`project.pure.js`（全 267 行）、`anchor.pure.js`（全 109 行）、`sync.pure.js`（全 66 行）、`plugin/lib/state-store.js`（全 294 行）、`tools/build-fork.mjs`（全 487 行）、`src/patches/patches.mjs`（全 155 行）、`SPEC.md`（全 73 行）、`test/run-tests.mjs:580-709` + 关键词检索、`plugin/cordis.patch.yml`；官方副本 `src/upstream/ui-workspace.client.js` 的 L1-40、L2360-2440、L2495-2565、L2560-2740、L3010-3159、L3320-3359、L3505-3564、L3880-4074、L5190-5279、L5340-5355。

---

## 4. 我没核到的边界（诚实清单）

1. **没有把 UI 跑起来。** 本审查是纯静态 + 只读命令，所有关于 hooks 顺序、取消/卸载时序、`WorkspacePickFlow` 取消行为的结论都是**代码推演**，不是运行期观测。M-4 尤其如此 —— 我用 `openDirectoryFlow` 自己先调 `onClose()` 这条路径否定了注释里的结论，但没有真机点过一遍。
2. **没有真机跑过「＋ 新建工作区…」的完整链路**（选文件夹 → 创建 → 归组 → 展开）。因此"创建成功的实际延时"、"归组后列表刷新的时序"、"新工作区在 Host 顺序里的落点"都只有代码级判断。
3. **没有实装**（被禁止跑 `sync.mjs`，也没读 `~/.dsh` 的任何状态文件）→ 没有验证插件在 profile 里的真实加载、`ui-workspace-groups` 同名顶替是否生效。
4. **只对上了 pin 住的官方 v0.2.1-rc.2 那一份**；E1/E2 在新版官方上的唯一性我无法判断（也没跑 `--selftest`，`node tools/build-fork.mjs` 会写产物，属禁止项）。
5. **Web 外壳的模态性没验证**：`uiWorkspace.pickDirectory()` 在 dsh web 下最终是不是同一个窗口模态 `showOpenDialog`，我只看到它转发给 Host 的 `directoryPicker.pick()`，所以 M-3 的"当前不可达"只在 Electron 桌面外壳这条路径上有依据。
6. **没读 Host 半边**（`plugin/lib/index.js`、`plugin/lib/client.js`）——路由是否严格 `exact`、写回失败会不会影响别处，我只从 `test/host-state.test.mjs` 的 19 项断言间接采信。
7. **没验证 `Menu` 组件在 `onSelect` 之后会不会再补一次 `onClose`**（若补，`setUi({kind:"addws"})` 会被立刻清掉）。我用的是既有 F8/F3 的先例（`rename`/`confirm` 走同一条 `closeUi(); setUi(...)` 模式且线上可用）来判定的，没有读 primitives 的 `Menu` 实现。
8. **`require("react-dom")` 是否真的在种子模块表里**没有直接观测，只确认了"失败也只是退化为行内渲染"这条兜底是安全的（`grouping.js:538-546`）。
9. **没有跑 JSX/React StrictMode 下的双调用**（M-5 里"StrictMode 不重复建宿主"是读 `isConnected` 早退推出来的）。
10. **M-2 的替代方案①（加 `alive` 守卫）我没有衡量**"用户取消后工作区留在未分组"是否符合用户预期 —— 这是产品取舍，留给实现者/使用者定。

---

## 5. 给实现者的最小动作清单（若只做两件事）

1. `tools/build-fork.mjs:330` 的 `stripComments(productText)` 换成 `stripComments(upstreamText)`，然后用本文第 3 节第 2 张表（7 个名字各跑一次 `--upstream=` + `--check`）当回归用例 —— 现在 9/11 条形同虚设。
2. 把 `grouping.js:570-605` 的结果归一抽进 `pick.pure.js` 并补测（含 M-1 那条"文案不该重复"的断言）—— 这正好是审查重点第 3 条目前的空白区。
