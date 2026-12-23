# 在 Windows 上本地打开 Flaia 的 `/studio` 后台

> 适用对象：Windows 10/11，没碰过 Node，但会用 PowerShell 复制命令。
> 本说明基于当前仓库实测：Node `v22.23.4`、Next.js `16.5.1`、`npm ci` 成功、`npm run dev` 实际监听 **3000**、`/studio` 返回 200。
> 不需要 WSL、Docker 或 Linux。
> 说明：仓库行为（端口、`/studio`、环境变量加载）已在 Linux + Node 22 实测；本环境没有 Windows 机器，下面的 PowerShell 命令按 Windows 标准语法整理。

## 先看结论

| 问题 | 结论 |
| --- | --- |
| 实际端口 | **3000**（`npm run dev` 默认端口，仓库没有写死 3100） |
| Studio 完整地址 | **`http://localhost:3000/studio`** |
| 必须装 Node 吗 | **要看到这个 `/studio`，必须装 Node**；没有可靠的免 Node 替代 |
| 必须装 Git 吗 | 用 Git 克隆需要；不想装 Git 可以用 GitHub ZIP 下载 |
| 需要 WSL 吗 | **不需要** |
| 需要 Sanity 读 token 吗 | **打开 Studio 不需要**；只有用 Presentation 实时预览/Draft Mode 才需要，可以留空 |
| 登录账号 | **Sanity 账号**，并且要被邀请进项目 `r6l7lo43`；不是网站前台账号 |

> 注意：不要直接克隆默认分支。当前 `main` 还是旧静态站，没有 `web/` 和 `/studio`。下面的命令已经固定使用
> `feat/vps-selfhost` 分支。

---

## 0. 准备

### 0.1 安装 Node.js 22 LTS

1. 打开 <https://nodejs.org/>。
2. 下载 **LTS 22.x** 的 **Windows Installer (.msi)**（64-bit）。
3. 双击安装，一路默认；确认勾选 **Add to PATH**。
4. 安装完成后，**关闭并重新打开 PowerShell**（很重要，否则找不到新命令）。

确认成功，在 PowerShell 里逐条执行：

```powershell
node -v
npm -v
```

成功标准：

- `node -v` 显示 `v22.x.x`（本说明实测 `v22.23.4`）。
- `npm -v` 显示 `10.x` 左右。
- Next.js 16 最低要求 Node **20.9.0**；**Node 18 不行**。如果已经装了 Node 24，理论上也可以用，但本说明按 22 LTS 实测。

### 0.2 安装 Git for Windows

1. 打开 <https://git-scm.com/download/win>。
2. 下载 64-bit Git for Windows Setup，双击安装，一路默认即可。
3. 安装完成后重新打开 PowerShell。

确认成功：

```powershell
git --version
```

成功标准：显示 `git version 2.x.x.windows.x`。

> 不想装 Git 也可以，直接看下面「方式 B：下载 ZIP」。

### 0.3 选一个不放 OneDrive 的目录

建议把项目放在：

```text
C:\dev\falaiya
```

不要放在桌面、OneDrive、坚果云等自动同步目录里，否则 `npm ci` 容易出现文件被占用/权限错误。

---

## 1. 克隆仓库

### 方式 A：用 Git 克隆（推荐）

在 PowerShell 里执行：

```powershell
cd C:\dev
git clone --depth 1 --branch feat/vps-selfhost --single-branch https://github.com/taobes/falaiya.git falaiya
```

确认成功：

```powershell
cd falaiya
dir
```

成功标准：能看到 `web`、`deploy`、`VPS-SELFHOST-REPORT.md` 等文件和目录。

> 仓库是公开的，正常不需要 GitHub 登录。如果公司网络要求登录，按提示登录 GitHub 即可。

### 方式 B：不装 Git，下载 ZIP

1. 用浏览器打开：
   <https://github.com/taobes/falaiya/archive/refs/heads/feat/vps-selfhost.zip>
2. 解压到 `C:\dev`。
3. 解压后的文件夹通常叫 `falaiya-feat-vps-selfhost`。
4. 在 PowerShell 进入它：

```powershell
cd C:\dev\falaiya-feat-vps-selfhost
dir
```

成功标准：同样能看到 `web` 目录。

---

## 2. 进入 `web` 目录

不管用哪种方式下载，应用主体都在 `web` 子目录。执行：

```powershell
cd web
dir package.json
```

成功标准：

- PowerShell 提示符路径以 `\web` 结尾。
- `dir package.json` 能列出这个文件，不报错。

> 后面所有 `npm` 命令都必须在这个 `web` 目录里执行。如果关掉了 PowerShell，重新打开后要先
> `cd C:\dev\falaiya\web`。

---

## 3. 安装依赖

```powershell
npm ci
```

成功标准：

- 最后出现类似 `added 1069 packages` 的字样；
- 没有 `npm ERR!`；
- 当前目录下出现 `node_modules` 文件夹。

首次需要下载约 1000 个包，会久一点，属于正常。

如果报 PowerShell 脚本被禁止：

```text
npm.ps1 cannot be loaded because running scripts is disabled on this system
```

执行下面这条，输入 `Y` 确认，然后**重新打开 PowerShell**再试：

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

---

## 4. 创建 `.env.local`

在 `C:\dev\falaiya\web` 目录下，直接复制整段到 PowerShell 执行：

```powershell
@'
NEXT_PUBLIC_SANITY_PROJECT_ID=r6l7lo43
NEXT_PUBLIC_SANITY_DATASET=production
SANITY_PROJECT_ID=r6l7lo43
SANITY_DATASET=production
SANITY_API_VERSION=2026-12-17
NEXT_PUBLIC_SITE_URL=http://localhost:3000
'@ | Set-Content -Encoding ascii .env.local
```

确认文件已生成：

```powershell
Get-Content .env.local
```

成功标准：屏幕逐行显示上面 6 行，值没有引号、没有多余空格。

### 4.1 每个变量是干什么的

| 变量 | 值 | 是否必需 | 说明 |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | `r6l7lo43` | **是** | 浏览器里的 Studio 用它找项目 |
| `NEXT_PUBLIC_SANITY_DATASET` | `production` | **是** | Studio 读取/编辑的 dataset |
| `SANITY_PROJECT_ID` | `r6l7lo43` | 是（站点页面用） | 服务端查询 Sanity 用 |
| `SANITY_DATASET` | `production` | 是（站点页面用） | 服务端 dataset |
| `SANITY_API_VERSION` | `2026-12-17` | 否 | 不写时代码默认也是这个日期 |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | 否（建议写） | Studio 的 Presentation 预览默认打开这个地址 |

### 4.2 读 token 和 preview token 要不要？

**打开 `/studio`、登录、查看和编辑内容，不需要读 token。** 当前 `production` dataset 可以匿名读取，上面的最小配置已经实测能打开 Studio 和首页。

只有下面两种情况才需要：

1. **Presentation 实时预览 / Draft Mode**
   - 需要 `SANITY_READ_TOKEN`。
   - 获取位置：<https://www.sanity.io/manage/project/r6l7lo43> → **API** → **Tokens** → **Add API token** → 权限选 **Viewer**（只读）→ 创建后复制一次。
   - 加到 `.env.local`：
     ```text
     SANITY_READ_TOKEN=粘贴你的只读token
     ```
   - 不填时，打开 `/api/draft` 会返回 `503 Preview is not configured`，这是预期行为，不影响 Studio 编辑。

2. **手动预览链接**
   - `SANITY_PREVIEW_SECRET` 不是从 Sanity 拿的，而是你自己设的一串随机字符（例如密码管理器生成 32 位）。
   - 只在你想用 `http://localhost:3000/api/draft?secret=你的口令&redirect=/` 这种手动预览链接时才需要。
   - 不填不影响 Studio。

`SANITY_WEBHOOK_SECRET` 只用于 Sanity 内容变更后通知 `/api/revalidate`，本地看后台不需要。

> `.env.local` 已被 `.gitignore` 忽略，不会提交。不要把 token 发到聊天或截图里。

---

## 5. 启动本地站点

先确认还在 `web` 目录：

```powershell
dir package.json
npm run dev
```

成功时会看到类似输出：

```text
▲ Next.js 16.5.1 (Turbopack)
- Local:         http://localhost:3000
- Network:       http://192.168.x.x:3000
- Environments:  .env.local
✓ Ready in ...
```

关键确认：

- `Local:` 是 **`http://localhost:3000`**；
- `Environments:` 出现 **`.env.local`**；
- 没有红色 `Error`。

> 看到 `The "middleware" file convention is deprecated` 可以忽略，这是 Next.js 16 的提示，不影响运行，也不要执行它建议的自动迁移命令。

### 5.1 如果 3000 被占用

如果出现 `EADDRINUSE`、`Port 3000 is in use` 或一直启动不了，最简单的办法是换端口：

```powershell
npm run dev -- -p 3001
```

然后 Studio 地址变成：

```text
http://localhost:3001/studio
```

同时把 `.env.local` 里的这一行改成 3001，保存后重启：

```text
NEXT_PUBLIC_SITE_URL=http://localhost:3001
```

> 之前项目验收时用过 3100，那是测试时手动加了 `-p 3100`，不是默认端口。你本地默认就是 3000。

---

## 6. 打开 Studio 并登录

保持 `npm run dev` 的 PowerShell 窗口不要关。新开一个 PowerShell 或直接浏览器打开：

```text
http://localhost:3000/studio
```

也可以用命令打开默认浏览器：

```powershell
Start-Process "http://localhost:3000/studio"
```

### 6.1 会先看到什么

1. 页面标题是 **Flaia Content Studio**；
2. 首次加载会短暂显示 `Loading Studio…`，等几秒；
3. 如果还没登录，会出现 Sanity 登录页，通常提供 **Google / GitHub / 邮箱** 登录方式；
4. 登录成功且账号有项目权限后，进入 Studio。

### 6.2 用哪个账号

- 用的是 **Sanity 账号**，不是网站前台账号。
- 这个账号必须已经被邀请进项目 **`r6l7lo43`**。
- 角色建议：
  - **Editor**：可以查看和编辑内容；
  - **Administrator**：还能管理成员和项目设置；
  - 只读成员可以看，但不能保存。

### 6.3 没有 Sanity 账号怎么办

1. 打开 <https://www.sanity.io/login>，用 Google/GitHub/邮箱注册或登录；
2. 把注册邮箱发给团队管理员；
3. 让管理员打开 <https://www.sanity.io/manage/project/r6l7lo43> → **Members** → **Invite member**，邀请这个邮箱；
4. 接受邮件邀请后，再回到 `http://localhost:3000/studio` 登录。

没有邀请时，即使登录成功，也可能看到 `Project not found`、`You don't have access` 或空白内容列表。

### 6.4 登录后第一眼

左侧工具栏一般有：

- **Content**
- **Presentation**
- **Vision**

默认在 **Content**，内容列表从上到下大致是：

- **Site settings / 站点设置**
- **Page / 页面**
- **Product family / 产品事实母体**
- **Product / 产品详情文本**
- **Product category / 产品分类页**
- **Blog post / 资讯**
- **Blog category / 资讯分类**

点 **Page / 页面** 会看到现有页面列表；点任意一条，右侧会打开编辑表单，通常分为 **Content / SEO / Workflow** 几个分组。这样就已经成功进后台了。

> 如果点 **Presentation** 提示预览未配置，是因为没有填 `SANITY_READ_TOKEN`，不影响 Content 里的查看和编辑。

---

## 7. 关闭

在运行 `npm run dev` 的 PowerShell 窗口按：

```text
Ctrl + C
```

看到提示后输入 `Y` 或再按一次 `Ctrl + C` 即可。Studio 页面随之打不开是正常的，下次重新 `npm run dev` 即可。

---

## 8. 常见失败与判断

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `node : 无法将“node”项识别为 cmdlet...` | Node 没装或没进 PATH | 重装 Node 22 LTS，勾选 Add to PATH，重新打开 PowerShell |
| `You are using Node.js 18...` 或构建报 Node 版本 | Node 太旧 | 卸载旧 Node，安装 22 LTS；`node -v` 必须 ≥20.9 |
| `npm : 无法加载文件 ... npm.ps1` | PowerShell 禁止脚本 | `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`，重开 PowerShell |
| `npm ci` 报 `ENOENT ... package-lock.json` | 不在 `web` 目录 | `cd C:\dev\falaiya\web`，确认 `dir package.json` 有文件 |
| `npm ci` 报网络超时/`ETIMEDOUT` | npm 网络问题 | 换镜像重试：`npm ci --registry=https://registry.npmmirror.com` |
| `npm ci` 报 `EPERM`/`EBUSY`/文件被占用 | 杀毒软件、编辑器或 OneDrive 锁文件 | 关掉占用程序；`Remove-Item -Recurse -Force node_modules` 后重试；项目移到 `C:\dev` |
| `EADDRINUSE` / `Port 3000 is in use` | 3000 被别的程序占用 | `npm run dev -- -p 3001`，访问 `http://localhost:3001/studio`，并同步改 `NEXT_PUBLIC_SITE_URL` |
| 终端没有 `Environments: .env.local` | 文件位置/文件名不对 | 确认文件在 `falaiya\web\.env.local`；不是 `.env.local.txt`；改完重启 dev |
| `/studio` 显示 `placeholder` 或项目错误 | 环境变量没读到 | 检查变量名大小写、等号两边不要空格；重启 `npm run dev` |
| 登录后 `Project not found` / `You don't have access` | 账号没被邀请进项目 | 让管理员在 Sanity Members 里邀请；换正确账号或开无痕窗口 |
| 页面一直 `Loading Studio…` | 首次编译/网络慢 | 等 10–30 秒；`Ctrl + F5` 强制刷新；检查能否访问 `*.sanity.io` |
| 登录弹窗没反应 | 浏览器拦截弹窗 | 允许 localhost 弹窗，或换 Chrome/Edge 无痕窗口 |
| `Preview is not configured` | 没配读 token/preview secret | 不影响 Studio 编辑；需要预览再按 4.2 配 `SANITY_READ_TOKEN` |
| 浏览器提示证书/HTTPS 错误 | 用了 `https://localhost` | 必须用 `http://localhost:3000/studio` |

---

## 9. 不装 Node 能不能看？

**结论：要看到这个 `/studio` 的完整后台，当前必须装 Node；没有可靠的免 Node 替代。**

实测和仓库情况：

- `https://www.flaiafood.com/studio` 在本环境打不开（TLS/连接失败），不能作为线上入口；
- `sanity.cli.ts` 没有配置 `studioHost`，仓库也没有已部署的托管 Studio 地址；
- `/studio` 是嵌在 Next.js 应用里的 `next-sanity` Studio，必须由 Next 进程提供页面和静态资源，所以离不开 Node；
- 唯一不装 Node 能打开的是 Sanity 项目管理页：
  <https://www.sanity.io/manage/project/r6l7lo43>
  但它显示的是项目设置、成员、Dataset、API Token、用量等，**不是**这个带 Page/Product/Blog 表单的内容编辑 Studio，不能替代。

如果以后团队用 `sanity deploy` 部署了托管 Studio，才会有一个 `https://<studioHost>.sanity.studio` 之类的免本地 Node 地址；当前仓库没有配置，不能假设可用。

---

## 10. 最短命令清单（熟练后可直接用）

```powershell
cd C:\dev
git clone --depth 1 --branch feat/vps-selfhost --single-branch https://github.com/taobes/falaiya.git falaiya
cd falaiya\web
npm ci
@'
NEXT_PUBLIC_SANITY_PROJECT_ID=r6l7lo43
NEXT_PUBLIC_SANITY_DATASET=production
SANITY_PROJECT_ID=r6l7lo43
SANITY_DATASET=production
SANITY_API_VERSION=2026-12-17
NEXT_PUBLIC_SITE_URL=http://localhost:3000
'@ | Set-Content -Encoding ascii .env.local
npm run dev
```

然后打开：

```text
http://localhost:3000/studio
```
