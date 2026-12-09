# 首次开源 · 一步一步操作手册

写给第一次开源的人。每一步都说明：**在哪里做、敲什么、看到什么算成功、失败了怎么办**。

项目位置：`D:\github_MIT\Buckshot_Roulette_Companion`

---

## 先认识四个词

| 词            | 通俗解释                                                               |
| ------------ | ------------------------------------------------------------------ |
| **终端**       | 一个只能敲命令的窗口。本文主要用 **Git Bash**，另有 **PowerShell** 用于少数几步（两者区别见第 1 步） |
| **仓库（repo）** | GitHub 上的项目主页，代码存在里面                                               |
| **commit**   | 一次"存档"，把当前所有改动打包记录一次                                               |
| **tag**      | 给某个 commit 贴的版本标签，比如 `v0.1.0`。**推 tag 才会自动打包发版**                   |
| **secret**   | GitHub 上的加密变量，用来放密码/密钥，CI 构建时读取，不会公开                               |

---

## 第 0 步：装两个必备工具（Git + Node.js）

⚠️ **这一步是必须的，而且是之前漏掉的**。核对下来，你的电脑上**这两个工具都没有独立安装**：这几天所有 `git`、`npm` 命令跑的都是我这边内置的便携版，只在我的对话窗口内部有效。你自己开终端敲 `git` 或 `npm`，会得到「不是内部或外部命令」。

### 0-1 装 Git

**① 下载**

浏览器打开 <https://git-scm.com/download/win>

页面会自动开始下载 64 位安装包（文件名类似 `Git-2.xx.x-64-bit.exe`，约 60 MB）。如果没自动下载，点页面上的 **"Click here to download manually"**。

**② 安装**

双击安装包，一路点 **Next**，全程默认即可。只有两处值得留意：

| 安装页                                       | 建议                                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| *Choosing the default editor used by Git* | 默认是 Vim（新手容易被困住）。建议改成 **Use Notepad as Git's default editor**                                  |
| *Adjusting your PATH environment*         | 保持默认的 **Git from the command line and also from 3rd-party software**——这样 PowerShell 里也能用 `git` |

其余全部 Next → Install → Finish。

### 0-2 装 Node.js

**① 下载**

浏览器打开 <https://nodejs.org/zh-cn/download>

点 **LTS** 那一栏的 **Windows 安装包 (.msi)**，选 **64-bit**（文件名类似 `node-v22.x.x-x64.msi`，约 30 MB）。

> LTS 优先，但 **Current（当前最新版）实测也能用**——本项目在 Node 26.14.0 + npm 11.21.3 下，`typecheck`、18 项单测、`vite` 构建、`tauri` CLI 全部通过。已经装了 Current 就不必重装。

**② 安装**

双击 `.msi`，一路 Next，**不要取消勾选 "Add to PATH"**，最后 Install。

中间如果弹出「是否自动安装必要工具（Python、Visual Studio Build Tools）」，**勾上并允许**。原因不是 Node 原生模块，而是 **Rust 编译 Windows 程序需要 MSVC 的链接器 `link.exe`**——没有它 `npm run tauri build` 会直接失败。已经装过会跳过，不浪费时间。

> ⚠️ 这一步会往 **C 盘**装约 **3.9 GB**（VS Build Tools 3.7 GB + Python 0.17 GB），安装器不允许改路径。  
> **不要为了省 C 盘去删它**——删了就打不出 exe。它是构建期工具，**不进入最终安装包**，用户下载到的仍然只有 1 MB。

### 0-3 验证两个工具

装完**把所有已经打开的终端窗口全部关掉**（PATH 只在新窗口生效），然后按第 1 步重新开一个，依次敲：

```bash
git --version
node --version
npm --version
```

三条都返回版本号（本机实测参考值：`git version 2.56.1.windows.2` / `v26.14.0` / `11.21.3`）就成功了。

**如果安装时提示需要重启（日志里有 `exit code 3010` 或 "a reboot is necessary"），就重启一次电脑**——重启同时也让 PATH 生效，一步解决两件事。

> 如果仍提示「不是内部或外部命令」：注销 Windows 账号再登录一次，或直接重启。PATH 只在登录时重新读取。

### 0-4 确认项目依赖可用

新终端里 `cd` 进项目（第 1 步），依次敲：

```bash
npm ls --depth=0
npx tauri --version
```

- 第一条能列出 5 个依赖（`vite`、`typescript`、`@tauri-apps/cli`、`vite-plugin-singlefile`、`vitest`），**没有红色的 `UNMET DEPENDENCY`**；
- 第二条返回 `tauri-cli 2.13.0`（或接近的版本号）。

两条都对就说明可以直接开工，不用重装依赖。

> 如果第一条报错，在项目目录跑一次 `npm ci`（约 1–2 分钟，会按 `package-lock.json` 精确重装）。

### 0-5 确认 Android SDK 能被找到（只打 APK 才需要）

Tauri 打包 Android 时会读环境变量 `ANDROID_HOME`。**如果这个变量没设，它只会去默认位置 `C:\Users\<用户名>\AppData\Local\Android\Sdk` 找**，找不到就弹出这个提问：

```
Info ANDROID_HOME not set, trying to locate Android SDK...
? Do you want to install the Android Studio command line tools to setup the Android SDK? (y/n) ›
```

⚠️ **不要回答 `y`**（会另装一份 SDK 到 C 盘，占 2 GB 以上）。先回答 `n`，然后在本机 PowerShell 里执行一次：

```powershell
[Environment]::SetEnvironmentVariable("ANDROID_HOME","D:\Android\Sdk","User")
[Environment]::SetEnvironmentVariable("ANDROID_SDK_ROOT","D:\Android\Sdk","User")
[Environment]::SetEnvironmentVariable("NDK_HOME","D:\Android\Sdk\ndk\28.2.13676358","User")
```

**执行后必须关掉所有终端窗口重新打开**（环境变量只在新建进程时读取，已开的窗口不会变），再敲：

```powershell
$env:ANDROID_HOME      # 应输出 D:\Android\Sdk
```

输出正确就说明生效了。本机已设好，**换电脑或重装系统后才需要再做一次**。

---

## 第 1 步：打开终端，进入项目

先澄清两个容易误会的地方：

**① `Win` 键弹出的那个搜索框就是入口本身。** 你不需要先打开别的东西——它的用法就是「按 `Win` → 输入程序名 → 回车启动」。你之前搜 `git bash` 搜不到，不是操作错了，是因为 Git 还没装（第 0 步）。

**② 不是 cmd。** cmd（命令提示符）是更老的终端，它不认 `/d/` 这种路径写法，本文命令在 cmd 里会大量报错。请用下面三种之一。

| 方式                    | 怎么打开                           | 打开后长什么样                                   |
| --------------------- | ------------------------------ | ----------------------------------------- |
| **A. Git Bash（本文主用）** | `Win` 键 → 输入 `git bash` → 回车   | 黑窗口，提示符带 `MINGW64`                        |
| **B. 终端**             | `Win` + `X` → 点菜单里的「终端」        | Windows Terminal，顶部有标签页，通常默认就是 PowerShell |
| **C. PowerShell**     | `Win` 键 → 输入 `powershell` → 回车 | 蓝底窗口，提示符以 `PS` 开头                         |

装完第 0 步后 A 才会出现。本文命令默认按 **Git Bash** 写（可以直接复制粘贴），用 B/C 的话看本节末尾的差异表。

**进入项目目录**——路径写法随终端不同：

Git Bash（A）：

```bash
cd /d/github_MIT/Buckshot_Roulette_Companion
pwd
```

看到 `/d/github_MIT/Buckshot_Roulette_Companion` 就对了。

PowerShell / 终端（B、C）：

```powershell
cd D:\github_MIT\Buckshot_Roulette_Companion
Get-Location
```

看到 `D:\github_MIT\Buckshot_Roulette_Companion` 就对了。

> 以后每次新开终端都要先 `cd` 一次，否则命令会在错误目录执行。

### 如果你只用 PowerShell，只有 3 处不一样

| 本文写法（Git Bash）                                  | PowerShell 写法                                                 |
| ----------------------------------------------- | ------------------------------------------------------------- |
| `cd /d/github_MIT/...`                          | `cd D:\github_MIT\...`                                        |
| `git show --stat HEAD \| grep -c "gen/android"` | `(git show --stat HEAD \| Select-String "gen/android").Count` |
| `echo $CARGO_HOME`                              | `$env:CARGO_HOME`                                             |

`git`、`npm`、`npx` 这些命令本身两边完全一样。`keytool` 那一步本来就用 PowerShell。

---

## 第 2 步：提交当前所有改动

```bash
git status
```

会看到一堆 `M`（已修改）、`??`（新文件）、`D`（已删除）——都是我们这几天的改动，正常。

```bash
git add -A
git commit -m "feat: 体积优化、Android 工程、签名与发布工作流"
```

成功标志：最后一行类似 `xx files changed, xxxx insertions(+)`。

**检查 Android 工程是否真的进去了**（这一步很关键，漏了别人就构建不出 APK）：

```bash
git show --stat HEAD | grep -c "gen/android"
```

**必须输出 `40`**。如果输出 `0`，说明没提交成功，先别往下走，把 `git status` 的输出发我。

---

## 第 3 步：在 GitHub 上建一个空仓库

1. 浏览器打开 <https://github.com/new>（没账号先注册并**验证邮箱**，否则不能推送）
2. **Repository name** 填：`Buckshot_Roulette_Companion`
3. **Description** 填：`恶魔轮盘弹药顺序记录器 · Windows / Android / Web`
4. 选 **Public**
5. ⚠️ 下面三个勾**全部不要勾**（Add a README / Add .gitignore / Choose a license）——你本地已经有了，勾了会冲突
6. 点绿色 **Create repository**
7. 新页面会显示一串地址，形如 `https://github.com/你的用户名/Buckshot_Roulette_Companion.git`，**复制它**

---

## 第 4 步：把本地代码推上去

回到 Git Bash（还在项目目录），把下面命令里的地址换成你刚复制的：

```bash
git remote add origin https://github.com/你的用户名/Buckshot_Roulette_Companion.git
git push -u origin main
```

**中途会弹窗**：一个白色窗口写着 "Sign in with your browser" → 点它 → 浏览器里点 **Authorize** → 回到窗口。

成功标志：

```
branch 'main' set up to track 'origin/main'.
```

刷新 GitHub 页面，能看到你的文件了。

> 常见失败：
>
> - `remote origin already exists` → 执行 `git remote set-url origin <地址>` 再 push
> - `Support for password authentication was removed` → 说明它让你输密码了。GitHub 早就不允许用登录密码，必须走上面那个浏览器授权弹窗；若没弹，执行 `git credential-manager configure` 后重试
> - `src refspec main does not match any` → 分支名不是 main，先跑 `git branch --show-current` 看实际名字

---

## 第 5 步：设置仓库（3 处，都在网页上）

**① About**：仓库首页右上角齿轮 → Description 填一句简介 → Topics 填 `tauri` `game-helper` `windows` `android` `typescript` `rust` → Save。

**② 允许 CI 发 Release**：`Settings` → 左侧 `Actions` → `General` → 最下面 **Workflow permissions** → 选 **Read and write permissions** → Save。  
（不设这个，后面自动发版会报 403。新建仓库默认是只读。）

**③ 看 CI 有没有跑起来**：点顶部 `Actions` 标签。应该能看到 `CI` 正在跑（黄点）。约 3–5 分钟变绿勾。

- 变红：点进去看哪一步失败，把报错发我（最可能是 Node 或 Rust 环境问题）。
- 一直不出现：`Settings → Actions → General` 里确认 Actions 是启用的。

---

## 第 6 步：生成 Android 签名密钥（只需一次）

**换一个终端**：按 `Win` → 输入 `powershell` → 回车。

```powershell
cd D:\github_MIT\Buckshot_Roulette_Companion\src-tauri\gen\android
& "C:\Program Files\Java\jdk-17\bin\keytool.exe" -genkeypair -v -keystore keystore.jks -alias brc -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Buckshot Roulette Companion, O=BRC, C=CN"
```

它会依次问你：

| 提示      | 怎么答                                             |
| ------- | ----------------------------------------------- |
| 输入密钥库口令 | 自己设一个密码（**至少 6 位**），输入时屏幕**不显示任何字符**，这是正常的，输完回车 |
| 再次输入新口令 | 再输一遍                                            |
| 输入密钥口令  | **直接回车**（表示与上面相同，最省事）                           |

成功标志：`[正在存储keystore.jks]`，目录里出现 `keystore.jks`。

**⚠️ 这个文件丢了，你以后就永远无法给已发布的 App 升级**（用户只能卸载重装）。现在立刻备份：

```powershell
Copy-Item keystore.jks "D:\keystore-backup-brc.jks"
```

再把 `D:\keystore-backup-brc.jks` 传到网盘/发到自己邮箱。**密码也一起记到密码管理器里。**

**接着写配置文件**（同一目录，密码换成你自己刚设的）：

```powershell
@"
storeFile=../keystore.jks
storePassword=你的store密码
keyAlias=brc
keyPassword=你的key密码
"@ | Set-Content -Path key.properties -Encoding ascii
```

> `-Encoding ascii` 不能省，否则 PowerShell 会写成 UTF-16，Gradle 读不到。  
> 用记事本手写也可以，保存时编码选 **ANSI** 或 **UTF-8 无 BOM**。

---

## 第 7 步：本地打一个签名包，确认能装

回到 **Git Bash**（重新 `cd` 到项目）：

```bash
cd /d/github_MIT/Buckshot_Roulette_Companion
npm run tauri android build -- --target aarch64 --apk
```

约 8–15 分钟（Rust 侧已缓存，比第一次快）。

**成功标志**（最后两行）：

```
Finished 1 APK at:
   ...\app\build\outputs\apk\universal\release\app-universal-release.apk
```

文件名**没有** `unsigned` 才算签名成功。

---

## 第 8 步：装到手机上验一遍

**最简单的办法**：用数据线把 APK 拷到手机（微信文件传输助手也行），手机上点开安装，允许"未知来源"。

**或者用命令**（手机需先开 USB 调试：设置 → 关于手机 → 连点"版本号"7 次 → 返回设置进"开发者选项" → 打开"USB 调试"）：

```bash
/d/Android/Sdk/platform-tools/adb.exe devices          # 看到设备号才算连上
/d/Android/Sdk/platform-tools/adb.exe install -r "src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk"
```

**逐项确认**：

- [x] 点开 App，几秒内出界面
- [x] 弹量面板填两项，第三项自动算出
- [x] 点色块能标 `真 / 假`，标超了会标红提示
- [x] 「自动填入」「概率计算」开关行为正常
- [x] 「结束本回合」后历史记录能看到
- [x] **从后台彻底划掉再打开，历史记录还在**
- [x] 按返回键不会把数据弄丢
- [ ] 顶部标题与「新对局」按钮**不被状态栏压住**（全面屏 / 刘海屏重点看）
- [ ] 滚到底部时，最后一个按钮不被手势条压住

任何一项不对，把现象发我。

---

## 第 9 步：把密钥交给 GitHub（4 个 secret）

**① 生成一段 base64 文本**（PowerShell 里执行，输出会很长，全选复制）：

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("D:\github_MIT\Buckshot_Roulette_Companion\src-tauri\gen\android\keystore.jks"))
```

**② 网页添加**：仓库 → `Settings` → 左侧 `Secrets and variables` → `Actions` → 绿色 **New repository secret**，依次加 4 个：

| Name（必须一模一样，**手打，别复制反引号**） | Secret 值                         |
| --------------------------- | -------------------------------- |
| ANDROID_KEYSTORE_BASE64     | 上一步那串长文本                         |
| ANDROID_KEYSTORE_PASSWORD   | 你的 store 密码                      |
| ANDROID_KEY_ALIAS           | brc                              |
| ANDROID_KEY_PASSWORD        | 你的 key 密码（第 6 步按回车的话，与 store 相同） |

⚠️ 名字里**不能有反引号、空格、连字符**，只能字母、数字、下划线，且必须以字母或下划线开头。如果报
`Secret names can only contain alphanumeric characters ... Spaces are not allowed`，就是复制时把 Markdown 的反引号 `` ` `` 带进去了——删掉重打即可。表格里这 4 个名字请**手敲或逐个核对首尾字符**。

加完列表里应显示 4 条（GitHub 会自动转成大写显示，属正常）。

---

## 第 10 步：发第一个版本

**① 确认版本号**：用记事本或 VS Code 打开 `package.json`，看 `"version": "0.1.0"`。

**② 在 Git Bash 里**：

```bash
cd /d/github_MIT/Buckshot_Roulette_Companion
npm run version:sync
```

输出 `已一致` 或 `已更新` 都正常（它把版本号同步到 Tauri 配置和 Rust 清单）。

```bash
git add -A
git commit -m "chore: release v0.1.0"
git tag v0.1.0
git push
git push origin v0.1.0
```

> 注意 `git push` 和 `git push origin v0.1.0` 是**两条**命令：前者推代码，后者推标签。标签才是触发打包的开关。

**③ 等 CI**：仓库 `Actions` 页面会出现 `Release Build`，里面 4 个 job（test → windows / android / web → publish）。约 **20–30 分钟**（Android 从零编译最慢）。

**④ 看成败**：`publish` 变绿后，点仓库右侧 `Releases`，应该自动多出一个 `v0.1.0`。

---

## 第 11 步：核对发出去的东西

Release 页面应挂着 4 个文件：

| 文件                                                | 期望体积     | 说明                   |
| ------------------------------------------------- | -------- | -------------------- |
| `Buckshot Roulette Companion_0.1.0_x64-setup.exe` | 约 1.1 MB | Windows 安装包          |
| `buckshot-roulette-companion.exe`                 | 约 3.3 MB | Windows 绿色版          |
| `Buckshot_Roulette_Companion_0.1.0_arm64.apk`     | 约 6.5 MB | **有它才说明 secret 配对了** |
| `index.html`                                      | 约 18 KB  | 网页版                  |

**没有 APK** 说明：`ANDROID_KEYSTORE_BASE64` 没配上，或值是空的。此时 Actions 里的 artifact 会叫 `android-unsigned`。

---


## 第 12 步：以后每次发版（简版）

1. 改 `package.json` 的 `version`（比如 `0.1.1`）
2. `npm run version:sync`
3. 更新 `CHANGELOG.md`
4. `git commit -am "chore: release v0.1.1"` → `git tag v0.1.1` → `git push && git push origin v0.1.1`

版本号会自动换算成 Android 的 `versionCode`，不用手改。

---

## 常见报错对照表

| 现象                                                                             | 原因                                  | 解决                                                |
| ------------------------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------- |
| 敲 `git` 提示「不是内部或外部命令」/ `command not found`                                     | Git 没装，或装了但当前窗口是装之前开的               | 做第 0-1 步；装完关掉所有终端重新开                              |
| 敲 `npm` / `node` 提示「不是内部或外部命令」                                                 | Node.js 没装，或装时取消了 Add to PATH       | 做第 0-2 步；重装时保留勾选                                  |
| `Win` 键搜不到 `git bash`                                                          | 同上，Git 未安装                          | 先做第 0-1 步                                         |
| `npm ls` 出现红色 `UNMET DEPENDENCY`                                               | 依赖没装全                               | 项目目录跑 `npm ci`                                    |
| `cd /d/github_MIT/...` 报「系统找不到指定的路径」                                           | 在 PowerShell 或 cmd 里用了 bash 路径写法    | 改用 `cd D:\github_MIT\Buckshot_Roulette_Companion` |
| `grep` 不是可识别的命令                                                                | 在 PowerShell 里跑了 bash 命令            | 换 `Select-String`，见第 1 步末尾对照表                     |
| `git push` 让你输密码，输了还失败                                                         | GitHub 不支持密码推送                      | 走浏览器授权弹窗；或 `git credential-manager configure`     |
| Android 构建报 `source file or directory not found: C:\Users\u7530u7693u6587\...` | 新终端没继承 `CARGO_HOME`                 | 关掉所有终端重新打开；`echo $CARGO_HOME` 应显示 `D:\cargo`      |
| 构建开头问 `Do you want to install the Android Studio command line tools?`          | `ANDROID_HOME` 未设或未生效，Tauri 找不到 SDK | 回答 `n`；按第 0-5 步设变量后**重开终端**                       |
| `SDK location not found` / `ANDROID_HOME is not set` 后构建中断                     | 同上                                  | 同上                                                |
| `keystore password was incorrect`                                              | key.properties 里的密码与实际不符            | 重新核对；store 与 key 密码若相同就都填一样                       |
| APK 装不上，提示"应用未安装"                                                              | 装过用别的密钥签的同包名版本                      | 先卸载旧版再装                                           |
| Release 里没有 APK                                                                | secret 未配置/为空                       | 补上 `ANDROID_KEYSTORE_BASE64` 后重新打 tag             |
| `publish` 报 403 / Resource not accessible                                      | 仓库权限是只读                             | 第 5 步 ② 改成 Read and write                         |
| CI 里 `android` job 失败在 setup-android                                           | SDK 版本名在 CI 上不存在                    | 把失败日志发我，我改 workflow                               |

---

## 关于磁盘（已替你处理好，无需操作）

**工具与缓存都在 D 盘：**

| 内容                  | 位置                       |
| ------------------- | ------------------------ |
| Git                 | `D:\git\Git`             |
| Node.js             | `D:\Node_js`             |
| npm 全局包（`npm i -g`） | `D:\npm-global`          |
| npm 缓存              | `D:\npm-cache`           |
| Rust 工具链 / cargo 缓存 | `D:\rustup` / `D:\cargo` |
| Gradle 缓存           | `D:\gradle`              |
| Android SDK / NDK   | `D:\Android\Sdk`         |

`~/.gradle`、`~/.cargo`、`~/.rustup` 在 C 盘只是指向 D 的目录联接。**不要手动删这些目录**，删了会连带删掉 D 盘的真实数据。`CARGO_HOME` 已设为用户级环境变量 `D:\cargo`，`ANDROID_HOME` / `ANDROID_SDK_ROOT` / `NDK_HOME` 已指向 `D:\Android\Sdk`，新开终端自动生效。

**唯一在 C 盘的是 VS Build Tools（约 3.9 GB）**，这是安装器强制路径，且 Rust 构建必需，无法搬走也无法删除。
