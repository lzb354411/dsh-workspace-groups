# Workspace groups for DeepSeek Harness

给 DSH 侧栏的工作区列表加自定义分组。工作区、会话和官方操作仍由 DSH 管理，插件只保存分组与归属。

## 安装

需要 DSH `0.2.2` 线（建议 `0.2.2-rc.3` 或更新补丁版）与 Node `>=24.9.0`。

```powershell
dsh plugin --profile desktop add @lzb354411/dsh-workspace-groups
```

安装后重启 DSH。也可以下载 GitHub Release 的 ZIP，解压后双击 `install.bat`；脚本会先把完整包复制到实装侧 `_packages\0.1.0\`，再更新 profile 并运行 `pnpm install`。

## 使用

1. 侧栏顶部点「＋ 新建分组」。
2. 把工作区拖到组头，或从工作区「…」菜单选「移到分组…」。
3. 点组名左侧箭头收起或展开；组头「…」可重命名、删除组，也可「＋ 新建工作区…」。
4. 切到官方「按工作区 / 按工作区树 / 单列表」视图时，显示官方列表。

## 数据与卸载

分组状态保存在 `<DSH_HOME>\storages\workspace-groups.json`，覆盖前自动保留最多 5 份 `.bak-*`。卸载插件不会删除这个文件，也不会删除工作区或会话。

在 Plugins 页面移除本插件，或执行：

```powershell
dsh plugin --profile desktop remove @lzb354411/dsh-workspace-groups
```

然后重启 DSH，官方工作区列表会恢复。

## 已知边界

- 只支持单层分组，不做多设备或多人同步。
- 两个窗口同时编辑时仍采用整份状态写回；重新获得焦点会刷新 Host 状态，但极短时间内的并发覆盖无法完全避免。
- fork 基座是官方 `0.2.1-rc.5` 客户端，已补 `0.2.2-rc.3` 的目录流、菜单锚点和行首席位适配；官方 0.2.2 的新上下文菜单与部分行尾席位仍按旧 Slot 路径工作。
- 状态路由只供 DSH 页面同源调用，并带自定义请求头；不要把它暴露到不受信网络。

## 许可

本项目与其中的官方派生代码均为 MIT，见 `LICENSE`、`NOTICE.md` 与 `fork/LICENSE`。
