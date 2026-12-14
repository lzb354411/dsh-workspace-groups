/**
 * src/patches/adapt-0.3.0-rc.1.mjs —— 「fork 基座升到 DSH 0.3.0-rc.1 官方产物」的适配补丁
 *
 * 背景（2026-12-14）：
 * ------------------------------------------------------------------------------
 * 宿主从 0.2.2 线升到 **0.3.0-rc.1**。官方 `@deepseek-ai/dsh-client-ui-workspace` 的客户端产物变了两件事：
 *
 * ① 产物形态变了：0.2.x 是「展开的源码 + Tab 缩进」，0.3.0 是**压缩成几行**的产物
 *    （单行可达 21 万字符，首行是打包重写留下的 `>`）。⇒ 所有锚点改成单行内精确子串；
 *    旧基座的行级锚点（`\t\t\tconst …`）全部失效，构建脚本的语法闸门也要先剥掉首行 `>`。
 *
 * ② 工作区行「…」菜单整体换成了上下文菜单体系：行尾是 `renderFactorySlot("contextMenu.button", …)`
 *    的按钮，点开后由 `ctx.contextMenus` 生成菜单（`ContextMenuContent` 里 `content(target,dismiss)`
 *    的返回值直接交给 `Menu`）。分组项要出现在**同一个菜单**里，见 patches.mjs 的锚点 C/D。
 *
 * 本轮**删掉**了 0.2.2 时代的这些适配（官方 0.3.0 已自带，再打就是重复或错位）：
 *   · `Menu.getAnchorRect` → `anchorRef`：官方自己的 `WorkspacePickFlow` 已经是
 *     `anchorRef:anchorRef??absentAnchor` + 一个永不挂载的 `absentAnchor`，不需要我们改；
 *   · `workspace.picker` Factory 席位：官方产物里已经是
 *     `ctx.slots.registerFactory({name:\`workspace.picker\`,children:{"workspace.picker.directoryFlow":…}})`
 *     与 `pickerInjected(factoryFlowSource)`（0.2.2 时它不存在，我们才补的）；
 *   · `sidebar.session.row.leading` 补 `inline:true`：0.3.0 的官方席位表里已经是 `inline:true`；
 *   · 工作区 section 的缩进：0.3.0 的组内成员本来就比组头多一级（官方 `depth*12`，depth=1），
 *     不需要再动 —— 旧的「缩踢」适配反而是多余的。
 *
 * 所以本轮只剩**一条**适配：给分组层的组头菜单提供 0.3.0 的 Menu 锚点兜底 ref。
 *
 * 锚点核实（2026-12-14，基座 = `src/upstream/ui-workspace.client.js` 官方 0.3.0-rc.1 / 269615 字节）：
 *   - `const absentAnchor=(0,react.useRef)(null);`  全文 1 次（WorkspacePickFlow 里，官方原句）
 *
 * 本组补丁**只做适配**，不改变分组层与官方文案；界面上一字不变。
 * 版本串（探针 ①）在 `patches.mjs` 里同步为 `+wsg.4`。
 */

// ── 适配 A：组头菜单的 Menu 锚点兜底 ────────────────────────────────────────────
// 0.3.0 的 primitives 只认 `anchorRef`（触发元素）或 `anchorPoint`（坐标），`anchor: <ReactNode>` /
// `getAnchorRect` 都被删掉了。分组层组头「…」按钮还没渲染出 DOM 时（首帧、或该组被收起），
// 必须给 Menu 一个「永不挂载」的 ref —— 正好复用官方自己的 `absentAnchor`。
const ADAPT_A_FIND = "const absentAnchor=(0,react.useRef)(null);";
const ADAPT_A_REPLACE = ADAPT_A_FIND + "const wsgAbsentAnchor=absentAnchor;";

export const adaptPatches = [
	{
		name: "适配 A：复用官方 absentAnchor 作为组头 Menu 的锚点兜底（0.3.0 只认 anchorRef / anchorPoint）",
		find: ADAPT_A_FIND,
		replace: ADAPT_A_REPLACE,
		count: 1
	}
];
