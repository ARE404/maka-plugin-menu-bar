# 菜单栏 · Menu Bar

在 Maka 社区插件中搜索「菜单栏」安装，或从 [最新发行](https://github.com/ARE404/maka-plugin-menu-bar/releases/latest) 下载 `plugin.maka-plugin`。

**安装后，先在设置中打开「快捷工具」总开关（默认关闭），再启用「菜单栏」工具。** 两个开关打开后，工具才会挂载并应用保存的托盘布局。禁用工具会恢复 Maka 默认托盘，重新启用会重新应用之前的选择。需要授权时，可在快捷工具中选择「系统权限」。

## macOS 兼容性

原生功能需要桌面宿主提供 NSH 的 `menuBar.configure`、`menuBar.systemItems` 和 `menuBar.trayChanged` 接口。最后一个接口接收标准托盘布局，收到 `null` 时恢复默认托盘。插件包仅分发界面。官方 0.3.0-nightly.20261123.10 和 0.3.0-nightly.20261201.39 支持安装，完整的原生功能需要配套桌面宿主。

## 从源码构建 v0.1.1

源码来自菜单栏实现 0f386e573d，包含本插件使用的拖动和布局逻辑。构建仅需支持 application build-ui 和 export-package 的 Maka CLI。发行包使用 macOS 0.3.0-nightly.20261123.10 构建。

~~~sh
MAKA_CLI=/Applications/Maka.app/Contents/MacOS/maka ./scripts/build.sh
node --experimental-vm-modules scripts/check-bundle.mjs dist/plugin.maka-plugin
~~~

发行包 SHA-256 为 `1d027a0517a69db077572c8849fa97cdf23a570b9088549136724a78f6ed9102`。
