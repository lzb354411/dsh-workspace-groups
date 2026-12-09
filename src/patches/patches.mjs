/**
 * src/patches/patches.mjs —— 对官方 client.js 的「锚点式改动清单」
 *
 * 契约（PLAN.md 第五节）：
 *   corePatches / adaptPatches = [{ name, find, replace, count }]，最终合成
 *   `export const patches = [...corePatches, ...adaptPatches]` 供 tools/build-fork.mjs 使用。
 *   - find 必须是官方原文里**真实存在**的片段（含缩进，官方文件是 LF 换行 + Tab 缩进）。
 *   - count 是期望命中次数（默认 1）；构建时命中次数 != count → 立刻失败并打印原文片段，
 *     **绝不静默跳过**（官方升级后锚点漂移必须被立刻发现）。
 *   - 多条 patch 按数组顺序依次应用，后面的 patch 在前面的结果上继续查找。
 *
 * 本文件（corePatches）内容：① 接管探针（保留，不改变任何界面）；② 分组层接入官方渲染与拖动提交（A~D 四条锚点）；
 *          ③ 组菜单「＋ 新建工作区…」的通道（E1/E2 两条锚点，2026-11-01 新增）。
 * 宿主适配补丁（0.2.2-rc.3）在 `src/patches/adapt-0.2.2-rc.3.mjs`，本文件末尾合并导出。
 * 已移除：曾在中文 / 英文侧栏标题后加「· WSG」的两条临时标记 —— 交付物**不改官方文案**
 * （SPEC F11：官方原有功能与外观一字不改）。「跑的是我们这份代码」改由 ① 的
 * `globalThis.__wsgForkLoaded` 单独承担，它不出现在界面里。
 *
 * 锚点核实（实测，2026-11-01 基座升级到 **官方 v0.2.1-rc.5 / 232860 字节** 后重核；括号里是升级前 rc.2 的行号）：
 *   - L5352（rc.2 L5351）`\t\treturn module.exports;`                    全文 1 次
 *   - L3125（rc.2 L3124）`\t\t\t\tconst owner = parents.get(activeDrag.workspaceId);` 全文 1 次
 *   - L3331（rc.2 L3330）`\t\t\tconst groupRows = rootGroups.map((group) => renderGroup(group, 0));` 全文 1 次
 *   - L1956（rc.2 L1955）`\t\t\tconst workspaceMenuItems = [{`            全文 1 次
 *   - L2006（rc.2 L2005）`\t\t\t\t\t\t\t\tif (id !== "rename" && id !== "delete") return;` 全文 1 次
 *   - L3025（rc.2 L3024）`onSessionRevealed, shortcuts }) {`（E1）｜ L4002（rc.2 L4001）七 Tab 的
 *     `workspaces: orderedWorkspaces,`（E2）
 *   - 分组层插点 L5350（rc.2 L5349）`\t\texports.apply = apply;`
 *   ⇒ rc.2 → rc.5 官方改动很小：**行号只整体 +1 左右**，7 条锚点一字未改、全部仍命中 1 次。
 */

// 0.2.2-rc.3 宿主适配补丁（独立文件；本轮新增 workspace.picker 席位 / Menu 锚点 API / inline 席位）
import { adaptPatches } from "./adapt-0.2.2-rc.3.mjs";

const T1 = "\t";
const T2 = "\t\t";
const T3 = "\t\t\t";
const T4 = "\t\t\t\t";
// 7 个 Tab：WorkspaceBrowser 里渲染 SessionTree 的那个对象字面量的层级（上游 L3994 起）
const T7 = T1 + T1 + T1 + T1 + T1 + T1 + T1;

// ── 锚点 A：SessionTree 里的工作区拖动提交（L3120-L3136） ─────────────────────────
const ANCHOR_A_FIND = [
	T4 + "const owner = parents.get(activeDrag.workspaceId);",
	T4 + "const siblings = workspaces.filter((workspace) => parents.get(workspace.workspaceId) === owner);"
].join("\n");

const ANCHOR_A_REPLACE = [
	// workspace 模式（= 自定义分组模式）下，把「(目标组, 组内位置)」的换算整段交给分组层：
	//   先写 membership，再按纯函数算出的全局线性 anchor 调官方 Host 的 insertWorkspaceBefore。
	// tree 模式（按工作区树）完全不走这里 → 官方原逻辑一字不动。
	T4 + "if (!nestWorkspaces) {",
	T4 + T1 + "WSG.commitWorkspaceDrop(activeDrag.workspaceId, over, workspaces, insertWorkspaceBefore);",
	T4 + T1 + "return;",
	T4 + "}",
	ANCHOR_A_FIND
].join("\n");

// ── 锚点 B：SessionTree 的顶层行渲染（L3330） ───────────────────────────────────
const ANCHOR_B_FIND = T3 + "const groupRows = rootGroups.map((group) => renderGroup(group, 0));";

const ANCHOR_B_REPLACE = [
	// 用分组层的三层渲染替换「扁平 section 列表」：
	//   组头行（自己 push data-row-key 进 rowKeys）→ 组内官方 section（renderGroup(group, 1) 缩进一级）
	//   「未分组」是兜底组；被收起的组直接不产出成员行。
	// 非 workspace 模式（nestWorkspaces === true）时本函数原样透传 renderGroup(group, 0)。
	T3 + "const groupRows = WSG.renderTree({",
	T4 + "rootGroups,",
	T4 + "renderGroup,",
	T4 + "rowKeys,",
	T4 + "workspaces,",
	T4 + "nestWorkspaces,",
	// 官方自己的「工作区列表可信了吗」信号（上游 L3542 的 workspaceReady，SessionTree 本来就有这个 prop）：
	// 未就绪时分组层不做任何「按列表清洗归属」的落盘动作（审查 I3）。find/count 一字未动。
	T4 + "ready: workspaceReady,",
	T4 + "workspaceDrag,",
	T4 + "setWorkspaceDrag,",
	T4 + "commitWorkspaceDrag,",
	// 官方目录流槽位的渲染器（SessionTree 本来就收了这个 prop）与本次新加的「新建工作区」通道：
	// 分组层的组菜单「＋ 新建工作区…」要用它们开官方那套选文件夹交互。
	T4 + "renderSlot,",
	T4 + "wsgPick,",
	T4 + "t",
	T3 + "});"
].join("\n");

// ── 锚点 C / D：工作区行「…」菜单里加「移到分组…」（F8 的菜单兜底入口） ──────────
const ANCHOR_C_FIND = T3 + "const workspaceMenuItems = [{";
const ANCHOR_C_REPLACE = T3 + "const workspaceMenuItems = [...WSG.moveMenuItems(group.workspaceId, t), {";

const ANCHOR_D_INDENT = T4 + T4;
const ANCHOR_D_FIND = ANCHOR_D_INDENT + 'if (id !== "rename" && id !== "delete") return;';
const ANCHOR_D_REPLACE = [
	// 分组项自己消化掉；非分组 id 原样交给官方那两个分支（rename / delete）
	ANCHOR_D_INDENT + "if (WSG.moveSelect(id, group.workspaceId)) return;",
	ANCHOR_D_FIND
].join("\n");

// ── 锚点 E1 / E2：把「新建工作区」的通道交给 SessionTree（组菜单「＋ 新建工作区…」用） ──────
// 为什么必须走锚点：SessionTree 的 props 里原本没有 createWorkspace / directoryFlowAvailable ——
// 它只有 workspaces 数组与 insertWorkspaceBefore 这类「写顺序」的操作，而创建能力与其可用性判据
// 都在父组件 WorkspaceBrowser 手上（上游 L5204 `createWorkspace: (input) => workspaces.create(input)`；
// L3526 `const directoryFlowAvailable = useDirectoryFlow((occupied) => occupied);`）。
// 用一个对象一次传进去 → SessionTree 的签名只多一个名字，锚点面积最小。
//
// 锚点核实（实测，2026-11-01，官方 v0.2.1-rc.5 / 232860 字节）：
//   - `onSessionRevealed, shortcuts }) {`        全文 1 次（L3025 SessionTree 签名尾部）
//   - T7 + `workspaces: orderedWorkspaces,`      全文 1 次（L4002，SessionTree 调用处）
const ANCHOR_E1_FIND = "onSessionRevealed, shortcuts }) {";
const ANCHOR_E1_REPLACE = "onSessionRevealed, shortcuts, wsgPick }) {";

const ANCHOR_E2_FIND = T7 + "workspaces: orderedWorkspaces,";
const ANCHOR_E2_REPLACE = [
	T7 + "workspaces: orderedWorkspaces,",
	T7 + "wsgPick: {",
	T7 + T1 + "createWorkspace,",
	T7 + T1 + "directoryFlowAvailable,",
	// 与官方「＋ 添加工作区」共用同一条互斥通道（官方快捷键的 addReason 只认它）：我们的面板开着时
	// 把它置 true，官方的按钮/快捷键就会报「正在选择或添加工作区」，避免两个 owner 各建一次（REVIEW-2 M-3）。
	T7 + T1 + "setDirectoryBusy",
	T7 + "},"
].join("\n");

const corePatches = [
	{
		name: "标记①：点亮 globalThis.__wsgForkLoaded（接管成功探针）",
		find: T2 + "return module.exports;",
		replace: '\t\ttry { globalThis.__wsgForkLoaded = "0.2.1-rc.5+wsg.3"; } catch (error) { void error }\n' + T2 + "return module.exports;",
		count: 1
	},
	{
		name: "分组层 A：workspace 模式的工作区拖动提交交给 WSG（tree 模式保持官方原逻辑）",
		find: ANCHOR_A_FIND,
		replace: ANCHOR_A_REPLACE,
		count: 1
	},
	{
		name: "分组层 B：SessionTree 顶层行渲染改为 WSG.renderTree（组头 + 组内官方 section）",
		find: ANCHOR_B_FIND,
		replace: ANCHOR_B_REPLACE,
		count: 1
	},
	{
		name: "分组层 C：工作区行「…」菜单追加「移到分组…」项（F8；tree/flat 模式下为空数组）",
		find: ANCHOR_C_FIND,
		replace: ANCHOR_C_REPLACE,
		count: 1
	},
	{
		name: "分组层 D：菜单选择里先让分组项自己消化，其余 id 交回官方分支",
		find: ANCHOR_D_FIND,
		replace: ANCHOR_D_REPLACE,
		count: 1
	},
	{
		name: "分组层 E1：SessionTree 签名接收 wsgPick（新建工作区的通道，新功能用）",
		find: ANCHOR_E1_FIND,
		replace: ANCHOR_E1_REPLACE,
		count: 1
	},
	{
		name: "分组层 E2：WorkspaceBrowser 把 createWorkspace / directoryFlowAvailable 交给 SessionTree",
		find: ANCHOR_E2_FIND,
		replace: ANCHOR_E2_REPLACE,
		count: 1
	}
];

/** 核心 7 条 + 0.2.2-rc.3 适配 7 条（顺序：先核心，后适配）。 */
export const patches = [...corePatches, ...adaptPatches];
