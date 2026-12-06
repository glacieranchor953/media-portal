# 数据模型

## 当前增量：KNIGHT-001（2026-12-05）

本节描述当前2.5D角色中的新增状态，覆盖后文同名历史字段说明。没有存档、数据库或数据迁移。

| 状态 | 字段与生命周期 |
| --- | --- |
| player.combat | queued待执行点击秒数；sequence已接受攻击次数；facing接触方向；struck/swoosh防止重复结算；marker/critical命中提示；banner/bannerKind技能提示；effects世界特效 |
| player.skills | cooldowns保存cleave/storm/dash剩余秒数；cast为null或{kind,elapsed,facing,resolved}；dashTime、dashX/dashY与dashVisual保存突进动作和方向 |
| enemy | 新增knockX/knockY衰减击退速度、stagger禁止行动秒数、stun雷电眩晕秒数、recoil受击形变秒数；由首次命中创建，更新时缺省按0处理 |
| combat.effects[] | cleave/storm含x/y/a、life/duration、range；corpse含位置、enemyKind、life/duration；由战斗生成、按动作时间到期删除 |
| particles[] | 既有x/y/z、vx/vy、life/color，新增可选vz用于受击火星重力；最多384个 |
| attack/attackDuration/cooldown | 沿用原字段；attack不再代表已命中，只有struck标记接触是否结算；基础完整动画0.52秒，实际取与攻击间隔的较小值 |
| SWORD/HERO_SKILLS/COMBAT_EFFECTS | 静态配置常量；不持有局内可变状态 |

init重新创建combat和skills，不继承冷却、蓄势、击退或世界特效；暂停与恢复清queued。场景暂停时技能/冷却冻结，命中短停仍只推进局内生存时钟。宝石灼烧快照、背包/槽位引用关系保持原契约。

## 以下为历史数据记录

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。


## 当前3D数据（2026-12-05）

所有进度只驻留内存。state包含player、enemies、drops、gems、slots、choices、events、time、wave、mode、攻击及受击计时。水平坐标改为x/z；yaw为水平转向，pitch为俯仰。ARENA共享柱体与长方体障碍，渲染和规则使用相同布局。每局nextId重新分配；实体渲染由ID关联。

状态为intro、play、pause、inventory、upgrade、end，镶嵌与升级有独立状态。events包括swing、hit、kill、hurt、pickup、upgrade、lightning，每次渲染和UI/音频消费后清空。slots仍为三枚背包对象引用；火焰命中快照语义保持。时间累计由session闭包拥有，重开创建新会话并清理局内GPU对象。

## 下面保留旧2D数据结构作为历史


日期：2026-12-05。所有状态仅驻留浏览器内存，没有数据库、序列化协议、存档迁移或网络同步。

| 对象 | 主要字段 | 生命周期与约束 |
| --- | --- | --- |
| player | x/y/a、hp/max、xp/need/level、damage/speed/rate/range/regen | init 重建；坐标为地图单位，a 为弧度，rate 为秒 |
| map | 40×40 二维数组 | 脚本加载时构造；0 地面、1 边界墙、2 柱体；wall 对越界返回墙 |
| enemies[] | x/y、kind、hp/max、speed、hit/burn/burnDamage/ice/tick/atk | kind=0/1 普通、2 精英；持续效果结算后再判断行动资格；活敌最多100 |
| drops[] | x/y、type、phase、可选 gem | type=xp/gem/health；靠近吸附、拾取后移除 |
| TYPES[] | name/color/symbol/desc/kind | 三类固定宝石定义，kind=fire/ice/lightning |
| gems[] | 宝石定义字段 + id | 拾取时复制定义并分配 gemSerial；背包含已镶嵌对象 |
| slots[] | 三个 null 或 gems 内对象引用 | 卸下仅清引用；装备不从 gems 删除，面板按引用过滤 |
| upgrades[] | name/icon/desc/apply | 六项被动强化定义；apply 直接修改 player |
| choices[] | upgrades 的三项引用 | levelUp 重新抽取，choose 按下标使用 |
| particles[] | x/y/z、vx/vy、life/color | 短时表现对象，按 life 移除 |
| texts[] | x/y、n/color/life | 伤害数字，按 life 移除 |
| 会话状态 | mode、t、wave、kills、spawnClock、attack/attackDuration/cooldown/hitstop/hurt/shake | 与规则和表现混合在顶层；attackDuration为本次挥砍的完整动画秒数 |
| 逐帧时钟 | last、accumulator | last为毫秒时间戳或null；accumulator为待处理秒数，开始/恢复时重置，固定步长1/60秒 |
| 输入/环境 | keys、mouse、audio、W/H、depth | 键鼠状态、音频上下文、像素尺寸与墙体深度缓存 |

状态转移：intro → play；play → pause（暂停、镶嵌、升级）；pause → play（继续或选择）；play → end（胜负）；end → play（init 后 resume）。show 会先设 pause，finish 随后设 end。

重开清空主要局内成长、输入、命中停顿、震动与逐帧累计，恢复默认挥砍时长；已有专项回归检查。gemSerial 不复位，纹理随机种子不重置，audio 继续复用，不能声称所有顶层变量均已重置。

火焰采用命中快照：burn为剩余持续秒数，burnDamage为本次命中时火焰宝石数量×8，tick为距下一次结算的秒数。首次点燃从1秒后开始，每秒一次，持续3秒；再次火焰命中刷新持续时间与伤害快照，不重启结算节奏。装卸宝石不会追溯改变已施加效果。ice仍保存持续时间，规则未改。未来随机词条引入前继续定义其来源、叠加和生命周期契约。
