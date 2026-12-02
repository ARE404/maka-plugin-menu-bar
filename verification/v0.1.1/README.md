# v0.1.1 发行验证

两次独立构建与公开 latest 下载字节一致。SHA-256 为 1d027a0517a69db077572c8849fa97cdf23a570b9088549136724a78f6ed9102。GitHub releases/latest 返回 v0.1.1。

在新 State Root 创建空 deployment（revision 1），使用 0.3.0-nightly.20261123.10 的 application install-url 从公开 releases/latest/download/plugin.maka-plugin 安装，并指定上述 SHA-256。install.json 是 revision 2 的安装回执。随后选择该精确 UI 包，deployment.json 是 application read 读回的 revision 3。

从隔离部署的包存储逐文件比对并取出 ui.js，使用 scripts/check-bundle.mjs 执行。Node VM 用空 Storage 和记录调用的 NSH 接口运行发行模块。首次挂载时 ready 从 false 变为 true，error 为空。bundle-check.txt 记录了默认布局、设置修改、禁用恢复 null、重挂载应用已保存布局、读取中卸载以及授权入口的断言结果。实际 macOS 状态栏绘制需要配套桌面宿主验证。
