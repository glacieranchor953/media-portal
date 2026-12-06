# 内部接口说明

## 当前契约：KNIGHT-001（2026-12-05）

当前入口为`outputs/ashen-vigil.html`，2.5D源文件为`outputs/ashen-vigil-2d.html`。以下契约覆盖本轮变化；后文3D及早期2D记录均为历史，冲突时以本节为准。没有HTTP接口或新增第三方SDK。

| 函数 | 契约 |
| --- | --- |
| queueSwing() | 仅play且角色存活时接收一次攻击；立刻尝试出剑，忙碌时最多保留0.22秒输入。返回是否已出剑，不因按住而重复 |
| swing() | 仅启动动画与攻击间隔，不直接扣血；死亡、暂停、攻击未完、冷却或技能动作期间返回false，接受时返回true |
| updateSword(dt) | 推进本次挥剑动画；30%进入斩击音效，48%接触时按当前鼠标方向调用resolveSwordStrike一次；高攻速按动画比例缩短 |
| resolveSwordStrike() | 单次扫描可见、距离小于player.range、半夹角小于0.82的活敌；处理伤害、元素、击退、硬直与实际命中反馈 |
| castSkill(kind) | 接受cleave/storm/dash；未知技能、非play、死亡、未冷却或已有英雄动作返回false。Q/R不能重叠剑动作，dash取消未命中的剑；成功时消耗冷却并返回true |
| updateHero(dt) | 推进技能冷却、突进和蓄势；Q/R达到释放时确定瞄准方向并仅结算一次，完整动画结束清cast |
| resolveHeroStrike(cast) | cleave按前方剑路、storm按半径筛选活敌，均检查墙体视线；伤害随当前player.damage缩放；记录世界特效与受击状态 |
| moveSafely(entity,dx,dy) | 按最长0.1米子步复用原move碰撞；用于突进和击退，避免大位移越过墙格 |
| updateCombat(dt) | 统一更新剑、技能、攻击缓冲与局内表现状态；由play模式update调用 |
| updateEnemyFeedback(enemy,dt) | 更新硬直、眩晕、受击形变和衰减击退；行动资格仍在updateEnemies判断 |
| skillHud() | 读取冷却和施法状态更新显示；不改变游戏规则 |
| drawWorldEffects()/getSwordPose()/drawCombatOverlay() | 只读战斗状态绘制地裂、电环、剑姿、命中标记、施法与突进效果 |
| playNoise(options)/playImpactSound(heavy) | Web Audio适配；audio未激活时跳过，不影响伤害结果 |
| init()/resume()/show(html) | init重建本局combat/skills，resume和show清待执行攻击，暂停期间冻结动作与冷却 |

核心时间步、灼烧快照、怪物上限和掉落规则沿用原版。命中停顿仍计入局内时钟，但不推进战斗动作。浏览器检查只在测试脚本中布置固定遭遇，未增加产品调试按钮或公开状态修改API。

## 以下为历史接口记录

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。


## 当前3D接口（2026-12-05）

没有HTTP业务API。下列为内部接口，输入来自可信会话与适配层。

| 接口 | 契约 |
| --- | --- |
| createGame(seed) | 新建独立会话、随机源、角色、7敌人与引导宝石 |
| updateGame(state,input,seconds) | play模式下推进规则；产生events；seconds由固定步长提供 |
| swingSword(state) | 按距离、夹角、共享碰撞视线处理伤害、元素与命中事件 |
| equipGem(state,id) / removeGem(state,index) | 校验存在性、重复与槽位，返回布尔成功状态 |
| chooseUpgrade(state,index) | 仅upgrade接受合法选择；可能连续升级 |
| createSession(state) | 返回advance(timestamp,input)与resetClock()；暂停恢复清时间基准 |
| createRenderer(canvas) | render(state,timestamp)、ready、resize、reset、只读diagnostics；拥有GPU资源 |
| createInput(canvas,actions) | 绑定并过滤键鼠，返回read、clear、lock、unlock |
| createUi(actions) / createAudio() | 处理菜单事件、HUD和声音，均不直接修改核心规则 |

window.__ASHEN_DIAGNOSTICS__为只读测试快照，不暴露修改游戏的接口。装备按钮ID/索引在规则层再次校验，鼠标移动限制俯仰范围。

## 下面是旧2D文件内部函数的历史说明


日期：2026-12-05。当前没有 HTTP API、SDK 或稳定公共模块导出。下表描述 HTML 内部实际函数，不承诺跨版本兼容。所有函数隐式读写顶层状态，调用端必须遵守前置条件；未来分层后的接口需另行评审并同步内联注释。

| 函数 | 输入与前置条件 | 结果与副作用 |
| --- | --- | --- |
| init() | 页面元素与绘图环境已建立 | 重建角色、清空本局集合和槽位、输入与计时累计，生成初始敌人与引导宝石；不负责切换模式 |
| resume() | 已初始化角色 | mode=play，隐藏弹窗，清输入及逐帧基准，避免计入暂停间隔，并请求鼠标锁定 |
| show(html) | 当前只传内部构造的 HTML | mode=pause，清输入、释放鼠标锁定、显示弹窗；不可用于直接插入外部文本 |
| pause() | 由 play 中事件调用 | 使用 show 展示暂停面板 |
| update(dt) | dt 为秒；frame 通过固定步长提供不超过 1/60 秒的规则时间片 | 非 play 直接返回；推进局内时间、规则、掉落、成长、HUD，可能触发结算 |
| frame(now) | requestAnimationFrame 的毫秒时间戳 | 首帧仅建立基准；累计时间并按 1/60 秒处理，每帧最多补算 0.25 秒，绘制一次并请求下一帧 |
| stepSimulation(dt) | play 模式下的固定时间片 | 命中停顿部分只推进局内时钟，剩余部分推进规则；不会重复计算时间 |
| advanceRunTime(dt) | 非负有效游玩秒数；由 play 模式下的更新路径调用 | 将 t 推进至最多 300，达到终点立即胜利，命中停顿也使用此时钟 |
| spawn() | player、map 已初始化 | 创建前检查活敌上限 100；最多尝试 40 次，在有效区域生成一只；满额或无可用位置时不生成 |
| move(o, dx, dy) | 可变对象含 x/y，位移为地图坐标 | 分别检测两个轴并原地改变位置；无返回值 |
| canSee(x, y) | 目标地图坐标 | 返回玩家到目标的墙体采样视线结果 |
| swing() | 角色已初始化；正常由 update 检查冷却后调用 | 动画时长=min(0.36, 当前攻击间隔)，处理扇形命中、元素效果与反馈 |
| applyBurn(enemy) | 本次挥砍命中的活敌 | 保存当前火焰数×8 的每次伤害，刷新 3 秒持续时间；新效果首次在 1 秒后结算，刷新不重启结算节奏 |
| updateBurn(enemy, dt) | 含 burn、burnDamage、tick 的敌人；时间以秒计 | 仅按尚存持续时间结算整秒伤害，效果到期后停止，伤害不再读取槽位 |
| updateEnemies(dt) | 当前会话敌人集合 | 先结算持续效果，再判定活敌行动；死亡目标不能继续接触攻击，最后过滤死敌 |
| updateEnemyAction(enemy, dt) | 必须由 updateEnemies 确认 enemy.hp>0 后调用 | 追踪移动或接触攻击，玩家生命归零时结算失败 |
| damage(e, n, color=...) | 敌人对象、伤害数值、可选颜色 | 死亡目标直接返回；否则扣血、产生数字，死亡时累计击杀并生成掉落 |
| dropGem(x, y, index) | 地图坐标，可选 TYPES 索引 | 创建地面宝石掉落；省略 index 时随机类型 |
| equip(id) | id 必须来自当前 gems；正常由面板生成 | 填充首个空槽；满槽提示；刷新 HUD 与面板。当前未校验非法 id |
| unslot(i) | 合法槽位下标 0..2 | 清空槽位引用，背包仍持有宝石；刷新 UI |
| levelUp() | 经验达到升级阈值 | 消耗经验、升级、提高下次阈值并展示三选一 |
| choose(i) | 当前 choices 的合法下标 | 应用被动强化；若仍够升级则继续选择，否则恢复 |
| finish(win) | 布尔胜负值 | 展示存活时间、击杀、等级，最终 mode=end |
| project(x, y, z=0.5) | 世界坐标与高度 | 返回屏幕 x/y 与视线深度 d，渲染端过滤不可见对象 |
| draw() / weapon() | Canvas 与当前会话有效 | 绘制场景与武器；draw 在角色缺失时返回 |
| sound(freq, duration=0.1, type='sine', gain=0.05, end) | 合法 Web Audio 参数 | audio 未创建时返回，否则播放合成音效 |

这些接口尚不符合参数数量、显式依赖及职责隔离目标；本轮只记录现状。目标契约：services 接收动作和时间步，core 输入显式状态并返回规则结果，表现层消费事件；避免 UI 直接写核心对象。详见 [架构](ARCHITECTURE.md)。
