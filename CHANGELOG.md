# Changelog

本项目遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [0.1.0] - 2026-12-09

首个发布版本。

### 功能

- 弹量面板：总弹数 / 真弹数 / 空包弹数填任意两项，第三项按恒等式自动计算，总弹数限 2~8。
- 记录行实时渲染，每发一行 `？ / 真 / 假` 三色块，点击标记，任意行可随时修改。
- 矛盾处理：标记数量超出已知总量时，最后修改的行标红并提示原因，修正后自动消除。
- 自动填入开关：剩余行可完全确定时自动填入并标注「自动」。
- 概率计算开关：在第一个未标记行显示 P(真) = 剩余真弹 ÷ 未标记数。
- 结束本回合留档；历史记录支持回看（锁定只读 / 解锁可改）与删除。

### 修复

- Android 全面屏（状态栏压字）：Tauri 模板强制 edge-to-edge，网页会画到状态栏和手势条下方。现声明 `viewport-fit=cover`，并在顶栏与主容器上叠加 `env(safe-area-inset-top/bottom)`，内容整体让出系统栏区域。桌面端安全区为 0，布局不受影响。

### 分发形态

- Windows：NSIS 安装包（约 1.1 MB）、绿色版单文件 exe（约 3.3 MB）。
- Android：arm64 APK（约 6.5 MB）。
- Web：单文件 `index.html`（约 18 KB），数据存于浏览器 localStorage。

### 工程

- Tauri v2 桌面壳，`opt-level = "s"` + thin LTO + `strip`，可执行映像由 8.5 MiB 降至 3.3 MiB。
- 移除 `staticlib` crate 类型（仅 iOS 需要），每次 release 构建少产出约 135 MB。
- Android 工程入库（`src-tauri/gen/android`），release 构建启用 R8。
- CI：前端单测 + Rust `fmt`/`clippy`/`check`；打标签自动产出三形态产物并创建 Release。
