# tools：构建、同步与发布脚本

所有脚本只使用 Node 原生模块或 PowerShell 7，无第三方运行依赖。

| 脚本 | 作用 |
|---|---|
| `build-fork.mjs` | 按锚点合成 `fork/lib/client.js`；锚点、语法或标识符闸门失败即非零退出 |
| `sync.mjs` | 开发预览：复制到已安装的 `node_modules`，不执行 pnpm/dsh，不作为发布安装路径 |
| `extract-upstream.mjs` | 从 `app.asar` 逐字提取官方文件并校验 integrity |
| `package-release.mjs` | 装配 GitHub Release 目录与 ZIP，不执行发布 |

## 数据流

```text
src/upstream/（官方 rc.5 原文）
+ src/patches/（14 条锚点，含 7 条 0.2.2-rc.3 适配）
+ src/grouping/（分组层）
→ tools/build-fork.mjs
→ fork/lib/client.js
→ tools/package-release.mjs
→ out/dsh-workspace-groups-0.1.0.zip + npm tarballs
```

`sync.mjs` 只适合开发预览。刷新页面可以看到客户端改动，但 Host 改动需要重启，重启后 pnpm 也可能从 `_packages` 还原旧版本。正式安装使用根目录 `install.bat`。

## 构建命令

```powershell
node tools\build-fork.mjs --selftest   # 空改动必须与官方原文逐字节一致
node tools\build-fork.mjs              # 正式构建
node tools\build-fork.mjs --check      # 只校验；产物缺失或过期时非零退出
node tools\package-release.mjs         # 生成 out/ 发布产物
node tools\sync.mjs --dry-run          # 只打印开发同步计划
```

## 注入约定

1. `src/grouping/*.pure.js` 按文件名字典序拼接，构建时删除行首 `export `。
2. `grouping.js` 接在纯函数后，原样注入，不得含 `import`/`export`。
3. 任一文件残留模块语法、中间出现 BOM 或产物语法错误，构建立即失败。
4. 分组层插点使用 `exports.apply = apply;` 锚点，不硬编码行号。

PowerShell 7 的 `Set-Content -Encoding utf8` 写入的是**无 BOM** UTF-8；需要 BOM 时使用 `utf8BOM`。本项目的 `.ps1` 按规则带 BOM，`.bat` 只写 ASCII。

## 防漂移闸门

- **闸门①**：`UPSTREAM_PIN` 固定官方 `0.2.1-rc.5`，232860 字节，SHA256 `bafd2d6eea2f82674cc0606bec13fc891e44b42fb2ac973f01cb32c735d4062f`。
- **闸门②a**：在官方原文中检查 11 个被依赖标识符，挡上游改名。
- **闸门②b**：在产物中检查同一组标识符，挡补丁改坏官方段落。
- **反目标快照**：`test/run-tests.mjs` 独立核对补丁命中次数与产物差异行数。

产物哈希随源码变化，不以文档固定值为准；发布候选的实测哈希记录在 `ACCEPTANCE.md`。

## 发布装配

`package-release.mjs` 会：

1. 复制插件与 fork 的发布文件到 `out/dsh-workspace-groups-<version>/`。
2. 把归档内插件依赖改为 `file:../dsh-workspace-groups-fork`，保证离线安装。
3. 生成 ZIP 供 GitHub Release 上传。

脚本不会执行 `gh release`、`npm publish`、修改 profile 或重启 DSH。

**不做 npm 分发**：DSH 校验客户端条目的包根 `package.json.name` 必须等于官方模块名，npm 不允许在 `@deepseek-ai` 作用域发布；npm alias 与 `bundledDependencies` 两条路实测都会被 pnpm 解析成官方客户端。
