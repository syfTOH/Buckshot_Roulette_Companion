# Buckshot Roulette Companion · 恶魔轮盘记录器

记录《Buckshot Roulette / 恶魔轮盘》每小回合弹药顺序的对局辅助工具。核心是一套零依赖的约束推理引擎，提供**自动填入**与**概率计算**两个可独立开关的辅助功能。

MIT 开源，PC 桌面端与手机端源码均在本仓库维护。

## 功能规则

- 一局游戏 = 3 个大回合，每个大回合含若干小回合；每小回合随机下发 2~8 发弹药（真弹 + 空包弹 = 总弹数）。
- 弹量面板填入任意两项，第三项自动算出；总数限 2~8。
- 每发弹药一行，行内三块 `？ / 真 / 假`，点击高亮标记；任何行任何时候可手动修改。
- **矛盾处理**：标记数量超出已知总量时，最后修改的行标红并在底部提示原因；修正后自动消除。任何矛盾都会关闭"自动填入"开关，需手动重新开启。
- **自动填入**（开关）：剩余未标记行可完全确定时（剩余真弹数 = 未标记数 等 4 种条件），自动填入并带"自动"角标。修改自动行为相反属性 → 允许但标红并关闭开关（其余自动行保留）；修改为 `？` → 全部自动行回退 `？` 并关闭开关；点击自动行相同值 → 转为手动标记，开关不受影响。
- **概率计算**（开关）：未确定时在第一个未标记行尾显示 P(真) = 剩余真弹 ÷ 未标记数；确定态在未开启自动填入时以 100.00% / 0.00% 概率态呈现。
- 两个开关自由组合，互斥仅存在于显示层；同一局内跨小回合保留，**应用每次启动默认关闭**。
- 历史记录按"大回合 → 小回合"归档，支持回看详情与删除。

## 仓库结构

```
core/       TypeScript 纯函数推理引擎（零依赖，vitest 单测）
desktop/    Vite + 原生 TS 前端（Tauri 壳层复用同一份前端）
src-tauri/  Tauri v2 桌面壳配置（需 Rust 工具链构建）
```

## 开发

```bash
npm install        # 安装全部 workspace 依赖
npm test           # 运行 core 引擎单元测试
npm run dev        # 浏览器热更新开发 (http://localhost:5173)
npm run build      # 类型检查 + 构建静态产物到 desktop/dist
```

`desktop/dist` 为纯静态文件，直接用浏览器打开 `dist/index.html` 即可使用（数据存于浏览器 localStorage）。

## 打包 Windows 桌面程序（Tauri）

需要 [Rust 工具链](https://rustup.rs/)（rustup + cargo）：

```bash
npm install -D @tauri-apps/cli          # 仅需一次
npx tauri icon path/to/icon.png         # 生成 src-tauri/icons（首次打包前）
npx tauri build                          # 产出 exe / NSIS 安装包
```

`src-tauri/tauri.conf.json` 已配置：开发时热更新指向 Vite (5173)，构建时直接使用 `desktop/dist`。后续移动端将基于 Tauri v2 的 iOS/Android 支持复用同一前端。

## License

[MIT](./LICENSE)
