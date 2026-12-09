# ADAPT-0.2.2-rc.3 —— fork 基座 rc.5 跑在 0.2.2-rc.3 宿主上的适配（2026-11-15）

> 一句话：**宿主升到 0.2.2-rc.3 后，官方「＋ 新建工作区」与分组「新建工作区…」两个入口一起消失了**，
> 原因是 0.2.2 把目录流槽位改成了「三洞位一次性事务注册」，而 rc.5 基座只声明了其中两个。
> 本轮补上第三个（`workspace.picker.directoryFlow`），并修掉同版本里被删除的 `Menu.getAnchorRect`。
> 2026-12-09 更新：0.1.0 发布候选已完成；fork 运行标记为 `0.2.1-rc.5+wsg.3`，作为 bundled dependency 内置在 npm 插件包中。实装与真机验收状态见 `ACCEPTANCE.md`。

## 一、现象与证据

用户报障：官方新建工作区与插件分组的新建工作区**都不可见、不可用**（现场确认「两个入口都不显示」）。

实装核对（只读）：

| 项 | 值 |
|---|---|
| 宿主版本 | DSH `0.2.2-rc.3`（`$env:DSH_INSTALL_DIR/package.json`） |
| 页面实际加载 | `GET /plugins/events` 里 `@deepseek-ai/dsh-client-ui-workspace` 条目 `inject` 12 项 = 本 fork（官方 0.2.2 是 13 项） |
| 线上 bundle | 含 `__wsgForkLoaded = "0.2.1-rc.5+wsg.1"` 与 `WSG_renderTree` → 确认跑的是 fork，不是 `app.asar` 原件 |

## 二、根因（三条，均已在上游源码里定位）

### ① 致命：0.2.2 的目录流槽位变成「三洞位事务」

`@deepseek-ai/dsh-client-ui-directory-picker-native/src/client/index.ts:32-45`（0.2.2）：

```ts
ctx.remoteAccess.whenAccess('directoryPicker/pick', () =>
  ctx.slots.inject('conversation.hero.workspace.directoryFlow', () =>
    ctx.slots.inject('sidebar.workspaces.directoryFlow', () =>
      ctx.slots.inject('workspace.picker.directoryFlow', function* () {
        yield ctx.slots.register({ name: 'conversation.hero.workspace.directoryFlow', … }, NativeDirectoryFlow)
        yield ctx.slots.register({ name: 'sidebar.workspaces.directoryFlow', … }, NativeDirectoryFlow)
        yield ctx.slots.register({ name: 'workspace.picker.directoryFlow', … }, NativeDirectoryFlow)
      }))))
```

注释原文：*Every declaration lifetime must be live before the set installs*（三个洞位全部存在，这一组注册才发生）。
官方 0.2.2 用 `registerFactory` 的 `children` 声明第三个洞位
（`dsh-client-ui-workspace/src/client/index.ts:420-426`）：

```ts
ctx.slots.registerFactory({
  name: 'workspace.picker', scope: 'root',
  children: { 'workspace.picker.directoryFlow': { kind: 'single', scope: 'root' } },
  inject: pickerInjected(factoryFlowSource), locale: NS,
}, WorkspacePickerFactory)
```

rc.5 基座**没有** `workspace.picker` 这个席位（它是 0.2.2 才有的），所以第三个洞位不存在 →
generator 一次都不跑 → 三处 occupant 全为 0 → 于是：

- 官方「＋」按钮被 `directoryFlowAvailable && …` 挡掉（官方 L3926 一带）→ 不显示；
- 分组层 `WSG_canAddWorkspace` 判的就是同一个 `directoryFlowAvailable`（`src/grouping/grouping.js`）→ 组菜单里「新建工作区…」不显示。

两个入口同时消失，与报障逐字吻合。

附带收益：`@deepseek-ai/dsh-deepseek-chat-import` 用 `renderFactorySlot('workspace.picker', …)` 复用这个选择器，
补上 Factory 后它也一起恢复。

### ② 致命：`@deepseek-ai/dsh-client-ui-primitives` 删除了 `Menu.getAnchorRect`

`docs/upgrade-guide/v0.2.2-alpha.2/css-anchored-menus`（官方文档）：
`useAnchoredPosition` / `AnchoredPositionOptions` 随之移除，`Menu` 改为 `anchorRef`（外部触发元素）或
`anchorPoint`（坐标）。rc.5 基座的 `WorkspacePickFlow` 仍传 `getAnchorRect` → 在 0.2.2 里**等于没有锚点**，
官方 0.2.2 源码注释直言 *Without an owner-provided anchor, the menu remains hidden*。

### ③ 一致性：`sidebar.session.row.leading` 少了 `inline: true`

0.2.2 声明为 `{ kind: 'list', scope: 'root', inline: true }`；rc.5 漏了 `inline`，
会把 `@deepseek-ai/dsh-client-ui-schedule` 的行首标记当块级渲染。

## 三、改法（全部落在 `src/patches/`，不改分组层、不改官方文案）

新增 `src/patches/adapt-0.2.2-rc.3.mjs`（7 条锚点），由 `patches.mjs` 末尾合并导出；
探针版本串同步 `+wsg.1 → +wsg.3`（0.1.0 发布）。

| 补丁 | 改什么 | 锚点（上游 rc.5） |
|---|---|---|
| A1 | 新增 `factoryFlowSource = flowSource("workspace.picker.directoryFlow")` | L5063 `const pickerFlowSource = …` |
| A2 | 新增 `factoryInjected`（`createWorkspace` + Factory 自己的 directoryFlow） | L5217 `const pickerInjected = …` 块 |
| A3 | 新增 `WorkspacePickerFactory` 组件（同流程、洞位换成 `workspace.picker.directoryFlow`） | L2705 `function WorkspacePicker({…}) {` 整函数 |
| A4 | 声明 `workspace.picker` Factory 席位 + 其子洞位 | L5337 `}, WorkspacePicker));` |
| B1 | `getAnchorRect` 那行 → `const absentAnchor = (0, react.useRef)(null);` | L2573 |
| B2 | `Menu` 的 `getAnchorRect` → `anchorRef: anchorRef ?? absentAnchor` | L2665-2666 `portal: true,` + `getAnchorRect` |
| C1 | leading 子槽位补 `inline: true` | L5240 该子槽位 4 行 |

`fork/package.json`：包名保持 `@deepseek-ai/dsh-client-ui-workspace`，版本 `0.2.1-rc.5+wsg.3`，peer 为 `@deepseek-ai/dsh >=0.2.2-0 <0.3.0`；它随插件 npm 包一起内置，不单独发布。

## 四、验证

```powershell
node tools\build-fork.mjs --selftest   # ✅ 空改动仍与官方原文逐字节一致（232860 B / bafd2d6e…）
node tools\build-fork.mjs              # ✅ 14 条锚点全部命中 1 次；产物 306156 B / de3a1e00…
node tools\build-fork.mjs --check      # ✅ 产物是最新的
node test\run-tests.mjs                # ✅ 64 项通过 / 0 失败
```

产物静态核对（13 项，独立于构建脚本）：`workspace.picker` 席位与子洞位在、`factoryInjected` / `factoryFlowSource` /
`WorkspacePickerFactory` 在、`anchorRef: anchorRef ?? absentAnchor` 在、代码内 `getAnchorRect` 0 处、
三个 directoryFlow 洞位齐全、leading 带 `inline: true`、分组判据 `pick.directoryFlowAvailable === true` 未改坏、
`rename/delete` 菜单分支未动。

`test/run-tests.mjs` 的 **J1 反目标快照**从「少 3 行」更新为「少 6 行」，新增的 3 行逐条注明来源（B1 / B2 / C1），
这正是该检查设计好的更新路径（改 patch → 同步快照并写清原因）。

## 五、待办（本轮未做，避免越界）

1. **实装闭环**：本轮只改开发区并推送远端；`fork/lib/client.js` 要生效仍需按 README §二走
   `staging → _packages\0.1.0\ → pnpm install → 重启外壳`。判据：重启后 `globalThis.__wsgForkLoaded === "0.2.1-rc.5+wsg.3"`，
   且页面里 `__wsgDiag.slotEntries("sidebar.workspaces.directoryFlow")` 非空。
2. **基座升级**：本 fork 仍以 rc.5 为基座（`UPSTREAM_PIN` 未变）。若要把基座换到 0.2.2-rc.3 的官方
   client.js，需要重取 upstream（`tools/extract-upstream.mjs`）、更新 `UPSTREAM_PIN`、逐条重核 14 条锚点，
   并处理 0.2.2 官方把会话菜单迁到 `ctx.contextMenus` 的差异（届时 `sidebar.workspaces.session.menu.item`
   的owner 从 `sidebar.workspaces` 变成 `contextMenu.content`）。
3. **已知缺口（与 0.2.2 无关，历史遗留）**：`workspace` 词条只有 zh/en 两套；行尾 `sidebar.session.row.trailing`
   席位未声明（forge 徽标不显示）；会话行右键菜单仍走旧 Slot 体系。
