# src/grouping：分组层源码

本目录内容由 `tools/build-fork.mjs` 注入 `fork/lib/client.js`。

| 文件 | 写法 | 构建处理 |
|---|---|---|
| `*.pure.js` | 标准 ESM，具名导出 | 删除行首 `export ` 后按文件名字典序拼接 |
| `grouping.js` | 工厂内代码，使用上层作用域变量 | 原样注入，不得含 `import`/`export` |

## 硬规则

1. 纯函数文件既能被 Node 测试直接 `import`，也能被注入工厂。
2. `grouping.js` 必须自包含；残留模块语法、中间出现 BOM 或产物语法错误都会让构建失败。
3. 文件使用 UTF-8 无 BOM、LF。PowerShell 7 的 `Set-Content -Encoding utf8` 是无 BOM；`utf8BOM` 才带 BOM。
4. 所有文件在同一个工厂作用域执行，避免重名。

## 自检

```powershell
npm run build
npm run check
npm test
```

完整构建与同步说明见 `tools/README.md`。

## 数据模型

```js
{ version: 1, groups: [{ id, name, order }], membership: { [workspaceId]: groupId } }
```

组 id 形如 `g-xxxxxxxx`；渲染行键使用 `wsg:group:` 前缀，工作区行键保持官方格式。
