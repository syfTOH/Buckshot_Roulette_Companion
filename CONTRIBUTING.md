# 参与贡献

感谢你考虑为「恶魔轮盘记录器」出力。这是一个很小的工具，改动门槛低，但也因此更需要保持工程纪律。

## 开发环境

| 用途 | 需要 |
|---|---|
| 只改界面 / 推理引擎 | Node.js ≥ 18 |
| 构建 Windows 桌面端 | 再加 Rust（<https://rustup.rs>） |
| 构建 Android | 再加 JDK 17、Android SDK（compileSdk 37）、NDK 28.2.13676358、`rustup target add aarch64-linux-android` |

完整的 Android 环境变量与中文用户名坑，见 README 的「Android」章节。

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 浏览器热更新开发
npm test             # 推理引擎单元测试（改动 engine.ts 必须跑）
npm run build        # 类型检查 + 构建 dist/index.html
npm run tauri dev    # 桌面壳热更新（改动 Rust 或验证 WebView 行为时用）
npm run version:sync # 发版前同步版本号
```

## 约定

- **推理逻辑只放 `src/engine.ts`**，保持纯函数、零依赖、可单测；`main.ts` 只管状态与渲染。
- 新增或修改规则时，**先补 `tests/engine.test.ts`**，再改实现。CI 会在 PR 上跑测试。
- 提交信息用祈使句简述意图，例如 `fix: 自动填入在矛盾后未关闭开关`。
- Rust 侧保持 `cargo fmt` 干净（CI 会检查）。`cargo clippy` 的提示不阻断合并，但请尽量不要新增警告。
- **不要提交**：`dist/`、`node_modules/`、`src-tauri/target/`、`key.properties`、任何 `*.jks` / `*.keystore`。
- 涉及体积的改动请心里有数：当前 Windows 安装包约 1.1 MB、APK 约 6.5 MB，明显增大需要在 PR 里说明原因。

## 提交 PR 前

1. `npm test` 通过；
2. `npm run build` 通过；
3. 若改了 Tauri 配置或 Rust 代码，`cargo check --manifest-path src-tauri/Cargo.toml` 通过；
4. 若改了界面，附一张截图。

## 协议

本项目使用 [MIT](./LICENSE)。提交即表示你同意以 MIT 协议授权你的贡献。
