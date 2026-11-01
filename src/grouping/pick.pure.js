/**
 * WSG 纯函数（三）：「＋ 新建工作区…」入口的判定与文案归一。
 *
 * 约定（与同目录其它 *.pure.js 相同）：构建时删掉行首 `export ` 后拼进官方 factory，
 * 所以**不允许出现 import**；只用标准 ES2015+ 语法；标识符一律 `WSG_` 前缀。
 * 这里只放不碰 DOM / 不碰网络、可被 Node 直接 import 的判定，便于单测。
 */

/**
 * 这一份注入能力够不够开「＋ 新建工作区…」入口（缺一不可）。
 *
 * - `createWorkspace` 是唯一能创建官方工作区的通道，必须可由分组层调用；
 * - `directoryFlowAvailable` 为 true 才说明 `sidebar.workspaces.directoryFlow` 槽位**确有 occupant**
 *   （官方那个「＋」按钮也用同一条判据决定自己显不显示）—— 没有它，点开只会是一片空白。
 *
 * 判定写成纯函数而不是散在渲染里：这样"什么时候该显示这一项"能被单测钉住。
 */
export function WSG_canAddWorkspace(pick) {
	if (pick === null || pick === void 0 || typeof pick !== "object") return false;
	if (typeof pick.createWorkspace !== "function") return false;
	return pick.directoryFlowAvailable === true;
}

/** 把任意失败原因归一成一行可读文案；空串 / 非字符串 / 空白一律退到 fallback */
export function WSG_failureText(reason, fallback) {
	const raw = reason instanceof Error ? reason.message : typeof reason === "string" ? reason : "";
	const trimmed = raw.trim();
	return trimmed === "" ? String(fallback) : trimmed;
}

/**
 * 把某个桶标记成「展开」：分隔桶的收起状态存在 `collapsed[bucketKey] === true`，
 * 所以展开 = 删掉这个键。
 *
 * 返回**新对象**；本来就展开时**原样返回传入的那个对象**（引用不变），
 * 调用方据此判断"要不要动 localStorage"—— 不做无意义的写入。
 */
export function WSG_expandBucket(collapsed, bucketKey) {
	const source = collapsed !== null && typeof collapsed === "object" ? collapsed : {};
	if (source[bucketKey] !== true) return source;
	const next = Object.assign({}, source);
	delete next[bucketKey];
	return next;
}

/**
 * 把 `createWorkspace` 的返回值归一成工作区 id：**只有非空字符串才算成功**，其余一律 null。
 *
 * 为什么单独抽出来：官方 `workspaces.create` 正常返回 Workspace，但通道坏掉 / 被换成别的实现时
 * 可能给出 undefined、null、甚至一个没有 id 的对象。这条判定原本埋在组件的 Promise 回调里，
 * 谁也没法为它写断言（审查 I-2）；抽成纯函数后，"三种坏返回值都不许当成成功"就能被单测钉住。
 */
export function WSG_createdWorkspaceId(created) {
	const id = created === null || created === void 0 ? void 0 : created.workspaceId;
	return typeof id === "string" && id !== "" ? id : null;
}

/**
 * 「＋ 新建工作区…」那一行的状态文案（渲染期派生）。
 *
 * **标题只出现一次**：`message` 只承载"原因"。原因缺失（空串 / 空白 / 非字符串）时只显示标题，
 * 绝不拼出「创建工作区失败：创建工作区失败」这种自我重复（审查 M-1 抓到的必现缺陷）。
 */
export function WSG_addWorkspaceStatus(phase, message, text) {
	if (phase === "creating") return text.creating;
	if (phase === "failed") {
		const reason = WSG_failureText(message, "");
		return reason === "" ? text.createFailed : text.createFailed + "：" + reason;
	}
	return text.pickFolder;
}
