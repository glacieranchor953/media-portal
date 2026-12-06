# 配置说明

## Vercel部署配置（2026-12-06）

根目录`vercel.json`是静态部署配置的来源，不需要新增环境变量：

| 配置 | 值与原因 |
| --- | --- |
| framework | null；按普通静态项目部署 |
| installCommand | 空字符串；默认2.5D构建只使用Node内置模块，跳过依赖安装 |
| buildCommand | node scripts/build.mjs；复用既有构建，同步当前试玩入口 |
| outputDirectory | outputs；仅将试玩产物作为静态网站发布 |
| rewrites | /映射到/ashen-vigil.html，让域名首页直接打开游戏 |

本机`.vercel/`保存Vercel项目与账号范围的关联信息，已加入`.gitignore`。开发预览的`PREVIEW_HOST`与`PREVIEW_PORT`仅用于本机，部署无需填写。

Vercel项目`zhang133519-3958/media-portal`已关联GitHub仓库`glacieranchor953/media-portal`。Git自动部署采用以下规则：

| 设置 | 当前值与行为 |
| --- | --- |
| Production Branch | main；该分支推送及合并触发生产部署 |
| 其他分支与PR | 自动生成Preview部署，供合并前检查 |
| 正式域名 | media-portal-lake.vercel.app；生产部署成功后自动更新 |
| Ignore Command | 未设置；不通过额外命令跳过构建 |
| 构建与产物 | 沿用vercel.json，仓库根目录构建并发布outputs |

GitHub登录连接和官方Vercel GitHub App的仓库权限由平台管理，不在仓库中保存Token。无需添加GitHub Actions工作流或部署密钥；本地修改需提交并推送到GitHub才会触发部署。

## 当前配置：KNIGHT-001（2026-12-05）

当前2.5D玩法参数在`outputs/ashen-vigil-2d.html`的命名常量中，`node scripts/build.mjs`复制到默认试玩入口；不要只修改生成入口。后文3D与旧参数属于历史，冲突时以本节和当前源文件为准。本轮没有新增环境变量或依赖。

| 配置 | 当前值与含义 |
| --- | --- |
| BASE_ATTACK_DURATION | 0.52秒；实际动画时长=min(0.52,player.rate)，初始攻击间隔仍0.68秒 |
| SWORD | windup=0.30、contact=0.48、release=0.62，均为动画比例；半夹角0.82弧度；输入缓冲0.22秒；击退初速4.8；硬直0.28秒；普通/暴击停顿0.065/0.09秒 |
| HERO_SKILLS.cleave | Q；冷却6.5秒，蓄势0.44秒，总动作0.86秒，距离7.2米、半宽1.1米，3倍剑伤、硬直0.75秒、击退初速9 |
| HERO_SKILLS.storm | R；冷却10秒，蓄势0.32秒，总动作0.72秒，半径5.5米，2倍剑伤、眩晕/硬直1.7秒、击退初速11 |
| HERO_SKILLS.dash | 空格；冷却3秒，0.18秒移动4.2米，期间免接触伤害；WASD指定方向，否则向前 |
| COMBAT_EFFECTS | 粒子上限384；受击形变0.26秒、命中标记0.22秒、倒地消散0.65秒；碰撞子步最长0.1米、击退指数衰减系数13 |
| 技能命中停顿 | Q命中0.1秒，R命中0.08秒；空放仍播放技能自身效果，未命中不产生命中标记或停顿 |
| 键位变化 | 点击左键或J出剑；空格改为突进；Q/R主动技能；按住攻击不重复。E镶嵌、Shift奔跑、Esc暂停 |

三技能开局就绪，不消耗宝石；Q/R不叠加宝石附伤，按释放时的剑伤缩放。暂停及命中短停不推进动作冷却；生存时钟继续沿用固定步长及停顿计时规则。

地图、基础生命/伤害/成长、火冰雷规则及怪物上限未改变。开发预览仍只允许PREVIEW_HOST=127.0.0.1，PREVIEW_PORT默认4173，范围1024..65535，示例见[.env.example](../.env.example)。

## 以下为历史配置记录

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。

当前玩法配置内嵌HTML；src/config.mjs属于3D试验。localhost预览的PREVIEW_HOST/PREVIEW_PORT仍有效。


## 当前3D配置（2026-12-05）

玩法和地图配置集中在src/config.mjs：300秒、1/60秒固定步长、0.25秒最大补算、100活敌上限、26×42大厅、三枚宝石槽。鼠标灵敏度0.0022、最大俯仰1.15弧度、设备像素比上限1.5、1024阴影图、HUD每0.1秒更新。灯光和材质美术参数位于render目录对应模块。

试玩HTML无需环境变量。开发预览读取PREVIEW_HOST（仅允许127.0.0.1）、PREVIEW_PORT（默认4173，允许1024..65535）；样例见../.env.example，.env.local已忽略。Node不会自动加载.env.local，可使用node --env-file=.env.local scripts/preview.mjs。无远程域名、密钥或上传。

## 下面的内嵌参数说明仅适用于旧2D版


日期：2026-12-05。当前配置全部写在 `outputs/ashen-vigil.html` 的常量或函数表达式里；没有外部配置入口或环境变量。以下是实现基线，不是承诺永不调整的平衡参数。

| 配置 | 当前值/规则 | 位置 |
| --- | --- | --- |
| 地图边长 / 视角 | SIZE=40；FOV=π/2.8 | 顶层常量 |
| Canvas 宽度 | min(窗口宽度, 1440)，高度保持窗口比例 | resize |
| 初始角色 | hp/max=100，伤害30，速度3.3，间隔0.68秒，范围2.7 | init |
| 初始成长 | 等级1，升级需12经验，后续阈值 ceil(原值×1.32) | init / levelUp |
| 单局终点 / 波次 | RUN_DURATION=300秒有效游玩时间；每45秒递增波次，暂停除外，命中停顿计时 | advanceRunTime / update |
| 生成 | 初始7只；距离10..17地图单位，最多40次尝试 | init / spawn |
| 生成频率 | max(0.32, 1.6-t×0.004)秒；每次1+floor(wave/3)只 | update |
| 数量限制 | ENEMY_LIMIT=100，逐只创建前检查，批次内也不超限 | spawn |
| 精英 | t>45 后每次生成有10%机会选择精英 | spawn |
| 击杀掉落 | 普通3经验、精英8经验；宝石16%或精英必掉；回血道具7% | damage |
| 拾取 | 距离<3.2开始吸附；<0.65拾取；回血20 | update |
| 基础挥砍 | 半夹角0.95弧度，15%概率1.8倍暴击；BASE_ATTACK_DURATION=0.36秒，实际动画=min(基准时长,当前攻击间隔) | swing / weapon |
| 火焰 | 每枚命中追加6伤害；FIRE_DURATION=3秒，FIRE_TICK_INTERVAL=1秒，FIRE_TICK_DAMAGE=8×命中时火焰数；卸下不改变该次灼烧 | applyBurn / updateBurn |
| 冰霜 | 速度乘0.55，持续3×冰霜宝石数秒 | swing / update |
| 雷电 | 每枚最多命中附近两只其他活敌，各14伤害，邻近半径<3 | swing |
| 命中停顿 / dt | 停顿0.045秒且仍计入局内时长；FIXED_STEP=1/60秒，MAX_FRAME_DELTA=0.25秒 | stepSimulation / frame |
| 时间容差 | TIME_EPSILON=1e-9，用于浮点时间边界，防止整秒遗漏或额外灼烧 | 时钟 / updateBurn |
| 输入 | 鼠标灵敏度0.0025；左右方向键转速2弧度/秒；左Shift速度×1.45 | 输入事件 / update |

精英和普通怪的生命、移动、接触伤害以及升级数值继续以源代码为准；更改平衡值时，需同步关联 PRD 验收和测试，避免维护两套权威值。

火焰首次点燃在1秒后结算，完整3秒共结算3次；重复命中刷新持续时间并更新伤害快照，保留原结算节奏。单帧超过0.25秒的严重卡顿舍弃超出的时间，避免恢复时突发大量行动；普通10/30/60/144 FPS的计时已有回归检查。该上限是代码中的数值常量，不是环境配置项。

后续配置提取要求：先区分玩法参数与部署环境参数；集中命名常量并验证外部输入；只有实际引入环境配置时才添加 `.env.example`、忽略 `.env.local`，同步 README 与本文件。当前没有环境变量，因此未创建空的环境文件。
