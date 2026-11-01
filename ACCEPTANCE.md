# 验收记录（ACCEPTANCE）

> 规格来源：`SPEC.md`（v1）｜ 验收日期：2026-10-20 ｜ 验收人：lead（模型）+ 用户确认
> 验收对象：已装进 `desktop` profile 的实机版本 ｜ 产物 `fork/lib/client.js` SHA256 `430df3ac9d6d3e65ff59df28112fe854742b499358c9dd26996e52bec1a54018`（287360 字节）
> 验收方式：**在用户真机上、用我自己的浏览器页面实测**（每个页面各自持有插件实例，用户窗口不受影响；测完把测试数据清干净、工作区顺序精确还原）

## 一、逐条核对

| 编号 | 规格要求（照抄 SPEC） | 怎么验的（命令 / 操作 / 看什么） | 结果 | 证据 |
|---|---|---|---|---|
| F1 | 一打开就是分组视图 | 重启 DSH 后加载页面，读 `[data-slot="sidebar.workspaces"]` 的 `data-row-key` | ✅ 通过 | 行 key = `wsg:new` + `wsg:group:` + 官方 `workspace:*`；标题为官方「工作区」 |
| F2 | 新建组；空名不允许并提示 | 点「＋ 新建分组」→ 输入「验收组A」→ 确定；再试只打空格；**并用真实鼠标序列（mousedown→mouseup→click）各试一次空名与合法名** | ✅ 通过（修复后复验） | 提示 span `[data-wsg-hint]` = 「名字不能为空」、输入框 `aria-invalid="true"`；空名点击后**未建组**且输入行保留；合法名点击后**建组成功**（组名「鼠标点击测试」）；按钮元素在鼠标序列中稳定（`btnStable: true`） |
| F3 | 重命名组，成员不变 | 组头「分组操作」→ 重命名 → 改名 + 确定 | ✅ 通过 | `aria-label` 由「测试组A」变「测试组A-改名后」，成员数与先后不变 |
| F4 | 删除组：确认框说明只删组；成员回未分组、工作区不少 | 把 `03-DSH-plugins` 用菜单移进「验收组A」→ 删掉该组 | ✅ 通过 | 确认行原文「只删这个组，里面的工作区不会被删」；删后 membership `{}`、可见工作区 **8 个**、Host 顺序**逐项等于原样** |
| F5 | 收起/展开；重启后记得 | 点组头箭头收起「未分组」→ 刷新页面 → 再看 `aria-expanded` | ✅ 通过 | 收起后行数 16→2、`localStorage["dsh.workspace.groups.view.v1"]="{\"\":true}"`；刷新后仍 `false` |
| F6 | 拖动组排序；松手在列表外不提交 | 组Y 拖到组X 上方；另做一次 dragstart→dragend 不 drop | ✅ 通过 | 前者顺序真的变为 [组Y, 组X]；后者顺序不变（`unchanged: true`） |
| F7 | 把工作区拖进组；会话跟着走 | `04-daily-work` 拖到「持久化测试A」组头 → 刷新 | ✅ 通过 | membership 立刻写入、界面立刻换位、刷新后仍保持；组内渲染出该工作区**及其 3 条会话行** |
| F8 | 「移到分组…」菜单兜底，效果与拖动一致 | 工作区「…」→「移到分组：验收组A」 | ✅ 通过 | 菜单项仅在存在自定义组时出现；选中后 membership 写入、界面换位、**Host 顺序不变** |
| F9 | 未分组兜底；不可改名/删除 | 读该组头 DOM 与按钮 | ✅ 通过 | 8 个工作区全在「未分组」；该组头**无「分组操作」按钮**（不可改名/删除）；不可拖动（`draggable="false"`） |
| F10 | 工作区原有排序/重命名/新增/删除保留 | 打开工作区「…」菜单；做两次受控拖动 | ✅ 通过 | 菜单含官方「重命名 / 删除工作区」；组内拖动换位后刷新顺序保持；「添加工作区」按钮在位 |
| F11 | 官方其它功能一个不少 | 切三种视图模式；开会话行菜单；数 `[data-slot-error]` | ✅ 通过 | 树模式/单列表模式 `wsg:` 行 **0 条**、标题与官方一致；会话菜单五项齐全（置顶/重命名/分叉/归档/复制 Session ID）；三种模式 error 数 **0** |
| F12 | 同名允许；超长名不撑破、悬停可见 | 连建两个「重复名」；建一个超长名 | ✅ 通过 | 同名并存且各自独立；超长名 `scrollWidth 408 > clientWidth 196`（被裁剪）且带 `title` = 全名 |
| F13 | 删掉工作区后组内不留残骸 | 往状态里塞一条指向**不存在的工作区**的归属 → 刷新 | ✅ 通过（等价路径） | 客户端自动清掉并写回干净状态（Host 上该条消失、组里无空壳行）｜**真实删除路径未走**（会动用户数据），审查员判定两条路径等价（同一输入 `ctx.workspaces`、同一判据） |
| F14 | 分组菜单里直接新建工作区（2026-11-01 追加，`SPEC.md` v2） | 刷新页面 → 分组行「…」→「＋ 新建工作区…」→ 选一个**新建的空文件夹** → 看它是否落进该组；再走一次"取消" | ⏳ **待用户真机确认** | 实现/构建/单测已就位：`build-fork` **7 条锚点全命中** + 闸门①/②a/②b + 语法全过；`node test\run-tests.mjs` **64 项 0 失败**、`node test\host-state.test.mjs` 19 项；客户端半边已 `sync.mjs` 进已装副本（**刷新即生效**，`__wsgGrouping.version === "wsg-grouping-3"`）。自动化真机受阻：ego 浏览器**无免凭据通路**（见 `VERIFY-2.md`） |

## 二、不通过项

**无。** 唯一一条不通过的（F2 缺「名字不能为空」提示）已修复并**只重验了这一条**：提示改为渲染期从输入内容派生（不再依赖点击事件链路），落在输入框下面，带 `role="status"` + `aria-live="polite"`；复验证据见上表 F2 行。

### 附：修复记录
- 现象：点「确定」时空名被拒绝，但整行只有 `确定 | 取消`，无任何提示文字。
- 根因（实现者排查，实测 + 推断）：旧实现把提示挂在「点击 → `setUi(error)`」的侧效应上；那条链路一旦不成立，提示就永远不出现（而组也确实没被建）。
- 改法：`WSG_nameHint(draft, msg)` 纯函数 + 渲染期派生；输入框在无效时带 `aria-invalid`。
- 复验：`[data-wsg-hint]` 文案正确、真实鼠标序列下空名不建组/合法名建组均正确。

## 三、规格问题

无。本版 13 条规格全部可观察、可验证，未出现「第 2 轮仍不过」的情形。

## 四、给用户的一页人话说明书（草稿，已并入 `README.md`）

- **这是什么**：给 DSH 侧栏的工作区加「分组」，把一堆工作区按你自己的类别收起来。
- **怎么用**：装好插件并重启 DSH 后 —— ① 侧栏顶部点「＋ 新建分组」起名字；② 把一个工作区拖到组头上就归进那个组；③ 点组名左边的箭头收起/展开；组头的「…」里可以改名或删组。
- **出问题怎么办**：侧栏不对劲 → 双击项目里的 `rollback.bat` 卸掉它，再重启 DSH 就回到原样。
- **数据在哪、怎么备份**：`<DSH_HOME>\storages\workspace-groups.json`（记事本可打开）。备份就复制这个文件。

## 五、用户确认

- 用户原话：**「验收通过，删除临时产物，新建github仓库并推送远端，作废口令。」**（2026-10-20）
- 确认的版本：产物 `fork/lib/client.js` SHA256 `21ca8c870fad90bde6a80ce43cf0aa684ace57aff810e50b08dec376917ba789`（289332 字节）｜ 提交 `e92386a` 之后
- 结论：☑ **验收通过，可交付**
- 随验收结论一并执行的收尾动作（均由用户本轮明确指定）：
  - ✅ **删除临时产物**：本项目共 **19 项**（`%TEMP%` 下 7 个目录 + 12 个文件，约 38 MB）已删；删除前逐个校验路径位于 `%TEMP%` 之下。**另有 4 项属于上一个项目**（`dsh-recon`、`dsh-recon-probe1`、`dsh-recon-probe2`、`dsh-recon-asar.mjs`，来自 `dsh-desktop-restart-button`），**未动**，等用户点名再清。
  - ✅ **作废浏览器会话口令**：删掉 `.credentials.yaml` 里的 `client-connection/browser-session` 一条（备份 `.credentials.yaml.bak-20261020042657-before-token-rotation`，651 字节）；其余 2 条记录与 3 把 API Key 原样保留（解析校验通过）；DSH 下次启动自动生成新口令
  - ✅ **建 GitHub 仓库并推送**：见「附四」
  - 状态列（`.meta/INDEX.md`）改为「完成」：待用户说「结束会话」时一并写入

## 附一：独立审查发现与处置（`REVIEW-1.md`）

| 级别 | 条目 | 处置 | 证据 |
|---|---|---|---|
| Critical | C1 多窗口整份覆盖可能静默丢分组 | **按比例处理**（SPEC「不做什么」已排除多设备/多人同步）：`focus`/重新可见时重 GET 并替换快照、有待写或写回在途时**不发** GET；丢数据窗口压到「两窗口同时编辑的几百毫秒」并写进 README 已知边界 | 实测：外部改 Host → 我页面切回焦点后自动采纳（`adopted: true`） |
| Important | I1 卸载丢改动 / 乱序落盘 | `pagehide`+`visibilitychange→hidden` 时 flush；`POST` 串行化 + `keepalive` | 实测：建组后 **60ms 内刷新**，刷新后组仍在（`flushedOk: true`） |
| Important | I2 读失败即以空状态写回 | 加 `loaded` 门：未成功加载前**绝不 POST**；失败按 2s/5s/15s 退避重试 | 实测：`loaded()` 为 true、`pendingWrites().pending` false、无 error 槽位 |
| Important | I3 未就绪列表被当残骸落盘清掉 | 用官方 ready 信号；未 ready 不传 `workspaceIds`（走纯函数"不传就不洗"分支） | 47 项单测覆盖；真机 F13 清理仍生效 |
| Important | I4 升级脆弱度（锚点还在、语义已变） | 构建加**上游 SHA256 pin** + **8 个被依赖标识符存在性断言**；官方改名时 6 条锚点会全命中、语法闸门会全绿，**只有新闸门拦得住** | `fork-builder` 实测：改名 `deriveGroups` → 构建 `exit 1` 并打印缺哪个及用途 |
| Minor | 空组名两边规则不一致（整份 POST 会被 400） | 客户端按 Host 真实校验器镜像自证，不合法不发 | 单测直接 `import` Host 的 `validateState` 断言「客户端产出的 Host 一定肯收」 |
| Minor | `half` 默认方向与官方相反 | 改成与官方一致 | 单测 G8 = **1132 例穷举对照 0 差异**（已固化进仓库） |
| Minor | 空组名无提示 | **→ F2 不通过项**（修复中） | 见「二」 |
| Minor | 列表顶投放指示线在分组层丢失；`.bak` 同秒撞名；拖分组头时不再抑制原生拖入（推断） | **本版不修**，已记入 `README.md`「下一步工作」 | — |
| — | 最高风险项：拖动接管等价性 | **判定等价**（审查员穷举 1132 例 0 差异；我又用官方**未改动**的树模式路径做真机对照，行为一致） | `REVIEW-1.md` 第 6 条 |

## 附一bis：独立审查发现与处置（`REVIEW-2.md`，2026-11-01 · 新功能 F14）

> 审查员 `review-code` 独立于实现者；结论 **0 Critical / 2 Important / 6 Minor**。它另外做了**产物 vs 官方原文逐行差分**：全文件恰好 **8 个 hunk**（7 条 patch + 1 处注入段），官方「＋ 添加工作区」链路、行菜单、拖动、搜索、tree/flat 两条渲染路径一字未动。

| 级别 | 条目 | 处置 | 证据 |
|---|---|---|---|
| Important | I-1 闸门②在**产物**里数标识符 → 本轮新增的三个名字（`createWorkspace`/`directoryFlowAvailable`/`renderSlot`）由我们自己 patch 的 replace 文本提供，**计数恒真**。审查员实测：把这三个名字从上游彻底移除后构建仍 `exit 0`（11 条清单里实际只有 `deriveGroups` 一条在挡人） | **已修**：新增**闸门②a（数官方原文）**作主检查，原产物检查降为 **②b**（挡"我们的 patch 把官方段落改坏"）；`--selftest` 也跑 ②a | 实测（修复后）：把上游里 `createWorkspace` 全部改名 → 构建 **`exit 1`** 并打印该标识符与用途；回归锁见 `run-tests` 的 **J3** |
| Important | I-2 本轮三条失败归一 + 取消路径**零断言**；新增的产物断言断言的正是自己刚插进去的字面量（恒真） | **已修**：结果归一抽成 `WSG_createdWorkspaceId`、状态文案抽成 `WSG_addWorkspaceStatus`（可单测）；新增 **J1 反目标硬断言**（产物相对官方原文**只少 3 行**被替换掉的锚点行，一条不多一条不少）、**J2 锚点命中数独立重算**、**J4 结构锁** | `run-tests` 64 项 0 失败（含 I5/I6/J1–J4）；J1 的预期清单是**先跑差集脚本取快照再写死**的，改了官方代码这条就会红 |
| Minor | M-1 失败文案自我重复「创建工作区失败：创建工作区失败」（`workspaceId` 缺失分支**必现**） | **已修**：文案由纯函数拼装，`message` 只承载"原因"，原因缺失就只显示标题 | 单测 **I6**；结构锁 **J4** |
| Minor | M-2 用户点「取消」后，仍在途的创建成功**照样归组**（回调缺 alive 守卫） | **已修**：加 `alive` ref，卸载即取消（与官方 occupant 对称） | 结构锁 **J4**；边界：组件级时序需真机覆盖，自动化测试不跑 React |
| Minor | M-3 目录流 occupant 会被渲染第二个实例，且**没接**官方 `directoryBusy` 互斥通道（当前靠 Electron 窗口模态兜底，代码层无防护） | **已修**：E2 增传 `setDirectoryBusy`，面板挂载期间置 `true`、卸载置 `false`（官方按钮/快捷键据此报"正在选择或添加工作区"） | 结构锁 **J4**；锚点 E2 仍命中 1 次 |
| Minor | M-4 注释里的设计理由（"官方 addOnly 下取消会自动重开"）**不成立**（`openDirectoryFlow` 第一句就是 `onClose()`，会把 `addRequested` 清回 false） | **已修**：按真实理由改写（① pick 完会 `startSession`；② `open` 由官方 `addRequested` 驱动、借过来两个入口互相污染），并同步更正 `README` 第七条坑 | 代码注释 + `README.md`；原报告 `REVIEW-2.md` M-4 |
| Minor | M-5 portal 对现网 occupant（`NativeDirectoryFlow` 渲染 `null`）是空操作，宿主 div 永不摘除 | **保留 + 注释说明**：为"外壳换成应用内浏览 occupant"预留；审查员确认**无泄漏、无重复创建**（`isConnected` 早退） | 代码注释；报告 M-5 |
| Minor | M-6 面板开着时目标组被别处删掉 → 写出悬空 membership + 残留一个收起键 | **已修**：`finishAddWorkspace` 先查这个组还在不在，不在就只收面板（工作区照常出现在「未分组」） | 结构锁 **J4** |

**未处置项**：无（8 条全部处置；其中 M-5 是"按设计保留 + 说明"，不是放弃）。

## 附二：交付阶段的双击入口测试（实测）

| 项 | 怎么验的 | 结果 |
|---|---|---|
| `rollback.bat` 真跑一次 | `cmd /c "rollback.bat < NUL"` | ✅ 卸载成功：`dsh.profile.bundles` 23→**22**、`node_modules\dsh-workspace-groups` 与 `node_modules\@deepseek-ai\dsh-client-ui-workspace` **都消失**；中文输出正常 |
| `install.bat` 真跑一次 | 紧接 `cmd /c "install.bat < NUL"` | ✅ 安装成功：bundles 回到 **23**、两个目录都回来、同名副本版本含 `+wsg.`；`node tools\sync.mjs --dry-run` 报 8 项**全部一致** |
| 交付前发现的真缺陷 | 首次执行 `rollback.bat` 时命令被拆坏（UTF-8 中文 + cmd 按 GBK 解析） | ✅ 已修：`.bat` 改 ASCII 启动器、中文搬进带 BOM 的 `.ps1`；**修完重测通过**（见上两行）｜详见 `NOTES.md` |

> 影响评估：首版 `rollback.bat` 是**坏的但无害**（它什么都没执行，profile 未被改动，已实测确认 bundles 仍 23）。若没在交付前真跑，用户唯一的退路会是坏的——这正是「没试过的回滚 = 没有回滚」。

## 附三：收尾产物清单（待用户确认处置）

| 路径 | 类别 | 建议处置 |
|---|---|---|
| `src/upstream/`、`src/patches/`、`src/grouping/`、`fork/`、`plugin/`、`tools/`、`test/` | 交付物（源码与工具链） | 保留 |
| `SPEC/PLAN/REFERENCES/NOTES/PROGRESS/ACCEPTANCE/REVIEW-1/RECON-*.md` | 交付证据与项目记忆 | 保留 |
| `install.bat`、`rollback.bat` | 双击入口 | 保留 |
| `%TEMP%\dsh-asar-study\`（含跳板 `jump.mjs`、解包脚本、解出的官方源码片段） | **临时产物** | **建议删除**（用户点头后删；跳板含会话口令，留着不如删掉） |
| `%TEMP%\dsh-asar-recon1\`、`%TEMP%\dsh-asar-recon2\`、`%TEMP%\dsh-wsg-fork\`、`%TEMP%\dsh-wsg-clonetest\`、`%TEMP%\dsh-wsg-gates\` | 临时产物（调研与验证用） | 建议删除 |
| `<DSH_HOME>\storages\workspace-groups.json.bak-*` | 运行期数据备份（最多 5 份） | 保留（是用户的安全网） |
| `<备份根>\_backup\20261020-104056\`、`<备份根>\_backup\20261020-115438\` | 安装前/测试前的整份备份 | 保留（回滚用） |
