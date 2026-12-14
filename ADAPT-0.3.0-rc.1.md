# ADAPT-0.3.0-rc.1 —— fork 基座升到 DSH 0.3.0-rc.1 官方产物（2026-12-14）

> 一句话：宿主升到 **0.3.0-rc.1** 后，插件被 `incompatible-version` 拒载（`engines.dsh` 仍是 `>=0.2.2-0 <0.3.0`，
> fork 基座也停在官方 0.2.1-rc.5）；本轮把**基座整体换成官方 0.3.0-rc.1 的客户端产物**，锚点按压缩后的形态重写，
> 并把 0.2.2 时代已由官方自带的三条适配删掉。

## 一、现象与证据

| 项 | 值 |
|---|---|
| 宿主版本 | DSH `0.3.0-rc.1`（`cordis_inspect` → `Runtime.getVersion` 返回 `0.3.0-rc.1`；`DeepSeek Harness.exe` FileVersion `0.3.0-rc.1`） |
| 旧插件声明 | `engines.dsh = ">=0.2.2-0 <0.3.0"`、`peerDependencies["@deepseek-ai/dsh"] = ">=0.2.2-0 <0.3.0"` |
| 旧 fork | `0.2.1-rc.5+wsg.3`，基座是官方 0.2.1-rc.5 的展开源码（232860 B） |
| 新基座 | 官方 `@deepseek-ai/dsh-client-ui-workspace@0.3.0-rc.1` 的 `lib/client.js`，**269615 B**，SHA256 `73c9ba05…5706` |

## 二、根因（四条）

### ① 版本声明拒载（直接原因）

DSH 用运行版本精确比对 `engines.dsh`；`<0.3.0` 的上界把 `0.3.0-rc.1` 排除在外 → 插件行被禁、bundle 被跳过。
改法：`engines.dsh` 与 peer 一起改成 **`^0.3.0-rc.1`**（预发布参与匹配，接受 `0.3.0-rc.1`、`0.3.0`、`0.3.x`，不接受 `0.4.0`）。

### ② 产物形态变了：官方 0.3.0 是**压缩产物**

0.2.x 是「一行一句 + Tab 缩进」的展开源码；0.3.0 的 `lib/client.js` 只有 6 行，正文 3 大行，单行可达 21 万字符，
且首行是打包重写留下的 `>`。后果：

- 旧锚点（`\t\t\tconst workspaceMenuItems = [{` 之类）**全部失效**；
- 构建脚本的 `node:vm` 语法闸门会把首行 `>` 当代码解析 → 整份文件「语法失败」。闸门已改成先剥掉首行 `>`（官方页面同样忽略这一行）。

### ③ 工作区行「…」菜单换成上下文菜单体系

0.3.0 的工作区行「…」= 行尾 `renderFactorySlot("contextMenu.button", …)` 的按钮 + 由 `ctx.contextMenus`
生成的全局菜单；官方 0.2.2 起就删掉了 `Menu.getAnchorRect` / `anchor: <ReactNode>`。新旧差异：

| 用点 | 0.2.x（旧基座） | 0.3.0（新基座） |
|---|---|---|
| 组头「…」菜单 | `Menu{anchor:<button/>}` | `Menu{anchorRef}` + 调用方自己渲染按钮（官方 `WorkspacePickFlow` 同款） |
| 工作区行「…」菜单 | `Menu{items}` 手写清单 | `ctx.contextMenus` 注册项 + `ContextMenuContent` 全局渲染 |
| 菜单项图标 | React 节点 | `{ key }` + `contextMenu.icon` 具名图标槽 |

### ④ 组合补丁被整份拒绝（实测拦下的坑）

`dsh --profile smoke --dump-config` 实测：

```
dsh: [@lzb354411/dsh-workspace-groups] patch: entry "ui-workspace" not found
```

0.3.0 的 UI 条目名不再是 `ui-workspace`，而旧 `cordis.patch.yml` 第一句就是 `- id: ui-workspace / disabled: true`。
**条目找不到 → 整份补丁被拒 → 我们的插件行根本没插进去**。已改成只 insert、不禁用。

## 三、改法（全部落在 `src/patches/` 与 `src/grouping/`）

`src/upstream/ui-workspace.client.js` 换成官方 0.3.0-rc.1 产物；`patches.mjs` 重写为 7 条核心锚点
（每条在**单行内**逐字节唯一命中 1 次），`adapt-0.3.0-rc.1.mjs` 只剩 1 条适配。

| 补丁 | 改什么 | 锚点（0.3.0-rc.1） |
|---|---|---|
| ① | 点亮 `globalThis.__wsgForkLoaded = "0.3.0-rc.1+wsg.4"` | `return module.exports}` |
| A | workspace 模式的拖动提交交给 `WSG.commitWorkspaceDrop`（tree 模式原样） | `if(workspaceDropCommitted.current)return;…setWorkspaceDrag(null);` |
| B | SessionTree 顶层行渲染改成 `WSG.renderTree({…})` | `const groupRows=rootGroups.map(group=>renderGroup(group,0));` |
| C | 工作区行「…」菜单清单前置分组项：`items:WSG_composeMoveMenu([官方项],wsgWorkspaceId,t)` | `portal:true,anchorRef:anchorRef??absentAnchor})` |
| D | ProjectRow 函数体开头放出 `const{workspaceId:wsgWorkspaceId}=group;` | `useContextMenuOpener,useContextMenu}){const{getTriggerProps}=useContextMenu();` |
| E1 | SessionTree 签名接收 `wsgPick` | `onSessionRevealed,shortcuts}){` |
| E2 | WorkspaceBrowser 把 createWorkspace / directoryFlowAvailable / setDirectoryBusy 交给 SessionTree | `workspaces:orderedWorkspaces,ungroupedSessionIds:` |
| 适配 A | 组头 Menu 的锚点兜底：`const wsgAbsentAnchor=absentAnchor;`（官方自己那个永不挂载的 ref） | `const absentAnchor=(0,react.useRef)(null);` |
| 插点 | 分组层注入段插在 `exports.apply=apply;` 之前 | `exports.apply=apply;` |

**删掉的旧适配**（0.3.0 官方已自带，再打就是重复或错位）：

- `sidebar.session.row.leading` 补 `inline:true` —— 官方席位表里已经是 `inline:true`；
- 补 `workspace.picker` Factory 席位 —— 官方产物里已有 `ctx.slots.registerFactory({name:\`workspace.picker\`,…})`
  与 `pickerInjected(factoryFlowSource)`；
- 去掉 `Menu.getAnchorRect` —— 官方 `WorkspacePickFlow` 用的就是 `anchorRef:anchorRef??absentAnchor`；
- 工作区 section 的缩进步长 —— 官方 `depth*12` 在分组视图（`renderGroup(section,1)`）本来就是「比组头多一级」，多此一举。

分组层（`src/grouping/grouping.js`）本轮的对应改动：

- 组头「…」菜单改 `anchorRef`（`ctx.wsgMount.anchorRef`，每行一个 ref 槽），按钮改由分组层自己渲染；
- 工作区行「…」菜单的分组项改由 `WSG_composeMoveMenu` 拼进官方清单（非「按工作区」视图原样返回）；
- 拖动处理器不再 `stopPropagation` 掉 `dragstart` / `dragover`（0.3.0 的落点判定靠冒泡），`drop` 仍保留
  `stopPropagation` 防止同一个投放被官方再提交一次。

## 四、验证

```powershell
node tools\build-fork.mjs --selftest   # ✅ 空改动仍与官方原文逐字节一致（269615 B / 73c9ba05…）
node tools\build-fork.mjs              # ✅ 9 条锚点全部命中 1 次；产物 348595 B
node tools\build-fork.mjs --check      # ✅ 产物是最新的
node test\run-tests.mjs                # ✅ 65 项通过 / 0 失败
node test\host-state.test.mjs          # ✅ 19 项通过
node test\build-check.test.mjs         # ✅ PASS
node test\release.test.mjs             # ✅ PASS（0.2.0 归档装配）
```

另外做了两项**不依赖浏览器**的运行期核对：

1. 用 `node:vm` + 桩 `require` 把产物当模块跑了一遍：factory 执行成功，`globalThis.__wsgForkLoaded === "0.3.0-rc.1+wsg.4"`、
   `globalThis.__wsgGrouping` 挂上，`exports` 形状正常；
2. 在隔离 profile 里 `dsh --profile smoke --dump-config`：补丁组合通过，两条行都进了启动图
   （`dsh-workspace-groups` 与 `ui-workspace-groups`）。

## 五、待办（本轮不做，避免越界）

1. **真机确认**：`node_modules` 里 `@deepseek-ai/dsh-client-ui-workspace` 由谁胜出，本轮**未证实**。
   隔离实例里取回的 bundle 仍是官方原件（269674 B，无 `+wsg.4` 标记）；按 slots 的 occupant 提示
   （`at priority 0 (registered by …) — register at a different priority to shadow it`），同名覆盖依赖 delta 注册，
   旧的 `manifestVersion: 1` + `labels: ["mirror"]` 在 0.3.0 上是否仍生效需要真机验证。
   判据：重启后侧栏出现「＋ 新建分组」，且 `globalThis.__wsgForkLoaded === "0.3.0-rc.1+wsg.4"`。
2. **若同名覆盖不生效**：改用官方 0.3.0 的「可替换行」机制（例如按 `dsh.client.inject` 名覆盖），需要再读一次
   `@deepseek-ai/dsh-client-hmr` / plugin-manager 的 0.3.0 实现，属于下一轮工作。
3. **实装现状**：实装 profile 里的 fork 仍是 `0.2.1-rc.5+wsg.3`，与 0.3.0-rc.1 不匹配；在装上新版本前，
   侧栏分组会处于不可用状态（这是升级宿主带来的现状，不是本轮引入的问题）。
