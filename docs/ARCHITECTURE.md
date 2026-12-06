# 技术架构

## 当前实现：KNIGHT-001（2026-12-05）

当前仍为原生Canvas 2D单文件试玩，源文件`outputs/ashen-vigil-2d.html`经默认build复制为入口；本轮没有更换引擎、接入资源库或迁移保留的3D源码。复用既有射线投射、碰撞、伤害、掉落、宝石和会话时钟，以专责函数连接攻击阶段、技能规则与表现。

```mermaid
flowchart LR
  Input[点击 / J / Q / R / 空格] --> Command[queueSwing / castSkill]
  Command --> State[player.combat / player.skills]
  Fixed[固定时间片 update] --> Combat[updateCombat]
  Combat --> Sword[updateSword 接触时判定]
  Combat --> Hero[updateHero 蓄势与突进]
  Sword --> Damage[既有 damage / 元素]
  Hero --> Damage
  Hero --> Collision[moveSafely → 既有 move]
  Damage --> Enemy[硬直 / 眩晕 / 击退 / 掉落]
  State --> View[剑姿 / 世界特效 / HUD]
```

根因修复在攻击生命周期：原swing同时启动动画和结算伤害，画面尚未接触就已扣血；现在swing只接受动作，updateSword到接触比例时结算一次。技能同样以windup/resolved管理释放，不由绘制函数触发伤害。鼠标瞄准在接触/释放时确定；表现只读规则状态。

新增状态均归当前player拥有，init统一重建；没有新增全局可变战斗状态。碰撞复用move并对子步划分；普通攻击与技能共享伤害、击退和粒子逻辑，避免复制击杀/掉落规则。单次多目标命中只播放一次主要撞击音。仍存在原单文件共享状态与内联面板的耦合，本轮未进行无关分层重构。

42项规则检查、既有冒烟及真实Edge键鼠/渲染/音频激活与核心流程通过；已检查1440×900和1280×720画面。详见[本轮记录](change_records/2026-12-05_04.md)及[测试](TESTING.md)。后文均为较早版本的架构历史。

## 以下为历史架构记录

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。


## 当前架构：3D-001（2026-12-05）

源码按职责拆分，esbuild将Babylon.js和源码打包进离线HTML。核心规则不依赖浏览器或引擎。入口持有会话；渲染读取状态、消费事件，不改变战斗状态。旧2D文件用于对照及旧回归。

```mermaid
flowchart LR
  Main[main 组装] --> Session[services/session 固定时间步]
  Session --> Core[core 战斗 / 成长 / 碰撞]
  Input[adapters/input 键鼠] --> Main
  Main --> UI[adapters/ui 面板]
  Main --> Render[adapters/render Babylon.js]
  Main --> Audio[adapters/audio]
  Core --> Config[config 数值与地图]
  Render --> Config
```

静态建筑按材质合批，敌人复用几何并实例化；一个方向光阴影、四个火光、离线生成材质与环境贴图。渲染资源按实体ID同步，重开销毁局内模型。效果火焰、冰环、雷电、受击火星和死亡倒地在表现层。

本轮材质问题根因：共用纹理对象使凹凸强度改变颜色强度；另将灰度高度误作为方向法线导致异常亮斑。现已分离纹理并生成规范切线空间法线。纹理创建、填充与上传一并完成，避免空纹理导致启动等待。

## 下面保留旧2.5D架构，供迁移对照


日期：2026-12-05。本文严格区分当前实现和待实施设计。

## 当前架构

单文件 HTML 同时承担页面样式、UI、输入、状态、规则、渲染和音效。浏览器原生 Canvas 2D 绘制射线投射墙体与二维精灵；Web Audio 动态合成音效。没有 WebGL 引擎、服务端、数据库、第三方包或构建流程。

```mermaid
flowchart TD
  Input[键鼠 / 页面按钮 / 窗口事件] --> Logic[同一 script：状态与游戏规则]
  RAF[requestAnimationFrame] --> Frame[frame：时间步与命中停顿]
  Frame --> Step[stepSimulation：固定时间片 / 命中停顿]
  Step --> Clock[advanceRunTime：局内时钟]
  Step --> Update[update：生成 / 移动 / 战斗 / 拾取]
  Update --> Logic
  Logic --> DOM[HUD 与弹窗]
  Logic --> Audio[Web Audio]
  Frame --> Draw[draw / project / weapon]
  Logic --> Draw
  Draw --> Canvas[Canvas 2D]
```

- 初始化：脚本构造固定地图、纹理和三类精灵，执行 init 并注册逐帧循环；开始按钮再次初始化并进入 play。
- 模式：intro、play、pause、end。只有 play 推进 update；show 将模式设为 pause，finish 在调用 show 后重设 end。
- 逐帧：frame 累计经过时间，每1/60秒调用stepSimulation；单帧最多补算0.25秒以限制卡顿恢复工作量。首次开始/恢复只建立基准，暂停不积累时间。
- 时钟：命中停顿期间仅advanceRunTime，剩余时间才进入update，避免停顿吞掉局内时长。有效游玩时间达到300秒立即结算。
- 战斗：swing 遍历敌人做距离、夹角、视线判断；damage 处理扣血、击杀计数、掉落和反馈。
- 怪潮：spawn 在创建处检查100只活敌上限；updateEnemies先结算持续效果，再让存活目标追踪或攻击。没有寻路或敌人分离系统。
- 火焰：applyBurn保存命中时伤害，updateBurn按有效持续时间结算；装卸不追溯改变效果。挥砍动画按当前攻击间隔缩短。
- 表现：draw 组合墙体深度、精灵、掉落、粒子、数字和武器；HUD 每次更新写 DOM。

## 当前耦合与风险

| 根因 | 影响 | 后续处理方向 |
| --- | --- | --- |
| 顶层共享可变状态与内联 onclick | UI、规则与渲染相互依赖，难以独立测试 | 显式会话状态、命令与事件接口 |
| damage 同时改变规则状态并产生表现 | 击杀与反馈难以隔离 | 规则返回事件，表现层消费 |
| 玩法与画面共享Math.random | 随机结果难以重放 | 后续拆分随机来源；本轮测试环境使用独立固定种子 |
| VM使用宽松绘图mock | 无法验证实际画面与浏览器事件 | 保留逻辑检查，补真实浏览器验收 |
| 单帧补算上限0.25秒 | 严重卡顿时仍有时间舍弃 | 明确记入配置与产品限制，后续结合性能数据评估 |

2026-12-05稳定性轮次已修复灼烧死亡行动、持续伤害读取当前槽位、活敌数量超限、攻速动画、普通低帧率计时及绝对测试路径。21项独立回归检查全部通过；当前架构仍为单文件，没有完成目标分层。详见[变更记录](change_records/2026-12-05_01.md)。

## 目标分层（尚未实施）

```mermaid
flowchart LR
  UI[UI / 输入] --> Services[services：游戏用例与会话]
  Services --> Core[core：战斗 / 成长 / 掉落规则]
  Services --> Ports[types：渲染 / 音频契约]
  Adapters[adapters：Canvas / Web Audio] --> Ports
  Bootstrap[入口：组装依赖] --> Services
  Bootstrap --> Adapters
```

建议目录：`src/core/` 纯规则，`src/services/` 会话编排，`src/adapters/` 浏览器接口，`src/utils/` 无副作用工具，`src/types/` 小接口，`tests/` 镜像测试。仅在正式代码重构时创建这些目录，不添加空壳。

核心不依赖 DOM、Canvas、音频或第三方库；浏览器能力通过适配器注入；UI 发出动作，用例修改状态，核心返回规则结果与事件，适配器消费表现事件。渲染读取只读快照，不反向修改规则。

## 迁移步骤与验收门槛

1. 已建立第一组可重复规则回归；继续补浏览器人工基线与其他规则边界。火焰快照已由用户确认，其他未定产品规则先决策。
2. 按职责提取状态与纯规则，保持运行入口和已确认行为；逐模块迁移测试。
3. 分离用例、输入、渲染和音频，通过显式契约连接；同步更新接口及数据模型。
4. 统一配置、错误、日志与构建流程；仅在需要新依赖时进行维护、License、体积与性能评估并锁定版本。

重构前必须写出根因、影响模块与更干净方案；单函数超过三次无效修改等触发条件按 [协作规则](../CONTRIBUTING.md)处理。用户已确认朝真正3D推进，具体方案尚待评估；在大规模渲染重构前完成小场景验证，见 [规划](ROADMAP.md)。

## 错误、性能和安全现状

没有统一 logger、自定义业务错误或完整输入校验层；鼠标锁定异常目前仅转换为提示。目标为 adapter 捕获、service 转换含 code/message/context 的业务错误、UI 展示友好消息，避免重复记录同一异常。该流程尚未落地。

性能热点为逐列射线、逐条精灵绘制、全量敌人扫描和每帧 HUD DOM 更新；没有基准数据。未来优化需先测量并在敏感实现处补 PERF 说明。当前没有远程输入、密钥与数据库；如新增外部接口，须在适配器入口验证输入，密钥通过环境管理，数据库采用参数化查询。
