/**
 * src/patches/patches.mjs —— 对官方 client.js 的「锚点式改动清单」
 *
 * 契约（PLAN.md 第五节）：
 *   corePatches / adaptPatches = [{ name, find, replace, count }]，最终合成
 *   `export const patches = [...corePatches, ...adaptPatches]` 供 tools/build-fork.mjs 使用。
 *   - find 必须是官方原文里**真实存在**的片段。0.3.0 起 client.js 不再是「一行一句 + Tab 缩进」的
 *     展开源码，而是**压缩成少数几行**的产物（0.3.0-rc.1 实测：全文 6 行，正文 3 大行，单行可达 21 万字符）
 *     —— 因此本文件与 `adapt-0.3.0-rc.1.mjs` 里的锚点一律写成**单行内的精确子串**，不带缩进前缀。
 *   - count 是期望命中次数（默认 1）；构建时命中次数 != count → 立刻失败并打印原文片段，
 *     **绝不静默跳过**（官方升级后锚点漂移必须被立刻发现）。
 *   - 多条 patch 按数组顺序依次应用，后面的 patch 在前面的结果上继续查找。
 *
 * 本文件（corePatches）内容：① 接管探针（保留，不改变任何界面）；② 分组层接入官方渲染与拖动提交（A~D）；
 *          ③ 组菜单「＋ 新建工作区…」的通道（E1/E2）。
 * 宿主适配补丁（0.3.0-rc.1）在 `src/patches/adapt-0.3.0-rc.1.mjs`，本文件末尾合并导出。
 * 交付物**不改官方文案**（SPEC F11：官方原有功能与外观一字不改）。「跑的是我们这份代码」由
 * `globalThis.__wsgForkLoaded` 单独承担，它不出现在界面里。
 *
 * 锚点核实（2026-12-14，基座升级到 **官方 0.3.0-rc.1 / 269615 字节** 后逐条重核）：
 *   - ①   `return module.exports}`（模块收尾，后面紧跟 `,meta:()=>({`）              全文 1 次
 *   - A    `if(workspaceDropCommitted.current)return;…setWorkspaceDrag(null);`（commitWorkspaceDrag 开头）全文 1 次
 *   - B    `const groupRows=rootGroups.map(group=>renderGroup(group,0));`            全文 1 次
 *   - C    `jsxs)(\`span\`,{className:Rows_module_css_default.rowActions,children:[workspaceMenuTarget!==void 0&&` 全文 1 次
 *   - D    `function ProjectRowItem(props){`（工作区行入口；本补丁在该函数前插入 rowsRender）全文 1 次
 *   - E1   `onSessionRevealed,shortcuts}){`（SessionTree 签名尾部）                 全文 1 次
 *   - E2   `workspaces:orderedWorkspaces,ungroupedSessionIds:`（SessionTree 调用处） 全文 1 次
 *   - 插点 `exports.apply=apply;`                                                  全文 1 次
 */

// 0.3.0-rc.1 宿主适配补丁（独立文件；本轮含 Menu 锚点、目录流 Factory 席位、上下文菜单接入）
import { adaptPatches } from "./adapt-0.3.0-rc.1.mjs";

// ── 锚点 A：SessionTree 里的工作区拖动提交（0.3.0-rc.1：commitWorkspaceDrag 开头三句） ─────────
const ANCHOR_A_FIND = "if(workspaceDropCommitted.current)return;workspaceDropCommitted.current=true;setWorkspaceDrag(null);";

const ANCHOR_A_REPLACE = [
	// workspace 模式（= 自定义分组模式）下，把「(目标组, 组内位置)」的换算整段交给分组层：
	//   先写 membership，再按纯函数算出的全局线性 anchor 调官方 Host 的 insertWorkspaceBefore。
	// tree 模式（按工作区树）完全不走这里 → 官方原逻辑一字不动。
	// 官方在 tree 模式下给的 `over` 一律是 `{id,half}`（落点只可能是某个工作区行）；
	// 分组头的投放由分组层自己写 `{groupId,half}` —— 两种形状 WSG_planWorkspaceDrag 都认。
	"if(!nestWorkspaces){WSG.commitWorkspaceDrop(activeDrag.workspaceId,over,workspaces,insertWorkspaceBefore);return;}",
	ANCHOR_A_FIND
].join("");

// ── 锚点 B：SessionTree 的顶层行渲染 ───────────────────────────────────────────
const ANCHOR_B_FIND = "const groupRows=rootGroups.map(group=>renderGroup(group,0));";

const ANCHOR_B_REPLACE = [
	// 用分组层的三层渲染替换「扁平 section 列表」：
	//   组头行（自己 push data-row-key 进 rowKeys）→ 组内官方 section（renderGroup(group, 1) 缩进一级）
	//   「未分组」是兜底组；被收起的组直接不产出成员行。
	// 非 workspace 模式（nestWorkspaces === true）时本函数原样透传 renderGroup(group, 0)。
	"const groupRows=WSG.renderTree({",
	"rootGroups,",
	"renderGroup,",
	"rowKeys,",
	"workspaces,",
	"nestWorkspaces,",
	// 官方自己的「工作区列表可信了吗」信号（SessionTree 本来就有这个 prop）：
	// 未就绪时分组层不做任何「按列表清洗归属」的落盘动作（审查 I3）。find/count 一字未动。
	"ready:workspaceReady,",
	"workspaceDrag,",
	"setWorkspaceDrag,",
	"commitWorkspaceDrag,",
	// 官方目录流洞位的渲染器（SessionTree 本来就收了这个 prop）与本次新加的「新建工作区」通道：
	// 分组层的组菜单「＋ 新建工作区…」要用它们开官方那套选文件夹交互。
	"renderSlot,",
	"wsgPick,",
	"t",
	"});"
].join("");

// ── 锚点 C / D：工作区行「…」菜单里加「移到分组…」（F8 的菜单兜底入口） ──────────
// 0.3.0 的工作区行「…」由两部分组成：① 行尾 `renderFactorySlot("contextMenu.button", …)` 的按钮；
// ② 按钮打开后由 `ctx.contextMenus` 生成的菜单（官方 `ContextMenuContent` 里 `content(target,dismiss)`
// 的返回值直接交给 `Menu`）。分组项要出现在**同一个菜单**里，唯一能只「加」不改「行为」的接点是
// `ProjectRow` 里那份菜单项清单（`items:[…]`，后面紧跟 `portal:true,anchorRef:…` —— 0.3.0 的 Menu 锚点）。
//
//   C：把这份清单换成 `WSG_composeMoveMenu([官方原样项],wsgWorkspaceId,t)` —— tree/flat 视图原样返回；
//   D：在 `ProjectRow` 的花括号开头放出 `wsgWorkspaceId`（`const{workspaceId:wsgWorkspaceId}=props.group;`），
//      即「rowsRender 这个 WSG 侧的 workspaceId 就位」。写在同一函数的 `{` 内侧，作用域天然正确。
//
// 为什么不改内容函数 / 不包 Wrapper：内容函数夹着 `useId` / `useContextMenuOpener` 等 hooks，
// 包一层只走某个分支会改变 hooks 顺序（React 直接报错）；包 Wrapper 多包一层 DOM 又会让行高与拖拽错位。
// 注意 Menu 的锚点别写 `anchorRef:wsgAnchorRef`：`anchorRef` 是 Menu 自己的 prop，会被同名简写覆盖成
// `anchorRef:anchorRef`,值恒为 undefined（菜单永不显示）。
const ANCHOR_C_FIND = "portal:true,anchorRef:anchorRef??absentAnchor})";
const ANCHOR_C_REPLACE =
	"portal:true,items:WSG_composeMoveMenu(items===void 0?[]:items,wsgWorkspaceId,t),anchorRef:anchorRef??absentAnchor})";

// D 的锚点：ProjectRow 的签名尾部 + 函数体第一句（`const{getTriggerProps}=useContextMenu();` 全文 2 次，
// 另一处在 SessionNodeItem，所以必须把签名一起带上 —— 组合后全文唯一，且插在正确的那个函数里）。
const ANCHOR_D_FIND = "useContextMenuOpener,useContextMenu}){const{getTriggerProps}=useContextMenu();";
const ANCHOR_D_REPLACE = ANCHOR_D_FIND + "const{workspaceId:wsgWorkspaceId}=group;";

const corePatches = [
	{
		name: "标记①：点亮 globalThis.__wsgForkLoaded（接管成功探针）",
		find: "return module.exports}",
		replace: 'try{globalThis.__wsgForkLoaded="0.3.0-rc.1+wsg.4"}catch(error){void error};return module.exports}',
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
		name: "分组层 C：工作区行「…」菜单清单前挂上分组项（F8；tree/flat 模式下原样返回）",
		find: ANCHOR_C_FIND,
		replace: ANCHOR_C_REPLACE,
		count: 1
	},
	{
		name: "分组层 D：ProjectRow 内放出 wsgWorkspaceId（C 的分组项要按工作区取归属）",
		find: ANCHOR_D_FIND,
		replace: ANCHOR_D_REPLACE,
		count: 1
	},
	{
		name: "分组层 E1：SessionTree 签名接收 wsgPick（新建工作区的通道，新功能用）",
		find: "onSessionRevealed,shortcuts}){",
		replace: "onSessionRevealed,shortcuts,wsgPick}){",
		count: 1
	},
	{
		name: "分组层 E2：WorkspaceBrowser 把 createWorkspace / directoryFlowAvailable 交给 SessionTree",
		find: "workspaces:orderedWorkspaces,ungroupedSessionIds:",
		replace: [
			"wsgPick:{createWorkspace,",
			"directoryFlowAvailable,",
			// 与官方「＋ 添加工作区」共用同一条互斥通道（官方快捷键的 addReason 只认它）：我们的面板开着时
			// 把它置 true，官方的按钮/快捷键就会报「正在选择或添加工作区」，避免两个 owner 各建一次（REVIEW-2 M-3）。
			"setDirectoryBusy},",
			"workspaces:orderedWorkspaces,ungroupedSessionIds:"
		].join(""),
		count: 1
	}
];

/** 核心 7 条 + 0.3.0-rc.1 适配 3 条（顺序：先核心，后适配）。 */
export const patches = [...corePatches, ...adaptPatches];
