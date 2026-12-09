# Buckshot Roulette Companion · 恶魔轮盘记录器

记录《Buckshot Roulette / 恶魔轮盘》每回合弹药顺序的对局辅助工具。核心是一套零依赖的约束推理引擎，提供**自动填入**与**概率计算**两个可独立开关的辅助功能。

MIT 开源，欢迎 Issue 与 PR。

> **免责声明**：本项目是非官方的第三方记录工具，与 *Buckshot Roulette* 的开发者、发行商无任何关联，也未获其授权或背书。游戏名称及相关商标归各自权利人所有。本工具不修改游戏文件、不读取游戏内存，仅做手动记录与推演。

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

- `Buckshot Roulette Companion_x.y.z_x64-setup.exe` — Windows 安装包（约 1.1 MB，装后约 3.5 MB）；
- `buckshot-roulette-companion.exe` — Windows 绿色版（约 3.3 MB），双击即用；
- `Buckshot_Roulette_Companion_x.y.z_arm64.apk` — Android 安装包（约 6.5 MB，仅 arm64）；
- `index.html` — 单文件网页版（约 18 KB），任何现代浏览器打开即用，数据存于浏览器 localStorage。

四个下载形态中，三个原生形态都是自包含的：Windows 端不依赖 VC++ 运行库（C 运行库已静态链接），只需要系统自带的 WebView2；Android 端只需要系统自带的 WebView。Windows 端装后实际磁盘占用约 3.5 MB（另有约 10 MB 是 WebView2 的浏览器配置缓存，位于 `%LOCALAPPDATA%`，属于系统级共用开销）。

### 从源码构建

```bash
npm install          # 安装依赖
npm test             # 运行推理引擎单元测试
npm run dev          # 浏览器热更新开发 (http://localhost:5173)
npm run build        # 类型检查 + 构建单文件 dist/index.html
npm run tauri build  # 打包 Windows exe（需 Rust 工具链，见 https://rustup.rs）
```

### Android

前置条件：

| 组件 | 版本 | 用途 |
|---|---|---|
| JDK | 17 | Gradle 需要 |
| Android SDK | `platforms;android-37.0`、`build-tools;37.0.0` | Tauri 2 的 `compileSdk = 37` |
| NDK | `28.2.13676358` | 编译 Rust 侧的 `.so` |
| Rust target | `aarch64-linux-android` | `rustup target add aarch64-linux-android` |

环境变量（按自己的安装位置改）：

```powershell
$env:ANDROID_HOME = "D:\Android\Sdk"
$env:NDK_HOME     = "D:\Android\Sdk\ndk\28.2.13676358"
$env:JAVA_HOME    = "C:\Program Files\Java\jdk-17"
$env:CARGO_HOME   = "D:\cargo"   # 见下方「中文用户名」说明
```

首次生成 Android 工程（只需一次；`src-tauri/gen/android` **需要提交到仓库**，否则别人无法构建）：

```bash
npm run tauri android init
```

打包（只出 arm64，覆盖绝大多数设备）：

```bash
npm run tauri android build -- --target aarch64 --apk
```

产物：`src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`（配好签名后；未配置签名时文件名为 `...-unsigned.apk`，装不上）

- 三 ABI 全打约是单 ABI 体积的 3 倍，建议只发 arm64；确需 32 位老设备再加 `--target armv7`。
- release APK 默认**未签名**，直接安装会失败。本地调试用 `--debug`（调试密钥可直接安装）。

#### release 签名

`app/build.gradle.kts` 会在 `src-tauri/gen/android/key.properties` 存在时自动启用签名，不存在时保持未签名（所以没有密钥的环境仍能编译）。

1. 生成密钥（只需一次，**务必备份 `keystore.jks` 并记住密码**——丢失后无法给已发布的应用升级）：

   ```powershell
   & "C:\Program Files\Java\jdk-17\bin\keytool.exe" -genkeypair -v `
     -keystore "D:\github_MIT\Buckshot_Roulette_Companion\src-tauri\gen\android\keystore.jks" `
     -alias brc -keyalg RSA -keysize 2048 -validity 10000 `
     -storepass "<store密码>" -keypass "<key密码>" `
     -dname "CN=Buckshot Roulette Companion, OU=Open Source, O=BRC, L=, S=, C=CN"
   ```

2. 在同目录写 `key.properties`（路径相对 `app/` 目录）：

   ```properties
   storeFile=../keystore.jks
   storePassword=<store密码>
   keyAlias=brc
   keyPassword=<key密码>
   ```

3. 重跑 `npm run tauri android build -- --target aarch64 --apk`，产物变为 `app/build/outputs/apk/universal/release/app-universal-release.apk`（**没有** `unsigned` 后缀），可直接安装。

`key.properties`、`*.jks`、`*.keystore` 都已在 `.gitignore` 中，不会误提交。

> ⚠️ **中文用户名会中断 Android 构建**：若 `C:\Users\<用户名>\.cargo` 含非 ASCII 字符，Kotlin 编译阶段会报
> `source file or directory not found: C:\Users\u7530u7693u6587\.cargo\...`（中文被写成了 unicode 转义）。
> 解法是把 cargo 缓存落到纯 ASCII 路径，并让默认 home 也指向它（**反向**目录联接 + 用户级环境变量）：
>
> ```powershell
> robocopy "$env:USERPROFILE\.cargo" "D:\cargo" /E
> Rename-Item "$env:USERPROFILE\.cargo" ".cargo-old"
> New-Item -ItemType Junction -Path "$env:USERPROFILE\.cargo" -Target "D:\cargo"
> [Environment]::SetEnvironmentVariable("CARGO_HOME", "D:\cargo", "User")  # 新开终端生效
> Remove-Item "$env:USERPROFILE\.cargo-old" -Recurse -Force
> ```
>
> 这样 `cargo` 与 Kotlin 看到的路径都是 ASCII，且无需重新下载依赖。同样的联接手法也可用于把 `~/.gradle`、`~/.rustup` 这类缓存搬到非系统盘。

### 发布新版本

```bash
# 1. 改 package.json 的 version，然后同步到 tauri.conf.json 与 Cargo.toml
npm run version:sync

# 2. 提交、打标签、推送（标签触发 release.yml）
git commit -am "chore: release v0.1.1"
git tag v0.1.1 && git push && git push origin v0.1.1
```

推 `v*` 标签后，`.github/workflows/release.yml` 会先跑单测，再在 Windows / Android / Web 三个 job 里构建，最后由 `publish` job **自动创建 GitHub Release** 并挂上：

- `Buckshot Roulette Companion_x.y.z_x64-setup.exe`、`buckshot-roulette-companion.exe`（Windows）
- `Buckshot_Roulette_Companion_x.y.z_arm64.apk`（Android，仅当签名 secrets 已配置）
- `index.html`（单文件网页版）

手动触发（`workflow_dispatch`）只产出 artifact，不建 Release——适合试跑。

Android 若要产出**已签名** APK，先在仓库 Settings → Secrets and variables → Actions 添加 4 个 secret：

| Secret | 内容 |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `keystore.jks` 的 base64（`[Convert]::ToBase64String([IO.File]::ReadAllBytes("...\keystore.jks"))`） |
| `ANDROID_KEYSTORE_PASSWORD` | store 密码 |
| `ANDROID_KEY_ALIAS` | `brc` |
| `ANDROID_KEY_PASSWORD` | key 密码 |

未配置时 CI 仍会产出 APK，但 artifact 名为 `android-unsigned`、且**不会**进 Release（未签名装不上，只作编译验证）。

### 已知限制

- Windows 端与 Android 端的 release 产物**未做代码签名**（Windows 需商业代码签名证书），首次运行会被 SmartScreen / 未知来源提示拦住，属预期行为。

## 项目结构

```
index.html              页面骨架
src/
  engine.ts             约束推理引擎（纯函数、零依赖、全量单测）
  main.ts               界面与状态管理
  style.css             样式
tests/engine.test.ts    引擎单元测试
scripts/sync-version.mjs 版本号同步（package.json -> tauri.conf.json / Cargo.toml）
src-tauri/              Tauri v2 壳（配置、Rust 入口、图标）
  gen/android/          Android 工程（由 tauri android init 生成，需入库）
docs/RELEASE_CHECKLIST.md  发版前的人工核对清单
.github/workflows/      CI（测试 + Rust 校验）与 Release（三形态打包 + 自动发布）
```

## 参与贡献

见 [CONTRIBUTING.md](./CONTRIBUTING.md)。提交前请确认 `npm test` 与 `npm run build` 通过。

## License

[MIT](./LICENSE)
