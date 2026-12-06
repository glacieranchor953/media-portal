# 烬夜守望 · Ashen Vigil

## 项目简介（一句话）
暗黑中世纪修道院题材的第一人称2.5D生存肉鸽浏览器Demo。

2026-12-05：当前为 KNIGHT-001 主动近战与英雄技能试玩，在回退后的2.5D版本上改进命中节奏、受击反馈，并加入开局可用的三个骑士技能。

## 快速开始
在线试玩：[media-portal-lake.vercel.app](https://media-portal-lake.vercel.app)。Vercel已关联GitHub仓库：推送或合并到`main`自动更新正式站点，其他分支和PR生成预览版本；仅在本地保存文件不会触发部署。

用桌面Edge或Chrome打开[试玩入口](outputs/ashen-vigil.html)，无需安装依赖、服务器或联网。已经打开的预览页面需要刷新。
WASD移动、鼠标或左右方向键转向、点击左键或J出剑、Shift奔跑、E镶嵌、Esc暂停。按住攻击不会自动连砍；收势末尾可提前点击衔接下一剑。

| 技能 | 操作 | 实际效果 | 冷却 |
| --- | --- | --- | --- |
| 裂地重斩 | Q | 0.44秒蓄势后，前方7.2米、半宽1.1米的剑路造成3倍当前剑伤，击退并造成0.75秒硬直；金色地裂、剑刃蓄光、爆发音效 | 6.5秒 |
| 雷霆震荡 | R | 0.32秒蓄势后，对半径5.5米内目标造成2倍当前剑伤，击退并眩晕1.7秒；蓝色电环和雷柱 | 10秒 |
| 骑士突进 | 空格，配合WASD指定方向 | 0.18秒移动4.2米，期间免受接触伤害；无方向输入时向前，撞墙停止，速度线与收剑动作 | 3秒 |

Q/R在出剑动作结束后可用，突进可取消当前出剑；技能不消耗宝石。技能判定受墙体阻挡，蓄势期间可继续鼠标瞄准。暂停会冻结技能和冷却。

## 功能列表
- 原来的Canvas 2D射线投射地牢、二维怪物和武器表现。
- 怪潮、经验升级、火冰雷宝石、三个镶嵌槽、五分钟生存与重开。
- 保留死亡行动、灼烧快照、怪物上限、计时和攻速动画修复。
- 普通攻击分为蓄势、快速斩击、收势，在动画接触时结算一次伤害；命中停顿、火星、硬直、击退、命中标记、倒地消散与分层音效。
- Q重斩、R震荡、空格突进，以及技能冷却条、施法提示和不同颜色的效果。

## 配置说明
当前2.5D可编辑源文件为outputs/ashen-vigil-2d.html，修改后运行默认build同步试玩入口。SWORD、HERO_SKILLS、COMBAT_EFFECTS定义攻击、技能与表现参数。src/中的模块属于保留的3D试验。开发预览可用PREVIEW_HOST和PREVIEW_PORT，见[配置](docs/CONFIGURATION.md)。

Vercel部署使用根目录`vercel.json`：运行现有构建、发布`outputs`，网站首页映射到当前试玩。部署不需要环境变量，也不安装仅供测试和3D试验使用的依赖，步骤见[SETUP](docs/SETUP.md)。

## 项目结构
- outputs/ashen-vigil.html：当前默认试玩。
- outputs/ashen-vigil-2d.html：当前2.5D源文件；默认build后与入口字节一致，不再是未改动的回退快照。
- outputs/ashen-vigil-3d.html：单独保留的3D试验备份。
- scripts/build.mjs：将当前2D源文件复制到默认入口；scripts/build-3d.mjs：仅生成3D备份。
- tests/outputs、tests/helpers、work/verify-game.cjs：默认试玩检查。
- tests/browser/knight.test.mjs：当前2.5D真实浏览器验证；src、tests/core、tests/services、tests/utils及其他browser检查属于保留的3D试验。
- docs：需求、设计、测试、变更记录和版本规划。
- vercel.json：静态部署的构建、输出目录与首页路由；.vercel/保存本机关联信息并忽略提交。

## 安装与开发
代码仓库：[glacieranchor953/media-portal](https://github.com/glacieranchor953/media-portal)。从其他电脑获取项目的步骤见[SETUP](docs/SETUP.md)。

直接试玩不需要安装。已有Node时可运行node scripts/build.mjs构建默认入口，node scripts/preview.mjs启动本机预览。
浏览器验证和3D试验使用已有锁定依赖：pnpm install --frozen-lockfile；未引入新依赖。详情见[SETUP](docs/SETUP.md)。

## 测试
node --test tests/outputs/*.test.cjs或pnpm test运行42项默认试玩回归；node work/verify-game.cjs运行玩法冒烟；pnpm test:browser在本机Edge验证当前试玩的键鼠、音频启动、战斗、三个技能、暂停、成长与重开。
3D试验检查使用pnpm test:3d、pnpm test:browser:3d、pnpm test:render:3d；它们不作为默认试玩验收依据。

本轮42项规则检查、玩法冒烟与真实浏览器流程均通过，1440×900和1280×720截图已检查。声音听感、鼠标手感和完整五分钟连续试玩仍需用户实际评价，见[TESTING](docs/TESTING.md)。

## 变更日志
见[CHANGELOG](CHANGELOG.md)与[本轮变更](docs/change_records/2026-12-05_04.md)。没有正式发布标签。
