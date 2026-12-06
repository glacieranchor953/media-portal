# 测试策略与验证记录

## GitHub自动部署验收（2026-12-06）

关联对象为`glacieranchor953/media-portal`与现有Vercel项目`zhang133519-3958/media-portal`。本轮重新运行既有构建、42项默认试玩测试和玩法冒烟，全部通过；游戏测试用例未修改。

自动部署需通过真实Git推送验收：

1. 在临时分支`chore/verify-vercel-preview`提交部署文档并推送，确认自动生成Preview部署且达到READY；部署记录中的Git分支和提交SHA必须与该推送一致。
2. 检查正式域名仍指向验收前的生产版本，确认预览部署没有替换Production。
3. 将同一提交快进合入`main`并推送，确认自动生成Production部署且达到READY，正式域名指向对应提交。
4. 匿名访问正式首页及HTML入口，确认HTTP 200、响应SHA-256与该提交的构建源一致，再验证开始游戏、攻击、技能与暂停。

本轮已完成真实推送验收，两个部署均由Git触发（source=git），对应提交`f867b06ba3c5348b188a4b55e4eec32a46a5f259`：

| 环境 | Git分支 | 部署ID | 结果 |
| --- | --- | --- | --- |
| Preview | chore/verify-vercel-preview | dpl_Hnd5Yb4haCMcLxAvYbL991nqAQLZ | READY；预览完成时正式域名仍指向原生产版本 |
| Production | main | dpl_5p4BqmTaHJ1Cq1KNNHDWbagrnRMP | READY；正式域名已指向该部署 |

正式首页及`/ashen-vigil.html`匿名请求均为HTTP 200，响应文件SHA-256均为`2eab8bd4054f9403a40010456d2dea24c14ca8cc426a3d7e4c74ce8e1c187717`，与Git提交的2.5D源文件逐字节相同。Git在提交时规范化了本地文件的一处CRLF，因此该校验以远程构建实际读取的Git文件为准；游戏内容未变化。

1280×720真实无界面Edge通过开始游戏、Web Audio激活、J攻击、Q/R施放与冷却、空格突进和Esc暂停，页面脚本错误0，线上截图已检查。临时验证分支已从本地和GitHub删除，工作分支回到`main`。

直接执行CLI生产发布不算自动部署验收；首次CLI发布的历史验证见下节。后续文档推送会按相同规则继续产生生产部署，具体部署与提交对应关系以Vercel记录为准。

## Vercel生产部署验证（2026-12-06）

验证地址为[正式站点](https://media-portal-lake.vercel.app)，部署ID为`dpl_7zvZgrCZ6sqm2GgmxTRjxqNgsYzR`。

- 发布前重新运行既有构建、42项默认试玩测试及玩法冒烟，全部通过；未新增或修改游戏测试用例。
- 未携带账号凭据请求首页与`/ashen-vigil.html`，均返回HTTP 200。两个响应文件的SHA-256均为`81d68222f883d5b36583e09acf80fc2b18ba2c6a15b88c8637ff8c711803d85e`，与本地默认试玩相同。
- 在1280×720真实无界面Edge中访问正式首页，通过开始游戏、Web Audio激活、J攻击、Q重斩与冷却、R震荡与冷却、空格突进、Esc暂停；页面脚本错误0，线上截图已检查。
- 验证覆盖本次静态发布与核心输入，不扩展为完整五分钟人工试玩、主观音效或移动端兼容性结论。

## 当前结果：KNIGHT-001（2026-12-05）

当前测试对象为默认2.5D入口。后文旧版和3D结论属于历史，不代表本轮状态。

- `node --test tests/outputs/ashen-vigil.test.cjs`：42项全部通过，其中原有稳定性覆盖21项，新增近战/技能覆盖21项。新增前的旧实现为原21项通过、新21项失败，记录见[before.txt](../work/validation/knight/before.txt)；完成后见[after.txt](../work/validation/knight/after.txt)。
- `node work/verify-game.cjs`：原核心循环冒烟通过，见[smoke.txt](../work/validation/knight/smoke.txt)。适配新契约：明确恢复play后启动攻击，并推进到动画接触阶段再断言击杀。
- `node tests/browser/knight.test.mjs` / `pnpm test:browser`：本机真实无界面Edge通过离线启动、Web Audio激活、鼠标点击及按住不重复、Q前方贯穿/侧面未中、R伤害/眩晕/冷却、空格方向突进、暂停冻结、J替代操作、击杀、拾取镶嵌、升级、死亡与重开。页面错误0，外部网络请求0，见[browser.json](../work/validation/knight/browser.json)。
- 真实浏览器截图已查看：[普通命中](../work/validation/knight/sword-impact.png)、[Q裂地](../work/validation/knight/cleave.png)、[R震荡](../work/validation/knight/storm.png)、[突进](../work/validation/knight/dash.png)、[1280×720](../work/validation/knight/gameplay-720p.png)。截图中的固定敌人只由测试布置，普通试玩仍使用原怪潮生成。

| 新增规则覆盖 | 正常路径与边界 |
| --- | --- |
| 普通剑击 | 蓄势不扣血、接触只命中一次、范围外角度未中、墙体遮挡、鼠标转向、死亡拒绝、按住不连砍、收势末尾输入缓冲 |
| Q裂地重斩 | 蓄势后伤害与硬直、侧面目标未中、墙后未中 |
| R雷霆震荡 | 周围伤害/眩晕、半径外未中、墙后未中 |
| 技能状态 | 冷却重复施放拒绝、暂停施放拒绝、重开清状态 |
| 突进 | 默认向前、墙体阻挡、侧向移动、期间接触免伤 |

VM继续为每例创建独立状态和固定随机源；既有灼烧测试用strike夹具只推进剑动作到接触，以隔离灼烧自身计时。浏览器通过实际键鼠事件触发动作，用固定遭遇验证范围与伤害，保留真实Canvas/Web Audio/弹窗流程。

限制：没有人工听音或主观鼠标手感通过结论，也未连续人工游玩完整五分钟。本轮没有宣称百怪战斗帧率或移动端兼容性；最终体验仍需用户试玩。

## 以下为历史验证记录

## 当前状态：已回退上一版（2026-12-05）

用户不接受本轮3D效果，已恢复3D改造前、包含稳定性修复的2.5D版。当前入口为 `outputs/ashen-vigil.html`，与 `outputs/ashen-vigil-2d.html` 字节一致。下方3D说明与验收记录均为已撤回试验的历史，不代表当前默认试玩；旧2D接口、配置与数据定义重新适用。3D源码仅保留备份，另由 `pnpm build:3d` 输出 `outputs/ashen-vigil-3d.html`，不会覆盖默认入口。具体见[回退记录](change_records/2026-12-05_03.md)。

默认检查改为21项2D回归及玩法冒烟，均直接读取恢复后的默认入口。3D浏览器检查已改读独立3D备份；未新增游戏测试用例。


## 当前结果：3D-001（2026-12-05）

- 60项单元/回归全部通过：旧版21项，3D规则/时钟/碰撞36项，法线编码3项。证据：../work/validation/three_d/unit-tests.txt。
- tests/browser/materials.test.mjs：独立材质强度检查通过；materials-before.txt保留颜色强度0.12导致失败的复现，materials-after.txt保留修复结果。
- tests/browser/gameplay.test.mjs：离线WebGL 2启动、WASD移动、拾取、装卸、暂停、挥砍击杀、升级、死亡、重开全部通过；页面错误0，外部网络请求0。证据gameplay.json。
- tests/browser/preview.mjs：最终打包产物启动及截图通过，见title.png / gameplay.png / preview.json。
- tests/browser/render.test.mjs：100个带关节动作的敌人，1440×900下约60FPS、95%帧间隔约17ms；重复重置5次后模型数量恢复。此为独立渲染场景、非完整百怪战斗性能承诺；测试发生于最终材质法线调整前。证据render.json。

测试目录对应core、services、utils；浏览器集成用真实Edge和本机文件。人工声音感受、鼠标手感、完整五分钟连续游玩仍待用户反馈。材质改动后复跑单元、材质集成及真实打包预览，玩法未再次改变。

## 以下为旧版FIX-001的验证历史


日期：2026-12-05。

## 当前已有检查

检查入口分两组：`work/verify-game.cjs`保留原有核心循环冒烟；`tests/outputs/ashen-vigil.test.cjs`使用Node内置测试运行器执行21项独立回归。两组都读取实际HTML的script，模拟DOM、Canvas和requestAnimationFrame后执行断言。宽松绘图mock不检查Canvas调用合法性，也不会真实运行浏览器事件循环。

独立回归通过`tests/helpers/game-harness.cjs`为每例创建新VM、新角色与独立固定随机种子，避免用例互相污染。原有冒烟仍采用串联场景，作为补充检查。两组入口都根据自身文件位置解析游戏路径。

| 覆盖范围 | 现有验证 | 对应需求 |
| --- | --- | --- |
| 初始状态 / 绘制调用 | hp=100，初始7敌人，draw 不抛异常 | REQ-01/02 |
| 移动 | 前进后 y 减小 | REQ-01 |
| 宝石 | 拾取、装备火焰、卸下 | REQ-04/05 |
| 近战与掉落 | 低血量目标被击杀，击杀数与经验掉落增加 | REQ-02/04 |
| 升级 | 等级增长、提供3项选择、选择后恢复 | REQ-06 |
| 暂停 | update 后 t 不变 | REQ-07 |
| 胜利 / 失败 | 终点计时与接触致死进入 end | REQ-07 |
| 重开 | 重置击杀与背包，绘制不抛异常 | REQ-07 |

## 稳定性回归范围

| 范围 | 正常路径与边界 |
| --- | --- |
| 死亡行动 | 灼烧当帧致死不再攻击；已经死亡的目标不行动 |
| 火焰快照 | 卸下后伤害保留；多枚叠加保存；再次命中更新快照；3秒到期后不额外伤害 |
| 数量限制 | 从0/99/100只开始生成，以及满额时直接调用spawn，均不超过100 |
| 时钟 | 10/30/60/144 FPS下经过1秒推进1秒；命中停顿计时；暂停不补算；严重卡顿补算上限；停顿中达到终点 |
| 挥砍动画 | 高攻速时缩短，正常攻速保留0.36秒 |
| 重开 | 清成长、槽位、输入、停顿、震动与旧计时基准 |

## 执行记录：FIX-001

- 日期：2026-12-05。
- 命令：`node .\work\verify-game.cjs`、`node --test .\tests\outputs\ashen-vigil.test.cjs`。
- 环境：Windows / Node.js 24.22.3。
- 修复前：21项回归中4通过、17失败，退出码1。原始HTML的SHA256为`2C1A66286D6E783EF505C96AC940E1B91A589D6AE0FF39A615E2DB1DB2E32499`。
- 修复后：21通过、0失败，退出码0；原有冒烟输出`PASS: render, movement, gem pickup/equip/remove, melee kill/XP drops, level choices, pause, victory, defeat, restart.`，退出码0。
- 可迁移性：将游戏、脚本和测试复制到单独的系统临时目录后，两组检查均通过。
- 证据：[修复前输出](../work/validation/stability-before.txt)、[修复后输出](../work/validation/stability-after.txt)、[冒烟输出](../work/validation/smoke-after.txt)、[异目录输出](../work/validation/portability.txt)、[修复前HTML](../work/validation/ashen-vigil-before.html)。
- 试玩阻断：本轮尝试打开Edge，浏览器自动操作因无法核验当前页面地址是否允许访问，被工具安全检查中止；中止后未继续操作。
- 限制：没有获得浏览器画面、音频、鼠标手感、性能基准或真实E2E完成证据。本轮不能标记产品体验验收通过。

## 历史记录：DOC-001

文档基线建立时仅运行原有冒烟并通过，未新增测试，也未完成实际浏览器验收。该记录保留为历史背景，不能替代本轮前后检查证据。

## 必须补充的自动化测试（尚未实施）

- core 单元测试镜像 src 放入 tests；按语言惯例使用行为命名，覆盖正常路径及至少两个边界。
- 战斗：距离与夹角边界、墙体遮挡、暴击、击杀只结算一次。
- 宝石：满槽、非法id/索引、卸下再装备、冰霜/雷电与混合元素组合；火焰快照、叠加和刷新已覆盖。
- 成长：经验刚好达标、多级连升、最大生命回复上限。
- 状态：真实失焦与鼠标锁定事件；计时、暂停、重开、输入复位和普通低帧率已有VM检查，仍须浏览器验收。
- 浏览器适配集成：输入事件、鼠标锁定拒绝、音频激活、DOM 弹窗生命周期。
- E2E：开始→移动挥砍→拾取→镶嵌→升级→结算→重开。测试方案建立时选用项目既有工具；当前没有测试框架依赖。

修 bug 前先写可复现用例，记录红灯，修复后记录绿灯，再回归受影响模块。未确认的规则先由产品决策，避免将当前缺陷固化为测试期望。

## 人工验收清单（待执行）

| 场景 | 预期 | 本轮状态 |
| --- | --- | --- |
| 开始、移动、鼠标与键盘替代 | 输入正确，墙体不可穿越 | 未执行 |
| 挥砍与三种元素 | 画面、音效与规则反馈一致 | 未执行 |
| 三槽满槽、卸下再装、连续升级 | 面板状态与规则一致 | 未执行 |
| Esc、失焦、恢复、Pointer Lock 拒绝 | 不发生失控移动或意外计时 | 未执行 |
| 完整一局与死亡重开 | 胜负和状态复位正确 | 未执行 |
| 目标机器压力场景 | 帧率、卡顿、敌人可读性可接受 | 指标待确认 |

本轮上述人工场景全部保持未验收：工具安全检查阻止了页面访问核验。不要将“打开过浏览器”写成“已试玩通过”。

人工记录模板：日期 / 浏览器与版本 / 硬件 / 分辨率 / 需求ID / 步骤 / 预期 / 实际 / 证据 / 结论 / 遗留问题。新增、修改或删除用例时同次更新本文件。
