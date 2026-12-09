/**
 * src/patches/adapt-0.2.2-rc.3.mjs —— 「fork 基座 rc.5 跑在 DSH 0.2.2-rc.3 宿主上」的适配补丁
 *
 * 为什么需要这一组（2026-11-15 实测报障：官方「＋ 新建工作区」与分组「新建工作区…」双双消失）
 * ------------------------------------------------------------------------------
 * 本项目的 fork 基座是官方 **0.2.1-rc.5** 的 client.js，而实装宿主已升到 **0.2.2-rc.3**。
 * 0.2.2 对 `@deepseek-ai/dsh-client-ui-workspace` 周边的两处硬性改动把旧基座打断了：
 *
 * ① 【致命】目录流槽位从「三个独立洞位」变成「一笔事务」
 *    0.2.2 的 `@deepseek-ai/dsh-client-ui-directory-picker-native/src/client/index.ts:32-45`
 *    把三处 directoryFlow 洞位做成一次性事务注册（三层 slots.inject 嵌套 + 一个 generator 里
 *    yield 三个 slots.register，注释原文：Every declaration lifetime must be live before the set
 *    installs）：
 *      - conversation.hero.workspace.directoryFlow   ← rc.5 基座已声明
 *      - sidebar.workspaces.directoryFlow            ← rc.5 基座已声明
 *      - workspace.picker.directoryFlow              ← **0.2.2 新增**，挂在 `workspace.picker` 这个
 *                                                      Factory 席位下（官方 0.2.2
 *                                                      src/client/index.ts:420-426 用
 *                                                      registerFactory 的 children 声明它）
 *    缺任何一个 → generator 一次都不跑 → 三处全是 0 个 occupant →
 *      `directoryFlowAvailable` 恒 false →
 *        官方「＋」按钮被 `directoryFlowAvailable && …` 挡掉（不显示）；
 *        分组层 `WSG_canAddWorkspace` 也判同一个 false（组菜单里「新建工作区…」不显示）。
 *    两个入口同时消失，正是用户报的现象。
 *    附带收益：`@deepseek-ai/dsh-deepseek-chat-import` 用
 *    `renderFactorySlot('workspace.picker', …)` 复用这个选择器，补上后它也一起恢复。
 *
 * ② 【致命】`@deepseek-ai/dsh-client-ui-primitives` 删除了 `Menu.getAnchorRect`
 *    （`docs/upgrade-guide/v0.2.2-alpha.2/css-anchored-menus`：`useAnchoredPosition` 与
 *    `AnchoredPositionOptions` 一并移除，`Menu` 改用 `anchorRef`（外部触发元素）或
 *    `anchorPoint`（坐标））。旧基座仍传 `getAnchorRect` → 0.2.2 的 `Menu` 等于**没有锚点**，
 *    官方 0.2.2 源码注释直言「Without an owner-provided anchor, the menu remains hidden」。
 *    ⇒ 槽位修好后，工作区选择菜单仍可能「点开但看不见」。改法照官方 0.2.2
 *    `WorkspacePicker.tsx:79,223`：`anchorRef` + 一个永不挂载的兜底 ref。
 *
 * ③ 【一致性】`sidebar.session.row.leading` 在 0.2.2 是 `inline: true` 的列表席位；旧基座漏了
 *    `inline`，会把 `@deepseek-ai/dsh-client-ui-schedule` 的行首标记当块级渲染（错位）。
 *
 * 锚点核实（2026-11-15，基座 = `src/upstream/ui-workspace.client.js` 官方 0.2.1-rc.5 / 232860 字节）
 * ------------------------------------------------------------------------------
 *   每条 find 都在上游原文里**逐字节唯一命中 1 次**（构建时 count 校验会兜住漂移）：
 *   - L5063  `const pickerFlowSource = flowSource("conversation.hero.workspace.directoryFlow");`
 *   - L2705  `function WorkspacePicker({ … }) {`（整函数 13 行作为插入锚点）
 *   - L5217  `const pickerInjected = () => ({ … });`（4 行）
 *   - L5337  `}, WorkspacePicker));`
 *   - L2573  `const getAnchorRect = (0, react.useCallback)(…);`
 *   - L2665  `portal: true,` + 下一行 `getAnchorRect`
 *   - L5240  `"sidebar.session.row.leading": { … }`（4 行）
 *
 * 注意：这组补丁**只做适配**，不改变分组层与官方文案；界面上一字不变。
 * 版本串（探针 ①）另在 `patches.mjs` 里同步升级到 `+wsg.3`。
 */

const T1 = "\t";
const T2 = T1 + T1;
const T3 = T2 + T1;
const T4 = T3 + T1;
const T5 = T4 + T1;
const T6 = T5 + T1;

// ── 适配 A1：新增 Factory 侧目录流洞位的占用探测源 ─────────────────────────────
const ADAPT_A1_FIND = T3 + 'const pickerFlowSource = flowSource("conversation.hero.workspace.directoryFlow");';
const ADAPT_A1_REPLACE = [
	ADAPT_A1_FIND,
	T3 + 'const factoryFlowSource = flowSource("workspace.picker.directoryFlow");'
].join("\n");

// ── 适配 A2：Factory 的注入面（createWorkspace + 自己的 directoryFlow） ────────
const ADAPT_A2_FIND = [
	T3 + "const pickerInjected = () => ({",
	T4 + "createWorkspace: (input) => workspaces.create(input),",
	T4 + "hooks: { directoryFlow: pickerFlowSource }",
	T3 + "});"
].join("\n");

const ADAPT_A2_REPLACE = [
	ADAPT_A2_FIND,
	T3 + "const factoryInjected = () => ({",
	T4 + "createWorkspace: (input) => workspaces.create(input),",
	T4 + "hooks: { directoryFlow: factoryFlowSource }",
	T3 + "});"
].join("\n");

// ── 适配 A3：`workspace.picker` Factory 组件（与 WorkspacePicker 同流程，洞位不同） ─
const ADAPT_A3_FIND = [
	T2 + "function WorkspacePicker({ open, anchorRef, useWorkspaces, selectedId, onPick, onClose, createWorkspace, useDirectoryFlow, renderSlot, t }) {",
	T3 + "return (0, react_jsx_runtime.jsx)(WorkspacePickFlow, {",
	T4 + "t,",
	T4 + "open,",
	T4 + "anchorRef,",
	T4 + "useWorkspaces,",
	T4 + "createWorkspace,",
	T4 + "useDirectoryFlow,",
	T4 + 'renderDirectoryFlow: (owner) => renderSlot("conversation.hero.workspace.directoryFlow", owner),',
	T4 + "selectedId,",
	T4 + "onPick,",
	T4 + "onClose",
	T3 + "});",
	T2 + "}"
].join("\n");

const ADAPT_A3_REPLACE = [
	ADAPT_A3_FIND,
	T2 + "function WorkspacePickerFactory({ open, anchorRef, useWorkspaces, selectedId, onPick, onClose, createWorkspace, useDirectoryFlow, renderSlot, t }) {",
	T3 + "return (0, react_jsx_runtime.jsx)(WorkspacePickFlow, {",
	T4 + "t,",
	T4 + "open,",
	T4 + "anchorRef,",
	T4 + "useWorkspaces,",
	T4 + "createWorkspace,",
	T4 + "useDirectoryFlow,",
	T4 + 'renderDirectoryFlow: (owner) => renderSlot("workspace.picker.directoryFlow", owner),',
	T4 + "selectedId,",
	T4 + "onPick,",
	T4 + "onClose",
	T3 + "});",
	T2 + "}"
].join("\n");

// ── 适配 A4：声明 `workspace.picker` Factory 席位 + 它的 directoryFlow 子洞位 ────
const ADAPT_A4_FIND = T3 + "}, WorkspacePicker));";
const ADAPT_A4_REPLACE = [
	ADAPT_A4_FIND,
	// Factory 定义自身不依赖别的声明，所以随插件生命周期常驻（与官方 0.2.2 一致）。
	T3 + "ctx.slots.registerFactory({",
	T4 + 'name: "workspace.picker",',
	T4 + 'scope: "root",',
	T4 + 'children: { "workspace.picker.directoryFlow": {',
	T5 + 'kind: "single",',
	T5 + 'scope: "root"',
	T4 + "} },",
	T4 + "inject: factoryInjected,",
	T4 + "locale: NS",
	T3 + "}, WorkspacePickerFactory);"
].join("\n");

// ── 适配 B1：Menu 锚点 API —— 不再构造矩形，改成一个永不挂载的兜底 ref ─────────
const ADAPT_B1_FIND = T3 + "const getAnchorRect = (0, react.useCallback)(() => anchorRef?.current?.getBoundingClientRect() ?? null, [anchorRef]);";
const ADAPT_B1_REPLACE = T3 + "const absentAnchor = (0, react.useRef)(null);";

// ── 适配 B2：把 anchorRef 交给 Menu（0.2.2 唯一可用的锚点入口） ────────────────
const ADAPT_B2_FIND = [T5 + "portal: true,", T5 + "getAnchorRect"].join("\n");
const ADAPT_B2_REPLACE = [T5 + "portal: true,", T5 + "anchorRef: anchorRef ?? absentAnchor"].join("\n");

// ── 适配 C1：行首席位补 inline（0.2.2 的声明形状） ────────────────────────────
const ADAPT_C1_FIND = [
	T5 + '"sidebar.session.row.leading": {',
	T6 + 'kind: "list",',
	T6 + 'scope: "root"',
	T5 + "},"
].join("\n");

const ADAPT_C1_REPLACE = [
	T5 + '"sidebar.session.row.leading": {',
	T6 + 'kind: "list",',
	T6 + 'scope: "root",',
	T6 + "inline: true",
	T5 + "},"
].join("\n");

export const adaptPatches = [
	{
		name: "适配 A1：新增 factoryFlowSource（workspace.picker.directoryFlow 占用探测）",
		find: ADAPT_A1_FIND,
		replace: ADAPT_A1_REPLACE,
		count: 1
	},
	{
		name: "适配 A2：新增 factoryInjected（Factory 侧 createWorkspace + directoryFlow 注入）",
		find: ADAPT_A2_FIND,
		replace: ADAPT_A2_REPLACE,
		count: 1
	},
	{
		name: "适配 A3：新增 WorkspacePickerFactory 组件（Factory 席位复用同一套选择流程）",
		find: ADAPT_A3_FIND,
		replace: ADAPT_A3_REPLACE,
		count: 1
	},
	{
		name: "适配 A4：声明 workspace.picker Factory 席位与 workspace.picker.directoryFlow 子洞位（0.2.2 三洞位事务）",
		find: ADAPT_A4_FIND,
		replace: ADAPT_A4_REPLACE,
		count: 1
	},
	{
		name: "适配 B1：去掉 Menu.getAnchorRect（0.2.2 已删除该 prop），改 absentAnchor 兜底 ref",
		find: ADAPT_B1_FIND,
		replace: ADAPT_B1_REPLACE,
		count: 1
	},
	{
		name: "适配 B2：Menu 改传 anchorRef（0.2.2 唯一的锚点入口）",
		find: ADAPT_B2_FIND,
		replace: ADAPT_B2_REPLACE,
		count: 1
	},
	{
		name: "适配 C1：sidebar.session.row.leading 补 inline: true（0.2.2 的 inline 列表席位）",
		find: ADAPT_C1_FIND,
		replace: ADAPT_C1_REPLACE,
		count: 1
	}
];
