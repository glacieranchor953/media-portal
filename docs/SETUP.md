# 运行与环境

## 获取项目

GitHub公开仓库：[glacieranchor953/media-portal](https://github.com/glacieranchor953/media-portal)，主分支为`main`。

```powershell
git clone https://github.com/glacieranchor953/media-portal.git
cd media-portal
```

本机工作目录为`D:\yl`。仓库包含源码、文档、测试、试玩文件及验证记录；`node_modules`、`.env.local`和浏览器个人资料按`.gitignore`排除。直接试玩无需安装依赖，开发与验证步骤见下文。

## 部署到Vercel

正式地址：[media-portal-lake.vercel.app](https://media-portal-lake.vercel.app)。Vercel项目为`zhang133519-3958/media-portal`，2026-12-06由CLI发布生产版本，部署ID为`dpl_7zvZgrCZ6sqm2GgmxTRjxqNgsYzR`。首页与`/ashen-vigil.html`均已通过匿名访问及文件校验，线上Edge操作检查通过。

当前GitHub自动部署尚未关联：执行`vercel git connect`时，平台要求先在Vercel账号的Login Connections中绑定GitHub账号`glacieranchor953`。完成绑定后再次关联仓库；在此之前，更新代码需主动执行`vercel --prod`发布，单独推送GitHub不会更新站点。

在Vercel中导入`glacieranchor953/media-portal`，项目根目录选择仓库根目录，生产分支选择`main`。根目录`vercel.json`已声明静态项目、`node scripts/build.mjs`构建、`outputs`输出目录和首页路由；无需环境变量，也无需安装项目依赖。

使用官方Vercel CLI时，在项目目录执行`vercel login`完成账号授权，再执行`vercel link`关联项目、`vercel git connect`关联GitHub仓库、`vercel --prod`发布生产版本。本次使用的独立工具版本为68.6.0，不加入项目依赖；本机关联信息保存在忽略提交的`.vercel/`。

发布后检查生产域名首页与`/ashen-vigil.html`均能打开当前游戏，再验证开始游戏、攻击和技能。GitHub集成完成后，推送`main`触发生产部署，其他分支用于预览。详细构建参数见[配置说明](CONFIGURATION.md)。

## 当前运行：KNIGHT-001（2026-12-05）

项目现位于`D:\yl`。直接用Edge或Chrome打开`outputs/ashen-vigil.html`即可离线试玩；当前使用Canvas 2D，不需要WebGL或下载依赖。点击开始激活音频和鼠标，点击左键或J出剑、Q/R技能、空格突进；鼠标锁定失败可用左右方向键转向。

开发时修改`outputs/ashen-vigil-2d.html`，执行`node scripts/build.mjs`生成入口；`node scripts/preview.mjs`启动本机预览。已打开旧页面时刷新即可。默认构建不加载第三方包。

规则与冒烟分别执行`pnpm test`及`node work/verify-game.cjs`。真实浏览器验证执行`pnpm test:browser`，需要现有锁定依赖及已安装Edge：`pnpm install --frozen-lockfile`。本轮未新增包、改变依赖版本或执行外部安装脚本。原`test:browser:3d`继续只验证保留的3D试验。

已在本机Edge完成当前2.5D真实输入/渲染/音频启动和核心流程检查，证据见[TESTING](TESTING.md)。后文旧目录、空格攻击和历史工具阻断均不作为当前操作说明。

## 以下为历史运行记录

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。

默认试玩与默认构建只需要原生HTML/Node，不加载Babylon.js。package.json中依赖保留给3D试验；默认构建命令pnpm build，3D构建命令pnpm build:3d。


## 当前3D试玩与开发（2026-12-05）

玩家：用桌面Edge/Chrome打开outputs/ashen-vigil.html，无需安装或联网。运行需要WebGL 2及浏览器图形加速。已在Edge 158.0.4370.61上进行独立无界面浏览器验证。

开发：Node >=20，pnpm install --frozen-lockfile；pnpm build生成单文件。pnpm test检查规则；pnpm test:browser使用本机Edge验证真实流程；pnpm test:render运行渲染压力场景。开发预览pnpm preview，仅监听本机。

依赖锁定：@babylonjs/core 8.26.0（Apache-2.0，核心3D引擎）、esbuild 0.25.12（MIT，构建）、playwright 1.56.1（Apache-2.0，仅测试），由pnpm-lock.yaml锁定。引擎采用官方维护项目；本轮没有采用新的外部模板、执行外部安装脚本或复制参考游戏代码。试玩包约5.4 MiB；源代码依赖不随试玩包另行下载。引擎许可随outputs/BABYLON-LICENSE.txt保留。

## 以下为旧2D版本的环境记录，历史限制不代表当前测试结果


日期：2026-12-05。

## 游戏运行

直接用桌面 Edge / Chrome 打开 `outputs/ashen-vigil.html`。游戏使用原生 Canvas 2D、requestAnimationFrame、Pointer Lock 和 Web Audio；没有依赖下载、安装步骤、服务端口或域名配置。当前未建立浏览器最低版本矩阵，移动端也未验收。

首次点击开始提供音频及鼠标锁定所需的用户操作。锁定失败时尝试点击画面，或用方向键转向、空格攻击。失焦会暂停；没有声音时检查浏览器站点声音权限和系统输出设备。

## 逻辑检查环境

已有冒烟检查及新增独立回归仅依赖Node.js内置fs、path、vm、assert和test。2026-12-05本地执行环境Node.js 24.22.3，执行成功；这不是最低版本承诺。没有新增安装依赖。

```powershell
node .\work\verify-game.cjs
node --test .\tests\outputs\ashen-vigil.test.cjs
```

两套脚本均基于自身所在目录解析游戏文件，已在单独临时目录副本中验证通过。`work/game-check.js`是旧代码快照，不应作为测试目标。`work/validation/ashen-vigil-before.html`仅保存FIX-001修复前证据，不是当前入口。

## 试玩验证限制

2026-12-05已尝试打开本机Edge进行试玩，但浏览器自动操作因无法核验当前页面地址是否允许访问，被安全检查中止；中止后没有继续浏览器操作。本轮没有获得真实画面、声音、鼠标手感或完整用户路径的通过证据，不能用VM结果代替。

## 依赖与资源

当前无 package.json、锁文件、第三方库、字体网络请求或外部资源包。不要运行无关的 npm install。未来如引入引擎或工具链，先检查可复用实现，最多比较三项候选，评估维护、License、体积与性能，确认路线后再更新安装步骤并提交锁文件。

## 故障记录

启动或测试失败时记录入口路径、浏览器/Node 版本、操作、预期、实际和错误信息；不要记录密钥。当前没有统一日志文件与业务错误层，属于后续工程治理项。
