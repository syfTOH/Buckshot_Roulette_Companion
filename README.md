# Buckshot Roulette Companion · 恶魔轮盘记录器

记录《Buckshot Roulette / 恶魔轮盘》每回合弹药顺序的对局辅助工具。核心是一套零依赖的约束推理引擎，提供**自动填入**与**概率计算**两个可独立开关的辅助功能。

MIT 开源，欢迎 Issue 与 PR。

## 功能

- 弹量面板填任意两项（总弹数 / 真弹数 / 空包弹数），第三项按恒等式自动算出；总弹数限 2~8。
- 记录行实时渲染：总弹数合法即出现，每发一行 `？ / 真 / 假` 三色块，点击标记，任何行任何时候可改。
- **矛盾处理**：标记数量超出已知总量时，最后修改的行标红并在底部提示原因；修正后自动消除。任何矛盾都会关闭"自动填入"开关，需手动重新开启。
- **自动填入**（开关）：剩余未标记行可完全确定时自动填入并带"自动"角标。修改自动行为相反属性 → 允许但标红并关闭开关（其余自动行保留）；修改为 `？` → 全部自动行回退 `？` 并关闭开关；点击自动行相同值 → 转为手动标记，开关不受影响。
- **概率计算**（开关）：还有未确定的子弹时，在第一个未标记行尾显示 P(真) = 剩余真弹 ÷ 未标记数（确定态在未开启自动填入时以 100.00% / 0.00% 呈现）。
- 两个开关自由组合，互斥仅存在于显示层；每次启动默认关闭。
- **结束本回合**一键留档；历史记录支持回看（锁定后只读，解锁可改标记）、删除。

## 使用

### 直接使用（推荐）

从 [Releases](../../releases) 页面下载：

- `Buckshot Roulette Companion_x.y.z_x64-setup.exe` — Windows 安装包；
- `buckshot-roulette-companion.exe` — 绿色版，双击即用；
- `index.html` — 单文件网页版，任何现代浏览器打开即用，数据存于浏览器 localStorage。

### 从源码构建

```bash
npm install          # 安装依赖
npm test             # 运行推理引擎单元测试
npm run dev          # 浏览器热更新开发 (http://localhost:5173)
npm run build        # 类型检查 + 构建单文件 dist/index.html
npm run tauri build  # 打包 Windows exe（需 Rust 工具链，见 https://rustup.rs）
```

## 项目结构

```
index.html              页面骨架
src/
  engine.ts             约束推理引擎（纯函数、零依赖、全量单测）
  main.ts               界面与状态管理
  style.css             样式
tests/engine.test.ts    引擎单元测试
src-tauri/              Tauri v2 桌面壳（图标、配置、Rust 入口）
.github/workflows/      CI（测试 + 构建）
```

## License

[MIT](./LICENSE)
